# 하늘 여섯 장(SkyAtmosphere + VolumetricCloud)과 타일 재질 열 장을 언리얼에서 만들어 out/*.png 로 내보냄 (README.md 참고)
import os, time, traceback, unreal as u
ME = globals().get('ME') or os.path.abspath(__file__)
HERE, WORK = os.path.dirname(ME), os.environ.get('KART_WORK', 'C:/Unreal/KartBake').replace('\\', '/')
ROOT, OUT, FACE = '/Game/Bake', WORK + '/out', 1536
log = lambda *a: u.log('[KART] ' + ' '.join(str(x) for x in a))
eal, mel, ren = u.EditorAssetLibrary, u.MaterialEditingLibrary, u.RenderingLibrary
les, act = u.get_editor_subsystem(u.LevelEditorSubsystem), u.get_editor_subsystem(u.EditorActorSubsystem)
world = lambda: u.get_editor_subsystem(u.UnrealEditorSubsystem).get_editor_world()
tools = u.AssetToolsHelpers.get_asset_tools()
src = lambda *n: '\n'.join(open(f'{HERE}/{x}.hlsl', encoding='utf-8').read() for x in n)
ascii_ = lambda s: '\n'.join(l.split('//')[0] for l in s.split('\n'))   # 주석(한글)은 셰이더에 넣지 않음

# 재질: 이름 → (노멀 세기, 색 배율)
MATS = dict(asphalt=(1.3, (1, 1, 1)), concrete=(1.2, (1, 1, 1)), grass=(1.0, (1, 1, 1)), dirt=(1.2, (1, 1, 1)), rock=(1.0, (1, 1, 1)), sand=(1.1, (1, 1, 1)), snow=(1.2, (1, 1, 1)), ice=(1.3, (1, 1, 1)), brick=(1.0, (1, 1, 1)), wood=(1.2, (1, 1, 1)))
DAY = (80, 60, 95)   # 웹 (80,95,60) → 언리얼 (x, z, y)
# 하늘: 해 방향, 빛, 구름 모양, 색 맞춤
SKY = {
    'day':   dict(sun=DAY, lux=10, lc=(1, .98, .95), lo=1.3, hi=3.5, cov=.50, freq=.26, seed=(13.1, 47.7), dens=.05, ero=.75, clear=.3, ms=.75, expo=1.25, sat=1.5, gain=(.92, 1.03, 1.12), hzc=(.72, .92, 1.12), glow=(1, .9, .7), hz=(0, 11)),
    'dusk':  dict(sun=(80, 60, 9), lux=10, lc=(1, .93, .86), lo=1.5, hi=3.7, cov=.50, freq=.24, seed=(21.3, 112.9), dens=.04, ero=.75, ms=.75, expo=2.8, sat=1.3, gain=(1.06, .91, 1.24), warm=(1.5, .55, .42), hzc=(1.05, .84, .86), glow=(1, .55, .25), hz=(0, 9)),
    'night': dict(sun=(80, 60, 75), lux=.35, lc=(.60, .78, 1), lo=1.4, hi=3.3, cov=.53, freq=.25, seed=(33.3, 91.2), dens=.04, ero=.75, clear=.3, ms=.65, expo=4.6, sat=1.4, con=.2, glow=(.16, .22, .34), hzc=(.34, .50, .86), stars=1, hz=(0, 11)),
    'snow':  dict(sun=DAY, lux=10, lc=(1, .98, .96), lo=1.6, hi=2.8, cov=.46, freq=.30, seed=(145.7, 223.2), nr=4.5, dens=.016, ero=.95, clear=.2, ms=.85, expo=1.35, sat=1.15, gain=(.95, 1.02, 1.08), hzc=(.86, .97, 1.1), glow=(.9, .9, .85), mie=3, hz=(0, 17)),
    'storm': dict(sun=DAY, lux=7, lc=(.92, .96, 1), lo=1.0, hi=3.4, cov=.3, freq=.2, seed=(5.7, 63.2), dens=.012, ero=.5, ms=.7, expo=1.0, sat=.55, con=.5, gam=1.05, sh=3, hzc=(.8, .84, .88), glow=(0, 0, 0), storm=1, mie=3, hz=(0, 14)),
}

def rt(name, w, h, fmt):
    p = f'{ROOT}/{name}'
    if eal.does_asset_exist(p): return eal.load_asset(p)
    t = tools.create_asset(name, ROOT, u.TextureRenderTarget2D, u.TextureRenderTargetFactoryNew())
    for k, v in dict(render_target_format=fmt, size_x=w, size_y=h, clear_color=u.LinearColor(0, 0, 0, 1), address_x=u.TextureAddress.TA_CLAMP, address_y=u.TextureAddress.TA_CLAMP, auto_generate_mips=False).items(): t.set_editor_property(k, v)
    eal.save_loaded_asset(t); return t

