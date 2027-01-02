/* 바이오 스트라이크 시작점(모듈): three r187 을 전역 THREE 로 만들고 나머지 일반 스크립트를 순서대로 부름.
   다른 쪽(view.html 등)은 window.BS_SCRIPTS 로 부를 목록을 바꿀 수 있음 */
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';

// 시험용(주소에 shot·probe·view): 켜는 동안의 오류도 모아 둠
const ERR = window.BS_ERR = []; if (/[?&](shot|probe|view|out|glb)/.test(location.search)) { addEventListener('error', e => ERR.push(e.message ? e.message + ' @' + String(e.filename).split('/').pop() + ':' + e.lineno : 'load ' + (e.target && (e.target.src || e.target.href))), true); addEventListener('unhandledrejection', e => ERR.push('promise ' + (e.reason && e.reason.stack || e.reason))); for (const k of ['error', 'warn']) { const o = console[k]; console[k] = (...a) => { ERR.push(k + ': ' + a.map(x => x && x.stack || String(x)).join(' ').slice(0, 500)); o.apply(console, a); }; } }

const THREE = window.THREE = Object.assign({}, T, { GLTFLoader, MeshoptDecoder, SkeletonUtils, BufferGeometryUtils });
// 옛 모듈이 넘기던, 지금은 없어진 재질 값 (r128 → r187)
const sv = T.Material.prototype.setValues;
T.Material.prototype.setValues = function (v) { if (v && ('skinning' in v || 'morphTargets' in v)) { v = Object.assign({}, v); delete v.skinning; delete v.morphTargets; } return sv.call(this, v); };

/* 불러오는 순서. 아직 없는 파일은 그냥 넘어감 */
const B = 'bio-strike/', LIST = [...['util', 'gfx', 'post', 'phys', 'audio', 'rig', 'mods', 'tools', 'germ', 'data', 'men/gear', 'maps', 'maps/seoul', 'maps/plant', 'maps/ruin', 'maps/ward', 'maps/rail', 'core', 'fx', 'fight', 'view', 'mobs', 'shop', 'arena', 'story', 'ui', 'room', 'main'].map(n => B + n + '.js'), '../goal.js', '../rank.js', '../ilog.js'];
const base = new URL('..', import.meta.url).href, list = window.BS_SCRIPTS || LIST;
Promise.all(list.map((src, i) => new Promise(done => { const s = document.createElement('script'); s.src = new URL(src, window.BS_SCRIPTS ? location.href : base).href; s.async = false; s.onload = s.onerror = done; document.head.appendChild(s); }))).then(() => { window.BS_READY = true; dispatchEvent(new Event("bs-ready")); });

