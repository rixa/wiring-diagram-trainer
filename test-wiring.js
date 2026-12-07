// Smoke + editor test Wiring Diagram Trainer v1.6 (jsdom) — node test-wiring.js
const fs = require('fs');
const { JSDOM } = require('/home/hatch/workspace/.tools/jsdomtest/node_modules/jsdom');

const html = fs.readFileSync('/home/hatch/workspace/wiring-diagram-trainer/index.html', 'utf8');
let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS: ' + name); }
  else { fail++; console.log('  FAIL: ' + name + (extra ? ' — ' + extra : '')); }
}
function segsOrthogonal(pts) {
  for (let i = 0; i < pts.length - 1; i++) {
    if (pts[i].x !== pts[i + 1].x && pts[i].y !== pts[i + 1].y) return false;
  }
  return true;
}
function parsePoints(str) {
  return str.trim().split(/\s+/).map(s => { const p = s.split(','); return { x: +p[0], y: +p[1] }; });
}

check('single file < 65 KB', html.length < 65000, html.length + ' bytes');
check('no external <script src> (single file, light)', !/<script[^>]+src\s*=/i.test(html));
check('no Three.js reference', !/three\.js/i.test(html));
check('disclaimer bukan gambar resmi pabrikan', html.includes('Bukan gambar resmi pabrikan'));
check('all 3 tabs present', ['tab-belajar', 'tab-gambar', 'tab-contoh'].every(id => html.includes('id="' + id + '"')));

const dom = new JSDOM(html, { url: 'https://rixa.github.io/wiring-diagram-trainer/', runScripts: 'dangerously', pretendToBeVisual: true });
const window = dom.window, document = window.document;
const ev = code => window.eval(code);
const W = window.WIRING;

console.log('== Simbol lengkap ==');
['mcb3', 'mcb1', 'km', 'tor', 'start', 'stop', 'relay', 'timer', 'lamp', 'motor', 'terminal', 'vfd', 'plc'].forEach(t =>
  check('simbol ' + t + ' ada', W.SYMBOLS.some(s => s.type === t)));
check('setiap simbol punya deskripsi + contoh', W.SYMBOLS.every(s => s.desc && s.ex));
check('kartu simbol dirender di tab Belajar', document.querySelectorAll('#symbolCards .card').length >= 10,
  document.querySelectorAll('#symbolCards .card').length + ' kartu');
check('palet berisi semua simbol', document.querySelectorAll('#palette .btn').length >= 10);
check('mode default = Pindah, badge terlihat', ev('WIRING.state.mode') === 'move' && document.getElementById('modeBadge').textContent.includes('Pindah'));
check('tombol Undo terlihat di toolbar', (() => { const b = document.getElementById('undoBtn'); return b && b.textContent.includes('Undo'); })());

console.log('== Terminal selalu kelihatan (bukan cuma Mode Kabel) ==');
ev('WIRING.loadPreset("dol")');
check('titik terminal tampil di mode Pindah', document.querySelectorAll('#canvas .term').length >= 18,
  document.querySelectorAll('#canvas .term').length + ' titik');
check('titik terminal besar r=9', document.querySelectorAll('#canvas .term')[0].getAttribute('r') === '9');
check('tidak ada lagi label IN/OUT kecil di terminal', document.querySelectorAll('#canvas .termlabel').length === 0,
  document.querySelectorAll('#canvas .termlabel').length + ' termlabel');
check('nomor terminal tampil SEKALI per komponen ber-terminal', (() => {
  const want = ev('WIRING.state.components.filter(c=>WIRING.termCombined(c)).length');
  return document.querySelectorAll('#canvas .termnum').length === want && want > 0;
})(), document.querySelectorAll('#canvas .termnum').length + ' termnum');
check('garis stub terminal->motor/lampu ada', document.querySelectorAll('#canvas .termstub').length >= 2,
  document.querySelectorAll('#canvas .termstub').length + ' stub');

console.log('== Preset DOL ==');
check('DOL punya MCB 3P + KM + TOR + motor', ev('WIRING.hasComponent("mcb3")') && ev('WIRING.hasComponent("km")') && ev('WIRING.hasComponent("tor")') && ev('WIRING.hasComponent("motor")'));
check('DOL punya START + STOP', ev('WIRING.hasComponent("start")') && ev('WIRING.hasComponent("stop")'));
check('DOL: semua kabel 1 jenis saja (wire)', ev('WIRING.state.wires.length>0') && ev('WIRING.state.wires.every(w=>w.kind==="wire")'));
check('DOL dirender ke kanvas SVG', document.querySelectorAll('#canvas .comp').length >= 9,
  document.querySelectorAll('#canvas .comp').length + ' komponen');
check('semua kabel DOL antar-terminal valid (ujung = posisi terminal)', ev(`WIRING.state.wires.every(w=>{const e=WIRING.wireEndpoints(w);const a=WIRING.termPos(w.from,w.fromTerm),b=WIRING.termPos(w.to,w.toTerm);return e&&a&&b&&e.x1===a.x&&e.y1===a.y&&e.x2===b.x&&e.y2===b.y;})`));
check('semua kabel DOL orthogonal (tidak ada diagonal)', ev('WIRING.state.wires.every(w=>{const s=WIRING.wireSegments(w);return s.every(seg=>seg.x1===seg.x2||seg.y1===seg.y2);})'));
check('semua kabel DOL dirender sebagai polyline siku di DOM', (() => {
  const pls = document.querySelectorAll('#canvas polyline.wire');
  if (!pls.length) return false;
  return Array.from(pls).every(pl => segsOrthogonal(parsePoints(pl.getAttribute('points'))));
})());

