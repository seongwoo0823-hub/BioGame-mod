# 언리얼 GPU 라이트매스로 맵 빛을 굽고 라이트맵이 든 GLB 로 내보냄 (README.md). 환경 변수: BAKE_IDS, BAKE_Q(GI 표본 수)
import os, json, time, traceback, unreal as u
WORK = os.environ.get('STRIKE_WORK', 'C:/Unreal/StrikeBake').replace('\\', '/') + '/out/maps'; IDS = os.environ['BAKE_IDS'].split(','); GI = int(os.environ.get('BAKE_Q', '256'))
log = lambda *a: u.log('[BAKE] ' + ' '.join(str(x) for x in a)); eal, mel = u.EditorAssetLibrary, u.MaterialEditingLibrary
les, act, sms = (u.get_editor_subsystem(c) for c in (u.LevelEditorSubsystem, u.EditorActorSubsystem, u.StaticMeshEditorSubsystem))
world = lambda: u.get_editor_subsystem(u.UnrealEditorSubsystem).get_editor_world(); tools = u.AssetToolsHelpers.get_asset_tools()
pos = lambda x, y, z: u.Vector(x * 100, z * 100, y * 100)
def task(f, d):
    t = u.AssetImportTask(); t.filename, t.destination_path, t.automated, t.save, t.replace_existing = f, d, True, True, True; tools.import_asset_tasks([t])
    return [eal.load_asset(p) for p in eal.list_assets(d, True)]
def cutmat(id):
    """그림판의 알파로 구멍을 낸 재질 (잎·풀·철망의 그림자가 모양대로 지게)"""
    t = [a for a in task(f'{WORK}/{id}_atlas.png', f'/Game/{id}/atlas') if isinstance(a, u.Texture2D)][0]; m = tools.create_asset('M_cut', f'/Game/{id}', u.Material, u.MaterialFactoryNew()); m.set_editor_property('two_sided', True); m.set_editor_property('blend_mode', u.BlendMode.BLEND_MASKED)
    v = mel.create_material_expression(m, u.MaterialExpressionVertexColor, -300, 0); x = mel.create_material_expression(m, u.MaterialExpressionTextureSample, -300, 300); x.set_editor_property('texture', t); mel.connect_material_property(v, '', u.MaterialProperty.MP_BASE_COLOR); mel.connect_material_property(x, 'A', u.MaterialProperty.MP_OPACITY_MASK)
    mel.recompile_material(m); eal.save_loaded_asset(m); return m
def vmat(name, kind):
    p = f'/Game/Bake/{name}'
    if eal.does_asset_exist(p): return eal.load_asset(p)
    m = tools.create_asset(name, '/Game/Bake', u.Material, u.MaterialFactoryNew()); m.set_editor_property('two_sided', True); v = mel.create_material_expression(m, u.MaterialExpressionVertexColor, -300, 0)
    if kind == 'emit': m.set_editor_property('shading_model', u.MaterialShadingModel.MSM_UNLIT)
    mel.connect_material_property(v, '', u.MaterialProperty.MP_EMISSIVE_COLOR if kind == 'emit' else u.MaterialProperty.MP_BASE_COLOR)
    if kind != 'emit': r = mel.create_material_expression(m, u.MaterialExpressionConstant, -300, 200); r.set_editor_property('r', 1.0); mel.connect_material_property(r, '', u.MaterialProperty.MP_ROUGHNESS); s = mel.create_material_expression(m, u.MaterialExpressionConstant, -300, 300); s.set_editor_property('r', 0.0); mel.connect_material_property(s, '', u.MaterialProperty.MP_SPECULAR)
    mel.recompile_material(m); eal.save_loaded_asset(m); return m
def mesh(id, part, mat):
    f = f'{WORK}/{id}_{part}.glb'
    if not os.path.exists(f): return None
    d = f'/Game/{id}/{part}'; eal.delete_directory(d) if eal.does_directory_exist(d) else None
    m = [a for a in task(f, d) if isinstance(a, u.StaticMesh)][0]; n = m.get_editor_property('nanite_settings'); n.enabled = False; sms.set_nanite_settings(m, n, False)
    b = sms.get_lod_build_settings(m, 0); b.generate_lightmap_u_vs = b.recompute_normals = b.recompute_tangents = b.remove_degenerates = False; b.use_full_precision_u_vs = True; sms.set_lod_build_settings(m, 0, b)
    m.set_editor_property('light_map_coordinate_index', 1); m.set_material(0, mat); eal.save_loaded_asset(m); log(id, part, m.get_bounding_box(), 'uv', sms.get_num_uv_channels(m, 0), '면', m.get_num_triangles(0)); return m
def place(m, res, shadow=True):
    a = act.spawn_actor_from_object(m, u.Vector()); c = a.static_mesh_component; c.set_mobility(u.ComponentMobility.STATIC); c.set_editor_property('cast_shadow', shadow)
    c.set_editor_property('override_light_map_res', True); c.set_editor_property('overridden_light_map_res', res); return a