def mat(name):
    p = f'{ROOT}/{name}'
    if eal.does_asset_exist(p): m = eal.load_asset(p); mel.delete_all_material_expressions(m); return m
    return tools.create_asset(name, ROOT, u.Material, u.MaterialFactoryNew())

def cin(n):
    c = u.CustomInput(); c.set_editor_property('input_name', n); return c

def custom(m, code, ret, inputs=(), typ=u.CustomMaterialOutputType.CMOT_FLOAT3):
    c = mel.create_material_expression(m, u.MaterialExpressionCustom, -300, 0)
    c.set_editor_property('inputs', [cin(n) for n, _, _ in inputs] or [])
    c.set_editor_property('output_type', typ); c.set_editor_property('code', 'struct K {\n' + ascii_(code) + '\n}; K k; ' + ret)
    for n, e, o in inputs: assert mel.connect_material_expressions(e, o, c, n), n
    return c

def flat(name, code, ret, texs=()):
    """화면에 바로 그리는 무광 재질"""
    m = mat(name); m.set_editor_property('shading_model', u.MaterialShadingModel.MSM_UNLIT); m.set_editor_property('blend_mode', u.BlendMode.BLEND_ADDITIVE)   # 더하기로 그려야 알파가 1로 남음
    ins = [('UV', mel.create_material_expression(m, u.MaterialExpressionTextureCoordinate, -600, 0), '')]
    for n, t in texs:
        e = mel.create_material_expression(m, u.MaterialExpressionTextureObject, -600, 200); e.set_editor_property('texture', t); e.set_editor_property('sampler_type', u.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR); ins.append((n, e, ''))
    c = custom(m, code, ret, ins); mel.connect_material_property(c, '', u.MaterialProperty.MP_EMISSIVE_COLOR)
    mel.recompile_material(m); eal.save_loaded_asset(m, False); return m

def draw(m, name, w, h):
    t = rt(f'RT_{w}x{h}', w, h, u.TextureRenderTargetFormat.RTF_RGBA8)
    ren.clear_render_target2d(world(), t, u.LinearColor(0, 0, 0, 1)); ren.draw_material_to_render_target(world(), t, m); ren.export_render_target(world(), t, OUT, name + '.png')
    if os.path.exists(f'{OUT}/{name}'): os.replace(f'{OUT}/{name}', f'{OUT}/{name}.png')
    log('그림', name, os.path.getsize(f'{OUT}/{name}.png'))

def job_mat(n):
    amp, g = MATS[n]; code = src('noise', 'mats').replace('MAT(', n + '(')
    for k, s in ((0, 'c'), (1, 'n')):
        draw(flat(f'M_{n}_{s}', code, f'return k.tile(UV, 512, {amp}, {k}, float3{g}).rgb;'), f'{n}_{s}', 512, 512); yield .1

def job_extra(n):
    code = src('noise', 'mats').replace('MAT(', 'sand('); r = 'float v = k.shade(UV); return float3(v, v, v);' if n == 'shade' else 'return k.studio(UV);'
    draw(flat(f'M_{n}', code, r), n, *((256, 256) if n == 'shade' else (512, 256))); yield .1

def defs(s, **extra):
    d = dict(LO=s['lo'], HI=s['hi'], COV=s['cov'], FREQ=s['freq'], SEED='float2(%g,%g)' % s['seed'], DENS=s['dens'], ERO=s['ero'], STORM=s.get('storm', 0), WID=s.get('wid', .20), CLEAR=s.get('clear', .0), CLR=s.get('clr', 1.5), NEAR=s.get('near', .22), NR2=s.get('nr', 2.2) ** 2, WARM='float3(%g,%g,%g)' % s.get('warm', (0, 0, 0)), GAM=s.get('gam', .85), GAIN='float3(%g,%g,%g)' % s.get('gain', (1, 1, 1)), SUNP='float2(%g,%g)' % tuple(v / max(s['sun'][2], 20) * s['lo'] * 1.3 for v in s['sun'][:2]), FACE=FACE, EXPO=s['expo'], SAT=s['sat'],
             HUE=s.get('hue', .45), CON=s.get('con', .12), HZ0=s.get('hz', (.5, 7))[0], HZ1=s.get('hz', (.5, 7))[1], HZW=s.get('hzw', 1.2), HZC='float3(%g,%g,%g)' % s.get('hzc', (1, 1, 1)), STARS=s.get('stars', 0), STARI=s.get('stari', .8), SUN='float3(%g,%g,%g)' % s['sun'], GLOW='float3(%g,%g,%g)' % s['glow']); d.update(extra)
    return '\n'.join(f'#define {k} {v}' for k, v in d.items()) + '\n'

