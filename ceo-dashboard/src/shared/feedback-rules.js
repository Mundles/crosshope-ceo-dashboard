// ---------- "Request a feature or report a problem": the parts that need no page (0.9.0, tested) ----------
// Mendy, 18 Dec 2026: a button on every page so Abigail can ask for a feature or report a problem, with pictures, a
// voice memo (the server turns it into text), a picture of the page and this visit's activity. The page sends it to the
// web app's server, which emails it from her own Microsoft account to Mendy. Nothing is kept in the browser.
const FB_LIMITS = {
  textMax: 5000,          // characters she can type
  pictures: 4,            // pictures or screenshots she can add
  pictureMaxSide: 1400,   // each picture is shrunk to this many pixels on its longest side
  pictureTarget: 300e3,   // and saved as a JPEG of about this size, so the email stays small
  pageTarget: 350e3,      // the picture of the page
  voiceSeconds: 120,      // a voice memo stops by itself after 2 minutes
  voiceRate: 16000,       // samples a second sent for speech-to-text (mono, 16-bit)
  keep: 400               // newest entries kept in each session list (pages, reads, errors)
};
// The microphone records at its own rate (44,100 or 48,000 a second). Speech-to-text wants 16,000: average each
// stretch of samples down to one, which also filters out sound above what the slower rate can hold.
function fbResample(input, from, to) {
  if (!input || !input.length) return new Float32Array(0);
  if (!(from > 0) || !(to > 0) || from === to) return Float32Array.from(input);
  const ratio = from / to, n = Math.max(1, Math.floor(input.length / ratio)), out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.floor(i * ratio), b = Math.min(input.length, Math.max(a + 1, Math.floor((i + 1) * ratio)));
    let s = 0; for (let j = a; j < b; j++) s += input[j];
    out[i] = s / (b - a);
  }
  return out;
}
// A WAV file: mono, 16-bit, at the given rate. Plays everywhere and Azure's speech-to-text reads it as is.
function fbWav(samples, rate) {
  const n = samples.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const x = Math.max(-1, Math.min(1, samples[i] || 0)); v.setInt16(44 + i * 2, x < 0 ? Math.round(x * 0x8000) : Math.round(x * 0x7fff), true); }
  return new Uint8Array(buf);
}
// Addresses in the session log: the path and query on this site; for any other site only its address without the
// query (a query could carry something private).
function fbPath(u, origin) {
  try {
    const x = new URL(String(u || ''), origin || 'https://dashboard.invalid');
    return ((!origin || x.origin === origin) ? x.pathname + x.search : x.origin + x.pathname).slice(0, 200);
  } catch (e) { return String(u || '').split('?')[0].slice(0, 200); }
}
// Keep a list to its newest n entries.
function fbKeep(list, item, n) { list.push(item); if (list.length > n) list.splice(0, list.length - n); return list; }
// 0:07, 1:45 (minutes and seconds) for the voice memo's clock.
const fbClock = s => { s = Math.max(0, Math.round(Number(s) || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// The page picture is drawn from a copy of the page; its CSS is rewritten so rules written for <html> and <body> (the
// light and dark colors, the font) still apply inside the copy, which sits in two plain boxes.
function fbPictureCss(css) {
  return String(css || '')
    .replace(/html\[data-theme="dark"\]/g, '.fbroot[data-theme="dark"]')
    .replace(/:root\b/g, '.fbroot')
    .replace(/(^|[\s,{}>+~(])html(?=[\s.:#[,{>+~)])/g, '$1.fbroot')
    .replace(/(^|[\s,{}>+~(])body(?=[\s.:#[,{>+~)])/g, '$1.fbbody');
}