def run(id):
    J = json.load(open(f'{WORK}/{id}_bake.json')); path = f'/Game/{id}/L_{id}'
    les.new_level('/Game/Bake/Empty') if not eal.does_asset_exist('/Game/Bake/Empty') else les.load_level('/Game/Bake/Empty')
    if eal.does_directory_exist(f'/Game/{id}'): eal.delete_directory(f'/Game/{id}')
    vm = vmat('M_V', 'v'); ms = {p: mesh(id, p, cutmat(id) if p == 'cut' else vm) for p in ('solid', 'cut', 'over', 'probe') if os.path.exists(f'{WORK}/{id}_{p}.glb')}
    les.new_level(path); acts = {p: place(m, J['probes']['res'] if p == 'probe' else J['res'], p in ('solid', 'cut')) for p, m in ms.items() if m}
    for a in act.get_all_level_actors(): log('자리', a.get_name(), a.get_class().get_name())
    def lamps(k):
      for x, y, z, w, d, cd, r, g, b, gen in J['lamps']:
        if gen != k: continue
        ro = u.Rotator(roll=0, pitch=-90, yaw=0); a = act.spawn_actor_from_class(u.RectLight, pos(x, y - .03, z), ro); a.set_actor_rotation(ro, False); c = a.light_component; c.set_mobility(u.ComponentMobility.STATIC); c.set_editor_property('intensity_units', u.LightUnits.CANDELAS)
        for p_, v_ in dict(intensity=cd, source_width=max(4, w * 100), source_height=max(4, d * 100), attenuation_radius=1400, barn_door_angle=88).items(): c.set_editor_property(p_, v_)
        c.set_light_color(u.LinearColor(r, g, b))
    lamps(0); hdr = f'{WORK}/{id}_sky.hdr'; cube = [a for a in task(hdr, f'/Game/{id}/sky') if isinstance(a, u.TextureCube)]; log('하늘', cube)
    a = act.spawn_actor_from_class(u.SkyLight, u.Vector(0, 0, 500)); c = a.get_component_by_class(u.SkyLightComponent); c.set_mobility(u.ComponentMobility.STATIC)
    for k, v in dict(source_type=u.SkyLightSourceType.SLS_SPECIFIED_CUBEMAP, cubemap=cube[0], intensity=1.0, lower_hemisphere_is_black=False, source_cubemap_angle=0, cubemap_resolution=256).items():
        try: c.set_editor_property(k, v)
        except Exception as e: log('하늘 설정', k, e)
    sx, sy, sz = J['dir']; si = J['sun'] * 3.14159; cc = J['sunCol'].lstrip('#'); cc = [(int(cc[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)]
    if si > 0:
        r = u.MathLibrary.make_rot_from_x(u.Vector(-sx, -sz, -sy)); a = act.spawn_actor_from_class(u.DirectionalLight, u.Vector(0, 0, 3000), r); a.set_actor_rotation(r, False); c = a.light_component; c.set_mobility(u.ComponentMobility.STATIC); c.set_editor_property('intensity', si); c.set_editor_property('light_source_angle', J['soft']); c.set_light_color(u.LinearColor(*cc))
    les.save_current_level(); yield 3
    w = world(); sub = [o for o in u.ObjectIterator(u.GPULightmassSubsystem) if o.get_outer() == w][0]; s = sub.get_settings()
    for k, v in dict(gi_samples=GI, compress_lightmaps=False, use_irradiance_caching=True, irradiance_cache_quality=128, irradiance_cache_spacing=32, use_irradiance_cache_backface_detection=True, denoising_options=u.GPULightmassDenoisingOptions.ON_COMPLETION, show_progress_bars=False, tile_passes_in_full_speed_mode=16, lightmap_tile_pool_size=55, volumetric_lightmap_quality_multiplier=1, volumetric_lightmap_detail_cell_size=2000).items():
        try: s.set_editor_property(k, v)
        except Exception as e: log('설정', k, e)
    sub.set_realtime(False)
    for lit in (0, 1) if any(l[9] for l in J['lamps']) else (0,):
      if lit: lamps(1); act.destroy_actor(acts.pop('probe')) if 'probe' in acts else None; yield 2
      t = time.time(); sub.launch(); yield 2; last = -1
      while sub.is_running():
        p = sub.get_percentage()
        if p // 10 != last: last = p // 10; log(id, p, '%', round(time.time() - t), '초')
        if time.time() - t > 1500: sub.stop(); raise RuntimeError('너무 오래 걸림')
        yield 1
      log(id, '굽기 끝', round(time.time() - t), '초'); yield 3; les.save_current_level()
      o = u.GLTFExportOptions(); o.reset_to_default(); o.export_uniform_scale = .01; o.export_lightmaps = True; o.export_lights = o.export_cameras = False; o.texture_image_format = u.GLTFTextureImageFormat.PNG; o.bake_material_inputs = u.GLTFMaterialBakeMode.DISABLED; o.export_vertex_colors = False
      for p, a in acts.items(): msg = u.GLTFExporter.export_to_gltf(world(), f"{WORK}/{id}_lm{'2' if lit else ''}_{p}.glb", o, {a}); log(id, '내보냄', p, str(msg)[:300])
def main():
    yield 4
    for i in IDS:
        try: yield from run(i); log('끝', i)
        except Exception: u.log_error('[BAKE] 실패 ' + i + ' ' + traceback.format_exc())
G, wake = main(), 0
def tick(dt):
    global wake
    if time.time() < wake: return
    try: wake = time.time() + next(G)
    except StopIteration: u.unregister_slate_post_tick_callback(H); log('모두 끝'); u.SystemLibrary.quit_editor()
H = u.register_slate_post_tick_callback(tick)
