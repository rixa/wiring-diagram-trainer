# Wiring Diagram Trainer — Panel & Motor 3 Fasa

Aplikasi web untuk belajar **baca & gambar wiring diagram panel listrik**: simbol MCB, kontaktor, overload, START/STOP, relay, timer, lampu, motor 3 fasa, VFD, dan output PLC. Bahasa Indonesia, singkat, satu konsep sekali.

**Live demo:** https://rixa.github.io/wiring-diagram-trainer/

## v1.6 — Star-Delta disederhanakan (12 komponen, 2 bagian)

- **Star-Delta cuma 12 komponen, kebaca sekilas:** v1.5 (19 komponen, 18 kabel, angka kecil menumpuk) terlalu ribet. Sekarang cuma F, STOP, START, T1, KU, KS, KD, TOR, Motor, + lampu RUN/STAR/DELTA. Tanpa duplikat coil, tanpa 0V N, tanpa terminal block.
- **2 bagian jelas:** **1 — DAYA** (atas): KU → KS → KD → TOR → Motor, satu garis lurus. **2 — KONTROL** (bawah): F → STOP → START → T1, lalu kabel ke coil KU/KS/KD lewat jalur bawah (tetap siku). Jarak antar komponen ≥80px, label 14px.
- **Nomor terminal sekali saja:** tiap komponen tampil nomornya cuma 1x di bawah label (13-14, 21-22, 95-96, 8-5, U-W) — angka kecil di tiap terminal dihapus.
- **Simulasi tetap hidup:** START → KU + KS jalan, motor muter, RUN kedip + STAR nyala; 5 detik (hitung mundur live) → KS lepas, KD jalan, DELTA nyala. STOP/Trip matikan, RESET membersihkan. Klik simbol = penjelasan 1 baris.

## v1.5 — Star-Delta = skema referensi + nomor terminal + lampu hidup

- **Star-Delta = skema referensi (ladder kontrol):** preset Star-Delta dibangun ulang mengikuti skema klasik yang dikirim user — jalur atas F (sekring) → STOP → TOL 95-96, START sejajar KU 13-14 (seal-in), 3 rung vertikal (KU coil, KS coil dikunci KD 21-22, KD coil lewat T1 8-5 + KS 21-22), rel bawah 0V N, titik (dot) di setiap sambungan. Plus kolom power MCB 3P → TOR → Motor di kanan.
- **Nomor terminal di mana-mana:** tiap kontak/coil tampil nomor aslinya — NO 13-14, NC 21-22 / 11-12, TOR 95-96, coil A1/A2, timer 8-5 / 7-2 — di samping terminal + di bawah label. Berlaku untuk semua preset (DOL: START 13-14, STOP 11-12, KM 13-14 + coil A1/A2, TOR 95-96).
- **Simulasi hidup di skema:** START → KU coil menyala, KS (star) nutup, motor berputar, lampu RUN berkedip + lampu STAR nyala; setelah 5 detik T1 pindah: KS lepas, KD (delta) nutup, lampu DELTA nyala, motor lebih cepat. STOP / Trip matikan semua + lampu padam, RESET membersihkan.
- **Klik simbol = penjelasan:** klik komponen apa saja di kanvas → muncul 1-2 baris penjelasan (apa itu + nomor terminalnya). Kartu di tab Belajar juga bisa diklik untuk penjelasan yang sama.

## v1.4 — Star-Delta 1 klik, minimalis, detik live

- **Star-Delta 1 klik:** tombol ★ Star-Delta di toolbar Gambar dan di tab Contoh langsung bangun rangkaian lengkap yang rapi (power MCB → K1 → TOR → Motor lurus, K2/K3 di bawah, kontrol START/STOP/Timer) — tinggal START, star 5 detik lalu pindah delta.
- **Minimalis:** toolbar tinggal Pindah, Mode Kabel, Undo, Hapus, ★ Star-Delta, Panduan, Lainnya (alat lanjutan disembunyikan di balik Lainnya). Status 1 baris.
- **Panduan 5 langkah:** Taruh K1 → K2 → K3 → Sambung ke Motor → START, centang otomatis dari isi kanvas.
- **Target kabel menyala:** setelah klik titik 1 di Mode Kabel, semua titik terminal yang valid menyala hijau — klik titik hijau langsung jadi kabel siku.
- **Detik live:** Timer Star-Delta hitung mundur kelihatan di kanvas (T-5 → T-1) + status; VFD tampil detik jalan + Hz naik (ramp 0 → 50 Hz) live di kanvas dan status.
- **Kabel 1 jenis saja:** tombol Power/Kontrol/Sinyal dihapus — semua sambungan 1 kabel biru, tidak perlu pilih-pilih.

