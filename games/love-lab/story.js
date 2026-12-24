// 러브 랩 — 대본 묶음
import common from './story/common.js';
import charsA from './story/chars_a.js';
import charsB from './story/chars_b.js';
import charsC from './story/chars_c.js';
import deaths from './story/deaths.js';
import endings from './story/endings.js';
export const STORY = [common, charsA, charsB, charsC, deaths, endings].join('\n');
