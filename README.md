# Amatu Loker — peta lowongan kerja & generator email lamaran

Situs: **https://amatu-id.github.io/loker/** — bagian dari Portal AMATU.

Lihat lowongan kerja per wilayah di peta, telusuri sampai ke data perusahaan, tandai yang diminati,
salin email dan nomor HRD-nya, lalu susun email lamaran yang tinggal ditempel ke Gmail.

## Alur utama

```
Peta wilayah  →  kota  →  perusahaan  →  lowongan  →  detail + kontak
                                                        ↓
                                              ★ favorit  →  Kontak HRD (salin email/nomor)
                                                        →  Email lamaran (subjek + isi siap kirim)
```

## Menu

| Menu | Isi |
|---|---|
| **Peta wilayah** | Peta Indonesia, lingkaran sebesar jumlah lowongan, ranking kota, rasio pencari kerja per lowongan |
| **Cari lowongan** | Saringan kota, bidang, cara kerja, jenis, urutan, sembunyikan yang sudah ditutup |
| **Remote & WFH** | Lowongan dalam negeri dikelompokkan: Remote/WFH, Hibrida, WFO, Lapangan |
| **Luar negeri** | Lowongan remote internasional, ditarik langsung dari RemoteOK, Remotive, Jobicy, Arbeitnow |
| **AI Training** | Pekerjaan melatih & menguji model AI bergaji USD dari 31 platform (Mercor, micro1, Handshake AI, DataAnnotation, Outlier, …) |
| **Favorit** | Lowongan yang ditandai, dalam negeri maupun luar negeri |
| **Kontak HRD** | Tabel email, WhatsApp, telepon HRD dari semua favorit + tombol salin sekaligus |
| **Email lamaran** | Subjek + isi email, tiga nada (Formal/Ringkas/Hangat), versi Inggris untuk lowongan luar negeri, pesan WhatsApp singkat |
| **Profil pelamar** | Nama, pendidikan, pengalaman, keahlian — diisi sekali, dipakai semua surat |
| **Data** | Sumber tiap data, cara memasukkan data lowongan sendiri, tombol perbarui |

## Masa berlaku lowongan

- **Dalam negeri** punya tanggal batas lamar. Ditampilkan sebagai `Tutup 18 Jan 2027 · sisa 18 hari`,
  berubah warna saat mendekat, dan yang sudah lewat disembunyikan secara bawaan.
- **Bursa kerja internasional tidak menerbitkan tanggal penutupan.** Yang ditampilkan tanggal posting,
  umur iklan, dan penilaian apakah kemungkinan masih aktif — ditandai jelas sebagai perkiraan,
  bukan batas resmi dari perusahaan.

## Sumber data

Lowongan remote & luar negeri ditarik langsung dari browser saat halaman dibuka (semua ber-CORS terbuka,
tanpa kunci API), lalu disimpan 3 jam agar tidak menembak server berulang kali:

| Sumber | Endpoint |
|---|---|
| RemoteOK | `https://remoteok.com/api` |
| Remotive | `https://remotive.com/api/remote-jobs` |
| Jobicy | `https://jobicy.com/api/v2/remote-jobs` (termasuk `&geo=indonesia`) |
| Arbeitnow | `https://www.arbeitnow.com/api/job-board-api` |
| AI Training Pay | `https://www.aitrainingpay.com/api/v1/roles` — API dibatasi 25 baris per panggilan, jadi dipanggil berfilter per bidang; tombol **Muat semua lowongan** mengambil `/data/roles.json` (±3,6 MB, seluruh lowongan terbuka) |

Data AI Training Pay dipakai di bawah lisensi **CC BY 4.0** — atribusi ditampilkan di halaman AI Training.
Melamar selalu dilakukan di situs sumber, bukan di situs ini.

**Lowongan dalam negeri masih data contoh**: perusahaan, alamat, email, nomor dan nama pemilik dibuat
untuk memperagakan alurnya, bukan perusahaan sungguhan. Ganti lewat menu **Data → Masukkan data sendiri (JSON)**;
formatnya ada di tombol *Lihat contoh formatnya*.

## Berkas

```
index.html
css/app.css
js/data.js         data contoh dalam negeri (24 kota, 128 perusahaan, 283 iklan)
js/live.js         penarik bursa remote internasional
js/aitraining.js   penarik AI Training Pay
js/email.js        penyusun email lamaran (Indonesia + Inggris) & pesan WhatsApp
js/app.js          mesin aplikasi: rute, tampilan, favorit, saringan
```

Tanpa build. Semua tersimpan di `localStorage`:
`amatu.loker.fav`, `amatu.loker.profil`, `amatu.loker.data`, `amatu.loker.live`, `amatu.loker.ai`, `amatu.loker.tema`
(ikut tersinkron ke akun Portal AMATU lewat `/amatu.js`).

## Catatan

- Profil pelamar tidak pernah dikirim ke mana pun; isinya hanya dipakai menyusun teks di perangkat Anda.
- Surat yang dihasilkan sebaiknya dibaca ulang dan disunting. Yang disunting sendiri selalu terbaca lebih jujur.
- Lowongan yang sah tidak pernah memungut biaya.