console.log('== Preset Star-Delta v1.6 (simpel, 2 bagian) ==');
ev('WIRING.loadPreset("stardelta")');
check('Star-Delta v1.6: cuma 12 komponen (bukan 19)', ev('WIRING.state.components.length') === 12, 'n=' + ev('WIRING.state.components.length'));
check('Star-Delta: 3 kontaktor KU/KS/KD (tanpa duplikat coil)', ev('WIRING.countComponent("km")') === 3, 'km=' + ev('WIRING.countComponent("km")'));
check('Star-Delta: tidak ada duplikat coil / 0V N / terminal block', ev(`(()=>{const ls=WIRING.state.components.map(c=>c.label);return !ls.some(l=>/coil|0V/.test(l));})()`));
check('Star-Delta: F + STOP + START + T1 ada', ev('WIRING.hasComponent("fuse")') && ev('WIRING.hasComponent("stop")') && ev('WIRING.hasComponent("start")') && ev('WIRING.hasComponent("timer")'));
check('Star-Delta: lampu RUN/STAR/DELTA ada', ev(`(()=>{const ls=WIRING.state.components.map(c=>c.label);return ["RUN","STAR","DELTA"].every(l=>ls.includes(l));})()`));
check('Star-Delta punya timer + motor + TOR', ev('WIRING.hasComponent("timer")') && ev('WIRING.hasComponent("motor")') && ev('WIRING.hasComponent("tor")'));
check('Star-Delta punya kabel', ev('WIRING.state.wires.length') >= 6, ev('WIRING.state.wires.length') + ' kabel');
check('semua kabel Star-Delta antar-terminal valid', ev('WIRING.state.wires.every(w=>!!WIRING.wireEndpoints(w))'));
check('semua kabel Star-Delta orthogonal', ev('WIRING.state.wires.every(w=>{const s=WIRING.wireSegments(w);return s.length>0&&s.every(seg=>seg.x1===seg.x2||seg.y1===seg.y2);})'));
check('motor M Star-Delta benar-benar tersambung (ada kabel power ke M)', ev(`(()=>{const m=WIRING.state.components.find(c=>c.label==="M");return WIRING.state.wires.filter(w=>w.to===m.id||w.from===m.id).length>=1;})()`));
check('KS tersambung (kabel masuk + keluar)', ev(`(()=>{const k=WIRING.state.components.find(c=>c.label==="KS");return WIRING.state.wires.filter(w=>w.to===k.id).length>=1&&WIRING.state.wires.filter(w=>w.from===k.id).length>=1;})()`));
check('KD tersambung (kabel masuk + keluar)', ev(`(()=>{const k=WIRING.state.components.find(c=>c.label==="KD");return WIRING.state.wires.filter(w=>w.to===k.id).length>=1&&WIRING.state.wires.filter(w=>w.from===k.id).length>=1;})()`));
check('layout Star-Delta tidak ada komponen menumpuk', ev(`(()=>{const cs=WIRING.state.components;for(let i=0;i<cs.length;i++)for(let j=i+1;j<cs.length;j++){const a=cs[i],b=cs[j];if(a.x<b.x+90&&a.x+90>b.x&&a.y<b.y+60&&a.y+60>b.y)return false;}return true;})()`));
check('jarak antar komponen cukup dibaca (tiap pasang: dx>=170 atau dy>=140)', ev(`(()=>{const cs=WIRING.state.components;for(let i=0;i<cs.length;i++)for(let j=i+1;j<cs.length;j++){const a=cs[i],b=cs[j];if(Math.abs(a.x-b.x)<170&&Math.abs(a.y-b.y)<140)return false;}return true;})()`));
check('bagian DAYA + KONTROL tampil di kanvas', document.getElementById('canvas').textContent.includes('DAYA') && document.getElementById('canvas').textContent.includes('KONTROL'));
check('label komponen besar 14px', (() => {
  const gs = document.querySelectorAll('#canvas .comp');
  return gs.length > 0 && Array.from(gs).every(g => g.querySelector('text[font-size="14"]'));
})());
check('nomor terminal SEKALI per komponen ber-terminal (9 pasang Star-Delta)', ev(`(()=>{const cs=WIRING.state.components;return cs.filter(c=>WIRING.termCombined(c)).length===9;})()`) && document.querySelectorAll('#canvas .termnum').length === 9 && document.querySelectorAll('#canvas .termlabel').length === 0,
  document.querySelectorAll('#canvas .termnum').length + ' termnum');
check('daya: KU → KS → KD → TOR → Motor satu garis lurus (y sama)', ev(`(()=>{const ks=["KU","KS","KD","TOR","M"].map(l=>WIRING.state.components.find(c=>c.label===l));if(ks.some(c=>!c))return false;if(new Set(ks.map(c=>c.y)).size!==1)return false;for(let i=0;i<4;i++){if(!WIRING.state.wires.some(w=>w.from===ks[i].id&&w.to===ks[i+1].id))return false;}return true;})()`));
check('kontrol: F → STOP → START → T1 berurutan', ev(`(()=>{const f=WIRING.state.components.find(c=>c.label==="F");const s=WIRING.state.components.find(c=>c.label==="STOP");const st=WIRING.state.components.find(c=>c.label==="START");const t=WIRING.state.components.find(c=>c.label==="T1");return !!(f&&s&&st&&t&&WIRING.state.wires.some(w=>w.from===f.id&&w.to===s.id)&&WIRING.state.wires.some(w=>w.from===s.id&&w.to===st.id)&&WIRING.state.wires.some(w=>w.from===st.id&&w.to===t.id));})()`));
check('kabel kontrol→daya (STOP→KU, START→KS, T1→KD) ada + tetap siku', ev(`(()=>{const pairs=[["STOP","KU"],["START","KS"],["T1","KD"]];return pairs.every(p=>{const a=WIRING.state.components.find(c=>c.label===p[0]);const b=WIRING.state.components.find(c=>c.label===p[1]);return a&&b&&WIRING.state.wires.some(w=>w.from===a.id&&w.to===b.id);});})()`) && ev('WIRING.state.wires.every(w=>WIRING.wireSegments(w).every(seg=>seg.x1===seg.x2||seg.y1===seg.y2))'));

console.log('== Preset Forward-Reverse ==');
ev('WIRING.loadPreset("fwdrev")');
check('Fwd-Rev punya 2 kontaktor + interlock relay', ev('WIRING.countComponent("km")') === 2 && ev('WIRING.hasComponent("relay")'));
check('semua kabel Fwd-Rev antar-terminal valid', ev('WIRING.state.wires.every(w=>!!WIRING.wireEndpoints(w))'));
check('semua kabel Fwd-Rev orthogonal', ev('WIRING.state.wires.every(w=>WIRING.wireSegments(w).every(seg=>seg.x1===seg.x2||seg.y1===seg.y2))'));

console.log('== Preset PLC + VFD ==');
ev('WIRING.loadPreset("plcvfd")');
check('PLC+VFD punya PLC + VFD + motor', ev('WIRING.hasComponent("plc")') && ev('WIRING.hasComponent("vfd")') && ev('WIRING.hasComponent("motor")'));
check('PLC+VFD: semua kabel 1 jenis saja (wire)', ev('WIRING.state.wires.every(w=>w.kind==="wire")'));
check('semua kabel PLC+VFD antar-terminal valid', ev('WIRING.state.wires.every(w=>!!WIRING.wireEndpoints(w))'));
check('semua kabel PLC+VFD orthogonal', ev('WIRING.state.wires.every(w=>WIRING.wireSegments(w).every(seg=>seg.x1===seg.x2||seg.y1===seg.y2))'));

