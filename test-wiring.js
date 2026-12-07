// Smoke test Wiring Diagram Trainer (jsdom) — node test-wiring.js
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

console.log('== Preset DOL ==');
ev('WIRING.loadPreset("dol")');
check('DOL punya MCB 3P + KM + TOR + motor', ev('WIRING.hasComponent("mcb3")') && ev('WIRING.hasComponent("km")') && ev('WIRING.hasComponent("tor")') && ev('WIRING.hasComponent("motor")'));
check('DOL punya START + STOP', ev('WIRING.hasComponent("start")') && ev('WIRING.hasComponent("stop")'));
check('DOL punya kabel power dan kontrol', ev('WIRING.state.wires.some(w=>w.kind==="power")') && ev('WIRING.state.wires.some(w=>w.kind==="control")'));
check('DOL dirender ke kanvas SVG', document.querySelectorAll('#canvas .comp').length >= 9,
  document.querySelectorAll('#canvas .comp').length + ' komponen');

console.log('== Preset Star-Delta ==');
ev('WIRING.loadPreset("stardelta")');
check('Star-Delta punya 3 kontaktor power (K1/K2/K3) + 1 coil K1 di kontrol', ev('WIRING.state.components.filter(c=>c.type==="km"&&/Utama|Star|Delta/.test(c.label)).length') === 3 && ev('WIRING.countComponent("km")') === 4, 'km=' + ev('WIRING.countComponent("km")'));
check('Star-Delta punya timer + motor + TOR', ev('WIRING.hasComponent("timer")') && ev('WIRING.hasComponent("motor")') && ev('WIRING.hasComponent("tor")'));
check('Star-Delta punya kabel power', ev('WIRING.state.wires.some(w=>w.kind==="power")'));

console.log('== Preset Forward-Reverse ==');
ev('WIRING.loadPreset("fwdrev")');
check('Fwd-Rev punya 2 kontaktor + interlock relay', ev('WIRING.countComponent("km")') === 2 && ev('WIRING.hasComponent("relay")'));

console.log('== Preset PLC + VFD ==');
ev('WIRING.loadPreset("plcvfd")');
check('PLC+VFD punya PLC + VFD + motor', ev('WIRING.hasComponent("plc")') && ev('WIRING.hasComponent("vfd")') && ev('WIRING.hasComponent("motor")'));
check('PLC+VFD punya kabel sinyal', ev('WIRING.state.wires.some(w=>w.kind==="signal")'));

console.log('== Editor: tambah komponen & kabel ==');
ev('WIRING.clearDiagram()');
check('clear mengosongkan kanvas', ev('WIRING.state.components.length') === 0 && ev('WIRING.state.wires.length') === 0);
ev('WIRING.addComponent("km", 100, 100)');
check('tambah kontaktor lewat model', ev('WIRING.hasComponent("km")'));
ev('WIRING.addWire(10, 10, 100, 100, "control")');
check('tambah kabel kontrol lewat model', ev('WIRING.state.wires.length') === 1 && ev('WIRING.state.wires[0].kind') === 'control');
check('tambah simbol tidak dikenal ditolak', ev('WIRING.addComponent("tidakada", 0, 0)') === null);
check('preset tidak dikenal ditolak', ev('WIRING.loadPreset("tidakada")') === false);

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

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
