# 물건 미리보기: python see.py 이름 [이름...] → out/c/see_<이름>.jpg (Cycles CPU)
import sys, os, math, numpy as np, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import pieces as P
from geo import Geo
OUT = os.environ.get('BS_OUT', 'C:/Unreal/StrikeBake/out/c'); DL = os.environ.get('BS_DL', 'C:/Unreal/StrikeBake/dl/C')
TEX = dict(carpaint=('rusty_metal_02', 1.6), rust=('rusty_metal_02', 1.2), tank=('rusty_metal_02', 2.), concrete=('concrete_wall_008', 2.), bark=('bark_brown_02', 1.), pinebark=('pine_bark', .8), wood=('weathered_planks', 1.2), steel=('rusty_metal_02', 1.))
def mat(n):
    m = bpy.data.materials.get(n)
    if m: return m
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'tint'; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; nt.links.new(a.outputs[0], mx.inputs[7]); mx.inputs[6].default_value = (1, 1, 1, 1); nt.links.new(mx.outputs[2], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .7
    def im(p, nc=False): t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(p); t.image.colorspace_settings.name = 'Non-Color' if nc else 'sRGB'; return t
    if n == 'veg': t = im(f'{OUT}/veg.png'); nt.links.new(t.outputs[0], mx.inputs[6]); nt.links.new(t.outputs[1], b.inputs['Alpha'])
    elif n in TEX: t = im(f'{DL}/tex/{TEX[n][0]}/Diffuse.jpg'); nt.links.new(t.outputs[0], mx.inputs[6])
    elif 'glass' in n: mx.inputs[6].default_value = (.03, .035, .035, 1); b.inputs['Roughness'].default_value = .15
    elif n == 'dark': mx.inputs[6].default_value = (.012, .012, .013, 1)
    elif n == 'rubber': mx.inputs[6].default_value = (.03, .03, .03, 1)
    return m
def shot(g, name, az=35, el=16, res=(900, 560), spp=40, man=True):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    g.to_bpy(name, lambda m: TEX.get(m, (0, 2.))[1], mat); lo, hi = g.bounds(); c = (lo + hi) / 2; r = np.linalg.norm(hi - lo) / 2
    if man: Geo().box('concrete', lo[0] - .5, 0, 0, .45, 1.8, .25, .08, tint=(.9, .4, .2)).to_bpy('man', mats=mat)
    Geo().quad('floor', (-60, 0, 60), (60, 0, 60), (60, 0, -60), (-60, 0, -60), tint=(.16, .16, .15)).to_bpy('f', mats=mat)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree.nodes.new('ShaderNodeTexEnvironment'); t.image = bpy.data.images.load(f'{DL}/hdr/kloofendal_48d_partly_cloudy_puresky.hdr'); w.node_tree.links.new(t.outputs[0], w.node_tree.nodes['Background'].inputs[0])
    from mathutils import Vector
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.angle = math.radians(40); a, e = math.radians(az), math.radians(el); D = r / math.sin(math.radians(20)) * .82; d = np.array([math.cos(a) * math.cos(e), math.sin(e), math.sin(a) * math.cos(e)]) * D; p = c + d; cam.location = (p[0], -p[2], max(.3, p[1])); cam.rotation_euler = (Vector((c[0], -c[2], c[1])) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.transparent_max_bounces = 16; sc.render.resolution_x, sc.render.resolution_y = res; sc.view_settings.view_transform = 'AgX'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 6; sc.render.image_settings.file_format = 'JPEG'; sc.render.filepath = f'{OUT}/see_{name}.jpg'; bpy.ops.render.render(write_still=True); print('TRIS', name, g.tris(), 'size', (hi - lo).round(2))
def line(gs, gap=.8):
    o = Geo(); x = 0
    for g in gs: lo, hi = g.bounds(); o.add(g, x - lo[0], 0, 0); x += hi[0] - lo[0] + gap
    return o
K = dict(
    cars=lambda: Geo().add(P.car('sedan', P.hx('#8fa3ad'), seed=1)).add(P.car('hatch', P.hx('#a8452f'), broken=.5, seed=2), 0, 0, 3).add(P.car('suv', P.hx('#4d5b4a'), seed=3), -5.5, 0, 0).add(P.car('van', P.hx('#c9c4b4'), seed=4), -5.5, 0, 3).add(P.car('pickup', P.hx('#c2b9a2'), seed=5), 5.5, 0, 1.5),
    car=lambda: P.car('sedan', P.hx('#8fa3ad'), seed=1), bus=P.bus, truck=P.boxtruck, tank=lambda: P.tankwagon().add(P.rails(14)), flat=lambda: P.flatwagon().add(P.rails(11)),
    trees=lambda: line([P.tree(1, 8), P.tree(2, 8, 1), P.pine(1, 9), P.pine(2, 9, 1), P.pine(3, 9, 0, 3, .08)]), plants=lambda: line([P.clump(6, .9, .9, 2), P.clump(7, .9, .8, 2), P.clump(8, .8, .75, 2), P.clump(9, .8, .7, 2), P.bush(1, 1.1), P.clump(10, .8, .7)], .1))
if __name__ == '__main__':
    for n in sys.argv[1:]: shot(K[n](), n, man=n != 'plants')