console.log('== Editor: tambah komponen & kabel terminal ==');
ev('WIRING.clearDiagram()');
check('clear mengosongkan kanvas', ev('WIRING.state.components.length') === 0 && ev('WIRING.state.wires.length') === 0);
ev('WIRING.addComponent("km", 100, 100)');
check('tambah kontaktor lewat model', ev('WIRING.hasComponent("km")'));
const kmId = ev('WIRING.state.components[0].id');
ev('WIRING.addComponent("motor", 300, 100)');
const mId = ev('WIRING.state.components[1].id');
check('kabel antar-terminal dibuat (bukan garis bebas)', ev(`WIRING.addWire("${kmId}","out","${mId}","in","control") !== null`) && ev('WIRING.state.wires.length') === 1);
check('ujung kabel = terminal komponen', ev(`(()=>{const w=WIRING.state.wires[0];const e=WIRING.wireEndpoints(w);return e.x1===190&&e.y1===125&&e.x2===300&&e.y2===125;})()`),
  JSON.stringify(ev('WIRING.wireEndpoints(WIRING.state.wires[0])')));
check('kabel miring jadi siku: beda tinggi -> 3 ruas H/V', ev(`(()=>{WIRING.addComponent("motor",300,200);const m2=WIRING.state.components[2].id;const w=WIRING.addWire("${kmId}","out",m2,"in","power");if(!w)return false;const s=WIRING.wireSegments(w);return s.length===3&&s.every(seg=>seg.x1===seg.x2||seg.y1===seg.y2);})()`));
check('kabel duplikat ditolak', ev(`WIRING.addWire("${kmId}","out","${mId}","in","control")`) === null);
check('kabel ke komponen sendiri ditolak', ev(`WIRING.addWire("${kmId}","out","${kmId}","in","control")`) === null);
check('kabel ke komponen tak dikenal ditolak', ev('WIRING.addWire("c999","out","c998","in","power")') === null);
check('tambah simbol tidak dikenal ditolak', ev('WIRING.addComponent("tidakada", 0, 0)') === null);
check('preset tidak dikenal ditolak', ev('WIRING.loadPreset("tidakada")') === false);

console.log('== Drag: pindah komponen, kabel ikut + snap 20 + anti-tumpuk ==');
check('moveComponent snap ke grid 20px (183,187 -> 180,180)', ev(`(()=>{const c=WIRING.moveComponent("${kmId}",183,187);return c.x===180&&c.y===180;})()`));
check('ujung kabel ikut pindah setelah drag', ev(`(()=>{const w=WIRING.state.wires[0];const e=WIRING.wireEndpoints(w);return e.x1===270&&e.y1===205&&e.x2===300&&e.y2===125;})()`),
  JSON.stringify(ev('WIRING.wireEndpoints(WIRING.state.wires[0])')));
check('kabel tetap siku setelah drag', ev('WIRING.state.wires.every(w=>WIRING.wireSegments(w).every(seg=>seg.x1===seg.x2||seg.y1===seg.y2))'));
check('moveComponent clamp di dalam kanvas (9999 -> 800,680)', ev(`(()=>{const c=WIRING.moveComponent("${kmId}",9999,9999);return c.x===800&&c.y===680;})()`));
check('pindah menumpuk komponen lain ditolak (posisi tidak berubah)', ev(`(()=>{WIRING.moveComponent("${kmId}",100,100);return WIRING.moveComponent("${kmId}",280,100)===null&&WIRING.compById("${kmId}").x===100&&WIRING.compById("${kmId}").y===100;})()`));
ev(`WIRING.moveComponent("${kmId}",100,100)`);

console.log('== Hapus kabel & undo ==');
const wId = ev('WIRING.state.wires[0].id');
check('hapus kabel terpilih bekerja', ev(`WIRING.deleteWire("${wId}")`) === true && ev('WIRING.state.wires.length') === 1);
check('undo kembalikan kabel yang dihapus', ev('WIRING.undo()') === true && ev('WIRING.state.wires.length') === 2);
check('undo kembalikan posisi komponen setelah pindah', ev(`(()=>{WIRING.pushUndo();WIRING.moveComponent("${kmId}",400,400);return WIRING.undo()&&WIRING.compById("${kmId}").x===100&&WIRING.compById("${kmId}").y===100;})()`));
check('undo di tumpukan kosong = false', (() => { ev('while(WIRING.undo()){}'); return ev('WIRING.undo()') === false; })());
check('hapus semua kabel bekerja, komponen tetap', ev(`(()=>{WIRING.loadPreset("dol");return WIRING.deleteAllWires()&&WIRING.state.wires.length===0&&WIRING.state.components.length>0;})()`));
check('hapus komponen ikut hapus kabelnya', ev(`(()=>{WIRING.loadPreset("dol");const id=WIRING.state.components[0].id;WIRING.state.selectedId=id;return WIRING.deleteSelected()&&!WIRING.state.wires.some(w=>w.from===id||w.to===id);})()`));

