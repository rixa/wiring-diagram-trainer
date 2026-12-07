// Smoke + editor test Wiring Diagram Trainer v1.1 (jsdom) — node test-wiring.js
const fs = require('fs');
const { JSDOM } = require('/home/hatch/workspace/.tools/jsdomtest/node_modules/jsdom');

const html = fs.readFileSync('/home/hatch/workspace/wiring-diagram-trainer/index.html', 'utf8');
let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS: ' + name); }
  else { fail++; console.log('  FAIL: ' + name + (extra ? ' — ' + extra : '')); }
}

check('single file < 40 KB', html.length < 40000, html.length + ' bytes');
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

console.log('== Preset DOL ==');
ev('WIRING.loadPreset("dol")');
check('DOL punya MCB 3P + KM + TOR + motor', ev('WIRING.hasComponent("mcb3")') && ev('WIRING.hasComponent("km")') && ev('WIRING.hasComponent("tor")') && ev('WIRING.hasComponent("motor")'));
check('DOL punya START + STOP', ev('WIRING.hasComponent("start")') && ev('WIRING.hasComponent("stop")'));
check('DOL punya kabel power dan kontrol', ev('WIRING.state.wires.some(w=>w.kind==="power")') && ev('WIRING.state.wires.some(w=>w.kind==="control")'));
check('DOL dirender ke kanvas SVG', document.querySelectorAll('#canvas .comp').length >= 9,
  document.querySelectorAll('#canvas .comp').length + ' komponen');
check('semua kabel DOL antar-terminal valid (ujung = posisi terminal)', ev(`WIRING.state.wires.every(w=>{const e=WIRING.wireEndpoints(w);const a=WIRING.termPos(w.from,w.fromTerm),b=WIRING.termPos(w.to,w.toTerm);return e&&a&&b&&e.x1===a.x&&e.y1===a.y&&e.x2===b.x&&e.y2===b.y;})`));

console.log('== Preset Star-Delta ==');
ev('WIRING.loadPreset("stardelta")');
check('Star-Delta punya 3 kontaktor power (K1/K2/K3) + 1 coil K1 di kontrol', ev('WIRING.state.components.filter(c=>c.type==="km"&&/Utama|Star|Delta/.test(c.label)).length') === 3 && ev('WIRING.countComponent("km")') === 4, 'km=' + ev('WIRING.countComponent("km")'));
check('Star-Delta punya timer + motor + TOR', ev('WIRING.hasComponent("timer")') && ev('WIRING.hasComponent("motor")') && ev('WIRING.hasComponent("tor")'));
check('Star-Delta punya kabel power', ev('WIRING.state.wires.some(w=>w.kind==="power")'));
check('semua kabel Star-Delta antar-terminal valid', ev('WIRING.state.wires.every(w=>!!WIRING.wireEndpoints(w))'));

console.log('== Preset Forward-Reverse ==');
ev('WIRING.loadPreset("fwdrev")');
check('Fwd-Rev punya 2 kontaktor + interlock relay', ev('WIRING.countComponent("km")') === 2 && ev('WIRING.hasComponent("relay")'));
check('semua kabel Fwd-Rev antar-terminal valid', ev('WIRING.state.wires.every(w=>!!WIRING.wireEndpoints(w))'));

console.log('== Preset PLC + VFD ==');
ev('WIRING.loadPreset("plcvfd")');
check('PLC+VFD punya PLC + VFD + motor', ev('WIRING.hasComponent("plc")') && ev('WIRING.hasComponent("vfd")') && ev('WIRING.hasComponent("motor")'));
check('PLC+VFD punya kabel sinyal', ev('WIRING.state.wires.some(w=>w.kind==="signal")'));
check('semua kabel PLC+VFD antar-terminal valid', ev('WIRING.state.wires.every(w=>!!WIRING.wireEndpoints(w))'));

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
check('kabel duplikat ditolak', ev(`WIRING.addWire("${kmId}","out","${mId}","in","control")`) === null);
check('kabel ke komponen sendiri ditolak', ev(`WIRING.addWire("${kmId}","out","${kmId}","in","control")`) === null);
check('kabel ke komponen tak dikenal ditolak', ev('WIRING.addWire("c999","out","c998","in","power")') === null);
check('tambah simbol tidak dikenal ditolak', ev('WIRING.addComponent("tidakada", 0, 0)') === null);
check('preset tidak dikenal ditolak', ev('WIRING.loadPreset("tidakada")') === false);

console.log('== Drag: pindah komponen, kabel ikut ==');
check('moveComponent snap ke grid 10px (213,67 -> 210,70)', ev(`(()=>{const c=WIRING.moveComponent("${kmId}",213,67);return c.x===210&&c.y===70;})()`));
check('ujung kabel ikut pindah setelah drag', ev(`(()=>{const w=WIRING.state.wires[0];const e=WIRING.wireEndpoints(w);return e.x1===300&&e.y1===95&&e.x2===300&&e.y2===125;})()`),
  JSON.stringify(ev('WIRING.wireEndpoints(WIRING.state.wires[0])')));
