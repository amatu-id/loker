/* Amatu Loker — penyusun email lamaran.
   Kalimatnya ditulis tangan, bukan hasil template kaku: tiap bagian punya beberapa versi
   yang dipilih dari angka acak bawaan lowongan, supaya dua lamaran tidak terdengar sama persis. */
(function (w) {
  'use strict';

  /* angka acak yang stabil untuk satu lowongan + nada + putaran */
  function seedOf(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0);
  }
  function picker(seed) {
    var s = seed || 1;
    return function (arr) {
      s = (s * 1664525 + 1013904223) >>> 0;
      return arr[s % arr.length];
    };
  }

  function salamWaktu(d) {
    var j = (d || new Date()).getHours();
    if (j < 11) return 'Selamat pagi';
    if (j < 15) return 'Selamat siang';
    if (j < 18) return 'Selamat sore';
    return 'Selamat malam';
  }

  function rapikan(t) {
    return String(t || '').trim().replace(/\s+/g, ' ');
  }
  function hurufKecilAwal(t) {
    t = rapikan(t);
    if (!t) return t;
    /* hanya turunkan kata biasa: SMK, S1, D3, PT dan nama diri dibiarkan */
    if (!/^[A-Z][a-z]/.test(t)) return t;
    return t.charAt(0).toLowerCase() + t.slice(1);
  }

  /* buang kata kerja pembuka syarat supaya sisanya jadi frasa benda yang enak dirangkai */
  var AWALAN = /^(paham|menguasai|mahir|bisa|mampu|terbiasa|punya|memiliki|menguasai dasar|mengerti|familiar dengan|terbiasa dengan)\s+/i;
  function intiSyarat(t) {
    t = tanpaTitik(t);
    var m = t.match(AWALAN);
    if (m) return t.slice(m[0].length);
    return hurufKecilAwal(t);
  }
  function tanpaTitik(t) { return rapikan(t).replace(/[.。]+$/, ''); }

  function daftarKeahlian(s) {
    return rapikan(s).split(/[,;]+/).map(function (x) { return rapikan(x); }).filter(Boolean);
  }
  function gabung(arr, kata) {
    kata = kata || 'dan';
    if (arr.length === 0) return '';
    if (arr.length === 1) return arr[0];
    return arr.slice(0, -1).join(', ') + ' ' + kata + ' ' + arr[arr.length - 1];
  }

  /* ---------- isi email ---------- */

  function buildMail(profil, loker, pt, opsi) {
    opsi = opsi || {};
    var nada = opsi.nada || 'formal';
    var putaran = opsi.putaran || 0;
    var pick = picker(seedOf(loker.id + '|' + nada + '|' + putaran));

    var nama = rapikan(profil.nama) || '(nama Anda)';
    var kotaSaya = rapikan(profil.kota);
    var telp = rapikan(profil.telepon);
    var surel = rapikan(profil.email);
    var pend = rapikan(profil.pendidikan);
    var lulus = rapikan(profil.lulus);
    var peng = rapikan(profil.pengalaman);
    var skill = daftarKeahlian(profil.keahlian);
    var porto = rapikan(profil.portofolio);
    var mulai = rapikan(profil.mulai);

    var posisi = loker.judul;
    var namaPT = pt.nama;
    var hrdSapa = pt.hrd_sapaan || 'Bapak/Ibu';
    var hrdNama = rapikan(pt.hrd);
    var sapaan = hrdNama ? (hrdSapa + ' ' + hrdNama) : 'Bapak/Ibu';

    var L = [];               /* baris-baris email */
    var p = function (s) { L.push(rapikan(s)); L.push(''); };

    /* --- kepala surat --- */
    if (nada === 'formal') {
      L.push('Kepada Yth.');
      L.push(hrdNama ? (hrdSapa + ' ' + hrdNama) : 'Bapak/Ibu HRD');
      L.push('Bagian Rekrutmen ' + namaPT);
      L.push('di ' + pt.kota);
      L.push('');
    }

    /* --- pembuka --- */
    var sapa = salamWaktu(opsi.waktu);
    if (nada === 'ringkas') {
      p(sapa + ', ' + sapaan + '.');
      p(pick([
        'Saya ' + nama + ', ingin melamar posisi ' + posisi + ' yang sedang dibuka di ' + namaPT + '.',
        'Perkenalkan, saya ' + nama + '. Saya ingin melamar posisi ' + posisi + ' di ' + namaPT + '.',
        'Nama saya ' + nama + '. Saya melamar untuk posisi ' + posisi + ' di ' + namaPT + '.'
      ]));
    } else if (nada === 'hangat') {
      p(sapa + ', ' + sapaan + '.');
      p(pick([
        'Perkenalkan, saya ' + nama + (kotaSaya ? ', tinggal di ' + kotaSaya : '') + '. Saya membaca lowongan ' + posisi + ' di ' + namaPT + ' dan langsung tertarik, jadi saya kirim lamaran ini.',
        'Perkenalkan, nama saya ' + nama + (kotaSaya ? ' dari ' + kotaSaya : '') + '. Saya menemukan lowongan ' + posisi + ' di ' + namaPT + ', dan posisi itu memang yang sedang saya cari.',
        'Nama saya ' + nama + (kotaSaya ? ', domisili ' + kotaSaya : '') + '. Saya melihat ' + namaPT + ' sedang mencari ' + posisi + ', dan saya ingin mencoba melamar.'
      ]));
    } else {
      p(sapa + ', ' + sapaan + '.');
      p(pick([
        'Perkenalkan, saya ' + nama + (kotaSaya ? ', berdomisili di ' + kotaSaya : '') + '. Saya melihat ' + namaPT + ' sedang membuka lowongan ' + posisi + ', dan melalui email ini saya ingin melamar untuk posisi tersebut.',
        'Perkenalkan, nama saya ' + nama + (kotaSaya ? ' dan saya tinggal di ' + kotaSaya : '') + '. Saya ingin mengajukan lamaran untuk posisi ' + posisi + ' yang sedang dibuka di ' + namaPT + '.',
        'Perkenalkan, saya ' + nama + (kotaSaya ? ' dari ' + kotaSaya : '') + '. Saya bermaksud melamar posisi ' + posisi + ' di ' + namaPT + ' yang lowongannya sedang terbuka.'
      ]));
    }

    /* --- latar belakang --- */
    var latar = [];
    if (pend) {
      latar.push(pick([
        'Latar belakang pendidikan saya ' + hurufKecilAwal(tanpaTitik(pend)) + (lulus ? ', lulus tahun ' + lulus : '') + '.',
        'Saya lulusan ' + hurufKecilAwal(tanpaTitik(pend)) + (lulus ? ' tahun ' + lulus : '') + '.',
        'Pendidikan terakhir saya ' + hurufKecilAwal(tanpaTitik(pend)) + (lulus ? ' (' + lulus + ')' : '') + '.'
      ]));
    }
    if (peng) {
      latar.push(tanpaTitik(peng) + '.');
    } else if (pend) {
      latar.push(pick([
        'Saya belum punya pengalaman kerja penuh waktu, jadi saya memulai dari posisi ini dan siap belajar dari awal.',
        'Pengalaman kerja saya memang belum banyak, tetapi saya cepat menyesuaikan diri dan tidak keberatan dibimbing dari dasar.'
      ]));
    }
    if (latar.length) p(latar.join(' '));

    /* --- kecocokan dengan syarat lowongan --- */
    var syarat = (loker.syarat || []).slice();
    var s1 = syarat.length ? tanpaTitik(syarat[0]) : '';
    var s2 = syarat.length > 1 ? tanpaTitik(syarat[1]) : '';
    var cocok = [];
    if (s1) {
      cocok.push(pick([
        'Di iklannya ada syarat: ' + s1 + '. Syarat itu saya penuhi.',
        'Salah satu syarat yang ditulis: ' + s1 + '. Itu sesuai dengan latar belakang saya.',
        'Saya baca syaratnya: ' + s1 + '. Bagian itu sudah terpenuhi dari sisi saya.'
      ]));
    }
    if (s2 && nada !== 'ringkas') {
      cocok.push(pick([
        'Untuk ' + intiSyarat(s2) + ', saya juga sudah terbiasa.',
        'Soal ' + intiSyarat(s2) + ', saya tidak ada kendala.',
        'Untuk ' + intiSyarat(s2) + ' pun saya siap.'
      ]));
    }
    if (skill.length) {
      cocok.push(pick([
        'Keahlian yang paling sering saya pakai: ' + gabung(skill.slice(0, 4)) + '.',
        'Yang saya kuasai antara lain ' + gabung(skill.slice(0, 4)) + '.',
        'Kemampuan saya ada di ' + gabung(skill.slice(0, 4)) + '.'
      ]));
    }
    if (cocok.length) p(cocok.join(' '));

    /* --- penutup --- */
    var tutup = [];
    tutup.push(pick([
      'CV dan berkas pendukung saya lampirkan di email ini.',
      'Saya lampirkan CV beserta berkas pendukungnya.',
      'CV saya sertakan sebagai lampiran email ini.'
    ]));
    if (porto) {
      tutup.push(pick([
        'Contoh hasil kerja saya bisa dilihat di ' + porto + '.',
        'Portofolio saya ada di ' + porto + '.',
        'Untuk contoh pekerjaan, silakan lihat ' + porto + '.'
      ]));
    }
    if (mulai) {
      tutup.push(pick([
        'Saya bisa mulai bekerja ' + hurufKecilAwal(tanpaTitik(mulai)) + '.',
        'Kalau diterima, saya siap mulai ' + hurufKecilAwal(tanpaTitik(mulai)) + '.'
      ]));
    }
    tutup.push(pick([
      'Kalau ada yang perlu ditanyakan lebih dulu, saya bisa dihubungi di ' + (telp || '(nomor Anda)') + ' atau lewat balasan email ini.',
      'Saya siap dihubungi di ' + (telp || '(nomor Anda)') + ' atau lewat email ini kalau ada yang ingin ditanyakan.',
      'Untuk keperluan wawancara atau pertanyaan lain, nomor saya ' + (telp || '(nomor Anda)') + '.'
    ]));
    p(tutup.join(' '));

    p(pick([
      'Terima kasih sudah menyempatkan membaca lamaran saya.',
      'Terima kasih atas waktu dan perhatiannya.',
      'Terima kasih sebelumnya atas waktunya.'
    ]));

    /* --- tanda tangan --- */
    L.push('Hormat saya,');
    L.push(nama);
    var kaki = [];
    if (telp) kaki.push(telp);
    if (surel) kaki.push(surel);
    if (kaki.length) L.push(kaki.join(' · '));

    var isi = L.join('\n').replace(/\n{3,}/g, '\n\n').trim();

    var subjek = pick([
      'Lamaran Kerja — ' + posisi + ' — ' + nama,
      'Lamaran Pekerjaan ' + posisi + ' a.n. ' + nama,
      'Lamaran ' + posisi + ' — ' + nama
    ]);

    return { subjek: subjek, isi: isi, tujuan: pt.email };
  }

  /* ---------- pesan WhatsApp singkat ---------- */
  function buildWA(profil, loker, pt, opsi) {
    opsi = opsi || {};
    var pick = picker(seedOf(loker.id + '|wa|' + (opsi.putaran || 0)));
    var nama = rapikan(profil.nama) || '(nama Anda)';
    var kota = rapikan(profil.kota);
    var sapa = salamWaktu(opsi.waktu);
    var hrdNama = rapikan(pt.hrd);
    var sapaan = hrdNama ? ((pt.hrd_sapaan || 'Bapak/Ibu') + ' ' + hrdNama) : 'Bapak/Ibu';

    var baris = [];
    baris.push(sapa + ', ' + sapaan + '. Mohon maaf mengganggu waktunya.');
    baris.push('');
    baris.push(pick([
      'Saya ' + nama + (kota ? ' dari ' + kota : '') + '. Saya melihat ' + pt.nama + ' sedang membuka lowongan ' + loker.judul + '.',
      'Perkenalkan, saya ' + nama + (kota ? ', domisili ' + kota : '') + '. Saya ingin menanyakan lowongan ' + loker.judul + ' di ' + pt.nama + '.'
    ]));
    baris.push('');
    baris.push(pick([
      'Apakah lowongannya masih terbuka? Kalau masih, saya ingin mengirimkan CV. Berkasnya dikirim ke email ' + pt.email + ' atau lewat sini?',
      'Boleh saya tanyakan, lowongannya masih dibuka? Kalau masih, saya kirimkan CV ke email ' + pt.email + ' atau langsung lewat WhatsApp ini?'
    ]));
    baris.push('');
    baris.push('Terima kasih sebelumnya.');
    return baris.join('\n');
  }

  /* ---------- surat lamaran bahasa Inggris (lowongan luar negeri / AI training) ---------- */
  function buildMailEN(profil, loker, opsi) {
    opsi = opsi || {};
    var putaran = opsi.putaran || 0;
    var pick = picker(seedOf(loker.id + '|en|' + putaran));

    var nama = rapikan(profil.nama) || '(your name)';
    var kota = rapikan(profil.kota);
    var telp = rapikan(profil.telepon);
    var surel = rapikan(profil.email);
    var pend = rapikan(profil.pendidikan_en) || rapikan(profil.pendidikan);
    var peng = rapikan(profil.pengalaman_en) || rapikan(profil.pengalaman);
    var skill = daftarKeahlian(profil.keahlian);
    var porto = rapikan(profil.portofolio);
    var mulai = rapikan(profil.mulai_en) || '';

    var posisi = loker.judul;
    var pt = loker.perusahaan_nama || loker.platform || 'your team';

    var L = [], p = function (s) { L.push(rapikan(s)); L.push(''); };

    p('Hi ' + pick(['there', 'team', 'there']) + ',');

    p(pick([
      'I would like to apply for the ' + posisi + ' role at ' + pt + '.',
      'I am writing to apply for the ' + posisi + ' position at ' + pt + '.',
      'I am interested in the ' + posisi + ' opening at ' + pt + ' and would like to apply.'
    ]));

    var latar = [];
    if (pend) latar.push(pick(['My background is in ', 'I studied ', 'My training is in ']) + hurufKecilAwal(tanpaTitik(pend)) + '.');
    if (peng) latar.push(tanpaTitik(peng) + '.');
    if (skill.length) {
      latar.push(pick([
        'My main areas are ' + gabung(skill.slice(0, 4), 'and') + '.',
        'I work mainly with ' + gabung(skill.slice(0, 4), 'and') + '.'
      ]));
    }
    if (latar.length) p(latar.join(' '));

    var tutup = [];
    if (kota) {
      tutup.push(pick([
        'I am based in ' + kota + ', Indonesia (UTC+7), and I am used to working with teams in other time zones.',
        'I work from ' + kota + ', Indonesia (UTC+7) and can overlap with most time zones.'
      ]));
    }
    if (mulai) tutup.push('I can start ' + hurufKecilAwal(tanpaTitik(mulai)) + '.');
    if (porto) tutup.push('You can see my work at ' + porto + '.');
    tutup.push(pick([
      'My CV is attached. Happy to answer any questions before the next step.',
      'I have attached my CV. Let me know if you need anything else from me.'
    ]));
    p(tutup.join(' '));

    p('Thank you for your time.');

    L.push('Best regards,');
    L.push(nama);
    var kaki = [];
    if (surel) kaki.push(surel);
    if (telp) kaki.push(telp);
    if (kaki.length) L.push(kaki.join(' · '));

    return {
      subjek: pick([
        'Application — ' + posisi + ' — ' + nama,
        posisi + ' — application from ' + nama,
        'Applying for ' + posisi + ' — ' + nama
      ]),
      isi: L.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
      tujuan: ''
    };
  }

  w.LokerMail = { buildMail: buildMail, buildMailEN: buildMailEN, buildWA: buildWA, salamWaktu: salamWaktu };
})(window);
