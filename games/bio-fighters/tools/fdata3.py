# usage: python3 -I fdata3.py <src_root[,src_root2,...]> <atlas.json> <out data.js>
import sys, json
src, atl, out = sys.argv[1], sys.argv[2], sys.argv[3]
atlas = json.load(open(atl))
labels = {}
import os
for key, folder in (('nk', 'nk_cell'), ('cv', 'coronavirus'), ('tc', 'cytotoxic_t_cell'), ('fl', 'influenza'), ('ne', 'neutrophil'), ('hv', 'hiv')):
    root = next(r for r in src.split(',') if os.path.exists(f'{r}/data/{folder}_pure_framedata.json'))
    d = json.load(open(f'{root}/data/{folder}_pure_framedata.json'))
    subs = []
    for k, s in enumerate(d['sheets']):
        base = k * 12
        for m in s['sub_moves']:
            subs.append({'id': m['name'], 'ko': m['label_ko'], 'fr': [base + f - 1 for f in m['frames']], 'loop': 1 if s.get('loop') else 0, 'sheet': s['title_ko']})
    labels[key] = {'name': d['name_ko'], 'subs': subs}
with open(out, 'w') as f:
    f.write('// 자동 생성: 캐릭터 아틀라스 좌표(발바닥 기준)와 동작 이름 (tools/fpack3.py, tools/fdata3.py)\n')
    f.write('window.BF_ATLAS=' + json.dumps(atlas, separators=(',', ':'), ensure_ascii=False) + ';\n')
    f.write('window.BF_SUBS=' + json.dumps(labels, separators=(',', ':'), ensure_ascii=False) + ';\n')
