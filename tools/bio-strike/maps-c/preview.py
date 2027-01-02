# 맵을 Blender(Cycles)로 바로 찍어 보기. 게임 안 사진과 별개로 모양·배치를 빨리 보는 용도
import math, os, numpy as np, bpy
from mathutils import Vector
from kitc import CO, GAME, WORK
def shots(M, cams, sun=(.5, .4, -.7), suni=3., sunc=(1, .85, .65), hdr='kloofendal_48d_partly_cloudy_puresky', skyi=.6, spp=48, res=(960, 540), expo=0, fog=None, parts=True, gpu=False):
    """cams = [(이름, (x,y,z), yaw도, pitch도[, fov])]  yaw 0 = -z 쪽, 양수 = 왼쪽(게임과 같음)"""
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; A = M._atlas(); PP, N, T, C = (np.concatenate(a) for a in (M.P, M.N, M.T, M.C)); st = np.cumsum([0] + [len(a) for a in M.P])
    for i, reg in getattr(M, '_pend', []): r = M.regions[reg]; T[st[i]:st[i + 1]] = np.clip(T[st[i]:st[i + 1]], 0, 1) * r[2:] + r[:2]
    if A is not None: A.save(f'{CO}/{M.id}_atlas.png')
    T = T.copy()
    def mat(k, l):
        m = bpy.data.materials.new(f'{k}{l}'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .75
        at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'c'; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[6].default_value = (1, 1, 1, 1); nt.links.new(at.outputs[0], mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
        def im(p, nc=False): t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(p, check_existing=True); t.image.colorspace_settings.name = 'Non-Color' if nc else 'sRGB'; return t
        if k == 'tile':
            i = M.texinfo[M.tex[l]]; t = im(f"{GAME}/{i['file']}_c.webp"); nt.links.new(t.outputs[0], mx.inputs[6]); n = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(im(f"{GAME}/{i['file']}_n.webp", True).outputs[0], n.inputs[1]); nt.links.new(n.outputs[0], b.inputs['Normal']); b.inputs['Roughness'].default_value = i['rough'][0]; b.inputs['Metallic'].default_value = i['metal'] or 0
        elif k in ('prop', 'cut', 'decal'):
            t = im(f'{CO}/{M.id}_atlas.png'); nt.links.new(t.outputs[0], mx.inputs[6])
            if k != 'prop': nt.links.new(t.outputs[1], b.inputs['Alpha'])
        elif k == 'glass': b.inputs['Alpha'].default_value = .25; b.inputs['Roughness'].default_value = .1
        elif k == 'emit': b.inputs['Emission Strength'].default_value = 3; nt.links.new(at.outputs[0], b.inputs['Emission Color'])
        return m
    G = {}
    for (k, cx, cz, lod, part), f in M.F.items():
        if part: G.setdefault((k, part), []).extend(f)
        else: G.setdefault((k, None), []).extend(f)
    def mk(k, part):
        F = np.concatenate(G[(k, part)]); u, F2 = np.unique(F, return_inverse=True); F2 = F2.reshape(-1, 3); me = bpy.data.meshes.new(f'{part}{k}'); me.from_pydata(np.stack([PP[u][:, 0], -PP[u][:, 2], PP[u][:, 1]], 1).tolist(), [], F2.tolist()); L = F2.ravel(); ul = me.uv_layers.new(name='uv'); ul.data.foreach_set('uv', T[u][L].astype('f4').ravel()); c = me.color_attributes.new('c', 'FLOAT_COLOR', 'CORNER'); c.data.foreach_set('color', np.concatenate([C[u][L][:, :3], np.ones((len(L), 1))], 1).astype('f4').ravel())
        lay = C[u][F2[:, 0], 3].astype(int) if k == 'tile' else np.zeros(len(F2), int); ls = np.unique(lay); [me.materials.append(mat(k, int(l))) for l in ls]; me.polygons.foreach_set('material_index', np.searchsorted(ls, lay).astype('i4')); nn = N[u]; nn = np.stack([nn[:, 0], -nn[:, 2], nn[:, 1]], 1); me.polygons.foreach_set('use_smooth', np.ones(len(F2), bool)); me.normals_split_custom_set(nn[L].tolist()); return me
    for (k, part) in G:
        if part: continue
        o = bpy.data.objects.new(k, mk(k, None)); sc.collection.objects.link(o)
    if parts:
        pl = [(q['part'], q['p'], q.get('yaw', 0)) for g in ('props', 'doors', 'stations') for q in M.J[g] if q.get('part')] + [(q['part'], q['p'], q.get('yaw', 0)) for q in M.J['uses'] if q.get('part')]; me = {}
        for n, p, yaw in pl:
            for (k, part) in G:
                if part != n: continue
                if (k, n) not in me: me[(k, n)] = mk(k, n)
                o = bpy.data.objects.new(n, me[(k, n)]); o.location = (p[0], -p[2], p[1]); o.rotation_euler = (0, 0, yaw); sc.collection.objects.link(o)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree.nodes.new('ShaderNodeTexEnvironment'); t.image = bpy.data.images.load(f'{WORK}/dl/C/hdr/{hdr}.hdr'); bg = w.node_tree.nodes['Background']; w.node_tree.links.new(t.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = skyi
    if suni: l = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); l.data.energy = suni; l.data.color = sunc; l.data.angle = .02; l.rotation_euler = Vector((sun[0], -sun[2], sun[1])).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(l)
    for q in M.lamps: l = bpy.data.objects.new('a', bpy.data.lights.new('a', 'AREA')); l.data.shape = 'RECTANGLE'; l.data.size, l.data.size_y = q[3], q[4]; l.data.energy = q[5] * 22; l.data.color = q[6:9]; l.location = (q[0], -q[2], q[1] - .05); sc.collection.objects.link(l)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.clip_end = 1500; cam.data.clip_start = .05; r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.cycles.transparent_max_bounces = 24; r.resolution_x, r.resolution_y = res; sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = expo; r.image_settings.file_format = 'JPEG'; r.threads_mode = 'FIXED'; r.threads = 8; r.use_persistent_data = True
    if fog: w.mist_settings.start = 5; w.mist_settings.depth = fog[1]; sc.view_layers[0].use_pass_mist = True
    if gpu:
        p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in p.devices]; sc.cycles.device = 'GPU'; sc.cycles.denoiser = 'OPTIX'
    for c in cams:
        n, p, yaw, pit = c[:4]; cam.data.angle = math.radians(c[4] if len(c) > 4 else 92); cam.location = (p[0], -p[2], p[1]); cam.rotation_euler = (math.radians(90 + pit), 0, math.radians(yaw)); r.filepath = f'{CO}/p_{M.id}_{n}.jpg'; bpy.ops.render.render(write_still=True); print('사진', r.filepath)