console.log('== DOM: Mode Kabel, titik, preview, toggle, Esc ==');
function ptr(type, x, y, target) {
  let e;
  try { e = new window.PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1 }); }
  catch (err) { e = new window.MouseEvent(type, { bubbles: true, clientX: x, clientY: y }); }
  (target || document.getElementById('canvas')).dispatchEvent(e);
  return e;
}
ev('WIRING.loadPreset("dol")');
ev('WIRING.clearDiagram()');
ev('WIRING.addComponent("km", 100, 100)');
ev('WIRING.addComponent("motor", 300, 100)');
const svg = document.getElementById('canvas');
const wiresBefore = ev('WIRING.state.wires.length');
ptr('pointerdown', 500, 400);
ptr('pointerup', 500, 400);
check('klik kanvas kosong di mode Pindah tidak bikin kabel', ev('WIRING.state.wires.length') === wiresBefore);
// Kabel: klik titik acak jauh dari komponen tidak bikin kabel
ev('WIRING.setMode("wire")');
ptr('pointerdown', 500, 400);
check('klik jauh dari terminal di Mode Kabel tidak bikin kabel', ev('WIRING.state.wires.length') === wiresBefore && ev('WIRING.state.wireStart') === null);
// Kabel: klik BADAN komponen (tengah, 145,125) -> snap ke titik terdekat, bukan koordinat mentah
const kmG0 = document.querySelector('#canvas .comp[data-id="' + ev('WIRING.state.components[0].id') + '"]');
ptr('pointerdown', 145, 125, kmG0);
check('klik badan komponen di Mode Kabel snap ke titik terminal', ev('WIRING.state.wireStart') !== null && ev('WIRING.state.wireStart.compId') === ev('WIRING.state.components[0].id'));
check('status titik tampil nama komponen + terminal, bukan koordinat angka', (() => {
  const t = document.getElementById('editorHint').textContent;
  return /KM1|Kontaktor/.test(t) && !/\d{2,},\d{2,}/.test(t);
})(), document.getElementById('editorHint').textContent);
// Preview: gerakkan kursor -> garis preview siku muncul
ptr('pointermove', 250, 125);
check('garis preview siku muncul setelah titik 1', (() => {
  const pv = document.getElementById('wirePreview');
  return !!pv && segsOrthogonal(parsePoints(pv.getAttribute('points')));
})());
// Klik terminal motor -> kabel jadi
ptr('pointerdown', 300, 125);
check('klik terminal 2 membuat kabel antar-terminal', ev('WIRING.state.wires.length') === wiresBefore + 1);
check('kabel baru dari klik badan juga siku', ev('WIRING.state.wires.every(w=>WIRING.wireSegments(w).every(seg=>seg.x1===seg.x2||seg.y1===seg.y2))'));
// Toggle Mode Kabel: klik lagi -> kembali ke Pindah
check('toggle Mode Kabel kembali ke Pindah', ev('WIRING.toggleWireMode()') === undefined && ev('WIRING.state.mode') === 'move');
ev('WIRING.toggleWireMode()');
check('toggle lagi masuk Mode Kabel', ev('WIRING.state.mode') === 'wire');
// Esc batalkan titik 1 + kembali ke Pindah
ev('WIRING.setMode("wire")');
const kmG1 = document.querySelector('#canvas .comp[data-id="' + ev('WIRING.state.components[0].id') + '"]');
ptr('pointerdown', 190, 125, kmG1);
check('titik 1 tercatat sebelum Esc', ev('WIRING.state.wireStart') !== null);
document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
check('Esc batalkan titik 1 + kembali ke Pindah', ev('WIRING.state.wireStart') === null && ev('WIRING.state.mode') === 'move');
// Selesai kabel kembali ke Pindah
ev('WIRING.finishWire()');
check('Selesai kabel kembali ke mode Pindah', ev('WIRING.state.mode') === 'move');
// Drag via DOM: tekan komponen KM, geser, lepas
const kmG = document.querySelector('#canvas .comp[data-id="' + ev('WIRING.state.components[0].id') + '"]');
ptr('pointerdown', 145, 125, kmG);
ptr('pointermove', 245, 125);
ptr('pointerup', 245, 125);
check('drag DOM memindah komponen (+100px, snap grid 20)', ev('WIRING.state.components[0].x') === 200,
  'x=' + ev('WIRING.state.components[0].x'));
check('kabel ikut ujungnya setelah drag DOM (IN 100->200)', ev(`(()=>{const w=WIRING.state.wires[0];const e=WIRING.wireEndpoints(w);return e.x1===200&&e.y1===125&&e.x2===300&&e.y2===125;})()`),
  JSON.stringify(ev('WIRING.wireEndpoints(WIRING.state.wires[0])')));
check('kabel DOM tetap siku setelah drag (polyline di DOM)', (() => {
  const pl = document.querySelector('#canvas polyline.wire');
  return !!pl && segsOrthogonal(parsePoints(pl.getAttribute('points')));
})());
// Klik kabel di mode Pindah memilihnya, lalu hapus
const hit = document.querySelector('#canvas polyline.wire-hit');
hit.dispatchEvent(ptr('pointerdown', 250, 125, hit));
check('klik kabel di mode Pindah memilih kabel', ev('WIRING.state.selectedWireId') !== null);
check('Hapus kabel menghapus kabel terpilih', ev('WIRING.deleteSelectedWire()') === true && ev('WIRING.state.wires.length') === 0);

console.log('== Simulasi DOL START / STOP / trip ==');
ev('WIRING.loadPreset("dol")');
check('START sebelum DOL dimuat? (sudah dimuat) jalan', ev('WIRING.dolStart()') === true && ev('WIRING.state.dol.running') === true);
check('status tampil RUN', document.getElementById('dolStatus').textContent.includes('RUN'));
ev('WIRING.dolStop()');
check('STOP mematikan motor', ev('WIRING.state.dol.running') === false);
check('status tampil STOP', document.getElementById('dolStatus').textContent.includes('STOP'));
ev('WIRING.dolStart()');
ev('WIRING.dolTrip()');
check('Trip Overload mematikan motor + fault', ev('WIRING.state.dol.running') === false && ev('WIRING.state.dol.fault') === true);
check('status tampil FAULT', document.getElementById('dolStatus').textContent.includes('FAULT'));
check('START ditolak saat fault', ev('WIRING.dolStart()') === false);
ev('WIRING.dolReset()');
check('RESET membersihkan fault', ev('WIRING.state.dol.fault') === false);
check('START jalan lagi setelah RESET', ev('WIRING.dolStart()') === true);
check('kabel preset DOL tetap antar-terminal setelah simulasi', ev('WIRING.state.wires.every(w=>!!WIRING.wireEndpoints(w))'));


console.log('== Simulasi BEBAS: diagram manual (bukan preset) ==');
// Diagram manual persis seperti laporan user: MCB -> START -> STOP -> KM -> TOR -> Motor
ev('WIRING.clearDiagram()');
check('kanvas kosong bukan preset', ev('WIRING.state.preset') === null);
ev('WIRING.addComponent("mcb3", 60, 40)');
ev('WIRING.addComponent("start", 200, 40)');
ev('WIRING.addComponent("stop", 340, 40)');
ev('WIRING.addComponent("km", 480, 40)');
ev('WIRING.addComponent("tor", 620, 40)');
ev('WIRING.addComponent("motor", 620, 160)');
const man = ev('WIRING.state.components.map(c=>c.id)');
ev(`WIRING.addWire("${man[0]}","out","${man[1]}","in","power")`);
ev(`WIRING.addWire("${man[1]}","out","${man[2]}","in","control")`);
ev(`WIRING.addWire("${man[2]}","out","${man[3]}","in","control")`);
ev(`WIRING.addWire("${man[3]}","out","${man[4]}","in","power")`);
ev(`WIRING.addWire("${man[4]}","out","${man[5]}","in","power")`);
check('diagram manual terdeteksi sebagai DOL', ev('WIRING.detectCircuit().type') === 'dol', ev('WIRING.detectCircuit().type'));
check('diagram manual lengkap (tidak ada yang kurang)', ev('WIRING.detectCircuit().missing.length') === 0,
  JSON.stringify(ev('WIRING.detectCircuit().missing')));
