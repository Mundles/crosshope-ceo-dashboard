// The feature/problem button's parts that need no page (0.9.0). Made-up data only.
const test = require('node:test');
const assert = require('node:assert');
const C = require('../../ceo-dashboard.user.js');

test('resample: 48,000 a second down to 16,000 keeps the length and the level', () => {
  const n = 48000, x = new Float32Array(n).fill(0.5);
  const y = C.fbResample(x, 48000, 16000);
  assert.strictEqual(y.length, 16000);
  assert.ok(Math.abs(y[100] - 0.5) < 1e-6);
  assert.strictEqual(C.fbResample(new Float32Array(0), 48000, 16000).length, 0);
  assert.strictEqual(C.fbResample(Float32Array.from([0.1, 0.2]), 16000, 16000).length, 2);
});
test('resample: 44,100 to 16,000 (a rate that doesn’t divide evenly)', () => {
  const y = C.fbResample(new Float32Array(44100).fill(-0.25), 44100, 16000);
  assert.ok(Math.abs(y.length - 16000) <= 1);
  assert.ok(y.every(v => Math.abs(v + 0.25) < 1e-6));
});
test('WAV: header and samples', () => {
  const w = C.fbWav(Float32Array.from([0, 1, -1, 0.5]), 16000);
  const v = new DataView(w.buffer);
  const s = (o, n) => String.fromCharCode(...w.slice(o, o + n));
  assert.strictEqual(s(0, 4), 'RIFF'); assert.strictEqual(s(8, 4), 'WAVE'); assert.strictEqual(s(36, 4), 'data');
  assert.strictEqual(v.getUint16(20, true), 1);      // PCM
  assert.strictEqual(v.getUint16(22, true), 1);      // mono
  assert.strictEqual(v.getUint32(24, true), 16000);
  assert.strictEqual(v.getUint16(34, true), 16);
  assert.strictEqual(v.getUint32(40, true), 8);
  assert.strictEqual(w.length, 52);
  assert.deepStrictEqual([v.getInt16(44, true), v.getInt16(46, true), v.getInt16(48, true), v.getInt16(50, true)], [0, 32767, -32768, 16384]);
});
test('session log addresses: own site keeps path and query; other sites lose the query', () => {
  const o = 'https://app-crosshope-ceo.azurewebsites.net';
  assert.strictEqual(C.fbPath(o + '/api/ls/home/census?x=1', o), '/api/ls/home/census?x=1');
  assert.strictEqual(C.fbPath('/api/malky?from=2026-12-01&to=2026-12-17', o), '/api/malky?from=2026-12-01&to=2026-12-17');
  assert.strictEqual(C.fbPath('https://example.com/a/b?secret=1', o), 'https://example.com/a/b');
  assert.ok(C.fbPath(o + '/' + 'x'.repeat(500), o).length <= 200);
});
test('keep: newest entries only', () => {
  const L = []; for (let i = 0; i < 10; i++) C.fbKeep(L, i, 4);
  assert.deepStrictEqual(L, [6, 7, 8, 9]);
});
test('clock', () => { assert.strictEqual(C.fbClock(7), '0:07'); assert.strictEqual(C.fbClock(105.4), '1:45'); assert.strictEqual(C.fbClock(-3), '0:00'); });
test('page picture CSS: html and body rules apply inside the copy', () => {
  const css = ':root{--bg:#fff}html[data-theme="dark"]{--bg:#000}html,body{margin:0}body.sheet .x{a:b}@media print{body:has(.board) .top{c:d}}.bodywrap{e:f}a.html{g:h}';
  const out = C.fbPictureCss(css);
  assert.ok(out.includes('.fbroot{--bg:#fff}'));
  assert.ok(out.includes('.fbroot[data-theme="dark"]{--bg:#000}'));
  assert.ok(out.includes('.fbroot,.fbbody{margin:0}'));
  assert.ok(out.includes('.fbbody.sheet .x'));
  assert.ok(out.includes('.fbbody:has(.board) .top'));
  assert.ok(out.includes('.bodywrap{e:f}'));  // a class that starts with "body" is left alone
  assert.ok(out.includes('a.html{g:h}'));     // so is a class named html
});
test('limits are the ones Mendy agreed', () => {
  assert.strictEqual(C.FB_LIMITS.voiceSeconds, 120);
  assert.strictEqual(C.FB_LIMITS.pictures, 4);
  assert.strictEqual(C.FB_LIMITS.voiceRate, 16000);
});