def cloud(n, s):
    m = mat(f'M_cloud_{n}')
    for k, v in dict(blend_mode=u.BlendMode.BLEND_ADDITIVE, material_domain=u.MaterialDomain.MD_VOLUME, used_with_volumetric_cloud=True).items(): m.set_editor_property(k, v)
    c = custom(m, defs(s) + src('noise', 'cloud'), 'return k.density(Parameters.WorldPosition_CamRelative / 100000.0);', [], u.CustomMaterialOutputType.CMOT_FLOAT1)
    al = mel.create_material_expression(m, u.MaterialExpressionConstant3Vector, -300, 300); al.set_editor_property('constant', u.LinearColor(1, 1, 1))
    mel.connect_material_property(al, '', u.MaterialProperty.MP_BASE_COLOR); mel.connect_material_property(c, '', u.MaterialProperty.MP_SUBSURFACE_COLOR)
    o = mel.create_material_expression(m, u.MaterialExpressionVolumetricAdvancedMaterialOutput, 100, 300)
    for k, v in dict(const_phase_g=.55, const_phase_g2=-.25, const_phase_blend=.45, multi_scattering_approximation_octave_count=2, const_multi_scattering_contribution=s['ms'], const_multi_scattering_occlusion=.32, const_multi_scattering_eccentricity=.4, gray_scale_material=True, ray_march_volume_shadow=True, ground_contribution=False).items(): o.set_editor_property(k, v)
    mel.recompile_material(m); eal.save_loaded_asset(m, False); return m

def cvar(**k):
    for a, v in k.items(): u.SystemLibrary.execute_console_command(world(), a.replace('__', '.') + f' {v}')

def job_sky(n):
    s = SKY[n]; les.new_level(f'{ROOT}/L_{n}') if not eal.does_asset_exist(f'{ROOT}/L_{n}') else les.load_level(f'{ROOT}/L_{n}')
    for a in act.get_all_level_actors(): act.destroy_actor(a) if isinstance(a, (u.DirectionalLight, u.SkyAtmosphere, u.VolumetricCloud, u.SceneCapture2D)) else None
    cvar(r__VolumetricCloud__ViewRaySampleMaxCount=1600, r__VolumetricCloud__Shadow__ViewRaySampleMaxCount=110, r__VolumetricCloud__HighQualityAerialPerspective=1, r__VolumetricCloud__DistanceToSampleMaxCount=18, r__SkyAtmosphere__FastSkyLUT=0, r__SkyAtmosphere__AerialPerspectiveLUT__FastApplyOnOpaque=0, r__SkyAtmosphere__SampleCountMax=128, r__VolumetricRenderTarget=0)
    rot = u.MathLibrary.make_rot_from_x(u.Vector(*[-v for v in s['sun']])); a = act.spawn_actor_from_class(u.DirectionalLight, u.Vector(0, 0, 500), rot); a.set_actor_rotation(rot, False); c = a.light_component; c.set_mobility(u.ComponentMobility.MOVABLE)
    for k, v in dict(intensity=s['lux'], atmosphere_sun_light=True, atmosphere_sun_light_index=0, cast_shadows=False, light_source_angle=s.get('disc', .9)).items(): c.set_editor_property(k, v)
    c.set_light_color(u.LinearColor(*s['lc']))
    a = act.spawn_actor_from_class(u.SkyAtmosphere, u.Vector()); c = a.get_component_by_class(u.SkyAtmosphereComponent)
    c.set_editor_property('mie_scattering_scale', .003996 * s.get('mie', 1)); c.set_editor_property('multi_scattering_factor', 1.0)
    a = act.spawn_actor_from_class(u.VolumetricCloud, u.Vector()); c = a.get_component_by_class(u.VolumetricCloudComponent)
    for k, v in dict(layer_bottom_altitude=s['lo'], layer_height=s['hi'] - s['lo'], tracing_start_max_distance=200, tracing_max_distance=s.get('far', 70), material=cloud(n, s), view_sample_count_scale=1, shadow_view_sample_count_scale=1, shadow_tracing_distance=s.get('sh', 2), stop_tracing_transmittance_threshold=.003, sky_light_cloud_bottom_occlusion=.35).items(): c.set_editor_property(k, v)
    les.save_current_level(); yield 4
    fs = [rt(f'RT_face{i}', FACE, FACE, u.TextureRenderTargetFormat.RTF_RGBA16F) for i in range(6)]
    cap = act.spawn_actor_from_class(u.SceneCapture2D, u.Vector(0, 0, 200)); k = cap.capture_component2d
    for a_, v in dict(fov_angle=90, capture_source=u.SceneCaptureSource.SCS_SCENE_COLOR_HDR, capture_every_frame=False, capture_on_movement=False, always_persist_rendering_state=True).items(): k.set_editor_property(a_, v)
    for r in (0, 1):   # 첫 바퀴는 셰이더와 표를 데우는 용도
        for i, (pitch, yaw) in enumerate(((0, 0), (0, 180), (0, 90), (0, -90), (90, 0), (-90, 0))):
            if i == 5: continue    # 땅 쪽은 안개색으로 채우므로 찍지 않음
            cap.set_actor_rotation(u.Rotator(roll=0, pitch=pitch, yaw=yaw), False); k.set_editor_property('texture_target', fs[i]); k.capture_scene(); yield .6
        yield 1 if r else 6
    draw_sky(n); yield .1

