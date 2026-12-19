
// ---------- page building blocks ----------
const $$ = (t, a, ...kids) => {
  const e = document.createElement(t); a = a || {};
  for (const k in a) { const v = a[k]; if (v == null || v === false) continue; if (k === 'style') e.style.cssText = v; else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v); else if (k === 'text') e.textContent = v; else if (k === 'cls') e.className = v; else e.setAttribute(k, v === true ? '' : v); }
  kids.flat(9).forEach(c => { if (c == null || c === false) return; e.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c); });
  return e;
};
// 0.5.2: the browser-tab icon, the logo's star on navy (ceo-dashboard/assets/app-icon-small.svg; build.js fills it in).
const STAR_ICON_SVG = '@@STAR_ICON_SVG@@';
const svgIcon = (d, size) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size || 18); s.setAttribute('height', size || 18); s.setAttribute('aria-hidden', 'true'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.innerHTML = d; return s; };
const ICON = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
  today: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M9 15l2 2 4-4"/>',
  attend: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
  census: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.8.4 5 2.8 5 5.8"/>',
  money: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  report: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h4"/>',
  board: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/><path d="M7 12l3-3 2 2 4-4"/>',
  back: '<path d="M15 18l-6-6 6-6"/>', refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  moon: '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  system: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.7 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 10.5h7M8.5 13.8h4.5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="M21 16l-5.5-5.5L5 20"/>',
  inbox: '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1.5 2.5h5L16 13h5"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.5-2.7 4.3"/><path d="M12 17.6v.01"/>',
  ext: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v6H4V6h6"/>', star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'
};
// CrossHope's dark horizontal logo from crosshopetreatment.com (crosshopedarkfinal.png, 462x104), on white, shrunk to 355x80 WebP (sharp at 40 px tall).
// build.js puts it in from assets/crosshope-logo-dark.webp.b64, so nothing loads from outside.
const LOGO_WEBP = '@@LOGO_WEBP_B64@@';
const LOGO = () => $$('img', { src: 'data:image/webp;base64,' + LOGO_WEBP, alt: 'CrossHope by Restaura Behavioral Health', width: '178', height: '40', style: 'display:block' });