## v1.3 — simulasi bebas + simbol IEC

- **Simulasi bebas (bukan cuma DOL):** simulasi ngikutin apa yang ada di kanvas — DOL, Star-Delta (star 5 detik lalu pindah delta), Forward-Reverse (tombol FWD/REV, putaran motor kebalik), atau PLC+VFD. Diagram manual yang digambar tangan bisa jalan asal ada Motor + Kontaktor + START. Kalau belum lengkap, status menyebut yang kurang (mis. "Belum bisa jalan: kurang Motor").
- **Cek rangkaian:** di bawah simulasi ada daftar centang/silang MCB, START, STOP, Kontaktor, TOR, Motor + rantai power (MCB → KM → TOR → Motor) dan rantai kontrol (START/STOP → KM) tersambung atau belum.
- **Simbol IEC:** tiap komponen digambar simbol listrik standar (MCB = saklar, kontaktor = kumparan + kontak NO, TOR = gelombang thermal, START/STOP = tombol + kontak NO/NC, timer = jam, VFD = gelombang sinus, PLC = kotak Q) — beda bentuk sekilas, bukan kotak polos. Kartu Belajar pakai simbol yang sama dengan kanvas.
- Motor kelihatan jalan di kanvas (berputar + kontaktor hijau) saat RUN; STOP/Trip matikan.

## v1.2 — kabel siku & titik terminal besar

- Semua kabel bersiku (orthogonal): hanya ruas horizontal/vertikal, tidak ada diagonal.
- Tiap komponen selalu tampil titik terminal kuning besar (r=9, label IN/OUT); klik badan komponen di Mode Kabel otomatis snap ke titik terdekat, status tampil nama komponen + terminal (bukan koordinat).
- Mode Kabel bisa dimatikan dengan klik lagi / Esc; garis preview siku dari titik 1 ke kursor; Undo ada di toolbar; hapus komponen ikut hapus kabelnya.
- Drag snap grid 20px, komponen tidak bisa menumpuk (drop ditolak, balik ke posisi awal), kabel ikut saat drag.
- Preset Star-Delta dirapikan & diperbaiki wiring-nya: motor M, K2 Star, K3 Delta semua tersambung terminal-ke-terminal.

## Fitur

- **Belajar** — 13 kartu simbol, masing-masing 1 baris arti + 1 contoh. Plus aturan baca gambar (power dulu, baru kontrol) dan peringatan LOTO.
- **Gambar (editor)** — palet komponen di atas kanvas SVG: klik palet lalu klik kanvas untuk menaruh komponen, seret untuk pindah, klik komponen lalu Hapus. Mode Kabel: klik 2 titik untuk tarik kabel (1 jenis kabel biru, bersiku). Tombol Bersihkan dan Unduh SVG ada di balik Lainnya. Bisa dipakai di HP/laptop.
- **Contoh (preset)** — 4 diagram yang sudah benar, klik untuk tampil di kanvas:
  1. **DOL Starter** — MCB 3P → KM1 → TOR → motor, plus kontrol START/STOP + lampu RUN.
  2. **Star-Delta** — 3 kontaktor (K1 utama, K2 star, K3 delta) + timer 5 detik.
  3. **Forward-Reverse** — 2 kontaktor + interlock, membalik 2 fasa.
  4. **PLC + VFD** — Q0.0 PLC → DI0 VFD (RUN), AQ 0–10 V → AI0 VFD (kecepatan), VFD → motor.
- **Simulasi bebas** — tekan START di diagram apa saja (preset atau gambar sendiri) → kontaktor nutup, motor berputar, lampu RUN nyala. STOP → mati. Trip Overload → kontaktor lepas + FAULT, START ditolak sampai RESET.

## Model

- Urutan power selalu: sumber 3 fasa → MCB → kontaktor → overload (TOR) → motor.
- Kabel: 1 jenis saja (biru, bersiku) untuk semua sambungan.
- Motor 4 kutub: 1500 rpm di 50 Hz (lihat VFD Trainer untuk rumus lengkap).

## Menjalankan Lokal

Cukup buka `index.html` di browser — tidak perlu server, tidak ada dependensi, tidak ada Three.js.

## Tes

`node test-wiring.js` — smoke test jsdom: file tunggal & ringan, simbol lengkap, tiap preset berisi komponen wajibnya, editor tambah/hapus komponen & kabel, simulasi bebas (manual/DOL/Star-Delta/Fwd-Rev/PLC+VFD) START/STOP/trip/RESET, cek rangkaian, simbol IEC.

## Catatan

Project belajar pribadi. Bukan gambar resmi pabrikan dan tidak berafiliasi dengan merek apa pun. Simbol mengikuti konvensi umum diagram panel industri untuk keperluan edukasi.