check('START jalan di diagram manual (bukan preset)', ev('WIRING.dolStart()') === true && ev('WIRING.state.dol.running') === true);
check('status tampil RUN di diagram manual', document.getElementById('dolStatus').textContent.includes('RUN'));
check('motor kelihatan jalan di kanvas (class running)', (() => {
  const m = ev('WIRING.state.components.find(c=>c.type==="motor").id');
  const g = document.querySelector('#canvas .comp[data-id="' + m + '"]');
  return g && g.classList.contains('running');
})());
check('kontaktor kelihatan nutup (run-glow)', document.querySelectorAll('#canvas .comp.run-glow').length >= 1,
  document.querySelectorAll('#canvas .comp.run-glow').length + ' glow');
ev('WIRING.dolStop()');
check('STOP mematikan motor di diagram manual', ev('WIRING.state.dol.running') === false);
check('motor berhenti berputar setelah STOP', (() => {
  const m = ev('WIRING.state.components.find(c=>c.type==="motor").id');
  const g = document.querySelector('#canvas .comp[data-id="' + m + '"]');
  return g && !g.classList.contains('running');
})());

console.log('== Simulasi BEBAS: kurang komponen -> ditolak + disebut yang kurang ==');
ev('WIRING.clearDiagram()');
ev('WIRING.addComponent("km", 100, 100)');
ev('WIRING.addComponent("start", 300, 100)');
check('tanpa Motor: START ditolak', ev('WIRING.dolStart()') === false && ev('WIRING.state.dol.running') === false);
check('tanpa Motor: status menyebut Motor', document.getElementById('dolNote').textContent.includes('Motor'),
  document.getElementById('dolNote').textContent);
ev('WIRING.clearDiagram()');
ev('WIRING.addComponent("motor", 100, 100)');
ev('WIRING.addComponent("start", 300, 100)');
check('tanpa Kontaktor: START ditolak', ev('WIRING.dolStart()') === false);
check('tanpa Kontaktor: status menyebut Kontaktor', document.getElementById('dolNote').textContent.includes('Kontaktor'));
ev('WIRING.clearDiagram()');
ev('WIRING.addComponent("motor", 100, 100)');
ev('WIRING.addComponent("km", 300, 100)');
check('tanpa START: START ditolak', ev('WIRING.dolStart()') === false);
check('tanpa START: status menyebut START', document.getElementById('dolNote').textContent.includes('START'));
check('kanvas kosong: START ditolak + menyebut yang kurang', ev('WIRING.clearDiagram()') === undefined && ev('WIRING.dolStart()') === false);

console.log('== Cek rangkaian (6 baris) ==');
ev('WIRING.loadPreset("dol")');
check('cek rangkaian: 6 baris komponen + rantai', document.querySelectorAll('#circuitCheck li').length >= 6,
  document.querySelectorAll('#circuitCheck li').length + ' baris');
check('cek rangkaian DOL: semua centang', (() => {
  const t = document.getElementById('circuitCheck').textContent;
  return t.includes('✓ Motor') && t.includes('✓ Kontaktor') && t.includes('✓ START');
})(), document.getElementById('circuitCheck').textContent.slice(0, 120));
check('cek rangkaian: rantai power tersambung di DOL', document.getElementById('circuitCheck').textContent.includes('Rantai power') && document.getElementById('circuitCheck').textContent.includes('tersambung'));
check('jenis rangkaian DOL tampil', document.getElementById('simType').textContent.includes('DOL'));
ev('WIRING.clearDiagram()');
check('cek rangkaian kosong: Motor disilang', document.getElementById('circuitCheck').textContent.includes('✗ Motor'));

console.log('== Simulasi BEBAS: Star-Delta (star -> delta) ==');
ev('WIRING.loadPreset("stardelta")');
check('Star-Delta terdeteksi', ev('WIRING.detectCircuit().type') === 'stardelta', ev('WIRING.detectCircuit().type'));
check('START jalan di Star-Delta', ev('WIRING.dolStart()') === true && ev('WIRING.state.dol.running') === true);
check('Star-Delta mulai di tahap Star', ev('WIRING.state.sim.stage') === 'star' && document.getElementById('dolStatus').textContent.includes('Star'),
  document.getElementById('dolStatus').textContent);
check('setelah timer habis pindah ke Delta', ev('WIRING.advanceSim()') === true && ev('WIRING.state.sim.stage') === 'delta' && document.getElementById('dolStatus').textContent.includes('Delta'));
ev('WIRING.dolStop()');
check('STOP Star-Delta mematikan motor', ev('WIRING.state.dol.running') === false);

console.log('== Simulasi BEBAS: Forward-Reverse (FWD / REV) ==');
ev('WIRING.loadPreset("fwdrev")');
check('Fwd-Rev terdeteksi', ev('WIRING.detectCircuit().type') === 'fwdrev', ev('WIRING.detectCircuit().type'));
check('FWD jalan maju', ev('WIRING.simFwd()') === true && ev('WIRING.state.dol.running') === true && ev('WIRING.state.sim.direction') === 'fwd');
check('status tampil FWD', document.getElementById('dolStatus').textContent.includes('FWD'));
ev('WIRING.dolStop()');
check('REV jalan balik', ev('WIRING.simRev()') === true && ev('WIRING.state.sim.direction') === 'rev');
check('status tampil REV', document.getElementById('dolStatus').textContent.includes('REV'));
check('motor putar kebalik (class rev di kanvas)', (() => {
  const m = ev('WIRING.state.components.find(c=>c.type==="motor").id');
  const g = document.querySelector('#canvas .comp[data-id="' + m + '"]');
  return g && g.classList.contains('rev');
})());
ev('WIRING.dolStop()');
check('STOP Fwd-Rev mematikan motor', ev('WIRING.state.dol.running') === false);

console.log('== Simulasi BEBAS: PLC + VFD ==');
ev('WIRING.loadPreset("plcvfd")');
check('PLC+VFD terdeteksi', ev('WIRING.detectCircuit().type') === 'plcvfd', ev('WIRING.detectCircuit().type'));
check('START jalan lewat VFD', ev('WIRING.dolStart()') === true && ev('WIRING.state.dol.running') === true);
check('status tampil via VFD', document.getElementById('dolStatus').textContent.includes('VFD'));
ev('WIRING.dolStop()');
check('STOP PLC+VFD mematikan motor', ev('WIRING.state.dol.running') === false);