const CSS = `
:root{--bg:#F6F7F9;--card:#fff;--soft:#F9FAFB;--hover:#F3F4F6;--text:#111827;--text2:#4B5563;--line:#E5E7EB;--line2:#D1D5DB;--blue:#1D4ED8;--blueH:#1E40AF;--blueBg:#EEF2FF;--blueLine:#C7D2FE;--navy:#1E3557;--need:#9A3412;--needBg:#FFF1EA;--watch:#92400E;--watchBg:#FEF3C7;--ok:#0F766E;--okBg:#E6F6F3;--grey:#CBD5E1}
*{box-sizing:border-box}
html,body{margin:0;background:var(--bg);color:var(--text);font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
a{color:var(--blue)}a:hover{color:var(--blueH)}
button,input,select{font:inherit;color:inherit}input[type=date],input[type=text],select{background-color:var(--card);color:var(--text)}
:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.top{position:sticky;top:0;z-index:20;background:var(--card);border-bottom:1px solid var(--line);padding:10px 24px;display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:12px;text-decoration:none}.brand img{height:40px;width:auto}
.chip{font-size:12px;font-weight:600;color:var(--blue);background:var(--blueBg);border-radius:999px;padding:3px 10px;white-space:nowrap}
.sp{flex:1 1 10px}
.seg{display:flex;background:var(--hover);border-radius:10px;padding:4px;gap:4px;flex-wrap:wrap}
.seg button{border:0;border-radius:7px;padding:8px 14px;min-height:40px;font-size:14px;font-weight:600;cursor:pointer;background:transparent;color:#374151}
.seg button[aria-pressed="true"]{background:#fff;color:var(--blue);box-shadow:0 1px 2px rgba(0,0,0,.12)}
.upd{font-size:13px;color:var(--text2);white-space:nowrap}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--line2);background:var(--card);color:var(--text);border-radius:8px;padding:8px 14px;min-height:40px;font-size:14px;font-weight:600;cursor:pointer;text-decoration:none;white-space:nowrap}
.btn:hover{background:var(--hover);color:var(--text)}.btn[disabled]{opacity:.5;cursor:default}
.btn.main{background:var(--blue);border-color:var(--blue);color:#fff}.btn.main:hover{background:var(--blueH);color:#fff}
.btn.soft{border-color:var(--blueLine);color:var(--blue)}.btn.soft:hover{background:var(--blueBg)}
.btn.small{min-height:32px;padding:4px 10px;font-size:13px}
.wrap{display:flex;flex-wrap:wrap;align-items:flex-start}
nav.side{flex:0 0 252px;max-width:252px;padding:20px 12px;display:flex;flex-direction:column;gap:4px}
nav.side a{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:8px;color:#374151;text-decoration:none;min-height:42px;white-space:nowrap}
nav.side a:hover{background:#ECEEF2}nav.side a svg{flex:none}
nav.side a[aria-current="page"]{background:var(--blueBg);color:var(--blue);font-weight:600}
nav.side .div{height:1px;background:var(--line);margin:10px 6px}
nav.side .lbl{padding:4px 14px;font-size:12px;font-weight:600;color:var(--text2)}
nav.side .saved{font-size:14px;color:var(--blue);padding:7px 14px;min-height:34px}
nav.side .note{margin:14px 14px 0;font-size:12px;color:var(--text2)}
main{flex:999 1 560px;min-width:0;padding:26px 32px 48px;max-width:1220px}
h1{margin:0;font-size:28px;font-weight:700;letter-spacing:-.02em}
h2{margin:0;font-size:17px;font-weight:700}
.sub{margin:4px 0 20px;color:var(--text2)}
.tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.tile{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 18px;min-width:0}
.tile .l{font-size:13px;font-weight:600;color:var(--text2)}.tile .n{font-size:34px;font-weight:700;letter-spacing:-.02em;margin:4px 0 2px;line-height:1.15}.tile .s{font-size:13px;color:var(--text2)}
.tile.dark{background:var(--navy);border-color:var(--navy);color:#fff}.tile.dark .l,.tile.dark .s{color:#C9D8EA}
.cmp{margin-top:8px;font-size:12.5px;line-height:1.35}.cmp .m{font-weight:600;display:flex;gap:5px;align-items:baseline}.cmp .a{font-size:10px}.cmp .w{color:var(--text2)}
.cmp.good .m{color:var(--ok)}.cmp.bad .m{color:var(--need)}.cmp.flat .m,.cmp.same .m{color:#374151}.cmp.wait{color:var(--text2);font-style:italic}
.tile.dark .cmp.good .m{color:#86EFD8}.tile.dark .cmp.bad .m{color:#FDBA8C}.tile.dark .cmp.flat .m,.tile.dark .cmp.same .m,.tile.dark .cmp .w,.tile.dark .cmp.wait{color:#C9D8EA}
.grid2{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:16px;margin-top:16px}
.grid2e{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;margin-top:16px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:20px;min-width:0}
.card+.card{margin-top:0}
.mt{margin-top:16px}
.hrow{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}
.note{font-size:13px;color:var(--text2);margin:10px 0 0}
.info{background:var(--blueBg);border:1px solid var(--blueLine);border-radius:12px;padding:12px 16px;font-size:14px;color:#1E3A8A;margin-bottom:16px}
.banner{background:var(--needBg);color:var(--need);border-radius:12px;padding:12px 16px;font-weight:600;margin-bottom:16px}
.tblbox{overflow:auto;border:1px solid var(--line);border-radius:10px;max-height:70vh}
table.t{width:100%;border-collapse:separate;border-spacing:0;font-size:14px}
table.t th,table.t td{padding:9px 12px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
table.t thead th{position:sticky;top:0;z-index:1;font-size:12px;font-weight:600;color:var(--text2);background:var(--soft);white-space:nowrap}
table.t thead th button{border:0;background:none;padding:0;font-weight:600;color:inherit;cursor:pointer}
table.t tbody th{font-weight:500}
table.t .r{text-align:right;white-space:nowrap}table.t .nw{white-space:nowrap}
table.t tfoot th,table.t tfoot td{font-weight:700;background:var(--soft);border-bottom:0;position:sticky;bottom:0}
table.t tbody tr:hover td,table.t tbody tr:hover th{background:var(--soft)}
.warn{color:var(--watch);font-weight:600}
.st{display:inline-block;flex:none;font-size:12px;font-weight:600;border-radius:999px;padding:2px 9px;white-space:nowrap}
.st.need{color:var(--need);background:var(--needBg)}.st.watch{color:var(--watch);background:var(--watchBg)}.st.ok{color:var(--ok);background:var(--okBg)}.st.info{color:#374151;background:var(--hover);margin:0;border:0;padding:2px 9px;font-size:12px;border-radius:999px}
.eye{display:flex;flex-direction:column;gap:10px}
.eye a,.eye div.it{display:flex;gap:12px;align-items:flex-start;padding:12px;border:1px solid var(--line);border-radius:10px;text-decoration:none;color:var(--text)}
.eye a:hover{background:var(--soft);color:var(--text)}
.quick{display:flex;flex-direction:column;gap:10px}
.chart{display:flex;align-items:flex-end;gap:8px;height:190px;border-bottom:1px solid var(--line);padding:0 4px;margin-top:14px}
.chart .col{flex:1 1 0;display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0}
.chart .cap{font-size:11px;color:var(--text2);white-space:nowrap;min-height:16px}.chart .cap.warn{color:var(--need);font-weight:600}
.chart .shut{writing-mode:vertical-rl;transform:rotate(180deg);font-size:11px;color:var(--text2);border:1px dashed var(--line2);border-radius:4px;padding:8px 2px;background:var(--soft)}
.chart .bars{display:flex;align-items:flex-end;gap:3px;height:150px}
.chart .bar{width:11px;border-radius:3px 3px 0 0}
.chart.wide .bar{width:26px}
.xlab{display:flex;gap:8px;padding:6px 4px 0}.xlab div{flex:1 1 0;text-align:center;font-size:11px;color:var(--text2);line-height:1.3;min-width:0}
.legend{display:flex;gap:14px;font-size:12px;color:var(--text2);flex-wrap:wrap}.legend span{display:flex;align-items:center;gap:6px}.legend i{width:10px;height:10px;border-radius:3px;display:inline-block}
.hbars{display:flex;flex-direction:column;gap:9px}
.hbar{display:grid;grid-template-columns:minmax(110px,200px) minmax(0,1fr) 48px;gap:10px;align-items:center;font-size:14px}
.hbar .tr{background:var(--hover);border-radius:6px;height:14px;overflow:hidden}.hbar .fl{height:14px;border-radius:6px;background:var(--blue)}
.hbar .v{text-align:right;font-weight:600}
.lists{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.plist{list-style:none;margin:8px 0 0;padding:0;columns:2;column-gap:20px}.plist li{padding:5px 0;border-bottom:1px solid var(--line);break-inside:avoid;font-size:14px}
.boxes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.box{border:1px solid var(--line);border-radius:10px;padding:14px;text-align:left;background:var(--card);cursor:pointer;display:block;width:100%}
.box:hover{background:var(--soft)}.box[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--blue)}
.box .n{font-size:26px;font-weight:700;margin-top:6px}.box .d{font-size:14px;color:#374151}
.form{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}
.form .grp{display:flex;flex-direction:column;gap:8px}.form .h{font-size:13px;font-weight:600;color:#374151}
.form label.f{display:flex;flex-direction:column;font-size:12px;color:var(--text2);flex:1 1 120px}
.form input[type=date],.form input[type=text],.form select{font-size:14px;padding:8px;border:1px solid var(--line2);border-radius:8px;min-height:40px}
.form label.c{display:flex;gap:8px;align-items:center;font-size:14px}.form label.c input{width:18px;height:18px}
.pills{display:flex;gap:6px;flex-wrap:wrap}
.pills button{border:1px solid var(--line2);background:var(--card);border-radius:999px;padding:5px 11px;font-size:12px;min-height:32px;cursor:pointer}
.pills button[aria-pressed="true"]{border-color:var(--blue);background:var(--blueBg);color:var(--blue)}
.splits button{border-radius:8px;font-size:14px;font-weight:600;padding:8px 12px;min-height:40px}
.toast{position:fixed;right:16px;bottom:16px;z-index:70;background:var(--text);color:#fff;border-radius:10px;padding:12px 14px;font-size:14px;box-shadow:0 10px 30px rgba(16,24,40,.2);max-width:420px}
.loading{color:var(--text2);padding:18px 0}
.foot{margin-top:20px;font-size:12px;color:var(--text2)}
details.more summary{cursor:pointer;font-weight:600;padding:4px 0}
.board .bhead{display:flex;gap:18px;align-items:center;padding-bottom:12px;margin-bottom:4px;border-bottom:2px solid var(--navy)}.board .bhead h2{font-size:20px}
.btwrap{max-width:100%}.board table.bt{margin-top:16px}.board table.bt thead th{position:static;font-size:12.5px;color:var(--navy)}
table.t td.chg{white-space:nowrap}table.t td.chg.good{color:var(--ok);font-weight:600}table.t td.chg.bad{color:var(--need);font-weight:600}
@media (max-width:1100px){.tiles{grid-template-columns:repeat(2,minmax(0,1fr))}.grid2,.grid2e,.form{grid-template-columns:minmax(0,1fr)}}
.tabs,.scrim{display:none}
@media (max-width:760px){
.top{padding:8px 12px;padding-top:calc(8px + env(safe-area-inset-top));gap:8px}.brand img{height:28px}.brand .chip{display:none}
.top .seg{order:10;flex:1 1 100%;flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;gap:2px}.top .seg button{flex:1 1 0;padding:8px 2px;font-size:13px;white-space:nowrap;min-width:0}
.top .upd{font-size:12px}.top .btn.refresh{min-height:40px;padding:8px 10px}.top .btn.refresh .lbl{display:none}
nav.side{display:none}
body.sheet nav.side{display:flex;position:fixed;left:0;right:0;bottom:calc(62px + env(safe-area-inset-bottom));z-index:40;max-width:none;max-height:72vh;overflow:auto;background:var(--card);border-radius:16px 16px 0 0;box-shadow:0 -10px 30px rgba(16,24,40,.18);padding:14px 12px}
body.sheet nav.side a{min-height:48px}
body.sheet .scrim{display:block;position:fixed;inset:0;background:rgba(17,24,39,.35);z-index:35}
.tabs{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:45;background:var(--card);border-top:1px solid var(--line);padding:4px 4px calc(4px + env(safe-area-inset-bottom))}
.tabs a,.tabs button{flex:1 1 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:54px;padding:4px 2px;border:0;border-radius:10px;background:none;color:#4B5563;font-size:11.5px;font-weight:600;text-decoration:none;cursor:pointer}
.tabs [aria-current="page"]{color:var(--blue);background:var(--blueBg)}
main{padding:16px 12px calc(92px + env(safe-area-inset-bottom))}
h1{font-size:22px}.sub{font-size:14px;margin-bottom:14px}
.tiles{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.tile{padding:12px;border-radius:12px}.tile .n{font-size:25px}.tile .l{font-size:12.5px}.cmp{font-size:12px}
.card{padding:14px;border-radius:12px}.grid2,.grid2e,.lists,.form{grid-template-columns:minmax(0,1fr)}
.boxes{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.box{padding:12px}.box .n{font-size:22px}.box .d{font-size:13px}
.plist{columns:1}.hrow{align-items:flex-start}
.btn{min-height:44px}.btn.small{min-height:38px}.pills button{min-height:38px;font-size:13px}
input[type=date],input[type=text],select,.form input[type=date],.form input[type=text],.form select{font-size:16px;min-height:44px}
.tblbox{max-height:none}table.t{font-size:13.5px}table.t th,table.t td{padding:8px 10px}
table.t tbody th,table.t tfoot th{position:sticky;left:0;z-index:2;background:#fff;box-shadow:1px 0 0 var(--line);min-width:138px;max-width:58vw}table.t tfoot th{background:var(--soft)}
table.t thead th:first-child{position:sticky;left:0;z-index:3;box-shadow:1px 0 0 var(--line)}
.hbar{grid-template-columns:minmax(84px,128px) minmax(0,1fr) 44px;font-size:13.5px}
.chartbox{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:0 -4px;padding:0 4px}.chartbox>div{min-width:calc(var(--n) * 46px)}
.btwrap{overflow-x:auto;-webkit-overflow-scrolling:touch}.board table.bt{font-size:12.5px;margin-top:14px}.board table.bt th,.board table.bt td{padding:6px 6px}.board table.t tbody th{position:static;box-shadow:none}.board table.bt thead th:first-child{position:static}.board .bhead h2{font-size:18px}
.toast{left:12px;right:12px;bottom:calc(74px + env(safe-area-inset-bottom));max-width:none}
.board .bhead{flex-wrap:wrap;gap:10px}.board .bhead img{height:30px;width:auto}
}
.mk{display:flex;gap:6px;align-items:flex-start;font-size:12.5px;font-weight:600;margin-top:8px;line-height:1.35}.mk svg{flex:none;margin-top:1px}.mk .sub{display:block;font-weight:400;color:var(--text2);margin-top:1px}
.mk.ok{color:var(--ok)}.mk.only,.mk.wait{color:var(--text2);font-weight:500}.mk.wait{font-style:italic;font-weight:400}
.tile.dark .mk.ok{color:#86EFD8}.tile.dark .mk.only,.tile.dark .mk.wait,.tile.dark .mk .sub{color:#C9D8EA}
.srcchip{display:inline-block;font-size:12px;font-weight:600;color:var(--text2);background:var(--hover);border:1px solid var(--line);border-radius:999px;padding:2px 10px;margin-left:8px;vertical-align:middle}
.mkchips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 6px}.mkchip{display:inline-flex;gap:4px;align-items:baseline;font-size:13px;line-height:1.4;border-radius:999px;padding:5px 12px;text-decoration:none;border:1px solid transparent}
.mkchip.ok{color:var(--ok);background:var(--okBg)}.mkchip.watch{color:var(--watch);background:var(--watchBg)}.mkchip.info{color:#374151;background:var(--hover)}button.mkchip{font-family:inherit;font-size:13px;line-height:1.4;margin:0;min-height:0;cursor:pointer}button.mkchip:hover{border-color:currentColor}
.ck{display:inline-flex;gap:4px;align-items:center;white-space:nowrap}.ck.ok{color:var(--ok);font-weight:600}.ck.part{color:var(--watch)}
#malky h2{display:flex;gap:8px;align-items:center}#malky h2 svg{color:var(--ok)}
/* 0.8.0: icon buttons in the top bar (light/dark, the tour) */
.ibtn{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border:1px solid var(--line2);background:var(--card);color:var(--text);border-radius:999px;cursor:pointer;padding:0;flex:none}
.ibtn:hover{background:var(--hover)}
/* 0.8.0: the appearance menu under the moon/sun button: Match this device, Light, Dark. */
.thmenu{position:fixed;z-index:60;width:248px;max-width:calc(100vw - 16px);background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:12px;box-shadow:0 12px 32px rgba(16,24,40,.18);padding:6px}
.thmenu .thhead{font-size:12px;font-weight:600;color:var(--text2);padding:6px 10px 6px}
.thmenu button{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:8px 10px;border:0;background:none;color:var(--text);border-radius:8px;font-size:14px;font-family:inherit;cursor:pointer;text-align:left}
.thmenu button:hover{background:var(--hover)}.thmenu button:focus-visible{outline:2px solid var(--blue);outline-offset:-2px}
.thmenu button[aria-checked="true"]{color:var(--blue);font-weight:600;background:var(--blueBg)}
.thmenu .l{flex:1;display:flex;flex-direction:column;line-height:1.25}.thmenu .s{font-size:12px;color:var(--text2);font-weight:400;margin-top:2px}.thmenu .ck{width:16px;display:inline-flex}
.ibtn[aria-expanded="true"]{background:var(--blueBg);border-color:var(--blueLine);color:var(--blue)}
@media (max-width:540px){.top .upd{display:none}}
@media (max-width:359px){.top .brand img{height:22px}.top{gap:6px}.top .ibtn{width:36px;height:36px}.top .btn.refresh{min-height:36px;padding:6px 8px}}
/* 0.9.0: with the request button the bar holds four round buttons; between 761 and 1079 px the "Updated" time moves into the Refresh button's tooltip so the ? button doesn't drop to a second line. */
@media (min-width:761px) and (max-width:1079px){.top .upd{display:none}}
/* 0.8.0: bigger tap targets on a phone (sort buttons in table headers, Malky chips, check boxes) */
@media (max-width:760px){table.t thead th button{min-height:40px;padding:8px 0}button.mkchip{min-height:40px;padding:8px 14px}.form label.c{min-height:40px}.form label.c input{width:22px;height:22px}}
/* 0.8.0: tablets and small laptops. The top bar stays one tidy row from 980 px up; below that the date buttons get
   their own row, as on a phone. */
@media (min-width:761px) and (max-width:1259px){.brand .chip{display:none}.top{gap:10px;padding:10px 16px}.top .btn.refresh{padding:8px 10px}.top .btn.refresh .lbl{display:none}}
@media (min-width:761px) and (max-width:979px){.top .seg{order:10;flex:1 1 100%}.top .seg button{flex:1 1 0}}
/* 0.8.0: dark mode. The same variables, darker; the few fixed colors follow. Screen only, so printing is always light. */
@media screen{
html[data-theme="dark"]{color-scheme:dark;--bg:#0E1522;--card:#162033;--soft:#1A2538;--hover:#223049;--text:#E6EAF1;--text2:#A6B1C4;--line:#29374F;--line2:#3B4B67;--blue:#86A8FF;--blueH:#A9C1FF;--blueBg:#1B2B4B;--blueLine:#36528A;--navy:#1E3A63;--need:#FDBA8C;--needBg:#3A2318;--watch:#FCD34D;--watchBg:#372B0F;--ok:#5EE0C6;--okBg:#0F2E2B;--grey:#6B7A95;--st-cq:#5B8CFF;--st-den:#F87171;--st-era:#9CA3AF}
html[data-theme="dark"] .btn.main{background:#2F5BD3;border-color:#2F5BD3;color:#fff}html[data-theme="dark"] .btn.main:hover{background:#3E6BE6;border-color:#3E6BE6;color:#fff}
html[data-theme="dark"] .tour-card{box-shadow:0 0 0 1px var(--line2),0 18px 50px rgba(0,0,0,.6)}html[data-theme="dark"] input[type=date],html[data-theme="dark"] input[type=text],html[data-theme="dark"] select{background-color:var(--soft);border-color:var(--line2)}html[data-theme="dark"] .thmenu{border-color:var(--line2);box-shadow:0 16px 40px rgba(0,0,0,.6)}
html[data-theme="dark"] .seg button{color:var(--text2)}html[data-theme="dark"] .seg button[aria-pressed="true"]{background:var(--card);color:var(--blue);box-shadow:0 1px 2px rgba(0,0,0,.5)}
html[data-theme="dark"] nav.side a{color:var(--text)}html[data-theme="dark"] nav.side a:hover{background:var(--hover)}html[data-theme="dark"] nav.side a[aria-current="page"]{color:var(--blue)}
html[data-theme="dark"] .info{color:#C9D6FF}html[data-theme="dark"] .st.info,html[data-theme="dark"] .mkchip.info,html[data-theme="dark"] .cmp.flat .m,html[data-theme="dark"] .cmp.same .m{color:var(--text2)}
html[data-theme="dark"] .form .h,html[data-theme="dark"] .box .d{color:var(--text)}html[data-theme="dark"] .tabs a,html[data-theme="dark"] .tabs button{color:var(--text2)}html[data-theme="dark"] .tabs [aria-current="page"]{color:var(--blue)}
html[data-theme="dark"] .toast{background:#E6EAF1;color:#0E1522}
html[data-theme="dark"] table.t tbody th{background:var(--card)}html[data-theme="dark"] table.t tbody tr:hover td,html[data-theme="dark"] table.t tbody tr:hover th{background:var(--hover)}
html[data-theme="dark"] .brand img{background:#fff;border-radius:8px;padding:2px 8px;box-sizing:content-box}
html[data-theme="dark"] .tile.dark{border-color:#2D4A78}
html[data-theme="dark"] .chart .shut{background:var(--soft)}
html[data-theme="dark"] .board .bhead img{background:#fff;border-radius:8px;padding:4px 10px;box-sizing:content-box}
html[data-theme="dark"] .scrim{background:rgba(0,0,0,.55)}
html[data-theme="dark"] .board table.bt thead th{color:#C9D8EA}html[data-theme="dark"] .board .bhead{border-bottom-color:#36528A}
}
/* 0.8.0: the tour. A lit-up box around the feature, a card with an arrow that points at it. */
.tour-block{position:fixed;inset:0;z-index:90;background:transparent}
.tour-hole{position:fixed;z-index:91;border-radius:12px;box-shadow:0 0 0 9999px rgba(8,13,24,.58);pointer-events:none;outline:2px solid #fff;outline-offset:0}
.tour-hole.none{left:50%;top:40%;width:0;height:0;outline:0}
.tour-card{position:fixed;z-index:92;width:340px;max-width:calc(100vw - 24px);background:var(--card);color:var(--text);border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.35);padding:18px 18px 14px;font-size:14.5px;line-height:1.5}
.tour-card .tour-body{max-height:calc(100vh - 56px);overflow-y:auto;overflow-x:hidden}
.tour-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
.tour-card h3{margin:0 26px 6px 0;font-size:17px;font-weight:700}
.tour-card p{margin:0 0 14px;color:var(--text2)}
.tour-card .tour-x{position:absolute;top:8px;right:8px;width:36px;height:36px;border:0;background:none;color:var(--text2);border-radius:999px;cursor:pointer;font-size:20px;line-height:1}
.tour-card .tour-x:hover{background:var(--hover)}
.tour-card .tour-row{display:flex;align-items:center;gap:8px}.tour-card .tour-n{font-size:12.5px;color:var(--text2);margin-right:auto}
.tour-card .btn{min-height:40px}
.tour-arrow{position:absolute;width:16px;height:16px;background:var(--card);transform:rotate(45deg);border-radius:3px}
.tour-dots{display:flex;gap:5px;margin:0 0 12px}.tour-dots i{width:7px;height:7px;border-radius:9px;background:var(--line2)}.tour-dots i.on{background:var(--blue);width:18px}

.fb-wrap{position:fixed;inset:0;z-index:95;display:flex;align-items:center;justify-content:center;padding:16px}.fb-scrim{position:absolute;inset:0;background:rgba(15,23,42,.45)}.fb-card{position:relative;width:560px;max-width:100%;max-height:calc(100vh - 32px);overflow:auto;background:var(--card);color:var(--text);border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.35);padding:18px 20px 16px;display:flex;flex-direction:column;gap:12px}.fb-head{display:flex;align-items:flex-start;gap:10px}.fb-head h2,.fb-card>h2{margin:0;font-size:18px;line-height:1.3;display:flex;align-items:center;gap:8px;flex:1}.fb-close{flex:0 0 auto}.fb-kind{align-self:flex-start;flex-wrap:wrap}.fb-lbl{font-weight:600;font-size:14px;margin-bottom:-6px}.fb-card textarea{width:100%;min-height:110px;resize:vertical;font:inherit;font-size:15px;line-height:1.45;padding:10px 12px;border:1px solid var(--line2);border-radius:10px;background:var(--card);color:var(--text)}.fb-card textarea:focus{outline:2px solid var(--blue);outline-offset:1px}.fb-voice{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.fb-voice audio{height:36px;max-width:100%;flex:1 1 220px}.fb-dot{width:12px;height:12px;border-radius:50%;background:#DC2626;animation:fbpulse 1s infinite}@keyframes fbpulse{50%{opacity:.35}}.fb-clock{font-variant-numeric:tabular-nums;color:var(--text2);font-size:14px}.fb-hint{color:var(--text2);font-size:13px}.fb-pics{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.fb-thumb{position:relative;width:84px;height:84px;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--soft)}.fb-thumb img{width:100%;height:100%;object-fit:cover}.fb-x{position:absolute;top:4px;right:4px;width:26px;height:26px;border-radius:50%;border:0;background:rgba(17,24,39,.75);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}.fb-add{cursor:pointer}.fb-file{position:absolute;width:1px;height:1px;opacity:0;overflow:hidden;clip:rect(0 0 0 0)}.fb-page{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.fb-page label.c{display:flex;align-items:center;gap:8px;cursor:pointer;min-height:40px}.fb-page input{width:20px;height:20px}.fb-pageimg{width:120px;max-height:90px;object-fit:cover;object-position:top;border:1px solid var(--line);border-radius:8px}.fb-auto{font-size:13.5px;color:var(--text2)}.fb-auto summary{cursor:pointer;min-height:32px;display:flex;align-items:center;gap:6px;list-style:none}.fb-auto summary::-webkit-details-marker{display:none}.fb-auto summary::before{content:'';width:7px;height:7px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(-45deg);transition:transform .15s}.fb-auto[open] summary::before{transform:rotate(45deg)}.fb-auto ul{margin:6px 0 0;padding-left:20px}.fb-msg{margin:0;min-height:1.2em;font-size:14px;color:var(--need)}.fb-msg.good{color:var(--ok)}.fb-heard{background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:10px 12px;font-size:14px;overflow-wrap:anywhere}.fb-foot{display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap}.fb-foot .btn{min-height:42px;padding:9px 16px}.btn:disabled{opacity:.5;cursor:not-allowed}@media (max-width:760px){.fb-wrap{padding:0;align-items:stretch}.fb-card{width:100%;max-height:none;height:100%;border-radius:0;padding:calc(14px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom))}.fb-foot .btn{flex:1}}.rq-list{display:flex;flex-direction:column;gap:8px}.rq-row{display:flex;gap:12px;align-items:flex-start;text-align:left;width:100%;background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:12px;padding:12px 14px;cursor:pointer;font:inherit}.rq-row:hover{background:var(--hover)}.rq-row[aria-current="true"]{border-color:var(--blueLine);background:var(--blueBg)}.rq-row .rq-k{flex:0 0 auto}.rq-row .rq-w{flex:1;min-width:0}.rq-row .rq-s{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rq-row .rq-m{color:var(--text2);font-size:13px}.rq-pics{display:flex;flex-wrap:wrap;gap:10px}.rq-pics img{max-width:260px;max-height:200px;border:1px solid var(--line);border-radius:8px;cursor:zoom-in}.rq-pic{padding:0;border:0;background:none;cursor:zoom-in;border-radius:8px}.rq-view{position:fixed;inset:0;z-index:96;background:rgba(15,23,42,.85);display:flex;align-items:center;justify-content:center;padding:calc(16px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom));cursor:zoom-out}.rq-view img{max-width:100%;max-height:100%;border-radius:8px;background:#fff}.rq-view-x{position:absolute;top:calc(12px + env(safe-area-inset-top));right:12px}.rq-detail h2{margin:0 0 6px;font-size:18px}.rq-detail h3{margin:16px 0 6px;font-size:15px}.rq-detail audio{width:100%;max-width:420px}.rq-quote{white-space:pre-wrap;background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:10px 12px;overflow-wrap:anywhere}.rq-detail details{margin-top:8px}.rq-detail summary{cursor:pointer;font-weight:600;min-height:32px;display:flex;align-items:center}.rq-detail .tblbox{max-height:320px}html[data-theme="dark"] .fb-scrim{background:rgba(0,0,0,.6)}html[data-theme="dark"] .fb-card{box-shadow:0 0 0 1px var(--line2),0 18px 50px rgba(0,0,0,.6)}html[data-theme="dark"] .fb-card textarea{background:var(--soft);border-color:var(--line2)}
@media print{.tabs,.scrim,.thmenu,.ibtn,.fb-wrap{display:none!important}body:has(.board) .top,body:has(.board) .foot{display:none!important}.board{border:0;padding:0}.board table.bt{font-size:11.5px;margin-top:10px}.board table.bt th,.board table.bt td{padding:3px 8px}.board .note{font-size:10.5px}.top .seg,.top .btn,nav.side,.noprint{display:none!important}main{max-width:none;padding:0}body{background:#fff}.card,.tile{break-inside:avoid}.tblbox{max-height:none;overflow:visible}}
`;

