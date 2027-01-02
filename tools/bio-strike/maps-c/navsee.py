"""navdump.js 가 남긴 진짜 길찾기 격자를 글자 그림으로.   python navsee.py ruin 23,4,3.9 [반지름]
칸: 집까지 거리(끝 두 자리), ## 설 수 없음, xx 설 수는 있는데 집과 끊김"""
import sys, json
J = json.load(open(f'C:/Unreal/HanseoBake/shots/C/nav_{sys.argv[1]}.json')); N, S, lv, f = J['N'], J['S'], J['lv'], J['f']
for a in sys.argv[2:]:
    x, z, y = map(float, a.split(',')); cx, cz = int(x + S), int(z + S); print(f'-- {a}  집 {J["home"]}'); R = 6
    print('      ' + ''.join(f'{i - S:>9}' for i in range(cx - R, cx + R + 1)))
    for iz in range(cz - R, cz + R + 1):
        r = ''
        for ix in range(cx - R, cx + R + 1):
            c = '       ##'
            if 0 <= ix < N and 0 <= iz < N:
                i = (iz * N + ix) * 3; k = [j for j in range(i, i + 3) if lv[j] > -50]
                if k: j = min(k, key=lambda j: abs(lv[j] - y)); c = f'{lv[j]:5.1f}/{"xxx" if f[j] > 60000 else f[j]:>3}'
            r += c
        print(f'{iz - S:>5} ' + r)