def draw_sky(n):
    fs = [rt(f'RT_face{i}', FACE, FACE, u.TextureRenderTargetFormat.RTF_RGBA16F) for i in range(6)]
    tp, ta = ', '.join(f'Texture2D F{i}, SamplerState F{i}Sampler' for i in range(6)), ', '.join(f'F{i}, F{i}Sampler' for i in range(6))
    draw(flat(f'M_sky_{n}', f'#define TP {tp}\n#define TA {ta}\n' + defs(SKY[n]) + src('noise', 'sky').split('float4 space(')[0], 'return k.sky(TA, UV).rgb;', [(f'F{i}', t) for i, t in enumerate(fs)]), f'sky_{n}', 2048, 1024)

def job_space():
    code = src('noise', 'cloud').split('float density(')[0] + '\n' + src('sky').split('float3 sm(')[0] + src('sky')[src('sky').index('float lum('):src('sky').index('// 지평선')] + src('sky')[src('sky').index('float3 stars('):src('sky').index('float4 sky(')] + src('sky')[src('sky').index('float4 space('):]
    draw(flat('M_sky_space', '#define EXPO 1.5\n#define SAT 1.1\n#define HUE .5\n#define CON .1\n#define GAM 1\n#define GAIN 1\n' + code, 'return k.space(UV).rgb;'), 'sky_space', 2048, 1024); yield .1

def expand(js):
    for j in js:
        if j == 'mats': yield from MATS
        elif j == 'sky': yield from ['sky_' + k for k in SKY] + ['sky_space']
        elif j == 'extra': yield from ('shade', 'studio')
        elif j: yield j

def main():
    stay = os.environ.get('KART_STAY') == '1'; js = list(expand(os.environ.get('KART_JOBS', 'mats,sky').split(',')))
    if not eal.does_asset_exist(f'{ROOT}/L_day'): les.new_level(f'{ROOT}/L_day')
    yield 2
    while True:
        for j in js:
            t = time.time()
            try:
                if stay: exec(compile(open(ME, encoding='utf-8').read().split('def main(')[0], ME, 'exec'), globals())   # 고친 내용 다시 읽기
                yield from (job_mat(j) if j in MATS else job_extra(j) if j in ('shade', 'studio') else job_space() if j == 'sky_space' else job_sky(j[4:])); log('끝', j, round(time.time() - t, 1), '초')
            except Exception: u.log_error('[KART] 실패 ' + j + ' ' + traceback.format_exc())
        if not stay: break
        f = WORK + '/cmd.txt'; open(WORK + '/idle.txt', 'w').write(str(time.time()))
        while not os.path.exists(f): yield .5
        cmd = open(f).read().strip(); os.remove(f); os.path.exists(WORK + '/idle.txt') and os.remove(WORK + '/idle.txt')
        if cmd == 'quit': break
        js = list(expand(cmd.split(',')))

G, wake = main(), 0
def tick(dt):
    global wake
    if time.time() < wake: return
    try: wake = time.time() + next(G)
    except StopIteration: u.unregister_slate_post_tick_callback(H); log('모두 끝'); u.SystemLibrary.quit_editor()
    except Exception: u.log_error('[KART] 실패 ' + traceback.format_exc()); u.unregister_slate_post_tick_callback(H); u.SystemLibrary.quit_editor()
H = u.register_slate_post_tick_callback(tick)
