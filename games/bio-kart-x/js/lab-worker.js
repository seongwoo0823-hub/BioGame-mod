// 학습 전용 작업자: 화면이 멈추지 않게 다른 스레드에서 레이스를 돌림
import { LabHost } from './brain.js';
import { MAPS } from './maps.js';
const host = new LabHost(m => postMessage(m));
onmessage = e => host.msg(e.data, MAPS);
const clock = () => performance.now();
(function loop() { host.pump(clock(), 26, clock); setTimeout(loop, host.on ? (host.speed >= 99 ? 0 : 8) : 60); })();
postMessage({ t: 'hello' });