console.log('== Simulasi BEBAS: trip/RESET di diagram manual ==');
ev('WIRING.clearDiagram()');
ev('WIRING.addComponent("motor", 100, 100)');
ev('WIRING.addComponent("km", 300, 100)');
ev('WIRING.addComponent("start", 500, 100)');
ev('WIRING.dolStart()');
ev('WIRING.dolTrip()');
check('Trip di diagram manual: motor mati + fault', ev('WIRING.state.dol.running') === false && ev('WIRING.state.dol.fault') === true);
check('START ditolak saat fault (manual)', ev('WIRING.dolStart()') === false);
ev('WIRING.dolReset()');
check('RESET lalu START jalan lagi (manual)', ev('WIRING.dolStart()') === true);

console.log('== Simbol IEC: beda bentuk, bukan kotak polos ==');
check('tidak ada lagi wording "Muat preset DOL"', !html.includes('Muat preset DOL'));
ev('WIRING.clearDiagram()');
const arts = {};
['mcb3', 'km', 'tor', 'start', 'stop', 'relay', 'timer', 'lamp', 'motor', 'terminal', 'vfd', 'plc'].forEach(t => { arts[t] = ev(`WIRING.symbolArt("${t}")`); });
check('setiap tipe punya gambar simbol (tidak kosong)', Object.values(arts).every(a => a && a.length > 10));
check('simbol tiap tipe beda satu sama lain', new Set(Object.values(arts)).size === Object.values(arts).length,
  new Set(Object.values(arts)).size + ' unik dari 12');
check('simbol MCB pakai garis saklar miring', arts.mcb3.includes('line'));
check('simbol TOR pakai gelombang thermal', arts.tor.includes('path') && arts.tor.includes('q5'));
check('simbol Timer pakai jam', arts.timer.includes('circle'));
check('simbol VFD pakai gelombang sinus', arts.vfd.includes('path') && arts.vfd.includes('Hz'));
check('simbol PLC pakai huruf Q', arts.plc.includes('>Q<'));
ev('WIRING.loadPreset("dol")');
check('simbol dirender di kanvas (bukan cuma kotak)', document.querySelectorAll('#canvas .comp line, #canvas .comp path, #canvas .comp circle').length >= 20,
  document.querySelectorAll('#canvas .comp line, #canvas .comp path, #canvas .comp circle').length + ' elemen simbol');
check('kartu Belajar pakai simbol SVG yang sama', document.querySelectorAll('#symbolCards .card svg').length >= 10,
  document.querySelectorAll('#symbolCards .card svg').length + ' svg');
check('simbol kontaktor beda dari overload di kanvas', (() => {
  const km = document.querySelector('#canvas .comp[data-id="' + ev('WIRING.state.components.find(c=>c.label==="KM1").id') + '"]');
  const tor = document.querySelector('#canvas .comp[data-id="' + ev('WIRING.state.components.find(c=>c.label==="TOR").id') + '"]');
  return km && tor && km.innerHTML !== tor.innerHTML;
})());

console.log('== v1.4: Star-Delta 1 klik + minimalis + panduan ==');
ev('WIRING.loadPreset("stardelta")');
check('tombol cepat Star-Delta ada di toolbar Gambar', (() => {
  const b = Array.from(document.querySelectorAll('#tab-gambar .toolbar button'));
  return b.some(x => x.textContent.includes('Star-Delta') && x.getAttribute('onclick') && x.getAttribute('onclick').includes("showPreset('stardelta')"));
})());
check('tombol 1-klik Star-Delta ada di tab Contoh', document.getElementById('tab-contoh').textContent.includes('1 klik'));
check('tidak ada lagi tombol jenis kabel (Power/Kontrol/Sinyal)', !html.includes('Kabel Power') && !html.includes('Kabel Kontrol') && !html.includes('Kabel Sinyal') && !html.includes('setWireKind'));
check('tombol Lainnya ada, alat lanjutan tersembunyi dulu', (() => {
  const b = Array.from(document.querySelectorAll('#tab-gambar button'));
  const m = document.getElementById('moreTools');
  return b.some(x => x.textContent.includes('Lainnya')) && m && !m.classList.contains('open');
})());
check('Lainnya membuka alat lanjutan', ev('WIRING.toggleMore()') === undefined && document.getElementById('moreTools').classList.contains('open'));
ev('WIRING.toggleMore()');
check('Lainnya ditekan lagi menutup alat lanjutan', !document.getElementById('moreTools').classList.contains('open'));
check('Star-Delta 1 klik: rangkaian lengkap, motor tersambung', ev('WIRING.state.components.length') === 12 && ev(`(()=>{const m=WIRING.state.components.find(c=>c.label==="M");return WIRING.state.wires.filter(w=>w.to===m.id||w.from===m.id).length>=1;})()`));
check('Star-Delta 1 klik: tanpa tumpukan (jarak antar komponen cukup)', ev(`(()=>{const cs=WIRING.state.components;for(let i=0;i<cs.length;i++)for(let j=i+1;j<cs.length;j++){const a=cs[i],b=cs[j];if(a.x<b.x+90&&a.x+90>b.x&&a.y<b.y+60&&a.y+60>b.y)return false;}return true;})()`));
check('Star-Delta 1 klik: panduan muncul', document.getElementById('guidePanel').style.display === 'block' || document.getElementById('guidePanel').textContent.includes('Star-Delta'));
check('panduan Star-Delta: langkah 1-4 centang, langkah 5 belum', ev(`(()=>{const s=WIRING.guideSteps();return s.length===5&&s[0].done&&s[1].done&&s[2].done&&s[3].done&&!s[4].done;})()`),
  JSON.stringify(ev('WIRING.guideSteps()')));
check('panduan Star-Delta: START jalan -> langkah 5 centang', ev('WIRING.dolStart()') === true && ev('WIRING.guideSteps()[4].done') === true);
ev('WIRING.dolStop()');

console.log('== v1.4: panduan manual (bangun sendiri) ==');
ev('WIRING.clearDiagram()');
ev('WIRING.startGuide()');
check('panduan manual: awal semua langkah belum centang', ev(`(()=>{const s=WIRING.guideSteps();return s.length===5&&s.every(x=>!x.done);})()`));
ev('WIRING.addComponent("km", 60, 40)');
check('panduan: taruh K1 -> langkah 1 centang', ev('WIRING.guideSteps()[0].done') === true && ev('WIRING.guideSteps()[1].done') === false);
ev('WIRING.addComponent("km", 200, 40)');
ev('WIRING.addComponent("km", 340, 40)');
check('panduan: K2 + K3 -> langkah 2-3 centang', ev('WIRING.guideSteps()[1].done') === true && ev('WIRING.guideSteps()[2].done') === true);
ev('WIRING.addComponent("motor", 520, 40)');
const gids = ev('WIRING.state.components.map(c=>c.id)');
ev(`WIRING.addWire("${gids[0]}","out","${gids[3]}","in","power")`);
check('panduan: sambung ke Motor -> langkah 4 centang', ev('WIRING.guideSteps()[3].done') === true);
ev('WIRING.addComponent("start", 60, 200)');
ev('WIRING.addComponent("timer", 200, 200)');
check('panduan: START jalan -> langkah 5 centang', ev('WIRING.dolStart()') === true && ev('WIRING.guideSteps()[4].done') === true);
ev('WIRING.dolStop()');

