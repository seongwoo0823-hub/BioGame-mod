# 2단계: 언리얼에서 구역을 불러와 라이트매스로 빛을 굽고, 라이트맵이 든 GLB로 내보냄 (README.md 참고)
# 환경 변수: HANSEO_WORK 작업 폴더, HANSEO_TIMES "day,dusk,night", HANSEO_QUALITY preview|production
import os, traceback, unreal as u
WORK, ZONE, RES = os.environ['HANSEO_WORK'].replace('\\', '/'), 'room23', 2048
TIMES, QUAL = os.environ.get('HANSEO_TIMES', 'day').split(','), os.environ.get('HANSEO_QUALITY', 'preview')
ROOT = '/Game/Hanseo'
# 해 방향은 maps/hanseo/app.js 의 TIMES 와 같음 (x 동, y 위, z 남). 빛 세기는 화면에서 보기 좋게 맞춘 값
LOOK = {
    'day':   dict(sun=(-.52, .78, .56), sc=(1, .84, .62), si=14.0, sky=(205, 222, 250), sk=2.6, lamp=1.6),
    'dusk':  dict(sun=(-.86, .30, .36), sc=(1, .46, .18), si=9.0, sky=(255, 150, 130), sk=.55, lamp=1.5),
    'night': dict(sun=None, sky=(70, 90, 160), sk=.03, lamp=2.6),
}
log = lambda *a: u.log('[HANSEO] ' + ' '.join(str(x) for x in a))
eal, les = u.EditorAssetLibrary, u.get_editor_subsystem(u.LevelEditorSubsystem)
act, sms = u.get_editor_subsystem(u.EditorActorSubsystem), u.get_editor_subsystem(u.StaticMeshEditorSubsystem)
pos = lambda x, y, z: u.Vector(x * 100, z * 100, y * 100)  # 웹 좌표(m) → 언리얼(cm)

def load(name):
    d = f'{ROOT}/{name}'
    if eal.does_directory_exist(d): eal.delete_directory(d)
    t = u.AssetImportTask()
    t.filename, t.destination_path, t.automated, t.save, t.replace_existing = f'{WORK}/in/{name}.glb', d, True, True, True
    u.AssetToolsHelpers.get_asset_tools().import_asset_tasks([t])
    ms = [a for a in (eal.load_asset(p) for p in eal.list_assets(d, True)) if isinstance(a, u.StaticMesh)]
    assert len(ms) == 1, f'{name}: 메시 {len(ms)}개'
    m = ms[0]
    n = m.get_editor_property('nanite_settings'); n.enabled = False; sms.set_nanite_settings(m, n, False)
    b = sms.get_lod_build_settings(m, 0)
    b.generate_lightmap_u_vs, b.recompute_normals, b.recompute_tangents, b.use_full_precision_u_vs = False, False, False, True
    b.remove_degenerates = False
    sms.set_lod_build_settings(m, 0, b)
    m.set_editor_property('light_map_coordinate_index', 1); eal.save_loaded_asset(m)
    bb = m.get_bounding_box(); log(name, '크기', bb.min, bb.max, 'uv', sms.get_num_uv_channels(m, 0))
    return m

def place(mesh, res):
    a = act.spawn_actor_from_object(mesh, u.Vector()); c = a.static_mesh_component
    c.set_mobility(u.ComponentMobility.STATIC)
    c.set_editor_property('override_light_map_res', True); c.set_editor_property('overridden_light_map_res', res)
    return a

def lamp(x, y, z, w, h, cd):
    a = act.spawn_actor_from_class(u.RectLight, pos(x, y, z), u.Rotator(roll=0, pitch=-90, yaw=0)); a.set_actor_rotation(u.Rotator(roll=0, pitch=-90, yaw=0), False); c = a.light_component
    c.set_mobility(u.ComponentMobility.STATIC); c.set_editor_property('intensity_units', u.LightUnits.CANDELAS)
    for k, v in dict(intensity=cd, source_width=h * 100, source_height=w * 100, attenuation_radius=1200, barn_door_angle=88, light_color=u.Color(b=244, g=249, r=255)).items(): c.set_editor_property(k, v)

def bake(t, zone, ctx):
    L, path = LOOK[t], f'{ROOT}/Maps/{ZONE}_{t}'
    if eal.does_asset_exist(path): eal.delete_asset(path)
    les.new_level(path); za = place(zone, RES); place(ctx, 4)
    for i in range(4):
        for z in (-1.6, -4, -6.4): lamp(-30 + 1.5 + i * 2.3, 11.24, z, 1.2, .24, L['lamp'])
    for x in (-32.5, -27.5, -22.5, -17.5): lamp(x, 11.36, -9.425, 1.2, .35, L['lamp'])
    if L['sun']:
        x, y, z = L['sun']; r = u.MathLibrary.make_rot_from_x(u.Vector(-x, -z, -y))
        a = act.spawn_actor_from_class(u.DirectionalLight, u.Vector(0, 0, 3000), r); a.set_actor_rotation(r, False); c = a.light_component; log(t, '햇빛 방향', c.get_forward_vector(), '목표', (-x, -z, -y)); c.set_mobility(u.ComponentMobility.STATIC)
        c.set_editor_property('intensity', L['si']); c.set_light_color(u.LinearColor(*L['sc']))
    v = act.spawn_actor_from_class(u.LightmassImportanceVolume, pos(-25, 9.8, -4.5)); v.set_actor_scale3d(u.Vector(7, 6, 2.5)); log(t, '범위', v.get_actor_bounds(False))
    ws = u.get_editor_subsystem(u.UnrealEditorSubsystem).get_editor_world().get_world_settings(); s = ws.get_editor_property('lightmass_settings')
    hq = QUAL == 'production'; r_, g_, b_ = L['sky']
    for k, v in dict(num_indirect_lighting_bounces=8, num_sky_lighting_bounces=6, indirect_lighting_quality=2 if hq else 1, indirect_lighting_smoothness=.8, static_lighting_level_scale=1, environment_color=u.Color(r=r_, g=g_, b=b_), environment_intensity=L['sk'], use_ambient_occlusion=False, compress_lightmaps=False).items(): s.set_editor_property(k, v)
    ws.set_editor_property('lightmass_settings', s); les.save_current_level()
    ok = les.build_light_maps(u.LightingBuildQuality.QUALITY_PRODUCTION if hq else u.LightingBuildQuality.QUALITY_PREVIEW, False); log(t, '굽기', ok); assert ok
    les.save_current_level()
    o = u.GLTFExportOptions(); o.reset_to_default(); o.export_uniform_scale = .01; o.export_lightmaps = True; o.export_lights = False; o.export_cameras = False; o.texture_image_format = u.GLTFTextureImageFormat.PNG; o.bake_material_inputs = u.GLTFMaterialBakeMode.DISABLED; o.export_vertex_colors = False
    msg = u.GLTFExporter.export_to_gltf(u.get_editor_subsystem(u.UnrealEditorSubsystem).get_editor_world(), f'{WORK}/out/{ZONE}_{t}.glb', o, {za}); log(t, '내보내기', msg)

try:
    Z, C = load(ZONE), load(ZONE + '_context')
    for t in TIMES: bake(t, Z, C)
    log('끝')
except Exception: u.log_error('[HANSEO] 실패 ' + traceback.format_exc())
u.SystemLibrary.quit_editor()
