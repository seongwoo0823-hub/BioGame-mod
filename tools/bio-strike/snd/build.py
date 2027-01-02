"""묶음 만들기: python build.py → games/bio-strike/snd/*.mp3 + snd.json, 크기표(snd/levels.txt 는 작업 폴더).
   묶음 앞 .05초에 표식(가장 큰 한 점)을 넣어, 기기마다 다른 mp3 앞 빈칸을 게임이 스스로 맞춘다."""
import sys, os, json, time, hashlib; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; import core, mon, world
here = os.path.dirname(os.path.abspath(__file__)); DST = here + '/../../../games/bio-strike/snd/'; WORK = os.environ.get('SND_OUT', 'C:/Unreal/StrikeBake/out/snd'); MARK, PAD, MG = .05, .07, .1
RATE = {'core': 64000, 'env': 48000, 'music': 48000, 'boss': 56000}; rate = lambda b: RATE.get(b, 48000 if b.startswith('amb_') else 56000)
def mp3(x, path, br):
    s = aud.Sound.buffer(np.clip(x, -1, 1).astype(np.float32).reshape(-1, 1), SR); s.write(path, aud.RATE_44100, aud.CHANNELS_MONO, aud.FORMAT_S16, aud.CONTAINER_MP3, aud.CODEC_MP3, br)
def main():
    core.run(); mon.run(); world.run(); banks = {}
    for n, o in core.OUT.items(): banks.setdefault(o['bank'], []).append(n)
    man = dict(v='', mark=MARK, banks={}, s={}); tab = []; h = hashlib.md5(); tot = 0
    for f in os.listdir(DST):
        if f.endswith('.mp3'): os.remove(DST + f)
    for b, ns in banks.items():
        t = int(.25 * SR); parts = [np.zeros(t)]; parts[0][int(MARK * SR)] = .98; parts[0][int(MARK * SR) + 1] = .5
        for n in ns:
            o = core.OUT[n]; v = []; moms = [lufs(x)[0 if o['loop'] else 1] for x in o['v']]; ref = max(moms)
            for x, m in zip(o['v'], moms):
                if o['loop']: k = int(MG * SR); y = np.r_[x[-k:], x, x[:k]]; v.append([round(t / SR + MG, 4), round(len(x) / SR, 5)])
                else: y = x; v.append([round(t / SR, 4), round(len(x) / SR, 4)])
                y = np.r_[y, np.zeros(int(PAD * SR))]; parts.append(y); t += len(y)
            g = [round(float(amp(o['lv'] - m)), 3) for m in moms]; e = dict(b=b, v=[a + [q] for a, q in zip(v, g)])
            if o['loop']: e['l'] = 1
            if o['ref']: e['ref'] = o['ref']
            man['s'][n] = e; q = stat(o['v'][0]); tab.append(f"{n:22s}{b:10s}{len(v):2d} {sum(a[1] for a in v):6.2f}s 목표{o['lv']:6.1f} 원래{moms[0]:6.1f} 배{g[0]:6.2f} 밝기{q['cent']:6.0f}Hz")
        x = np.concatenate(parts + [np.zeros(int(.1 * SR))]); mp3(x, DST + b + '.mp3', rate(b)); d = open(DST + b + '.mp3', 'rb').read(); h.update(d); tot += len(d); man['banks'][b] = dict(f=b + '.mp3'); tab.append(f'== {b} {len(x) / SR:.1f}s {len(d) / 1024:.0f}KB'); np.save(f'{WORK}/{b}.npy', x.astype(np.float32))
    man['v'] = h.hexdigest()[:8]; open(DST + 'snd.json', 'w', encoding='utf8', newline='\n').write(json.dumps(man, separators=(',', ':'))); tab.append(f'합 {tot / 1048576:.2f}MB, 이름 {len(man["s"])}개'); open(WORK + '/levels.txt', 'w', encoding='utf8').write('\n'.join(tab)); print('\n'.join(l for l in tab if l[0] in '=합'))
main()
