# bpy 도우미 (좌표는 게임과 같은 +Y 위·+Z 앞)
import bpy, numpy as np, math
from mathutils import Vector
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.preferences.addon_enable(module='cycles')
def mesh(name, V, F, uv=None, smooth=True):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(map(float, p)) for p in V], [], [tuple(map(int, f)) for f in F]); m.update()
    if smooth: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o); return o
def vco(o, eva=False):
    m = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh() if eva else o.data
    a = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def setco(o, a): o.data.vertices.foreach_set('co', np.asarray(a, float).ravel()); o.data.update()
def faces(o): return [list(p.vertices) for p in o.data.polygons]
def normals(o):
    a = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('normal', a); return a.reshape(-1, 3)
def active(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def apply(o):
    active(o)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
def mod(o, t, **k):
    m = o.modifiers.new(t, t)
    for a, b in k.items(): setattr(m, a, b)
    return m
def mat(name, col=(.5, .5, .5), rough=.8, metal=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; return m
def look(cam, p, t):
    f = (Vector(t) - Vector(p)).normalized(); r = f.cross(Vector((0, 1, 0))).normalized(); u = r.cross(f)
    from mathutils import Matrix
    cam.matrix_world = Matrix(((r.x, u.x, -f.x, p[0]), (r.y, u.y, -f.y, p[1]), (r.z, u.z, -f.z, p[2]), (0, 0, 0, 1)))
def studio(res=(700, 1000), spp=24, hdri=None, gpu=False, bg=.35):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.samples = spp; c.use_denoising = True; c.max_bounces = 4; s.render.resolution_x, s.render.resolution_y = res
    if gpu:
        p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
        for d in p.devices: d.use = d.type != 'CPU'
        c.device = 'GPU'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .85, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = bg
    for p, e, sz in [((2.5, 4, 3.5), 220, 2), ((-4, 2.5, 1), 60, 3), ((0, 3.5, -4), 130, 2)]:
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = sz; o = bpy.data.objects.new('l', l); s.collection.objects.link(o); look(o, p, (0, 1, 0))
    cd = bpy.data.cameras.new('c'); cd.lens = 70; cd.sensor_width = 36; co = bpy.data.objects.new('c', cd); s.collection.objects.link(co); s.camera = co; s.view_settings.view_transform = 'AgX'; return co
def shot(path, cam, p, t, fov=None):
    if fov: cam.data.angle = math.radians(fov)
    look(cam, p, t); bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
def sheet(paths, out, n=None, h=None):
    from PIL import Image
    I = [Image.open(p).convert('RGB') for p in paths]; n = n or len(I); w, hh = I[0].size; W = Image.new('RGB', (w * min(n, len(I)), hh * ((len(I) + n - 1) // n)))
    for i, im in enumerate(I): W.paste(im, (i % n * w, i // n * hh))
    if h: W = W.resize((int(W.width * h / W.height), h))
    W.save(out)
