# Wiring Diagram Trainer — Panel & Motor 3 Fasa

Aplikasi web untuk belajar **baca & gambar wiring diagram panel listrik**: simbol MCB, kontaktor, overload, START/STOP, relay, timer, lampu, motor 3 fasa, VFD, dan output PLC. Bahasa Indonesia, singkat, satu konsep sekali.

**Live demo (rencana):** https://rixa.github.io/wiring-diagram-trainer/

## Fitur

- **Belajar** — 13 kartu simbol, masing-masing 1 baris arti + 1 contoh. Plus aturan baca gambar (power dulu, baru kontrol) dan peringatan LOTO.
- **Gambar (editor)** — palet komponen di atas kanvas SVG: klik palet lalu klik kanvas untuk menaruh komponen, seret untuk pindah, klik komponen lalu Hapus. Mode Kabel: klik 2 titik untuk tarik kabel (Power = biru tebal, Kontrol = kuning putus-putus, Sinyal = hijau). Tombol Bersihkan dan Unduh SVG. Bisa dipakai di HP/laptop.
- **Contoh (preset)** — 4 diagram yang sudah benar, klik untuk tampil di kanvas:
  1. **DOL Starter** — MCB 3P → KM1 → TOR → motor, plus kontrol START/STOP + lampu RUN.
  2. **Star-Delta** — 3 kontaktor (K1 utama, K2 star, K3 delta) + timer 5 detik.
  3. **Forward-Reverse** — 2 kontaktor + interlock, membalik 2 fasa.
  4. **PLC + VFD** — Q0.0 PLC → DI0 VFD (RUN), AQ 0–10 V → AI0 VFD (kecepatan), VFD → motor.
- **Simulasi DOL** — muat preset DOL, tekan START → kontaktor nutup, motor berputar, lampu RUN nyala. STOP → mati. Trip Overload → kontaktor lepas + FAULT, START ditolak sampai RESET.

## Model

- Urutan power selalu: sumber 3 fasa → MCB → kontaktor → overload (TOR) → motor.
- Kabel: power (biru), kontrol (kuning putus-putus), sinyal (hijau).
- Motor 4 kutub: 1500 rpm di 50 Hz (lihat VFD Trainer untuk rumus lengkap).

## Menjalankan Lokal

Cukup buka `index.html` di browser — tidak perlu server, tidak ada dependensi, tidak ada Three.js.

## Tes

`node test-wiring.js` — smoke test jsdom: file tunggal & ringan, simbol lengkap, tiap preset berisi komponen wajibnya, editor tambah/hapus komponen & kabel, simulasi DOL START/STOP/trip/RESET.

## Catatan

Project belajar pribadi. Bukan gambar resmi pabrikan dan tidak berafiliasi dengan merek apa pun. Simbol mengikuti konvensi umum diagram panel industri untuk keperluan edukasi.
