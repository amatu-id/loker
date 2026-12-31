/* Amatu Loker — lowongan AI training / AI data work dari AI Training Pay.
   Sumber: https://www.aitrainingpay.com — API publik tanpa kunci, CORS terbuka, data CC BY 4.0.
   Dua cara muat:
     muatCepat()  → beberapa panggilan API berfilter (25 baris per panggilan), ringan, hasilnya disimpan.
     muatPenuh()  → berkas data terbuka berisi seluruh lowongan (±3,6 MB), hanya di memori, tidak disimpan. */
(function (w) {
  'use strict';

  var ASAL = 'https://www.aitrainingpay.com';
  var API = ASAL + '/api/v1/roles';
  var PENUH = ASAL + '/data/roles.json';
  var KUNCI = 'amatu.loker.ai';
  var UMUR_CACHE = 3 * 60 * 60 * 1000;

  /* bidang yang ada di sumber, dengan nama Indonesia */
  var BIDANG = {
    'medicine': 'Kedokteran & kesehatan',
    'languages': 'Bahasa & penerjemahan',
    'software': 'Perangkat lunak & koding',
    'engineering': 'Teknik',
    'generalist': 'Umum (tanpa keahlian khusus)',
    'voice-audio': 'Suara & audio',
    'finance': 'Keuangan & akuntansi',
    'law': 'Hukum',
    'data': 'Data & analitik',
    'security': 'Keamanan & pertahanan',
    'ml-ai': 'Machine learning & AI',
    'physics': 'Fisika',
    'chemistry': 'Kimia',
    'biology': 'Biologi',
    'math': 'Matematika',
    'design-media': 'Desain & media',
    'business': 'Bisnis',
    'education': 'Pendidikan',
    'energy-earth': 'Energi & kebumian',
    'writing': 'Penulisan',
    'psychology': 'Psikologi',
    'agriculture': 'Pertanian',
    'other': 'Lainnya'
  };

  /* panggilan yang dijalankan bersamaan untuk muat cepat.
     Tiap panggilan mengembalikan paling banyak 25 baris berbayaran tertinggi. */
  function daftarPanggilan() {
    var p = [];
    /* yang terbuka untuk Indonesia, dari berbagai bidang */
    Object.keys(BIDANG).forEach(function (f) {
      p.push({ q: 'country=Indonesia&field=' + encodeURIComponent(f), label: BIDANG[f] });
    });
    /* tambahan umum */
    p.push({ q: 'country=Indonesia', label: 'Terbuka untuk Indonesia' });
    p.push({ q: 'country=Indonesia&min_hourly=50', label: 'Bayaran tinggi' });
    p.push({ q: 'remote_only=true', label: 'Remote' });
    p.push({ q: '', label: 'Bayaran tertinggi' });
    return p;
  }

  function hariDari(iso) {
    if (!iso) return null;
    var d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return null;
    return Math.round((Date.now() - d.getTime()) / 86400000);
  }

  function lokasiRingkas(lok) {
    var t = String(lok || '').trim();
    if (!t || /^remote$/i.test(t)) return { teks: 'Remote, tanpa batas negara', jumlah: 0, indo: 'ya' };
    var bagian = t.split(';').map(function (x) { return x.trim(); }).filter(Boolean);
    var adaIndo = bagian.some(function (x) { return /indonesia/i.test(x); });
    if (bagian.length === 1) {
      return { teks: 'Remote, ' + bagian[0], jumlah: 1, indo: adaIndo ? 'ya' : 'tidak' };
    }
    return {
      teks: 'Remote, ' + bagian.length + ' negara' + (adaIndo ? ' (termasuk Indonesia)' : ''),
      jumlah: bagian.length,
      daftar: bagian,
      indo: adaIndo ? 'ya' : 'tidak'
    };
  }

  function bayaran(r) {
    var a = r.pay_min, b = r.pay_max, u = r.pay_unit || 'hour';
    var sat = u === 'hour' ? '/jam' : (u === 'year' ? '/tahun' : (u === 'month' ? '/bulan' : (u === 'task' ? '/tugas' : '/' + u)));
    if (!a && !b) return '';
    if (r.pay_ceiling_only) return 'Hingga USD ' + (b || a) + sat;
    if (a && b && a !== b) return 'USD ' + a + '–' + b + sat;
    return 'USD ' + (a || b) + sat;
  }

  /* kurs hanya untuk gambaran kasar; ditandai "≈" di tampilan */
  var KURS = 18299;
  function rupiahPerBulan(r) {
    var h = r.hourly_max || r.hourly_min || 0;
    if (!h || r.pay_unit !== 'hour') return '';
    var jam = r.hours_per_week ? r.hours_per_week * 4.33 : 160;
    var n = Math.round(h * jam * KURS / 1000000);
    return '≈ Rp ' + n.toLocaleString('id-ID') + ' jt/bulan pada ' + Math.round(jam) + ' jam';
  }

  function olah(r) {
    var lok = lokasiRingkas(r.locations);
    return {
      id: 'atp-' + r.id,
      ruang: 'ai',
      judul: r.title || '',
      perusahaan_nama: r.platform_name || r.platform || '',
      platform: r.platform || '',
      bidang: BIDANG[r.field] || r.field || 'Lainnya',
      bidang_id: r.field || 'other',
      bahasa: r.language || '',
      lokasi: lok.teks,
      negara_daftar: lok.daftar || null,
      negara_jumlah: lok.jumlah,
      indo: lok.indo,
      mode: 'Remote',
      tipe: r.hours_per_week ? (r.hours_per_week + ' jam/minggu') : 'Kontrak / fleksibel',
      gaji: bayaran(r),
      gaji_rp: rupiahPerBulan(r),
      jam_min: r.hourly_min || 0,
      jam_max: r.hourly_max || 0,
      syarat_kredensial: r.credentials_required || '',
      posted: r.posted_at || '',
      umur: hariDari(r.posted_at),
      terpantau: r.first_seen || '',
      tutup: '',                 /* sumber tidak menerbitkan batas lamar */
      url: r.url || (ASAL + '/jobs/' + r.id),
      sumber: 'AI Training Pay',
      sumber_situs: ASAL
    };
  }

  function ambil(url) {
    return fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); });
  }

  function gabung(kumpulan) {
    var out = [], lihat = {};
    kumpulan.forEach(function (arr) {
      (arr || []).forEach(function (r) {
        if (!r || !r.id || lihat[r.id]) return;
        lihat[r.id] = 1; out.push(olah(r));
      });
    });
    out.sort(function (a, b) { return (b.jam_max || 0) - (a.jam_max || 0); });
    return out;
  }

  function simpan(p) { try { localStorage.setItem(KUNCI, JSON.stringify(p)); } catch (e) {} }
  function baca() { try { return JSON.parse(localStorage.getItem(KUNCI) || 'null'); } catch (e) { return null; } }

  function muatCepat(paksa) {
    var c = baca();
    if (!paksa && c && c.waktu && (Date.now() - c.waktu) < UMUR_CACHE && c.data && c.data.length) {
      return Promise.resolve(Object.assign({}, c, { dariCache: true }));
    }
    var panggil = daftarPanggilan();
    var total = 0, catatan = '', gagal = 0;
    return Promise.all(panggil.map(function (p) {
      return ambil(API + (p.q ? '?' + p.q : ''))
        .then(function (d) {
          if (d && typeof d.total === 'number' && !total) total = d.total;
          if (d && d.note && !catatan) catatan = d.note;
          return (d && d.roles) || [];
        })
        .catch(function () { gagal++; return []; });
    })).then(function (hasil) {
      var data = gabung(hasil);
      if (!data.length && c && c.data && c.data.length) return Object.assign({}, c, { dariCache: true });
      var paket = { waktu: Date.now(), data: data, total: total, catatan: catatan, gagal: gagal, penuh: false };
      simpan(paket);
      return paket;
    });
  }

  /* seluruh lowongan; besar, jadi tidak disimpan ke localStorage */
  function muatPenuh(lapor) {
    return fetch(PENUH, { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        if (lapor) lapor('mengunduh');
        return res.json();
      })
      .then(function (d) {
        var r = Array.isArray(d) ? d : (d.roles || d.data || []);
        var data = gabung([r]);
        return { waktu: Date.now(), data: data, total: data.length, penuh: true,
                 catatan: 'Berkas data terbuka AI Training Pay (CC BY 4.0).' };
      });
  }

  w.LokerAI = {
    muatCepat: muatCepat,
    muatPenuh: muatPenuh,
    cache: baca,
    BIDANG: BIDANG,
    ASAL: ASAL,
    KURS: KURS
  };
})(window);
