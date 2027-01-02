"""Blender(Cycles) 로 확인 사진 찍기"""
import bpy, math
from mathutils import Vector
SIMPLE = dict(rcv=(.030,.031,.033,.35,.42), hgd=(.033,.034,.036,.35,.45), steelp=(.056,.053,.05,.8,.42), steel=(.07,.072,.078,1,.38), bare=(.42,.42,.43,1,.28), poly=(.022,.022,.023,0,.55), magp=(.024,.024,.025,0,.5), grip=(.02,.02,.02,0,.7), rub=(.015,.015,.015,0,.85), brass=(.72,.50,.20,1,.3), copper=(.60,.30,.18,1,.35), olive=(.085,.095,.055,0,.6), tan=(.27,.20,.12,0,.55), wood=(.16,.07,.03,0,.45), gasr=(.35,.05,.02,0,.45), gasy=(.55,.33,.03,0,.45), frost=(.5,.55,.6,0,.4), hose=(.02,.02,.02,0,.6), case_r=(.28,.03,.02,0,.4), alu=(.5,.5,.5,1,.36), ogreen=(.045,.06,.03,0,.5), white=(.6,.6,.6,0,.5), dark=(.005,.005,.005,0,.9), glowlens=(.02,.02,.03,0,.05), lens=(.02,.03,.05,0,.05), glow=(.9,.3,.1,0,.5))
def simple():
    for m in bpy.data.materials:
        m.use_nodes = True; b = m.node_tree.nodes.get('Principled BSDF'); c = SIMPLE.get(m.name, (.5, 0, .5, 0, .5)); b.inputs['Base Color'].default_value = (*c[:3], 1); b.inputs['Metallic'].default_value = c[3]; b.inputs['Roughness'].default_value = c[4]
def env(hdr='C:/Unreal/StrikeBake/dl/C/hdr/kloofendal_overcast_puresky.hdr', s=1.0, rot=0, bg=None):
    sc = bpy.context.scene; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; n = w.node_tree.nodes; l = w.node_tree.links; e = n.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(hdr); mp = n.new('ShaderNodeMapping'); tc = n.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value[2] = math.radians(rot); l.new(tc.outputs['Generated'], mp.inputs[0]); l.new(mp.outputs[0], e.inputs[0]); b = n['Background']; l.new(e.outputs[0], b.inputs[0]); b.inputs[1].default_value = s
    sc.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = 0
def cam(loc, to, lens=60, ortho=None, res=(1600, 900)):
    sc = bpy.context.scene; c = bpy.data.objects.get('cam')
    if not c: c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(c); sc.camera = c; c.data.clip_start = .005
    c.location = loc; c.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = lens; c.data.type = 'ORTHO' if ortho else 'PERSP'
    if ortho: c.data.ortho_scale = ortho
    sc.render.resolution_x, sc.render.resolution_y = res; return c
def shoot(path): bpy.context.scene.render.filepath = path; bpy.context.scene.render.image_settings.file_format = 'JPEG'; bpy.ops.render.render(write_still=True)
def cam_sheet(path, objs):
    lo = Vector((9, 9, 9)); hi = -lo
    for o in objs:
        for c in o.bound_box: q = o.matrix_world @ Vector(c); lo = Vector(map(min, lo, q)); hi = Vector(map(max, hi, q))
    c = (lo + hi) / 2; L = hi.y - lo.y
    cam((c.x - 1, c.y - .0, c.z + .12), c, ortho=L * 1.06, res=(1600, 800)); shoot(path + '_L.jpg')
    cam((c.x + .42, c.y - .30, c.z + .18), (0, c.y + .02, c.z), lens=40); shoot(path + '_R.jpg')
