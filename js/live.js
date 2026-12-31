/* Amatu Loker — penarik lowongan remote & luar negeri langsung dari bursa kerja publik.
   Semua sumber di bawah mengizinkan pemanggilan dari browser (CORS terbuka).
   Hasilnya disimpan sementara di localStorage supaya halaman tidak menembak server tiap dibuka. */
(function (w) {
  'use strict';

  var KUNCI = 'amatu.loker.live';
  var UMUR_CACHE = 3 * 60 * 60 * 1000;      /* 3 jam */
  var PERKIRAAN_TAYANG = 30;                 /* hari; dipakai hanya untuk perkiraan, bukan batas resmi */

  var SUMBER = [
    {
      id: 'remoteok', nama: 'RemoteOK', situs: 'https://remoteok.com',
      url: 'https://remoteok.com/api',
      ambil: function (d) { return Array.isArray(d) ? d.filter(function (x) { return x && x.id; }) : []; },
      peta: function (j) {
        return {
          id: 'rok-' + j.id,
          judul: j.position || j.title || '',
          perusahaan: j.company || '',
          logo: j.company_logo || j.logo || '',
          lokasi: j.location || 'Remote',
          gaji: gajiDari(j.salary_min, j.salary_max),
          tipe: 'Kontrak / Penuh waktu',
          kategori: (j.tags && j.tags[0]) || '',
          tag: (j.tags || []).slice(0, 8),
          posted: j.date || (j.epoch ? new Date(j.epoch * 1000).toISOString() : ''),
          url: j.url || ('https://remoteok.com/l/' + j.id),
          ringkas: bersih(j.description)
        };
      }
    },
    {
      id: 'remotive', nama: 'Remotive', situs: 'https://remotive.com',
      url: 'https://remotive.com/api/remote-jobs?limit=180',
      ambil: function (d) { return (d && d.jobs) || []; },
      peta: function (j) {
        return {
          id: 'rmv-' + j.id,
          judul: j.title || '',
          perusahaan: j.company_name || '',
          logo: j.company_logo || '',
          lokasi: j.candidate_required_location || 'Anywhere',
          gaji: (j.salary || '').trim(),
          tipe: rapiTipe(j.job_type),
          kategori: j.category || '',
          tag: (j.tags || []).slice(0, 8),
          posted: j.publication_date || '',
          url: j.url || '',
          ringkas: bersih(j.description)
        };
      }
    },
    {
      id: 'jobicy', nama: 'Jobicy', situs: 'https://jobicy.com',
      url: 'https://jobicy.com/api/v2/remote-jobs?count=50',
      ambil: function (d) { return (d && (d.jobs || d.data)) || []; },
      peta: function (j) {
        return {
          id: 'jby-' + j.id,
          judul: j.jobTitle || '',
          perusahaan: j.companyName || '',
          logo: j.companyLogo || '',
          lokasi: j.jobGeo || 'Anywhere',
          gaji: gajiDari(j.annualSalaryMin, j.annualSalaryMax, j.salaryCurrency, 'tahun'),
          tipe: rapiTipe((j.jobType && j.jobType[0]) || ''),
          kategori: (j.jobIndustry && j.jobIndustry[0]) || '',
          tag: [].concat(j.jobLevel || [], j.jobIndustry || []).slice(0, 6),
          posted: j.pubDate || '',
          url: j.url || '',
          ringkas: bersih(j.jobExcerpt || j.jobDescription)
        };
      }
    },
    {
      id: 'jobicy-id', nama: 'Jobicy (filter Indonesia)', situs: 'https://jobicy.com',
      url: 'https://jobicy.com/api/v2/remote-jobs?count=50&geo=indonesia',
      ambil: function (d) { return (d && (d.jobs || d.data)) || []; },
      peta: function (j) {
        return {
          id: 'jid-' + j.id,
          judul: j.jobTitle || '',
          perusahaan: j.companyName || '',
          logo: j.companyLogo || '',
          lokasi: j.jobGeo || 'Indonesia',
          gaji: gajiDari(j.annualSalaryMin, j.annualSalaryMax, j.salaryCurrency, 'tahun'),
          tipe: rapiTipe((j.jobType && j.jobType[0]) || ''),
          kategori: (j.jobIndustry && j.jobIndustry[0]) || '',
          tag: [].concat(j.jobLevel || [], j.jobIndustry || []).slice(0, 6),
          posted: j.pubDate || '',
          url: j.url || '',
          ringkas: bersih(j.jobExcerpt || j.jobDescription)
        };
      }
    },
    {
      id: 'arbeitnow', nama: 'Arbeitnow', situs: 'https://www.arbeitnow.com',
      url: 'https://www.arbeitnow.com/api/job-board-api',
      ambil: function (d) { return (d && d.data) || []; },
      peta: function (j) {
        return {
          id: 'abn-' + (j.slug || ''),
          judul: j.title || '',
          perusahaan: j.company_name || '',
          logo: '',
          lokasi: j.location || (j.remote ? 'Remote (Eropa)' : ''),
          gaji: '',
          tipe: rapiTipe((j.job_types || [])[0] || ''),
          kategori: (j.tags || [])[0] || '',
          tag: (j.tags || []).slice(0, 6),
          posted: j.created_at ? new Date(j.created_at * 1000).toISOString() : '',
          url: j.url || '',
          ringkas: bersih(j.description),
          hanyaRemote: !!j.remote
        };
      }
    }
  ];

  /* ---------- pembantu ---------- */
  function bersih(html) {
    if (!html) return '';
    var t = String(html)
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&hellip;/g, '…').replace(/&mdash;/g, '—').replace(/&ndash;/g, '–')
      .replace(/&rsquo;/g, '\u2019').replace(/&lsquo;/g, '\u2018')
      .replace(/&rdquo;/g, '\u201d').replace(/&ldquo;/g, '\u201c')
      .replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (_, n) {
        var k = parseInt(n, 10); return isFinite(k) ? String.fromCharCode(k) : '';
      })
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ').trim();
    t = t.slice(0, 420).replace(/[\s.,;:–—-]*(?:&[a-z]+)?$/i, '');
    return t;
  }
  function rapiTipe(t) {
    var m = {
      full_time: 'Penuh waktu', 'full-time': 'Penuh waktu', fulltime: 'Penuh waktu',
      part_time: 'Paruh waktu', 'part-time': 'Paruh waktu',
      contract: 'Kontrak', freelance: 'Lepas', internship: 'Magang', temporary: 'Sementara',
      other: '', '': ''
    };
    var k = String(t || '').toLowerCase().trim();
    return m[k] !== undefined ? m[k] : (t ? String(t) : '');
  }
  function gajiDari(a, b, mata, per) {
    a = Number(a) || 0; b = Number(b) || 0;
    if (!a && !b) return '';
    mata = mata || 'USD'; per = per || 'tahun';
    var f = function (n) { return n >= 1000 ? (Math.round(n / 1000) + 'K') : n; };
    if (a && b) return mata + ' ' + f(a) + '–' + f(b) + ' / ' + per;
    return mata + ' ' + f(a || b) + ' / ' + per;
  }

  /* negara dari teks lokasi */
  var NEGARA = [
    [/indonesia/i, 'Indonesia'], [/anywhere|worldwide|global|^remote$/i, 'Terbuka semua negara'],
    [/apac|asia[- ]pacific/i, 'Asia Pasifik'], [/\bapac\b/i, 'Asia Pasifik'],
    [/philippines|filipina/i, 'Filipina'], [/malaysia/i, 'Malaysia'], [/singapore/i, 'Singapura'],
    [/vietnam/i, 'Vietnam'], [/thailand/i, 'Thailand'], [/\bindia\b/i, 'India'],
    [/japan/i, 'Jepang'], [/korea/i, 'Korea'], [/china|hong kong/i, 'Tiongkok & Hong Kong'],
    [/australia|new zealand/i, 'Australia & Selandia Baru'],
    [/united states|\bu\.?s\.?a?\b|\bus\b/i, 'Amerika Serikat'], [/canada/i, 'Kanada'],
    [/united kingdom|\buk\b|england/i, 'Inggris'], [/germany|deutschland/i, 'Jerman'],
    [/netherlands/i, 'Belanda'], [/spain/i, 'Spanyol'], [/france/i, 'Prancis'],
    [/poland/i, 'Polandia'], [/portugal/i, 'Portugal'], [/ireland/i, 'Irlandia'],
    [/emea|europe|\beu\b/i, 'Eropa'], [/latam|latin america|brazil|mexico|argentina/i, 'Amerika Latin'],
    [/africa|nigeria|kenya|egypt/i, 'Afrika'], [/uae|dubai|saudi|qatar|middle east/i, 'Timur Tengah']
  ];
  function negaraDari(lok) {
    var t = String(lok || '').trim();
    if (!t) return 'Tidak disebutkan';
    for (var i = 0; i < NEGARA.length; i++) if (NEGARA[i][0].test(t)) return NEGARA[i][1];
    return t.split(/[,;/]/)[0].trim().slice(0, 28) || 'Tidak disebutkan';
  }

  /* apakah pelamar dari Indonesia kemungkinan boleh melamar */
  function untukIndonesia(lok) {
    var t = String(lok || '').toLowerCase();
    if (!t) return 'mungkin';
    if (/indonesia/.test(t)) return 'ya';
    if (/anywhere|worldwide|global|any country|remote$/.test(t)) return 'ya';
    if (/apac|asia/.test(t)) return 'mungkin';
    if (/only|must be|residents of|based in|eligible to work/.test(t) && !/indonesia/.test(t)) return 'tidak';
    if (/usa|united states|canada|uk|united kingdom|europe|emea|germany|latam|africa|australia/.test(t)) return 'tidak';
    return 'mungkin';
  }

  function hari(a, b) { return Math.round((b - a) / 86400000); }

  function olah(j, sumber) {
    var posted = j.posted ? new Date(j.posted) : null;
    if (posted && isNaN(posted.getTime())) posted = null;
    var kini = new Date();
    var umur = posted ? hari(posted, kini) : null;
    var perkiraan = posted ? new Date(posted.getTime() + PERKIRAAN_TAYANG * 86400000) : null;
    return {
      id: j.id,
      ruang: 'luar',
      judul: j.judul,
      perusahaan_nama: j.perusahaan,
      logo: j.logo,
      lokasi: j.lokasi,
      negara: negaraDari(j.lokasi),
      indo: untukIndonesia(j.lokasi),
      mode: 'Remote',
      tipe: j.tipe || 'Tidak disebutkan',
      gaji: j.gaji || '',
      kategori: j.kategori || '',
      tag: j.tag || [],
      posted: posted ? posted.toISOString().slice(0, 10) : '',
      umur: umur,
      tutup: '',                       /* bursa kerja ini tidak menerbitkan batas lamar */
      tutup_perkiraan: perkiraan ? perkiraan.toISOString().slice(0, 10) : '',
      url: j.url,
      ringkas: j.ringkas,
      sumber: sumber.nama,
      sumber_id: sumber.id,
      sumber_situs: sumber.situs
    };
  }

  /* ---------- ambil ---------- */
  function ambilSatu(s) {
    return fetch(s.url, { headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error(s.nama + ': HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        var baris = s.ambil(d) || [];
        var out = [];
        for (var i = 0; i < baris.length; i++) {
          try {
            var m = s.peta(baris[i]);
            if (!m || !m.judul || !m.perusahaan) continue;
            if (s.id === 'arbeitnow' && !m.hanyaRemote) continue;   /* Arbeitnow campur kantoran */
            out.push(olah(m, s));
          } catch (e) { /* lewati satu baris rusak */ }
        }
        return { ok: true, sumber: s.nama, jumlah: out.length, data: out };
      })
      .catch(function (e) { return { ok: false, sumber: s.nama, pesan: String(e.message || e), data: [] }; });
  }

  function gabungkan(hasil) {
    var semua = [], lihat = {};
    hasil.forEach(function (h) {
      h.data.forEach(function (j) {
        var kunci = (j.judul + '|' + j.perusahaan_nama).toLowerCase().replace(/\s+/g, '');
        if (lihat[kunci]) return;
        lihat[kunci] = 1; semua.push(j);
      });
    });
    semua.sort(function (a, b) { return (b.posted || '').localeCompare(a.posted || ''); });
    return semua;
  }

  function simpan(paket) {
    try { localStorage.setItem(KUNCI, JSON.stringify(paket)); } catch (e) { /* kuota penuh: lewati */ }
  }
  function baca() {
    try { return JSON.parse(localStorage.getItem(KUNCI) || 'null'); } catch (e) { return null; }
  }

  /* muat(paksa) -> Promise({waktu, data, laporan}) */
  function muat(paksa) {
    var cache = baca();
    if (!paksa && cache && cache.waktu && (Date.now() - cache.waktu) < UMUR_CACHE && cache.data && cache.data.length) {
      return Promise.resolve(Object.assign({}, cache, { dariCache: true }));
    }
    return Promise.all(SUMBER.map(ambilSatu)).then(function (hasil) {
      var data = gabungkan(hasil);
      if (!data.length && cache && cache.data && cache.data.length) {
        return Object.assign({}, cache, { dariCache: true, laporanBaru: hasil.map(ringkasLaporan) });
      }
      var paket = {
        waktu: Date.now(),
        data: data,
        laporan: hasil.map(ringkasLaporan)
      };
      simpan(paket);
      return paket;
    });
  }
  function ringkasLaporan(h) {
    return { sumber: h.sumber, ok: h.ok, jumlah: h.jumlah || 0, pesan: h.pesan || '' };
  }

  w.LokerLive = {
    muat: muat,
    cache: baca,
    negaraDari: negaraDari,
    untukIndonesia: untukIndonesia,
    PERKIRAAN_TAYANG: PERKIRAAN_TAYANG,
    sumber: SUMBER.map(function (s) { return { nama: s.nama, situs: s.situs }; })
  };
})(window);
