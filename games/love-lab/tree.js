// 러브 랩 — 선택 계통도: 지나온 갈림길을 가계도처럼 위에서 아래로 그리고, 아무 갈림길에서나 다시 시작
export const nodeText = q => { q = q || ''; return q.length > 74 ? '…' + q.slice(-72) : q; };
const W = 1180, CX = W / 2;
export function openTree({ box, path, tried, keyOf, fatal = -1, info, img, chars, fmt, restart, close }) {
  let y = 26; const N = [], L = [];
  const line = (x0, y0, x1, y1, c, w, d) => { const m = (y0 + y1) / 2; L.push(`<path d="M${x0} ${y0} V${m} H${x1} V${y1}" fill="none" stroke="${c}" stroke-width="${w}" ${d ? 'stroke-dasharray="5 7"' : ''} stroke-linejoin="round" stroke-linecap="round"/>`); };
  let from = null;   // 앞 갈림길에서 고른 선택지의 아래쪽 점
  path.forEach((n, i) => {
    const dead = i === fatal, hub = n.kind === 'hub', memo = tried[keyOf(n)] || {}, k = n.list.length, h = hub ? 70 : 102, ow = Math.min(380, (W - 20) / k - 12), oh = hub ? 44 : 86;
    if (from) line(from[0], from[1], CX, y, from[2], 5);
    N.push(`<div class="tn ${hub ? 'hub' : ''} ${dead ? 'dead' : ''}" style="left:${CX - 430}px;top:${y}px;height:${h}px"><small>${n.when}</small><p>${hub ? '' : n.who ? `<b>${n.who}</b> ` : ''}${fmt(nodeText(n.q))}</p><button type="button" data-i="${i}">${hub ? '이 주로' : '여기서 다시'}</button></div>`);
    const oy = y + h + 38;
    n.list.forEach((o, j) => {
      const x = CX + (j - (k - 1) / 2) * (ow + 12), on = j === n.pick, id = o.i === undefined ? j : j, m = memo[id], C = hub && chars.find(c => c.id === o.id);
      const st = on ? (dead ? (info.kind === 'dead' ? 'die' : 'bad') : 'on') : m === 'dead' ? 'was-die' : m === 'bad' ? 'was-bad' : m ? 'was' : 'new';
      const col = { on: '#ff8fb8', die: '#ff3d55', bad: '#c06ad8', 'was-die': '#8a3a4a', 'was-bad': '#6e4a82', was: '#8a7aa8', new: '#5a4c74' }[st];
      line(CX, y + h, x, oy, col, on ? 5 : 2.5, !on);
      N.push(`<div class="to ${st} ${hub ? 'hub' : ''}" style="left:${x - ow / 2}px;top:${oy}px;width:${ow}px;height:${oh}px;${C ? '--c:' + C.color : ''}"><span>${fmt(o.text)}</span>${st === 'die' || st === 'was-die' ? '<i>사망</i>' : st === 'bad' || st === 'was-bad' ? '<i>나쁜 결말</i>' : st === 'was' ? '<i>가 봤어요</i>' : ''}</div>`);
      if (on) from = [x, oy + oh, col];
    });
    y = oy + oh + 40;
  });
  // 맨 끝: 지금 / 사망 / 엔딩
  if (from) line(from[0], from[1], CX, y, info && info.kind === 'dead' ? '#ff3d55' : from[2], 5);
  N.push(`<div class="te ${info ? info.kind : 'now'}" style="left:${CX - 190}px;top:${y}px">${info && info.img ? `<img src="${img}th/${info.img}.webp" alt="">` : ''}<div><small>${info ? { dead: '사망', bad: '나쁜 결말', end: '결말' }[info.kind] : '지금'}</small><b>${info ? info.title : '이야기가 이어지는 중'}</b></div></div>`);
  const H = y + 130;
  const f = fatal >= 0 ? path[fatal] : null;
  box.innerHTML = `<h3>선택 계통도 <small>${path.length}개의 갈림길</small></h3>${f ? `<div class="fat">${info.kind === 'dead' ? '사망 원인' : '나쁜 결말의 씨앗'} · <b>${f.when}</b> 「${fmt(f.list[f.pick].text)}」</div>` : '<div class="leg"><i class="on"></i>고른 길 <i class="was"></i>가 본 길 <i class="new"></i>안 가 본 길 <i class="die"></i>사망</div>'}<div class="tw"><div class="tc" style="width:${W}px;height:${H}px"><svg width="${W}" height="${H}">${L.join('')}</svg>${N.join('')}</div></div><div class="eb2">${f ? '<button type="button" class="bt y" id="trF">원인이 된 선택부터 다시</button>' : ''}<button type="button" class="bt" id="trX">닫기</button></div>`;
  box.classList.remove('hidden');
  const w = box.querySelector('.tw'), t = box.querySelector(f ? '.tn.dead' : '.te'); w.scrollTop = Math.max(0, t.offsetTop - (f ? 40 : 330));
  box.querySelectorAll('.tn button').forEach(b => b.onclick = () => restart(+b.dataset.i, path));
  if (f) box.querySelector('#trF').onclick = () => restart(fatal, path);
  box.querySelector('#trX').onclick = close;
}