function toast(t, ms) { const el = $$('div', { cls: 'toast', role: 'status', text: t }); document.body.append(el); setTimeout(() => el.remove(), ms || 2800); }
async function copyText(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { const ta = $$('textarea', { style: 'position:fixed;left:-9999px' }); ta.value = t; document.body.append(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } }
function download(name, bytesOrText, type) { const b = new Blob([bytesOrText], { type }); const u = URL.createObjectURL(b); const a = $$('a', { href: u, download: name, style: 'display:none' }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(u); a.remove(); }, 1500); }
const tile = (label, big, sub, dark, extra) => $$('div', { cls: 'tile' + (dark ? ' dark' : '') }, $$('div', { cls: 'l', text: label }), $$('div', { cls: 'n', text: big }), $$('div', { cls: 's', text: sub || '' }), extra || null);
// 0.4.0: the compared-with line in a tile. A slot shows "Comparing..." until fillCompare puts the line in.
function cmpEl(w) { if (!w) return null; return $$('div', { cls: 'cmp ' + w.kind }, $$('div', { cls: 'm' }, $$('span', { cls: 'a', 'aria-hidden': 'true', text: w.arrow }), w.main), $$('div', { cls: 'w', text: w.sub })); }
const cmpSlot = id => $$('div', { cls: 'cmp wait', 'data-cmp': id });
// Fills every slot in box once work() resolves to {slot id: words}. Slots it has no words for are removed. Nothing
// here holds up the page: the tiles show first, the comparison follows.
function fillCompare(box, label, work) {
  const slots = () => [...box.querySelectorAll('[data-cmp]')];
  if (!label) { slots().forEach(e => e.remove()); return; }
  slots().forEach(e => { e.textContent = 'Comparing with ' + label + '…'; });
  const myRoute = ROUTE_N;
  Promise.resolve().then(work).then(W => { if (myRoute !== ROUTE_N) return; slots().forEach(e => { const el = cmpEl((W || {})[e.getAttribute('data-cmp')]); if (el) e.replaceWith(el); else e.remove(); }); })
    .catch(err => { if (myRoute !== ROUTE_N) return; console.error(err); slots().forEach(e => { e.textContent = err && err.signedOut ? '' : 'Couldn’t load ' + label + ' to compare.'; }); });
}
const status = (kind, word) => $$('span', { cls: 'st ' + kind, text: word });
const loadingBox = t => $$('div', { cls: 'loading', text: t || 'Loading from LightningStep…' });
const lsLink = (label, path, cls) => $$('a', { cls: cls || 'btn small', href: lsHref(path), target: '_blank', rel: 'noopener' }, label, svgIcon(ICON.ext, 14));
function hbars(pairs, max) { max = max || Math.max(1, ...pairs.map(p => p[1])); return $$('div', { cls: 'hbars', role: 'list' }, pairs.map(([k, v, color]) => $$('div', { cls: 'hbar', role: 'listitem' }, $$('span', { text: k, title: k, style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }), $$('span', { cls: 'tr' }, $$('span', { cls: 'fl', style: 'display:block;width:' + Math.max(1, Math.round(100 * v / max)) + '%' + (color ? ';background:' + color : '') })), $$('span', { cls: 'v', text: fmtN(v) })))); }
// Simple table: cols [{h, v:row=>value, r:true (right), render:row=>Node, w:'30%'}]; sortable by clicking a header
function table(rows, cols, opt) {
  opt = opt || {}; let sortI = opt.sortI == null ? -1 : opt.sortI, dir = opt.dir || 1;
  const box = $$('div', { cls: 'tblbox', style: opt.maxH ? 'max-height:' + opt.maxH : '' });
  const draw = () => {
    box.innerHTML = '';
    const data = rows.slice(); if (sortI >= 0) { const c = cols[sortI]; const f = c.sort || c.v; data.sort((a, b) => { const x = f(a), y = f(b); return (x > y ? 1 : x < y ? -1 : 0) * dir; }); }
    const t = $$('table', { cls: 't' });
    t.append($$('thead', {}, $$('tr', {}, cols.map((c, i) => $$('th', { scope: 'col', cls: c.r ? 'r' : '', style: c.w ? 'width:' + c.w : '', 'aria-sort': i === sortI ? (dir > 0 ? 'ascending' : 'descending') : null }, opt.noSort ? c.h : $$('button', { type: 'button', text: c.h + (i === sortI ? (dir > 0 ? ' ↑' : ' ↓') : ''), onclick: () => { dir = sortI === i ? -dir : (c.r ? -1 : 1); sortI = i; draw(); } }))))));
    const tb = $$('tbody'); data.forEach(r => tb.append($$('tr', {}, cols.map((c, i) => { const v = c.render ? c.render(r) : c.v(r); return $$(i === 0 ? 'th' : 'td', { scope: i === 0 ? 'row' : null, cls: c.r ? 'r' : (c.nw ? 'nw' : '') }, v instanceof Node ? v : (v == null ? '' : String(v))); }))));
    if (!data.length) tb.append($$('tr', {}, $$('td', { colspan: String(cols.length), text: opt.empty || 'Nothing here.', style: 'color:var(--text2)' })));
    t.append(tb);
    if (opt.foot) t.append($$('tfoot', {}, $$('tr', {}, opt.foot.map((v, i) => $$(i === 0 ? 'th' : 'td', { scope: i === 0 ? 'row' : null, cls: cols[i] && cols[i].r ? 'r' : '' }, v == null ? '' : String(v))))));
    box.append(t);
  };
  draw(); return box;
}
// Bars by day or month: items [{a (attended), c (census), top, x1, x2}]
function columnChart(items, opt) {
  opt = opt || {}; const max = Math.max(1, ...items.map(i => Math.max(i.a, i.c || 0)));
  const h = v => Math.round(150 * v / max) + 'px';
  const chart = $$('div', { cls: 'chart' + (opt.wide ? ' wide' : ''), role: 'img', 'aria-label': opt.label || 'Chart' },
    items.map(i => $$('div', { cls: 'col', title: i.title || null }, $$('div', { cls: 'cap' + (i.warn ? ' warn' : ''), text: i.top }), i.closed ? $$('div', { cls: 'bars' }, $$('div', { cls: 'shut', text: 'Closed' })) : $$('div', { cls: 'bars' }, i.c != null ? $$('div', { cls: 'bar', style: 'background:var(--grey);height:' + h(i.c) }) : null, $$('div', { cls: 'bar', style: 'background:' + (i.color || 'var(--blue)') + ';height:' + h(i.a) })))));
  const labs = $$('div', { cls: 'xlab', 'aria-hidden': 'true' }, items.map(i => $$('div', {}, i.x1, $$('br'), i.x2 || '')));
  return $$('div', { cls: 'chartbox' }, $$('div', { style: '--n:' + items.length }, chart, labs));
}
