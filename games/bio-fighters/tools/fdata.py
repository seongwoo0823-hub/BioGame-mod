import sys, os, json
src, out = sys.argv[1], sys.argv[2]
atlas = json.load(open(out + '/bio-fighters/img/atlas.json'))
labels = {}
for c in ['cv', 'nk']:
    p = f'{src}/{c}/data/'; d = json.load(open(p + os.listdir(p)[0]))
    subs = [{'id': 'idle', 'ko': '기본 대기', 'lv': 'loop', 'fr': [0, 1, 2, 3], 'loop': 1}]
    for k, s in enumerate(d['sheets']):
        base = 4 + k * 12
        for m in s['sub_moves']:
            subs.append({'id': m['name'], 'ko': m['label_ko'], 'lv': m['hit_level'],
                         'fr': [base + f - 1 for f in m['frames']], 'loop': 1 if s.get('loop') else 0,
                         'sheet': s['title_ko']})
    labels[c] = {'name': d['name_ko'], 'subs': subs}
with open(out + '/bio-fighters/data.js', 'w') as f:
    f.write('// 자동 생성: 캐릭터 아틀라스 좌표와 동작 이름 (tools/fdata.py)\n')
    f.write('window.BF_ATLAS=' + json.dumps(atlas, separators=(',', ':'), ensure_ascii=False) + ';\n')
    f.write('window.BF_SUBS=' + json.dumps(labels, separators=(',', ':'), ensure_ascii=False) + ';\n')