check('moveComponent clamp di dalam kanvas (9999 -> 810,500)', ev(`(()=>{const c=WIRING.moveComponent("${kmId}",9999,9999);return c.x===810&&c.y===500;})()`));
ev(`WIRING.moveComponent("${kmId}",100,100)`);

console.log('== Hapus kabel & undo ==');
const wId = ev('WIRING.state.wires[0].id');
check('hapus kabel terpilih bekerja', ev(`WIRING.deleteWire("${wId}")`) === true && ev('WIRING.state.wires.length') === 0);
check('undo kembalikan kabel yang dihapus', ev('WIRING.undo()') === true && ev('WIRING.state.wires.length') === 1);
check('undo kembalikan posisi komponen setelah pindah', ev(`(()=>{WIRING.pushUndo();WIRING.moveComponent("${kmId}",400,400);return WIRING.undo()&&WIRING.compById("${kmId}").x===100&&WIRING.compById("${kmId}").y===100;})()`));
check('undo di tumpukan kosong = false', (() => { ev('while(WIRING.undo()){}'); return ev('WIRING.undo()') === false; })());
check('hapus semua kabel bekerja, komponen tetap', ev(`(()=>{WIRING.loadPreset("dol");return WIRING.deleteAllWires()&&WIRING.state.wires.length===0&&WIRING.state.components.length>0;})()`));
check('hapus komponen ikut hapus kabelnya', ev(`(()=>{WIRING.loadPreset("dol");const id=WIRING.state.components[0].id;WIRING.state.selectedId=id;return WIRING.deleteSelected()&&!WIRING.state.wires.some(w=>w.from===id||w.to===id);})()`));

console.log('== DOM: Mode Kabel hanya dari terminal, Pindah tidak bikin kabel ==');
function ptr(type, x, y) {
  let e;
  try { e = new window.PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1 }); }
  catch (err) { e = new window.MouseEvent(type, { bubbles: true, clientX: x, clientY: y }); }
  return e;
}
ev('WIRING.loadPreset("dol")');
ev('WIRING.clearDiagram()');
ev('WIRING.addComponent("km", 100, 100)');
ev('WIRING.addComponent("motor", 300, 100)');
const svg = document.getElementById('canvas');
// Pindah: klik sembarang titik (bukan terminal/komponen) tidak bikin kabel
const wiresBefore = ev('WIRING.state.wires.length');
svg.dispatchEvent(ptr('pointerdown', 500, 400));
svg.dispatchEvent(ptr('pointerup', 500, 400));
check('klik kanvas kosong di mode Pindah tidak bikin kabel', ev('WIRING.state.wires.length') === wiresBefore);
// Kabel: klik titik acak (bukan terminal) tidak bikin kabel
ev('WIRING.setMode("wire")');
svg.dispatchEvent(ptr('pointerdown', 500, 400));
check('klik bukan-terminal di Mode Kabel tidak bikin kabel', ev('WIRING.state.wires.length') === wiresBefore && ev('WIRING.state.wireStart') === null);
check('titik terminal muncul di Mode Kabel', document.querySelectorAll('#canvas .term').length >= 4,
  document.querySelectorAll('#canvas .term').length + ' titik');
// Kabel: klik terminal KM out (190,125) lalu terminal motor in (300,125)
svg.dispatchEvent(ptr('pointerdown', 190, 125));
check('klik terminal 1 dicatat sebagai wireStart', ev('WIRING.state.wireStart') !== null);
svg.dispatchEvent(ptr('pointerdown', 300, 125));
check('klik terminal 2 membuat kabel antar-terminal', ev('WIRING.state.wires.length') === wiresBefore + 1);
// Selesai kabel / Esc kembali ke Pindah
ev('WIRING.finishWire()');
check('Selesai kabel kembali ke mode Pindah', ev('WIRING.state.mode') === 'move');
// Drag via DOM: tekan komponen KM, geser, lepas
const kmG = document.querySelector('#canvas .comp[data-id="' + ev('WIRING.state.components[0].id') + '"]');
kmG.dispatchEvent(ptr('pointerdown', 145, 125));
svg.dispatchEvent(ptr('pointermove', 245, 125));
svg.dispatchEvent(ptr('pointerup', 245, 125));
check('drag DOM memindah komponen (+100px, snap grid)', ev('WIRING.state.components[0].x') === 200,
  'x=' + ev('WIRING.state.components[0].x'));
check('kabel ikut ujungnya setelah drag DOM', ev(`(()=>{const w=WIRING.state.wires[0];const e=WIRING.wireEndpoints(w);return e.x1===290&&e.y1===125;})()`),
  JSON.stringify(ev('WIRING.wireEndpoints(WIRING.state.wires[0])')));
// Klik kabel di mode Pindah memilihnya, lalu hapus
const hit = document.querySelector('#canvas line.wire-hit');
hit.dispatchEvent(ptr('pointerdown', 250, 125));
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

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