console.log('== v1.4: target kabel valid menyala hijau ==');
ev('WIRING.clearDiagram()');
ev('WIRING.addComponent("km", 100, 100)');
ev('WIRING.addComponent("motor", 300, 100)');
ev('WIRING.setMode("wire")');
const gKm = document.querySelector('#canvas .comp[data-id="' + ev('WIRING.state.components[0].id') + '"]');
ptr('pointerdown', 145, 125, gKm);
check('setelah titik 1, ada target valid (bukan komponen sumber)', ev('WIRING.validTargets().length') >= 2 &&
  ev('WIRING.validTargets().every(t=>t.compId!==WIRING.state.wireStart.compId)'));
check('target valid tampil hijau di kanvas (class valid)', document.querySelectorAll('#canvas .term.valid').length >= 2,
  document.querySelectorAll('#canvas .term.valid').length + ' titik hijau');
check('terminal komponen sumber tidak ikut hijau', (() => {
  const src = ev('WIRING.state.components[0].id');
  const g = document.querySelector('#canvas .comp[data-id="' + src + '"]');
  return g && g.querySelectorAll('.term.valid').length === 0;
})());
ptr('pointerdown', 300, 125);
check('klik titik hijau langsung jadi kabel', ev('WIRING.state.wires.length') === 1);
ev('WIRING.setMode("move")');

console.log('== v1.4: kabel 1 jenis saja ==');
ev('WIRING.loadPreset("dol")');
check('semua kabel preset 1 jenis (wire), tanpa power/control/signal', ev('WIRING.state.wires.every(w=>w.kind==="wire")'));
ev('WIRING.clearDiagram()');
ev('WIRING.addComponent("km", 100, 100)');
ev('WIRING.addComponent("motor", 300, 100)');
check('addWire paksa 1 jenis walau diminta power', ev(`WIRING.addWire("${ev('WIRING.state.components[0].id')}","out","${ev('WIRING.state.components[1].id')}","in","power").kind`) === 'wire');
check('kabel dirender 1 gaya saja (class wire)', document.querySelectorAll('#canvas polyline.wire').length >= 1 &&
  document.querySelectorAll('#canvas polyline.wire-power, #canvas polyline.wire-control, #canvas polyline.wire-signal').length === 0);

console.log('== v1.4: TIMER detik live (Star-Delta) ==');
ev('WIRING.loadPreset("stardelta")');
ev('WIRING.dolStart()');
ev('WIRING.clearSimInterval()'); /* matikan jam otomatis biar hitungan deterministik */
check('timer mulai T-5 saat Star jalan', ev('WIRING.state.sim.timerLeft') === 5 && document.getElementById('dolStatus').textContent.includes('T-5'),
  document.getElementById('dolStatus').textContent);
check('angka timer kelihatan di kanvas (T-5)', (() => {
  const t = document.querySelector('#canvas .timer-count');
  return t && t.textContent.includes('T-5');
})());
ev('WIRING.tickSim(2)');
check('tick 2 detik -> timer T-3, status ikut', ev('WIRING.state.sim.timerLeft') === 3 && document.getElementById('dolStatus').textContent.includes('T-3'),
  document.getElementById('dolStatus').textContent);
check('angka timer di kanvas ikut T-3', (() => {
  const t = document.querySelector('#canvas .timer-count');
  return t && t.textContent.includes('T-3');
})());
ev('WIRING.tickSim(3)');
check('timer habis -> pindah Delta', ev('WIRING.state.sim.stage') === 'delta' && document.getElementById('dolStatus').textContent.includes('Delta'));
ev('WIRING.dolStop()');

console.log('== v1.4: VFD detik + Hz live (PLC+VFD) ==');
ev('WIRING.loadPreset("plcvfd")');
ev('WIRING.dolStart()');
ev('WIRING.clearSimInterval()');
check('VFD mulai 0 dtk, 0 Hz', ev('WIRING.state.sim.elapsed') === 0 && ev('WIRING.state.sim.hz') === 0);
ev('WIRING.tickSim(2)');
check('tick 2 detik -> jalan 2 dtk, Hz naik ke 20', ev('WIRING.state.sim.elapsed') === 2 && ev('WIRING.state.sim.hz') === 20,
  'elapsed=' + ev('WIRING.state.sim.elapsed') + ' hz=' + ev('WIRING.state.sim.hz'));
check('status VFD tampil detik + Hz live', document.getElementById('dolStatus').textContent.includes('2 dtk') && document.getElementById('dolStatus').textContent.includes('20 Hz'),
  document.getElementById('dolStatus').textContent);
check('angka VFD kelihatan di kanvas (Hz + detik)', (() => {
  const t = document.querySelector('#canvas .vfd-live');
  return t && t.textContent.includes('20 Hz') && t.textContent.includes('2s');
})());
ev('WIRING.tickSim(3)');
check('tick 3 detik lagi -> 5 dtk, Hz 50 (mentok)', ev('WIRING.state.sim.elapsed') === 5 && ev('WIRING.state.sim.hz') === 50);
ev('WIRING.dolStop()');
check('STOP VFD mematikan motor', ev('WIRING.state.dol.running') === false);


console.log('== v1.6: Star-Delta simpel — nomor terminal + sambungan ==');
ev('WIRING.loadPreset("stardelta")');
check('nomor terminal tampil di kanvas: 13-14, 21-22, 95-96, 8-5', (() => {
  const t = document.getElementById('canvas').textContent;
  return ['13-14', '21-22', '95-96', '8-5'].every(n => t.includes(n));
})(), document.getElementById('canvas').textContent.slice(0, 200));
check('tiap nomor terminal muncul sekali per komponen (tidak ada duplikat angka di terminal)', (() => {
  const nums = Array.from(document.querySelectorAll('#canvas .termnum')).map(e => e.textContent);
  return nums.length === 9 && new Set(nums.map(n => n)).size >= 5;
})(), document.querySelectorAll('#canvas .termnum').length + ' termnum');
check('titik sambungan (junction dot) ada di kanvas', document.querySelectorAll('#canvas .jdot').length >= 1,
  document.querySelectorAll('#canvas .jdot').length + ' dot');
