/* 감염체가 나오는 자리 시험: 게임은 자리에서 가로세로 1.6m 안 아무 데나 내보내므로, 그 안이 모두 길과 이어지고 상자에 걸리지 않는지 봄.
   [x, z, 높이, 지금 비율, "→", 둘레에서 가장 나은 비율, x, z]. 길이 끊긴 곳은 0점, 상자에 살짝 걸리는 곳(밀려 나옴)은 0.9점. walk.js 와 같은 방법으로 부름 */
(async()=>{const W=G.W,n=G.nav,h=W.spawns[0],f=n.field({x:h.x??h[0],y:h.y??h[2]??0,z:h.z??h[1]},0),O=[];
const ok=(x,z,y)=>{const fl=PHYS.floorAt(W,x,z,.2,y+.6);if(Math.abs(fl-y)>.5)return 0;const i=n.node(x,fl,z);if(i<0||f[i]>60000||Math.abs(n.lv[i]-fl)>.5)return 0;return PHYS.blockedAbove(W,{pos:{x,y:fl,z},r:.48,h:1.6},fl+.46)?.9:1;};
const sc=(x,z,y)=>{let s=0,c=0;for(let a=-1.6;a<=1.61;a+=.4)for(let b=-1.6;b<=1.61;b+=.4){c++;s+=ok(x+a,z+b,y);}return s/c;};
for(const s of W.mspawns){const y=s[2]||0,q=sc(s[0],s[1],y);let b=[q,s[0],s[1]];if(q<1)for(let a=-6;a<=6;a+=.5)for(let c=-6;c<=6;c+=.5){const v=sc(s[0]+a,s[1]+c,y)-Math.hypot(a,c)*.012;if(v>b[0]+.001)b=[v,s[0]+a,s[1]+c];}O.push([s[0],s[1],y,+q.toFixed(2),'→',+b[0].toFixed(2),b[1],b[2]]);}
await fetch('/save?name=shots/B/msp_'+W.id+'.json',{method:'POST',body:JSON.stringify(O)});})()
