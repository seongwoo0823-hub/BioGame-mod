"""navdump.js 결과에서 집과 끊긴 빈터(설 수 있는데 못 가는 곳)를 덩어리로.  python pockets.py ruin [가장 작은 칸수]"""
import sys, json
J = json.load(open(f'C:/Unreal/HanseoBake/shots/C/nav_{sys.argv[1]}.json')); N, S, lv, f = J['N'], J['S'], J['lv'], J['f']; lo = int(sys.argv[2]) if len(sys.argv) > 2 else 4; seen = set(); out = []
def inn(i): c = i // 3; return abs(c % N - S + .5) < S - 3 and abs(c // N - S + .5) < S - 3
for i in range(len(lv)):
    if i in seen or lv[i] < -50 or f[i] < 60000 or not inn(i): continue
    q = [i]; seen.add(i)
    for k in q:
        c = k // 3
        for d in (1, -1, N, -N):
            j = (c + d) * 3
            for m in range(j, j + 3):
                if 0 <= m < len(lv) and m not in seen and lv[m] > -50 and f[m] > 60000 and inn(m) and abs(lv[m] - lv[k]) < .5: seen.add(m); q.append(m)
    if len(q) >= lo: X = [k // 3 % N - S for k in q]; Z = [k // 3 // N - S for k in q]; out.append((len(q), round(min(lv[k] for k in q), 1), (min(X), max(X) + 1), (min(Z), max(Z) + 1)))
print(sys.argv[1], len(out), '곳'); [print('  칸 %d 높이 %s x%s z%s' % o) for o in sorted(out, reverse=True)[:16]]