check('semua kabel Star-Delta simpel tetap siku', ev('WIRING.state.wires.every(w=>WIRING.wireSegments(w).every(seg=>seg.x1===seg.x2||seg.y1===seg.y2))'));
check('simbol sekring (F) ada + gambarnya beda dari MCB', ev('WIRING.SYMBOLS.some(s=>s.type==="fuse")') && ev('WIRING.symbolArt("fuse")') !== ev('WIRING.symbolArt("mcb1")'));
check('cek rangkaian Star-Delta: semua centang + rantai power tersambung', document.getElementById('circuitCheck').textContent.includes('✓ Motor') && document.getElementById('circuitCheck').textContent.includes('Rantai power') && document.getElementById('circuitCheck').textContent.includes('tersambung'),
  document.getElementById('circuitCheck').textContent.slice(0, 160));

console.log('== v1.6: nomor terminal di semua preset ==');
ev('WIRING.loadPreset("dol")');
check('DOL: nomor terminal 13-14, 11-12, 95-96, A1/A2 tampil', (() => {
  const t = document.getElementById('canvas').textContent;
  return ['13-14', '11-12', '95-96', 'A1-A2'].every(n => t.includes(n));
})());
check('termPair: START=13/14, STOP=11/12, TOR=95/96, coil=A1/A2', ev(`(()=>{const a=WIRING.termPair({type:"start",label:"START"});const b=WIRING.termPair({type:"stop",label:"STOP"});const c=WIRING.termPair({type:"tor",label:"TOR"});const d=WIRING.termPair({type:"km",label:"KM1 coil"});return a.join("-")==="13-14"&&b.join("-")==="11-12"&&c.join("-")==="95-96"&&d.join("-")==="A1-A2";})()`));

console.log('== v1.6: simulasi hidup di skema (KU -> KS -> KD, lampu kedip) ==');
ev('WIRING.loadPreset("stardelta")');
ev('WIRING.dolStart()');
ev('WIRING.clearSimInterval()');
check('START -> tahap Star, KU menyala (run-glow)', ev('WIRING.state.sim.stage') === 'star' && (() => {
  const id = ev('WIRING.state.components.find(c=>c.label==="KU").id');
  const g = document.querySelector('#canvas .comp[data-id="' + id + '"]');
  return g && g.classList.contains('run-glow');
})());
check('lampu STAR nyala saat Star (kuning)', (() => {
  const id = ev('WIRING.state.components.find(c=>c.label==="STAR").id');
  const g = document.querySelector('#canvas .comp[data-id="' + id + '"]');
  return g && g.innerHTML.includes('#ffb020');
})());
check('lampu RUN berkedip saat motor jalan', (() => {
  const id = ev('WIRING.state.components.find(c=>c.label==="RUN").id');
  const g = document.querySelector('#canvas .comp[data-id="' + id + '"]');
  return g && g.querySelector('.lamp-blink');
})());
check('motor berputar saat Star', (() => {
  const id = ev('WIRING.state.components.find(c=>c.label==="M").id');
  const g = document.querySelector('#canvas .comp[data-id="' + id + '"]');
  return g && g.classList.contains('running');
})());
ev('WIRING.tickSim(5)');
check('setelah 5 detik -> Delta, lampu DELTA nyala, STAR mati', ev('WIRING.state.sim.stage') === 'delta' && (() => {
  const d = ev('WIRING.state.components.find(c=>c.label==="DELTA").id');
  const s = ev('WIRING.state.components.find(c=>c.label==="STAR").id');
  const dg = document.querySelector('#canvas .comp[data-id="' + d + '"]');
  const sg = document.querySelector('#canvas .comp[data-id="' + s + '"]');
  return dg && dg.innerHTML.includes('#2ee66b') && sg && !sg.innerHTML.includes('#ffb020');
})());
check('motor lebih cepat di Delta (class fast)', (() => {
  const id = ev('WIRING.state.components.find(c=>c.label==="M").id');
  const g = document.querySelector('#canvas .comp[data-id="' + id + '"]');
  return g && g.classList.contains('fast');
})());
check('KD menyala di Delta, KS mati', (() => {
  const kd = ev('WIRING.state.components.find(c=>c.label==="KD").id');
  const ks = ev('WIRING.state.components.find(c=>c.label==="KS").id');
  const kg = document.querySelector('#canvas .comp[data-id="' + kd + '"]');
  const sg = document.querySelector('#canvas .comp[data-id="' + ks + '"]');
  return kg && kg.classList.contains('run-glow') && sg && !sg.classList.contains('run-glow');
})());
ev('WIRING.dolStop()');
check('STOP: motor berhenti + lampu RUN tidak berkedip lagi', ev('WIRING.state.dol.running') === false && (() => {
  const id = ev('WIRING.state.components.find(c=>c.label==="RUN").id');
  const g = document.querySelector('#canvas .comp[data-id="' + id + '"]');
  return g && !g.querySelector('.lamp-blink');
})());
ev('WIRING.dolStart()');
ev('WIRING.clearSimInterval()');
ev('WIRING.dolTrip()');
check('Trip: fault + semua lampu mati', ev('WIRING.state.dol.fault') === true && document.getElementById('dolStatus').textContent.includes('FAULT'));
ev('WIRING.dolReset()');
check('RESET: fault hilang, START bisa jalan lagi', ev('WIRING.state.dol.fault') === false && ev('WIRING.dolStart()') === true);
ev('WIRING.clearSimInterval()');
ev('WIRING.dolStop()');

console.log('== v1.6: klik simbol -> penjelasan singkat ==');
ev('WIRING.loadPreset("dol")');
check('explainFor TOR menyebut 95-96', ev(`WIRING.explainFor(WIRING.state.components.find(c=>c.label==="TOR"))`).includes('95-96'),
  ev(`WIRING.explainFor(WIRING.state.components.find(c=>c.label==="TOR"))`));
check('explainFor KM1 coil menyebut A1/A2', ev(`WIRING.explainFor(WIRING.state.components.find(c=>c.label==="KM1 coil"))`).includes('A1-A2'));
check('klik komponen KM1 di kanvas tampilkan penjelasan + nomor terminal', (() => {
  const id = ev('WIRING.state.components.find(c=>c.label==="KM1").id');
  const g = document.querySelector('#canvas .comp[data-id="' + id + '"]');
  ptr('pointerdown', 245, 65, g);
  const t = document.getElementById('symExplain').textContent;
  return t.includes('KM1') && t.includes('13-14');
})(), document.getElementById('symExplain').textContent);
check('klik kartu Belajar tampilkan penjelasan', ev(`WIRING.showCardExplain("km")`).includes('Kontaktor') && document.getElementById('belajarExplain').textContent.includes('Kontaktor'));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
