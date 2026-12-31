/* Amatu Loker — mesin aplikasi */
(function () {
  'use strict';

  /* ================= penyimpanan ================= */
  var K = {
    fav: 'amatu.loker.fav',
    profil: 'amatu.loker.profil',
    data: 'amatu.loker.data',
    tema: 'amatu.loker.tema'
  };
  function ambilJSON(k, bawaan) {
    try { var v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? bawaan : v; }
    catch (e) { return bawaan; }
  }
  function simpanJSON(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) { toast('Penyimpanan penuh, data tidak tersimpan'); return false; }
  }

  var FAV = ambilJSON(K.fav, {});
  var PROFIL = ambilJSON(K.profil, {
    nama: '', kota: '', telepon: '', email: '',
    pendidikan: '', lulus: '', pengalaman: '', keahlian: '', portofolio: '', mulai: '',
    pendidikan_en: '', pengalaman_en: '', mulai_en: ''
  });

  /* ================= data ================= */
  var DATA = ambilJSON(K.data, null) || window.LOKER_DATA;
  var PT = {}, KOTA = {}, LOKER = {};
  var JAUH = {};          /* lowongan luar negeri & AI training yang sudah dimuat */
  var LIVE = null, AI = null;

  function indeks() {
    PT = {}; KOTA = {}; LOKER = {};
    (DATA.perusahaan || []).forEach(function (c) { PT[c.id] = c; });
    (DATA.kota || []).forEach(function (k) { KOTA[k.nama] = k; });
    (DATA.loker || []).forEach(function (j) { LOKER[j.id] = j; });
  }
  indeks();

  /* ================= pembantu ================= */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var view = $('#view'), crumb = $('#crumb');

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function att(s) { return esc(s).replace(/\n/g, ' '); }
  var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function tgl(iso) {
    if (!iso) return '—';
    var d = new Date(String(iso).length <= 10 ? iso + 'T00:00:00' : iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear();
  }
  function hariSelisih(iso) {
    if (!iso) return null;
    var d = new Date(String(iso).length <= 10 ? iso + 'T00:00:00' : iso);
    if (isNaN(d.getTime())) return null;
    var k = new Date(); k.setHours(0, 0, 0, 0);
    return Math.round((d - k) / 86400000);
  }
  function angka(n) { return (Number(n) || 0).toLocaleString('id-ID'); }

  function toast(t) {
    var e = $('#toast'); e.textContent = t; e.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(function () { e.classList.remove('on'); }, 2300);
  }
  function salin(teks, pesan) {
    var t = String(teks == null ? '' : teks);
    function cadangan() {
      var ta = document.createElement('textarea');
      ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast(pesan || 'Disalin'); }
      catch (e) { toast('Gagal menyalin'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(t).then(function () { toast(pesan || 'Disalin'); }, cadangan);
    } else cadangan();
  }

  /* ikon */
  var IK = {
    salin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 5.5h-9a2 2 0 0 0-2 2v9"/></svg>',
    bintang: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 4.3 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4-3.9-3.8 5.4-.8Z"/></svg>',
    surat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.6 6.5 8.4 6 8.4-6"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2c-5.5 0-9.96 4.46-9.96 9.96 0 1.76.46 3.47 1.34 4.98L2 22l5.2-1.36a9.9 9.9 0 0 0 4.84 1.24h.01c5.5 0 9.96-4.46 9.96-9.96 0-2.66-1.04-5.16-2.92-7.04A9.88 9.88 0 0 0 12.04 2Zm0 18.16c-1.5 0-2.97-.4-4.25-1.16l-.3-.18-3.08.8.82-3-.2-.31a8.2 8.2 0 1 1 7.01 3.85Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.8-.23-.09-.39-.13-.56.12-.16.25-.64.8-.78.97-.14.16-.29.18-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.15-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.35-.77-1.84-.2-.49-.4-.42-.56-.43h-.47c-.16 0-.43.06-.65.31-.22.25-.85.84-.85 2.04s.87 2.37 1 2.53c.12.17 1.72 2.63 4.17 3.69.58.25 1.04.4 1.39.52.59.19 1.12.16 1.54.1.47-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.16-.48-.29Z"/></svg>',
    tautan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 11a4.5 4.5 0 0 0-6.4 0l-2.8 2.8a4.5 4.5 0 0 0 6.4 6.4l1.4-1.4"/><path d="M10 13a4.5 4.5 0 0 0 6.4 0l2.8-2.8a4.5 4.5 0 0 0-6.4-6.4L11.4 5.2"/></svg>',
    telp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 3.5h3l1.5 4-2 1.4a12 12 0 0 0 6.1 6.1l1.4-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2Z"/></svg>',
    segar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12a8.5 8.5 0 0 1 14.6-6M20.5 12a8.5 8.5 0 0 1-14.6 6"/><path d="M18.5 3v3.2h-3.2M5.5 21v-3.2h3.2"/></svg>',
    unduh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m0 0 4-4m-4 4-4-4M4.5 19.5h15"/></svg>'
  };
  var IKON_SEKTOR = {
    factory: '<path d="M3 20V10l5 3V10l5 3V10l5 3V20Z"/><path d="M3 20h18"/>',
    crane: '<path d="M5 20V4h3l10 4M8 4l10 4"/><path d="M12 8v5m0 0h3m-3 0H9"/><path d="M3 20h18"/>',
    code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
    cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M3 4h2l2.6 11h11L21 7H6"/>',
    food: '<path d="M6 3v8a2 2 0 0 0 2 2 2 2 0 0 0 2-2V3M8 13v8M17 3c-1.5 1-2 3-2 5s.5 3 2 3v10"/>',
    truck: '<path d="M3 6h11v10H3Z"/><path d="M14 9h4l3 3v4h-7Z"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
    health: '<path d="M12 5v14M5 12h14"/><rect x="3" y="3" width="18" height="18" rx="4"/>',
    school: '<path d="m12 4 9 5-9 5-9-5Z"/><path d="M6 11.5V17c0 1.5 3 3 6 3s6-1.5 6-3v-5.5"/>',
    home: '<path d="m4 11 8-6 8 6v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19Z"/><path d="M10 20v-6h4v6"/>',
    bank: '<path d="m3 9 9-5 9 5M5 9v9m4-9v9m6-9v9m4-9v9M3 20h18"/>',
    car: '<path d="M5 16V11l2-5h10l2 5v5"/><path d="M3 16h18M7 16v2M17 16v2"/><circle cx="8" cy="13" r="1"/><circle cx="16" cy="13" r="1"/>',
    hotel: '<path d="M4 20V6h16v14M4 11h16"/><path d="M8 11V8h3v3"/>',
    leaf: '<path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14Z"/><path d="M12 12 5 19"/>',
    bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6Z"/>'
  };
  function svgSektor(k) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      (IKON_SEKTOR[k] || IKON_SEKTOR.home) + '</svg>';
  }

  /* ================= masa berlaku ================= */
  function masa(j) {
    if (j.tutup) {
      var s = hariSelisih(j.tutup);
      if (s === null) return { teks: 'Batas lamar ' + tgl(j.tutup), kelas: '', lewat: false };
      if (s < 0) return { teks: 'Sudah ditutup ' + tgl(j.tutup), kelas: 'bad', lewat: true };
      if (s === 0) return { teks: 'Tutup hari ini', kelas: 'bad', lewat: false };
      if (s <= 7) return { teks: 'Tutup ' + tgl(j.tutup) + ' · sisa ' + s + ' hari', kelas: 'bad', lewat: false };
      if (s <= 21) return { teks: 'Tutup ' + tgl(j.tutup) + ' · sisa ' + s + ' hari', kelas: 'warn', lewat: false };
      return { teks: 'Tutup ' + tgl(j.tutup) + ' · sisa ' + s + ' hari', kelas: 'ok', lewat: false };
    }
    /* sumber live tidak menerbitkan batas lamar */
    var u = j.umur;
    if (u === null || u === undefined || isNaN(u)) return { teks: 'Batas lamar tidak dicantumkan', kelas: '', lewat: false };
    if (u <= 7) return { teks: 'Diposting ' + (u === 0 ? 'hari ini' : u + ' hari lalu') + ' · kemungkinan besar masih aktif', kelas: 'ok', lewat: false };
    if (u <= 30) return { teks: 'Diposting ' + u + ' hari lalu · biasanya masih aktif', kelas: 'ok', lewat: false };
    if (u <= 60) return { teks: 'Diposting ' + u + ' hari lalu · cek dulu di sumbernya', kelas: 'warn', lewat: false };
    return { teks: 'Diposting ' + u + ' hari lalu · mungkin sudah tidak aktif', kelas: 'bad', lewat: false };
  }

  /* ================= favorit ================= */
  function isFav(id) { return !!FAV[id]; }
  function toggleFav(id, snap) {
    if (FAV[id]) { delete FAV[id]; toast('Dihapus dari favorit'); }
    else { FAV[id] = { t: Date.now(), ruang: (snap && snap.ruang) || 'lokal', snap: snap && snap.ruang !== 'lokal' ? snap : null }; toast('Ditandai favorit'); }
    simpanJSON(K.fav, FAV); hitungFav();
  }
  function hitungFav() { $('#favCount').textContent = Object.keys(FAV).length; }
  function favDaftar() {
    return Object.keys(FAV).map(function (id) {
      var f = FAV[id];
      if (f.ruang === 'lokal' || !f.snap) { var j = LOKER[id]; return j ? { j: j, ruang: 'lokal', t: f.t } : null; }
      return { j: f.snap, ruang: f.ruang, t: f.t };
    }).filter(Boolean).sort(function (a, b) { return b.t - a.t; });
  }

  /* ================= kartu ================= */
  function tombolFav(j, snap) {
    return '<button class="fav' + (isFav(j.id) ? ' on' : '') + '" data-fav="' + att(j.id) + '"' +
      (snap ? ' data-snap="1"' : '') + ' aria-label="Favorit" title="Tandai favorit">' + IK.bintang + '</button>';
  }

  function kartuLoker(j) {
    var c = PT[j.perusahaan] || {};
    var m = masa(j);
    return '<article class="jcard" data-go="#/loker/' + att(j.id) + '">' +
      tombolFav(j) +
      '<h3>' + esc(j.judul) + '</h3>' +
      '<div class="co">' + esc(c.nama || '') + ' · ' + esc(j.kota) + '</div>' +
      '<div class="gaji">' + esc(j.gaji) + '</div>' +
      '<div class="meta">' +
        '<span class="tag ' + modeKelas(j.mode) + '">' + esc(modeLabel(j.mode)) + '</span>' +
        '<span class="tag">' + esc(j.tipe) + '</span>' +
        '<span class="tag">' + esc(j.pendidikan) + '</span>' +
        '<span class="tag">' + esc(j.lowongan) + ' orang</span>' +
      '</div>' +
      '<div class="meta"><span class="tag ' + m.kelas + '">' + esc(m.teks) + '</span></div>' +
      '</article>';
  }

  function kartuJauh(j) {
    var m = masa(j);
    var indo = j.indo === 'ya' ? '<span class="tag ok">Boleh dari Indonesia</span>'
      : j.indo === 'tidak' ? '<span class="tag bad">Indonesia tidak disebut</span>'
      : '<span class="tag warn">Cek syarat negara</span>';
    return '<article class="jcard" data-go="#/jauh/' + att(j.id) + '">' +
      tombolFav(j, true) +
      '<h3>' + esc(j.judul) + '</h3>' +
      '<div class="co">' + esc(j.perusahaan_nama) + ' · ' + esc(j.lokasi) + '</div>' +
      (j.gaji ? '<div class="gaji">' + esc(j.gaji) + '</div>' : '<div class="gaji" style="color:var(--tx3)">Bayaran tidak dicantumkan</div>') +
      (j.gaji_rp ? '<div class="small muted" style="margin-top:2px">' + esc(j.gaji_rp) + '</div>' : '') +
      '<div class="meta">' +
        '<span class="tag ac">Remote</span>' +
        (j.tipe ? '<span class="tag">' + esc(j.tipe) + '</span>' : '') +
        (j.bidang ? '<span class="tag">' + esc(j.bidang) + '</span>' : (j.kategori ? '<span class="tag">' + esc(j.kategori) + '</span>' : '')) +
        indo +
      '</div>' +
      '<div class="meta"><span class="tag ' + m.kelas + '">' + esc(m.teks) + '</span>' +
        '<span class="tag">Sumber: ' + esc(j.sumber) + '</span></div>' +
      '</article>';
  }

  function modeLabel(m) {
    return m === 'Remote' ? 'Remote / WFH' : m === 'Hibrida' ? 'Hibrida (WFH + WFO)' : m === 'WFO' ? 'WFO (di kantor)' : 'Kerja lapangan';
  }
  function modeKelas(m) { return m === 'Remote' ? 'ok' : m === 'Hibrida' ? 'ac' : ''; }

  /* ================= tampilan ================= */
  function setCrumb(bagian) {
    crumb.innerHTML = bagian.map(function (b, i) {
      var akhir = i === bagian.length - 1;
      return (akhir ? '<span class="cur">' + esc(b.t) + '</span>'
        : '<a data-go="' + att(b.h) + '">' + esc(b.t) + '</a>') +
        (akhir ? '' : '<span class="sep">›</span>');
    }).join('');
  }
  function tandaiNav(h) {
    Array.prototype.forEach.call(document.querySelectorAll('#nav button'), function (b) {
      b.classList.toggle('on', b.dataset.go === h);
    });
  }
  function kosong(judul, pesan, aksi) {
    return '<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>' +
      '<h3>' + esc(judul) + '</h3><p>' + esc(pesan) + '</p>' + (aksi || '') + '</div>';
  }

  /* ---------- 1. wilayah ---------- */
  var peta = null, lapisan = null;
  function vWilayah() {
    setCrumb([{ t: 'Peta wilayah' }]); tandaiNav('#/wilayah');
    var kt = (DATA.kota || []).slice().sort(function (a, b) { return b.lowongan - a.lowongan; });
    var totalPt = (DATA.perusahaan || []).length;
    var totalIklan = (DATA.loker || []).length;
    var totalLow = kt.reduce(function (s, k) { return s + k.lowongan; }, 0);
    var totalPen = kt.reduce(function (s, k) { return s + k.pencaker; }, 0);
    var maks = kt.length ? kt[0].lowongan : 1;

    view.innerHTML =
      '<h1>Lowongan kerja per wilayah</h1>' +
      '<p class="sub">Lingkaran di peta sebesar jumlah lowongan yang sedang dibuka. Klik kota untuk melihat perusahaan yang membuka lowongan di sana.</p>' +
      '<div class="stats">' +
        stat('Kota terpantau', angka(kt.length), '') +
        stat('Perusahaan', angka(totalPt), 'sedang membuka lowongan') +
        stat('Iklan lowongan', angka(totalIklan), '') +
        stat('Kebutuhan tenaga', angka(totalLow), 'orang') +
        stat('Pencari kerja', angka(totalPen), 'perkiraan terdaftar') +
        stat('Rasio', (totalPen / Math.max(totalLow, 1)).toFixed(1), 'pencaker per lowongan') +
      '</div>' +
      '<p class="small muted" style="margin:-6px 0 18px">Jumlah pencari kerja adalah perkiraan tingkat kota; jumlah lowongan berasal dari data yang dimuat di sini. Selama masih memakai data contoh, angka rasionya jauh lebih besar daripada keadaan sebenarnya.</p>' +
      '<div class="maprow">' +
        '<div class="mapwrap"><div id="map"></div>' +
          '<div class="legend"><b>Jumlah lowongan</b>' +
            legendaBaris('#38bdf8', '1 – 24') + legendaBaris('#0ea5e9', '25 – 49') +
            legendaBaris('#f59e0b', '50 – 79') + legendaBaris('#f43f5e', '80+') +
          '</div>' +
        '</div>' +
        '<div class="ranklist">' +
          '<div class="rankhead"><b>Wilayah menurut lowongan</b><span>' + kt.length + ' kota</span></div>' +
          kt.map(function (k, i) {
            return '<div class="rank" data-go="#/kota/' + att(k.nama) + '">' +
              '<div class="n">' + (i + 1) + '</div>' +
              '<div><div class="nm">' + esc(k.nama) + '</div><div class="pv">' + esc(k.provinsi) + ' · ' + k.perusahaan + ' perusahaan</div></div>' +
              '<div class="vl">' + angka(k.lowongan) + '</div>' +
              '<div class="bar"><i style="width:' + Math.max(3, Math.round(k.lowongan / maks * 100)) + '%"></i></div>' +
              '</div>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<h2>Semua kota</h2>' +
      '<div class="grid g4">' + kt.map(kartuKota).join('') + '</div>';

    gambarPeta(kt);
  }
  function legendaBaris(w, t) { return '<div><i style="background:' + w + '"></i>' + t + '</div>'; }
  function stat(k, v, d) {
    return '<div class="stat"><div class="k">' + esc(k) + '</div><div class="v">' + esc(v) + '</div>' +
      (d ? '<div class="d">' + esc(d) + '</div>' : '') + '</div>';
  }
  function rasioTeks(r) {
    var n = parseFloat(r);
    if (!isFinite(n)) return String(r || '—');
    return n >= 100 ? angka(Math.round(n)) : n.toFixed(1).replace('.', ',');
  }
  function kartuKota(k) {
    return '<article class="kcard" data-go="#/kota/' + att(k.nama) + '">' +
      '<h3>' + esc(k.nama) + '</h3><div class="pv">' + esc(k.provinsi) + '</div>' +
      '<div class="nums">' +
        '<div><span>Lowongan</span><b>' + angka(k.lowongan) + '</b></div>' +
        '<div><span>Perusahaan</span><b>' + angka(k.perusahaan) + '</b></div>' +
        '<div><span>Rasio</span><b title="' + att(k.rasio + ' pencaker per lowongan') + '">' + rasioTeks(k.rasio) + '</b></div>' +
      '</div></article>';
  }
  function warnaKota(n) { return n >= 80 ? '#f43f5e' : n >= 50 ? '#f59e0b' : n >= 25 ? '#0ea5e9' : '#38bdf8'; }
  function gambarPeta(kt) {
    if (typeof L === 'undefined') {
      var m = document.getElementById('map');
      if (m) m.outerHTML = '<div class="card"><b>Peta tidak dapat dimuat.</b><p class="small muted" style="margin:6px 0 0">Daftar wilayah di samping tetap bisa dipakai.</p></div>';
      return;
    }
    var el = document.getElementById('map');
    if (!el) return;
    peta = L.map(el, { scrollWheelZoom: false, attributionControl: true }).setView([-2.6, 115.0], 4.4);
    var terang = document.documentElement.dataset.theme === 'light';
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_' +
      (terang ? 'Light' : 'Dark') + '_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Ubin peta &copy; Esri, HERE, Garmin, &copy; OpenStreetMap', maxZoom: 12, minZoom: 3
    }).addTo(peta);
    lapisan = L.layerGroup().addTo(peta);
    kt.forEach(function (k) {
      var r = 7 + Math.sqrt(k.lowongan) * 1.9;
      var c = L.circleMarker([k.lat, k.lon], {
        radius: r, color: warnaKota(k.lowongan), weight: 2,
        fillColor: warnaKota(k.lowongan), fillOpacity: .38
      }).addTo(lapisan);
      c.bindPopup('<b>' + esc(k.nama) + '</b><br>' + esc(k.provinsi) +
        '<br>' + angka(k.lowongan) + ' lowongan · ' + k.perusahaan + ' perusahaan' +
        '<br>' + angka(k.pencaker) + ' pencari kerja (rasio ' + k.rasio + ')' +
        '<br><a href="#/kota/' + att(k.nama) + '">Lihat perusahaan →</a>');
      c.on('click', function () { c.openPopup(); });
    });
    var titik = kt.filter(function (k) { return isFinite(k.lat) && isFinite(k.lon); })
      .map(function (k) { return [k.lat, k.lon]; });
    function sela() { var w = el.clientWidth || 600; return w < 520 ? [22, 22] : [48, 48]; }
    setTimeout(function () {
      try {
        peta.invalidateSize();
        if (titik.length > 1) peta.fitBounds(L.latLngBounds(titik), { padding: sela(), maxZoom: 9 });
        else if (titik.length === 1) peta.setView(titik[0], 9);
      } catch (e) {}
    }, 120);
    if (!peta._pasUkuran) {
      peta._pasUkuran = true;
      window.addEventListener('resize', function () {
        if (!peta || !document.getElementById('map')) return;
        try {
          peta.invalidateSize();
          if (titik.length > 1) peta.fitBounds(L.latLngBounds(titik), { padding: sela(), maxZoom: 9 });
        } catch (e) {}
      });
    }
  }

  /* ---------- 2. kota ---------- */
  function vKota(nama) {
    var k = KOTA[nama];
    if (!k) return (view.innerHTML = kosong('Kota tidak ditemukan', 'Pilih kota dari peta wilayah.'));
    setCrumb([{ t: 'Peta wilayah', h: '#/wilayah' }, { t: nama }]); tandaiNav('#/wilayah');
    var pts = (DATA.perusahaan || []).filter(function (c) { return c.kota === nama; });
    var jbs = (DATA.loker || []).filter(function (j) { return j.kota === nama; });
    view.innerHTML =
      '<h1>' + esc(nama) + '</h1>' +
      '<p class="sub">' + esc(k.provinsi) + ' · ' + pts.length + ' perusahaan sedang membuka ' + jbs.length + ' iklan lowongan untuk ' + angka(k.lowongan) + ' orang.</p>' +
      '<div class="stats">' +
        stat('Perusahaan', angka(pts.length), '') +
        stat('Iklan lowongan', angka(jbs.length), '') +
        stat('Kebutuhan tenaga', angka(k.lowongan), 'orang') +
        stat('Pencari kerja', angka(k.pencaker), 'perkiraan') +
        stat('Rasio', k.rasio, 'pencaker per lowongan') +
      '</div>' +
      '<h2>Perusahaan yang membuka lowongan</h2>' +
      '<div class="grid g3">' + pts.map(function (c) {
        var n = jbs.filter(function (j) { return j.perusahaan === c.id; });
        var orang = n.reduce(function (s, j) { return s + j.lowongan; }, 0);
        return '<article class="ccard" data-go="#/pt/' + att(c.id) + '">' +
          '<div class="row" style="flex-wrap:nowrap"><div class="ava">' + svgSektor(c.ikon) + '</div>' +
          '<div style="min-width:0"><h3>' + esc(c.nama) + '</h3>' +
          '<div class="small muted">' + esc(c.sektor) + ' · ' + esc(c.karyawan) + ' karyawan</div></div></div>' +
          '<div class="meta"><span class="tag ac">' + n.length + ' posisi</span>' +
          '<span class="tag">' + orang + ' orang dibutuhkan</span></div></article>';
      }).join('') +
      '</div>' +
      '<h2>Semua lowongan di ' + esc(nama) + '</h2>' +
      '<div class="grid g3">' + jbs.map(kartuLoker).join('') + '</div>';
  }

  /* ---------- 3. perusahaan ---------- */
  function vPT(id) {
    var c = PT[id];
    if (!c) return (view.innerHTML = kosong('Perusahaan tidak ditemukan', 'Kembali ke peta wilayah.'));
    setCrumb([{ t: 'Peta wilayah', h: '#/wilayah' }, { t: c.kota, h: '#/kota/' + c.kota }, { t: c.nama }]);
    tandaiNav('#/wilayah');
    var jbs = (DATA.loker || []).filter(function (j) { return j.perusahaan === id; });
    view.innerHTML =
      '<div class="panel"><div class="hero">' +
        '<div class="ava">' + svgSektor(c.ikon) + '</div>' +
        '<div style="min-width:0"><h1>' + esc(c.nama) + '</h1>' +
        '<p class="sub" style="margin:4px 0 0">' + esc(c.tentang) + '</p>' +
        '<div class="meta" style="margin-top:10px"><span class="tag ac">' + esc(c.sektor) + '</span>' +
        '<span class="tag">' + esc(c.kota) + ', ' + esc(c.provinsi) + '</span>' +
        '<span class="tag">' + esc(c.karyawan) + ' karyawan</span>' +
        '<span class="tag">Berdiri ' + esc(c.berdiri) + '</span></div></div>' +
      '</div></div>' +
      '<h2>Lowongan yang sedang dibuka (' + jbs.length + ')</h2>' +
      '<div class="grid g3">' + (jbs.length ? jbs.map(kartuLoker).join('') : kosong('Belum ada lowongan', 'Perusahaan ini sedang tidak membuka lowongan.')) + '</div>';
  }

  /* ---------- 4. detail lowongan lokal ---------- */
  function barisSalin(label, nilai, extra) {
    if (!nilai) return '';
    return '<div class="copyline"><span class="lb">' + esc(label) + '</span>' +
      '<span class="vl">' + esc(nilai) + '</span>' +
      (extra || '') +
      '<button data-salin="' + att(nilai) + '" title="Salin ' + att(label) + '">' + IK.salin + '</button></div>';
  }
  function vLoker(id) {
    var j = LOKER[id];
    if (!j) return (view.innerHTML = kosong('Lowongan tidak ditemukan', 'Mungkin data sudah diganti.'));
    var c = PT[j.perusahaan] || {};
    setCrumb([{ t: 'Peta wilayah', h: '#/wilayah' }, { t: j.kota, h: '#/kota/' + j.kota },
      { t: c.nama || '', h: '#/pt/' + j.perusahaan }, { t: j.judul }]);
    tandaiNav('#/wilayah');
    var m = masa(j);
    var waLink = 'https://wa.me/' + String(c.wa || '').replace(/[^0-9]/g, '').replace(/^0/, '62');

    view.innerHTML = '<div class="detail"><div>' +
      '<div class="panel"><div class="hero">' +
        '<div class="ava">' + svgSektor(c.ikon) + '</div>' +
        '<div style="min-width:0"><h1>' + esc(j.judul) + '</h1>' +
        '<div class="muted" style="margin-top:3px">' + esc(c.nama) + ' · ' + esc(j.kota) + ', ' + esc(j.provinsi) + '</div>' +
        '<div class="gaji" style="font-size:18px;margin-top:9px;color:var(--ok);font-weight:800">' + esc(j.gaji) + '</div>' +
        '<div class="meta" style="margin-top:10px">' +
          '<span class="tag ' + modeKelas(j.mode) + '">' + esc(modeLabel(j.mode)) + '</span>' +
          '<span class="tag">' + esc(j.tipe) + '</span>' +
          '<span class="tag">' + esc(j.pendidikan) + '</span>' +
          '<span class="tag">' + esc(j.pengalaman) + '</span>' +
          '<span class="tag ac">Butuh ' + j.lowongan + ' orang</span>' +
          '<span class="tag ' + m.kelas + '">' + esc(m.teks) + '</span>' +
        '</div></div></div></div>' +

      '<div class="pcols"><div class="panel"><h2>Tanggung jawab</h2><ul class="list">' +
        (j.tugas || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' +

      '<div class="panel"><h2>Kualifikasi</h2><ul class="list">' +
        (j.syarat || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div></div>' +

      '<div class="pcols"><div class="panel"><h2>Yang didapat</h2><div class="row">' +
        (j.benefit || []).map(function (b) { return '<span class="tag ok">' + esc(b) + '</span>'; }).join('') +
      '</div></div>' +

      '<div class="panel"><h2>Proses lamaran</h2><p class="sub" style="margin:0">' + esc(j.catatan) + '</p>' +
        '<dl class="kv" style="margin-top:14px">' +
          '<dt>Diposting</dt><dd>' + tgl(j.posted) + '</dd>' +
          '<dt>Batas lamar</dt><dd>' + tgl(j.tutup) + ' <span class="tag ' + m.kelas + '">' + esc(m.teks) + '</span></dd>' +
          '<dt>Cara kerja</dt><dd>' + esc(modeLabel(j.mode)) + '</dd>' +
        '</dl></div></div>' +

      '<div class="panel"><h2>Data perusahaan</h2>' +
        '<dl class="kv">' +
          '<dt>Nama</dt><dd>' + esc(c.nama) + '</dd>' +
          '<dt>Bidang usaha</dt><dd>' + esc(c.sektor) + '</dd>' +
          '<dt>Alamat</dt><dd>' + esc(c.alamat) + '</dd>' +
          '<dt>Pemilik</dt><dd>' + esc(c.owner_sapaan) + ' ' + esc(c.owner) + '</dd>' +
          '<dt>Kontak HRD</dt><dd>' + esc(c.hrd_sapaan) + ' ' + esc(c.hrd) + '</dd>' +
          '<dt>Jam kerja</dt><dd>' + esc(c.jam) + '</dd>' +
          '<dt>Jumlah karyawan</dt><dd>' + esc(c.karyawan) + '</dd>' +
          '<dt>Berdiri</dt><dd>' + esc(c.berdiri) + '</dd>' +
          '<dt>Situs</dt><dd>' + esc(c.situs) + '</dd>' +
        '</dl>' +
        '<h2 style="margin-top:18px">Kontak untuk melamar</h2>' +
        barisSalin('Email', c.email) +
        barisSalin('WhatsApp', c.wa) +
        barisSalin('Telepon', c.telepon) +
        barisSalin('Alamat', c.alamat) +
      '</div>' +

      '</div><div><div class="sticky">' +
        '<div class="panel"><div class="actions">' +
          '<button class="btn ' + (isFav(j.id) ? 'gold' : 'pri') + '" data-fav="' + att(j.id) + '" data-besar="1">' + IK.bintang +
            '<span>' + (isFav(j.id) ? 'Sudah difavoritkan' : 'Tandai favorit') + '</span></button>' +
          '<button class="btn" data-go="#/surat/' + att(j.id) + '">' + IK.surat + 'Buat email lamaran</button>' +
          '<button class="btn" data-salin="' + att(c.email) + '">' + IK.salin + 'Salin email HRD</button>' +
          '<button class="btn" data-salin="' + att(c.wa) + '">' + IK.salin + 'Salin nomor WhatsApp</button>' +
          '<a class="btn wa" href="' + att(waLink) + '" target="_blank" rel="noopener">' + IK.wa + 'Chat WhatsApp</a>' +
          '<a class="btn" href="mailto:' + att(c.email) + '?subject=' + encodeURIComponent('Lamaran Kerja — ' + j.judul) + '">' + IK.surat + 'Buka aplikasi email</a>' +
        '</div></div>' +
      '</div></div></div>';
  }

  /* ---------- 5. cari & filter (lokal) ---------- */
  var filter = { q: '', kota: '', sektor: '', mode: '', tipe: '', urut: 'baru', aktifSaja: true };
  function semuaLokal() { return (DATA.loker || []); }
  function terapkanFilter(arr) {
    var q = filter.q.trim().toLowerCase();
    var out = arr.filter(function (j) {
      var c = PT[j.perusahaan] || {};
      if (filter.kota && j.kota !== filter.kota) return false;
      if (filter.sektor && j.sektor !== filter.sektor) return false;
      if (filter.mode && j.mode !== filter.mode) return false;
      if (filter.tipe && j.tipe !== filter.tipe) return false;
      if (filter.aktifSaja && masa(j).lewat) return false;
      if (q) {
        var t = (j.judul + ' ' + c.nama + ' ' + j.kota + ' ' + j.sektor + ' ' + j.pendidikan + ' ' +
          (j.syarat || []).join(' ') + ' ' + (j.tugas || []).join(' ')).toLowerCase();
        if (t.indexOf(q) < 0) return false;
      }
      return true;
    });
    out.sort(function (a, b) {
      if (filter.urut === 'gaji') return (b.gaji_max || 0) - (a.gaji_max || 0);
      if (filter.urut === 'tutup') return String(a.tutup).localeCompare(String(b.tutup));
      return String(b.posted).localeCompare(String(a.posted));
    });
    return out;
  }
  function barisFilter() {
    var kota = (DATA.kota || []).map(function (k) { return k.nama; }).sort();
    var sektor = Object.keys((DATA.loker || []).reduce(function (a, j) { a[j.sektor] = 1; return a; }, {})).sort();
    var tipe = Object.keys((DATA.loker || []).reduce(function (a, j) { a[j.tipe] = 1; return a; }, {})).sort();
    function sel(id, label, opsi, nilai) {
      return '<select data-f="' + id + '"><option value="">' + esc(label) + '</option>' +
        opsi.map(function (o) {
          var v = typeof o === 'string' ? o : o.v, t = typeof o === 'string' ? o : o.t;
          return '<option value="' + att(v) + '"' + (nilai === v ? ' selected' : '') + '>' + esc(t) + '</option>';
        }).join('') + '</select>';
    }
    return '<div class="filters">' +
      sel('kota', 'Semua kota', kota, filter.kota) +
      sel('sektor', 'Semua bidang', sektor, filter.sektor) +
      sel('mode', 'Semua cara kerja', [
        { v: 'Remote', t: 'Remote / WFH' }, { v: 'Hibrida', t: 'Hibrida' },
        { v: 'WFO', t: 'WFO (di kantor)' }, { v: 'Lapangan', t: 'Kerja lapangan' }], filter.mode) +
      sel('tipe', 'Semua jenis', tipe, filter.tipe) +
      sel('urut', 'Urutkan', [{ v: 'baru', t: 'Terbaru' }, { v: 'gaji', t: 'Gaji tertinggi' }, { v: 'tutup', t: 'Paling dekat tutup' }], filter.urut) +
      '<label class="swt"><input type="checkbox" data-f="aktifSaja"' +
        (filter.aktifSaja ? ' checked' : '') + '>Sembunyikan yang sudah ditutup</label>' +
      '</div>';
  }
  function vCari() {
    setCrumb([{ t: 'Cari lowongan' }]); tandaiNav('#/cari');
    var hasil = terapkanFilter(semuaLokal());
    view.innerHTML = '<h1>Cari lowongan</h1>' +
      '<p class="sub">' + angka(hasil.length) + ' iklan lowongan cocok dengan saringan Anda.</p>' +
      barisFilter() +
      (hasil.length ? '<div class="grid g3">' + hasil.map(kartuLoker).join('') + '</div>'
        : kosong('Tidak ada yang cocok', 'Coba longgarkan saringannya.'));
  }

  /* ---------- 6. remote / WFH / WFO ---------- */
  function vMode(pilih) {
    setCrumb([{ t: 'Remote, WFH & WFO' }]); tandaiNav('#/mode');
    var daftar = semuaLokal().filter(function (j) { return !masa(j).lewat; });
    var hitung = daftar.reduce(function (a, j) { a[j.mode] = (a[j.mode] || 0) + 1; return a; }, {});
    var aktif = pilih || filter.mode || '';
    var hasil = aktif ? daftar.filter(function (j) { return j.mode === aktif; }) : daftar;
    hasil = hasil.slice().sort(function (a, b) { return (b.gaji_max || 0) - (a.gaji_max || 0); });

    view.innerHTML = '<h1>Remote, WFH &amp; WFO</h1>' +
      '<p class="sub">Lowongan dalam negeri dikelompokkan menurut cara kerjanya. Untuk pekerjaan remote dari perusahaan luar negeri, buka menu <b>Luar negeri</b> atau <b>AI Training</b>.</p>' +
      '<div class="stats">' +
        stat('Remote / WFH', angka(hitung.Remote || 0), 'kerja dari mana saja') +
        stat('Hibrida', angka(hitung.Hibrida || 0), 'campur kantor & rumah') +
        stat('WFO', angka(hitung.WFO || 0), 'penuh di kantor') +
        stat('Lapangan', angka(hitung.Lapangan || 0), 'di luar kantor') +
      '</div>' +
      '<div class="chips" style="margin:18px 0 16px">' +
        ['', 'Remote', 'Hibrida', 'WFO', 'Lapangan'].map(function (m) {
          return '<button class="chip' + (aktif === m ? ' on' : '') + '" data-mode="' + att(m) + '">' +
            (m === '' ? 'Semua' : modeLabel(m)) + '</button>';
        }).join('') +
      '</div>' +
      (hasil.length ? '<div class="grid g3">' + hasil.map(kartuLoker).join('') + '</div>'
        : kosong('Belum ada', 'Tidak ada lowongan dengan cara kerja ini.'));
  }

  /* ---------- 7. luar negeri (bursa remote) ---------- */
  function kepalaSumber(paket, aksi, catatan) {
    var w = paket && paket.waktu ? new Date(paket.waktu) : null;
    var jam = w ? w.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
    return '<div class="card" style="margin-bottom:16px"><div class="spread">' +
      '<div style="min-width:0"><b>Diperbarui ' + esc(jam) + '</b>' +
      '<div class="small muted" style="margin-top:3px">' + (catatan || '') + '</div></div>' +
      '<div class="row">' + aksi + '</div></div></div>';
  }

  function vLuar() {
    setCrumb([{ t: 'Luar negeri' }]); tandaiNav('#/luar');
    view.innerHTML = '<h1>Lowongan remote luar negeri</h1>' +
      '<p class="sub">Ditarik langsung dari bursa kerja remote: RemoteOK, Remotive, Jobicy dan Arbeitnow. Memuat…</p>' +
      '<div class="card">Mengambil data terbaru…</div>';
    window.LokerLive.muat(false).then(function (p) { LIVE = p; gambarLuar(); })
      .catch(function (e) {
        view.innerHTML = '<h1>Lowongan remote luar negeri</h1>' +
          kosong('Gagal memuat', 'Tidak bisa menghubungi bursa kerja. Periksa koneksi lalu coba lagi.',
            '<button class="btn pri" data-segar="luar" style="margin-top:12px">Coba lagi</button>');
      });
  }
  var filterLuar = { q: '', negara: '', indo: '', sumber: '' };
  function gambarLuar() {
    var p = LIVE || { data: [] };
    p.data.forEach(function (j) { JAUH[j.id] = j; });
    var semua = p.data;
    var negara = {}; semua.forEach(function (j) { negara[j.negara] = (negara[j.negara] || 0) + 1; });
    var urutNegara = Object.keys(negara).sort(function (a, b) { return negara[b] - negara[a]; });
    var sumber = {}; semua.forEach(function (j) { sumber[j.sumber] = (sumber[j.sumber] || 0) + 1; });

    var hasil = semua.filter(function (j) {
      if (filterLuar.negara && j.negara !== filterLuar.negara) return false;
      if (filterLuar.sumber && j.sumber !== filterLuar.sumber) return false;
      if (filterLuar.indo && j.indo !== filterLuar.indo) return false;
      if (filterLuar.q) {
        var t = (j.judul + ' ' + j.perusahaan_nama + ' ' + j.lokasi + ' ' + (j.tag || []).join(' ')).toLowerCase();
        if (t.indexOf(filterLuar.q.toLowerCase()) < 0) return false;
      }
      return true;
    });

    var lap = (p.laporan || []).map(function (l) {
      return (l.ok ? '✓ ' : '✗ ') + l.sumber + (l.ok ? ' (' + l.jumlah + ')' : '');
    }).join(' · ');

    view.innerHTML = '<h1>Lowongan remote luar negeri</h1>' +
      '<p class="sub">' + angka(semua.length) + ' lowongan remote dari bursa kerja internasional, diambil langsung dari sumbernya saat halaman ini dibuka.</p>' +
      kepalaSumber(p, '<button class="btn" data-segar="luar">' + IK.segar + 'Perbarui sekarang</button>',
        esc(lap || 'Sumber: RemoteOK, Remotive, Jobicy, Arbeitnow') +
        '<br>Bursa ini tidak menerbitkan batas lamar, jadi yang ditampilkan adalah tanggal posting dan perkiraan keaktifannya.') +
      '<div class="stats">' +
        stat('Total lowongan', angka(semua.length), '') +
        stat('Boleh dari Indonesia', angka(semua.filter(function (j) { return j.indo === 'ya'; }).length), 'disebut terbuka') +
        stat('Perlu dicek', angka(semua.filter(function (j) { return j.indo === 'mungkin'; }).length), 'syarat negara tidak jelas') +
        stat('Diposting 7 hari terakhir', angka(semua.filter(function (j) { return j.umur !== null && j.umur <= 7; }).length), '') +
      '</div>' +
      '<div class="filters" style="margin-top:18px">' +
        '<input type="search" data-fl="q" placeholder="Cari posisi atau perusahaan…" value="' + att(filterLuar.q) + '">' +
        '<select data-fl="negara"><option value="">Semua wilayah</option>' +
          urutNegara.map(function (n) { return '<option value="' + att(n) + '"' + (filterLuar.negara === n ? ' selected' : '') + '>' + esc(n) + ' (' + negara[n] + ')</option>'; }).join('') +
        '</select>' +
        '<select data-fl="indo"><option value="">Semua kelayakan</option>' +
          '<option value="ya"' + (filterLuar.indo === 'ya' ? ' selected' : '') + '>Boleh dari Indonesia</option>' +
          '<option value="mungkin"' + (filterLuar.indo === 'mungkin' ? ' selected' : '') + '>Perlu dicek</option>' +
        '</select>' +
        '<select data-fl="sumber"><option value="">Semua sumber</option>' +
          Object.keys(sumber).map(function (s) { return '<option value="' + att(s) + '"' + (filterLuar.sumber === s ? ' selected' : '') + '>' + esc(s) + ' (' + sumber[s] + ')</option>'; }).join('') +
        '</select>' +
      '</div>' +
      (hasil.length ? '<div class="grid g3">' + hasil.slice(0, 300).map(kartuJauh).join('') + '</div>'
        : kosong('Tidak ada yang cocok', 'Coba ganti saringannya.'));
  }

  /* ---------- 8. AI training ---------- */
  var filterAI = { q: '', bidang: '', indo: '', min: 0 };
  function vAI() {
    setCrumb([{ t: 'AI Training' }]); tandaiNav('#/ai');
    view.innerHTML = '<h1>Lowongan AI training (bayaran USD)</h1>' +
      '<p class="sub">Memuat dari AI Training Pay…</p><div class="card">Mengambil data terbaru…</div>';
    window.LokerAI.muatCepat(false).then(function (p) { AI = p; gambarAI(); })
      .catch(function () {
        view.innerHTML = '<h1>Lowongan AI training (bayaran USD)</h1>' +
          kosong('Gagal memuat', 'Tidak bisa menghubungi AI Training Pay. Periksa koneksi lalu coba lagi.',
            '<button class="btn pri" data-segar="ai" style="margin-top:12px">Coba lagi</button>');
      });
  }
  function gambarAI() {
    var p = AI || { data: [] };
    p.data.forEach(function (j) { JAUH[j.id] = j; });
    var semua = p.data;
    var bidang = {}; semua.forEach(function (j) { bidang[j.bidang] = (bidang[j.bidang] || 0) + 1; });

    var hasil = semua.filter(function (j) {
      if (filterAI.bidang && j.bidang !== filterAI.bidang) return false;
      if (filterAI.indo && j.indo !== filterAI.indo) return false;
      if (filterAI.min && (j.jam_max || 0) < filterAI.min) return false;
      if (filterAI.q) {
        var t = (j.judul + ' ' + j.perusahaan_nama + ' ' + j.bidang + ' ' + j.syarat_kredensial).toLowerCase();
        if (t.indexOf(filterAI.q.toLowerCase()) < 0) return false;
      }
      return true;
    });

    view.innerHTML = '<h1>Lowongan AI training (bayaran USD)</h1>' +
      '<p class="sub">Pekerjaan melatih dan menguji model AI dari ' + angka(p.total || semua.length) + ' lowongan terbuka di 31 platform seperti Mercor, micro1, Handshake AI, DataAnnotation dan Outlier. Semuanya remote dan dibayar dolar.</p>' +
      kepalaSumber(p,
        '<button class="btn" data-segar="ai">' + IK.segar + 'Perbarui</button>' +
        (p.penuh ? '' : '<button class="btn" data-penuh="1">' + IK.unduh + 'Muat semua lowongan</button>'),
        'Sumber: <a href="https://www.aitrainingpay.com/jobs" target="_blank" rel="noopener">AI Training Pay</a> (CC BY 4.0). ' +
        esc(p.catatan || '') +
        '<br>Platform ini tidak menerbitkan batas lamar; yang ditampilkan tanggal posting dan perkiraan keaktifan. Melamarnya di situs platform masing-masing, bukan di sini.') +
      '<div class="stats">' +
        stat('Dimuat di sini', angka(semua.length), (p.penuh ? 'seluruh data' : 'dari ' + angka(p.total || 0) + ' lowongan')) +
        stat('Boleh dari Indonesia', angka(semua.filter(function (j) { return j.indo === 'ya'; }).length), '') +
        stat('USD 100+/jam', angka(semua.filter(function (j) { return (j.jam_max || 0) >= 100; }).length), '') +
        stat('Diposting 7 hari terakhir', angka(semua.filter(function (j) { return j.umur !== null && j.umur <= 7; }).length), '') +
      '</div>' +
      '<div class="filters" style="margin-top:18px">' +
        '<input type="search" data-fa="q" placeholder="Cari posisi atau platform…" value="' + att(filterAI.q) + '">' +
        '<select data-fa="bidang"><option value="">Semua bidang</option>' +
          Object.keys(bidang).sort(function (a, b) { return bidang[b] - bidang[a]; }).map(function (b) {
            return '<option value="' + att(b) + '"' + (filterAI.bidang === b ? ' selected' : '') + '>' + esc(b) + ' (' + bidang[b] + ')</option>';
          }).join('') +
        '</select>' +
        '<select data-fa="indo"><option value="">Semua kelayakan</option>' +
          '<option value="ya"' + (filterAI.indo === 'ya' ? ' selected' : '') + '>Boleh dari Indonesia</option>' +
        '</select>' +
        '<select data-fa="min"><option value="0">Semua bayaran</option>' +
          [30, 50, 75, 100, 150].map(function (n) { return '<option value="' + n + '"' + (filterAI.min === n ? ' selected' : '') + '>USD ' + n + '+/jam</option>'; }).join('') +
        '</select>' +
      '</div>' +
      (hasil.length ? '<div class="grid g3">' + hasil.slice(0, 300).map(kartuJauh).join('') + '</div>'
        : kosong('Tidak ada yang cocok', 'Coba longgarkan saringannya.'));
  }

  /* ---------- 9. detail lowongan jauh ---------- */
  function vJauh(id) {
    var j = JAUH[id] || (FAV[id] && FAV[id].snap);
    if (!j) {
      view.innerHTML = kosong('Lowongan belum dimuat', 'Buka dulu menu Luar negeri atau AI Training, lalu pilih lowongannya.');
      return;
    }
    var ai = j.ruang === 'ai';
    setCrumb([{ t: ai ? 'AI Training' : 'Luar negeri', h: ai ? '#/ai' : '#/luar' }, { t: j.judul }]);
    tandaiNav(ai ? '#/ai' : '#/luar');
    var m = masa(j);
    var indoTag = j.indo === 'ya' ? '<span class="tag ok">Boleh melamar dari Indonesia</span>'
      : j.indo === 'tidak' ? '<span class="tag bad">Indonesia tidak disebut dalam daftar negara</span>'
      : '<span class="tag warn">Syarat negara tidak jelas, cek di sumbernya</span>';

    view.innerHTML = '<div class="detail"><div>' +
      '<div class="panel"><div class="hero">' +
        '<div class="ava">' + svgSektor('code') + '</div>' +
        '<div style="min-width:0"><h1>' + esc(j.judul) + '</h1>' +
        '<div class="muted" style="margin-top:3px">' + esc(j.perusahaan_nama) + ' · ' + esc(j.lokasi) + '</div>' +
        (j.gaji ? '<div style="font-size:18px;margin-top:9px;color:var(--ok);font-weight:800">' + esc(j.gaji) + '</div>' : '') +
        (j.gaji_rp ? '<div class="small muted">' + esc(j.gaji_rp) + '</div>' : '') +
        '<div class="meta" style="margin-top:10px">' +
          '<span class="tag ac">Remote</span>' +
          (j.tipe ? '<span class="tag">' + esc(j.tipe) + '</span>' : '') +
          (j.bidang ? '<span class="tag">' + esc(j.bidang) + '</span>' : '') +
          (j.syarat_kredensial ? '<span class="tag warn">' + esc(j.syarat_kredensial) + '</span>' : '') +
          indoTag +
        '</div></div></div></div>' +

      (j.ringkas ? '<div class="panel"><h2>Ringkasan</h2><p class="sub" style="margin:0">' + esc(j.ringkas) + '…</p></div>' : '') +

      '<div class="pcols">' +
      (j.negara_daftar ? '<div class="panel"><h2>Negara yang diterima (' + j.negara_daftar.length + ')</h2><div class="row">' +
        j.negara_daftar.map(function (n) {
          return '<span class="tag' + (/indonesia/i.test(n) ? ' ok' : '') + '">' + esc(n) + '</span>';
        }).join('') + '</div></div>' : '') +

      ((j.tag && j.tag.length) ? '<div class="panel"><h2>Kata kunci</h2><div class="row">' +
        j.tag.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div></div>' : '') +
      '</div>' +

      '<div class="panel"><h2>Masa berlaku &amp; rujukan</h2>' +
        '<dl class="kv">' +
          '<dt>Diposting</dt><dd>' + tgl(j.posted) + (j.umur !== null && j.umur !== undefined ? ' (' + j.umur + ' hari lalu)' : '') + '</dd>' +
          (j.terpantau ? '<dt>Terpantau sejak</dt><dd>' + tgl(j.terpantau) + '</dd>' : '') +
          '<dt>Batas lamar</dt><dd>Tidak dicantumkan sumber <span class="tag ' + m.kelas + '">' + esc(m.teks) + '</span></dd>' +
          '<dt>Sumber data</dt><dd>' + esc(j.sumber) + ' — <a href="' + att(j.sumber_situs || j.url) + '" target="_blank" rel="noopener">' + esc(j.sumber_situs || '') + '</a></dd>' +
          '<dt>Halaman lowongan</dt><dd><a href="' + att(j.url) + '" target="_blank" rel="noopener">' + esc(j.url) + '</a></dd>' +
        '</dl>' +
        '<p class="small muted" style="margin:14px 0 0">Lamarannya dikirim di situs sumber, bukan di halaman ini. Pastikan lowongannya masih terbuka sebelum menyiapkan berkas. Lowongan yang sah tidak pernah memungut biaya.</p>' +
      '</div>' +

      '</div><div><div class="sticky"><div class="panel"><div class="actions">' +
        '<a class="btn pri" href="' + att(j.url) + '" target="_blank" rel="noopener">' + IK.tautan + 'Buka &amp; lamar di ' + esc(j.sumber) + '</a>' +
        '<button class="btn ' + (isFav(j.id) ? 'gold' : '') + '" data-fav="' + att(j.id) + '" data-snap="1" data-besar="1">' + IK.bintang +
          '<span>' + (isFav(j.id) ? 'Sudah difavoritkan' : 'Tandai favorit') + '</span></button>' +
        '<button class="btn" data-go="#/surat/' + att(j.id) + '">' + IK.surat + 'Buat surat lamaran (Inggris)</button>' +
        '<button class="btn" data-salin="' + att(j.url) + '">' + IK.salin + 'Salin tautan lamaran</button>' +
      '</div></div></div></div></div>';
  }

  /* ---------- 10. favorit ---------- */
  function vFavorit() {
    setCrumb([{ t: 'Favorit' }]); tandaiNav('#/favorit');
    var f = favDaftar();
    if (!f.length) {
      view.innerHTML = '<h1>Favorit</h1>' + kosong('Belum ada favorit',
        'Tekan tanda bintang di kartu lowongan untuk menyimpannya di sini.',
        '<button class="btn pri" data-go="#/wilayah" style="margin-top:12px">Lihat peta wilayah</button>');
      return;
    }
    var lokal = f.filter(function (x) { return x.ruang === 'lokal'; });
    var jauh = f.filter(function (x) { return x.ruang !== 'lokal'; });
    view.innerHTML = '<h1>Favorit</h1>' +
      '<p class="sub">' + f.length + ' lowongan disimpan. Daftar email dan nomor HRD-nya ada di menu <b>Kontak HRD</b>.</p>' +
      '<div class="row" style="margin-bottom:18px">' +
        '<button class="btn pri" data-go="#/kontak">' + IK.telp + 'Lihat kontak HRD</button>' +
        '<button class="btn" data-go="#/surat">' + IK.surat + 'Buat email lamaran</button>' +
        '<button class="btn" data-kosongkan="1">Kosongkan favorit</button>' +
      '</div>' +
      (lokal.length ? '<h2>Dalam negeri (' + lokal.length + ')</h2><div class="grid g3">' +
        lokal.map(function (x) { return kartuLoker(x.j); }).join('') + '</div>' : '') +
      (jauh.length ? '<h2>Remote &amp; luar negeri (' + jauh.length + ')</h2><div class="grid g3">' +
        jauh.map(function (x) { return kartuJauh(x.j); }).join('') + '</div>' : '');
  }

  /* ---------- 11. kontak HRD ---------- */
  function vKontak() {
    setCrumb([{ t: 'Kontak HRD' }]); tandaiNav('#/kontak');
    var f = favDaftar();
    if (!f.length) {
      view.innerHTML = '<h1>Kontak HRD</h1>' + kosong('Belum ada favorit',
        'Tandai dulu lowongan yang Anda minati, lalu email dan nomor HRD-nya muncul di sini.',
        '<button class="btn pri" data-go="#/wilayah" style="margin-top:12px">Cari lowongan</button>');
      return;
    }
    var lokal = f.filter(function (x) { return x.ruang === 'lokal'; });
    var jauh = f.filter(function (x) { return x.ruang !== 'lokal'; });

    var emails = [], nomor = [];
    lokal.forEach(function (x) {
      var c = PT[x.j.perusahaan] || {};
      if (c.email && emails.indexOf(c.email) < 0) emails.push(c.email);
      if (c.wa && nomor.indexOf(c.wa) < 0) nomor.push(c.wa);
    });

    var baris = lokal.map(function (x) {
      var j = x.j, c = PT[j.perusahaan] || {};
      var wa = 'https://wa.me/' + String(c.wa || '').replace(/[^0-9]/g, '').replace(/^0/, '62');
      return '<tr>' +
        '<td><b>' + esc(j.judul) + '</b><div class="small muted">' + esc(c.nama) + ' · ' + esc(j.kota) + '</div></td>' +
        '<td>' + esc(c.hrd_sapaan) + ' ' + esc(c.hrd) + '</td>' +
        '<td><span style="word-break:break-all">' + esc(c.email) + '</span></td>' +
        '<td>' + esc(c.wa) + '</td>' +
        '<td>' + esc(c.telepon) + '</td>' +
        '<td style="white-space:nowrap">' +
          '<button class="mini" data-salin="' + att(c.email) + '" title="Salin email">' + IK.salin + '</button>' +
          '<button class="mini" data-salin="' + att(c.wa) + '" title="Salin WhatsApp">' + IK.telp + '</button>' +
          '<a class="mini" href="' + att(wa) + '" target="_blank" rel="noopener" title="Chat WhatsApp">' + IK.wa + '</a>' +
          '<button class="mini" data-go="#/surat/' + att(j.id) + '" title="Buat email lamaran">' + IK.surat + '</button>' +
        '</td></tr>';
    }).join('');

    var barisJauh = jauh.map(function (x) {
      var j = x.j;
      return '<tr><td><b>' + esc(j.judul) + '</b><div class="small muted">' + esc(j.perusahaan_nama) + ' · ' + esc(j.lokasi) + '</div></td>' +
        '<td>' + esc(j.sumber) + '</td>' +
        '<td><a href="' + att(j.url) + '" target="_blank" rel="noopener" style="word-break:break-all">' + esc(j.url) + '</a></td>' +
        '<td style="white-space:nowrap">' +
          '<button class="mini" data-salin="' + att(j.url) + '" title="Salin tautan">' + IK.salin + '</button>' +
          '<a class="mini" href="' + att(j.url) + '" target="_blank" rel="noopener" title="Buka">' + IK.tautan + '</a>' +
          '<button class="mini" data-go="#/surat/' + att(j.id) + '" title="Buat surat lamaran">' + IK.surat + '</button>' +
        '</td></tr>';
    }).join('');

    view.innerHTML = '<h1>Kontak HRD</h1>' +
      '<p class="sub">Email dan nomor dari lowongan yang Anda favoritkan. Tekan ikon salin, lalu tempel di Gmail atau WhatsApp.</p>' +
      (emails.length ? '<div class="panel" style="margin-bottom:16px"><h2>Salin sekaligus</h2>' +
        '<div class="row">' +
          '<button class="btn pri" data-salin="' + att(emails.join(', ')) + '" data-pesan="' + emails.length + ' email disalin">' + IK.salin + 'Salin ' + emails.length + ' email (siap tempel ke kolom To)</button>' +
          '<button class="btn" data-salin="' + att(nomor.join(', ')) + '" data-pesan="' + nomor.length + ' nomor disalin">' + IK.salin + 'Salin ' + nomor.length + ' nomor WhatsApp</button>' +
          '<a class="btn" href="mailto:?bcc=' + att(emails.join(',')) + '">' + IK.surat + 'Buka email ke semua (BCC)</a>' +
        '</div>' +
        '<p class="small muted" style="margin:12px 0 0">Kirim satu per satu lebih baik daripada sekali kirim ke banyak alamat. Kalau terpaksa sekaligus, pakai BCC supaya alamat yang lain tidak terlihat.</p>' +
        '</div>' : '') +
      (baris ? '<div class="panel"><h2>Dalam negeri</h2><div class="scrollx"><table class="tbl">' +
        '<thead><tr><th>Posisi</th><th>HRD</th><th>Email</th><th>WhatsApp</th><th>Telepon</th><th></th></tr></thead>' +
        '<tbody>' + baris + '</tbody></table></div></div>' : '') +
      (barisJauh ? '<div class="panel"><h2>Remote &amp; luar negeri</h2>' +
        '<p class="small muted" style="margin:0 0 12px">Bursa kerja internasional jarang menampilkan email HRD. Melamarnya lewat tautan di bawah.</p>' +
        '<div class="scrollx"><table class="tbl">' +
        '<thead><tr><th>Posisi</th><th>Sumber</th><th>Tautan lamar</th><th></th></tr></thead>' +
        '<tbody>' + barisJauh + '</tbody></table></div></div>' : '');
  }

  /* ---------- 12. email lamaran ---------- */
  var nadaAktif = 'formal', putaran = 0, suratId = '';
  function vSurat(id) {
    setCrumb([{ t: 'Email lamaran' }]); tandaiNav('#/surat');
    var f = favDaftar();
    var pilihan = f.slice();
    if (id) {
      suratId = id;
      if (!pilihan.some(function (x) { return x.j.id === id; })) {
        var j = LOKER[id] || JAUH[id];
        if (j) pilihan.unshift({ j: j, ruang: j.ruang || 'lokal', t: Date.now() });
      }
    }
    if (!pilihan.length) {
      view.innerHTML = '<h1>Email lamaran</h1>' + kosong('Belum ada lowongan dipilih',
        'Tandai lowongan sebagai favorit, atau buka satu lowongan lalu tekan “Buat email lamaran”.',
        '<button class="btn pri" data-go="#/wilayah" style="margin-top:12px">Cari lowongan</button>');
      return;
    }
    if (!suratId || !pilihan.some(function (x) { return x.j.id === suratId; })) suratId = pilihan[0].j.id;

    if (!PROFIL.nama) {
      view.innerHTML = '<h1>Email lamaran</h1>' +
        '<div class="card" style="margin-bottom:16px"><b>Isi profil pelamar dulu.</b>' +
        '<p class="small muted" style="margin:6px 0 12px">Nama, pendidikan dan pengalaman Anda dipakai untuk menyusun isi emailnya.</p>' +
        '<button class="btn pri" data-go="#/profil">Isi profil pelamar</button></div>';
      return;
    }
    gambarSurat(pilihan);
  }
  function gambarSurat(pilihan) {
    var rec = pilihan.filter(function (x) { return x.j.id === suratId; })[0] || pilihan[0];
    var j = rec.j, luar = rec.ruang !== 'lokal';
    var hasil, pt;
    if (luar) {
      hasil = window.LokerMail.buildMailEN(PROFIL, j, { putaran: putaran });
      pt = { nama: j.perusahaan_nama, email: '' };
    } else {
      pt = PT[j.perusahaan] || {};
      hasil = window.LokerMail.buildMail(PROFIL, j, pt, { nada: nadaAktif, putaran: putaran });
    }
    var waTeks = luar ? '' : window.LokerMail.buildWA(PROFIL, j, pt, { putaran: putaran });

    var gmail = 'https://mail.google.com/mail/?view=cm&fs=1' +
      (pt.email ? '&to=' + encodeURIComponent(pt.email) : '') +
      '&su=' + encodeURIComponent(hasil.subjek) + '&body=' + encodeURIComponent(hasil.isi);
    var mailto = 'mailto:' + encodeURIComponent(pt.email || '') +
      '?subject=' + encodeURIComponent(hasil.subjek) + '&body=' + encodeURIComponent(hasil.isi);

    view.innerHTML = '<h1>Email lamaran</h1>' +
      '<p class="sub">Isinya disusun dari profil Anda dan kualifikasi yang ditulis di lowongan. Baca ulang dan ubah seperlunya sebelum dikirim — surat yang disunting sendiri selalu terbaca lebih jujur.</p>' +

      '<div class="detail"><div>' +

      '<div class="panel"><h2>Subjek email</h2>' +
        '<div class="field"><input id="subjek" value="' + att(hasil.subjek) + '"></div>' +
        '<div class="row" style="margin-top:10px"><button class="btn sm" data-salinel="subjek">' + IK.salin + 'Salin subjek</button></div>' +
      '</div>' +

      '<div class="panel"><h2>Isi email</h2>' +
        '<div class="field"><textarea id="isi" class="mail">' + esc(hasil.isi) + '</textarea>' +
        '<span class="hint">Lampirkan CV dan berkas pendukung sebelum mengirim. Periksa lagi nama perusahaan dan posisinya.</span></div>' +
        '<div class="row" style="margin-top:12px">' +
          '<button class="btn pri" data-salinel="isi">' + IK.salin + 'Salin isi email</button>' +
          '<button class="btn" data-salinsemua="1">' + IK.salin + 'Salin subjek + isi</button>' +
          '<a class="btn" href="' + att(gmail) + '" target="_blank" rel="noopener">' + IK.surat + 'Buka di Gmail</a>' +
          '<a class="btn" href="' + att(mailto) + '">' + IK.surat + 'Buka aplikasi email</a>' +
        '</div>' +
      '</div>' +

      (waTeks ? '<div class="panel"><h2>Pesan WhatsApp (kalau mau tanya dulu)</h2>' +
        '<div class="field"><textarea id="wa" style="min-height:170px">' + esc(waTeks) + '</textarea></div>' +
        '<div class="row" style="margin-top:12px">' +
          '<button class="btn" data-salinel="wa">' + IK.salin + 'Salin pesan</button>' +
          '<a class="btn wa" href="https://wa.me/' + att(String(pt.wa || '').replace(/[^0-9]/g, '').replace(/^0/, '62')) +
            '?text=' + encodeURIComponent(waTeks) + '" target="_blank" rel="noopener">' + IK.wa + 'Kirim lewat WhatsApp</a>' +
        '</div></div>' : '') +

      '</div><div><div class="sticky">' +

      '<div class="panel"><h2>Lowongan yang dilamar</h2>' +
        '<div class="field"><select data-surat="pilih">' +
          pilihan.map(function (x) {
            var n = x.ruang === 'lokal' ? ((PT[x.j.perusahaan] || {}).nama || '') : x.j.perusahaan_nama;
            return '<option value="' + att(x.j.id) + '"' + (x.j.id === suratId ? ' selected' : '') + '>' +
              esc(x.j.judul) + ' — ' + esc(n) + '</option>';
          }).join('') +
        '</select></div>' +
        (luar ? '<p class="small muted" style="margin:10px 0 0">Lowongan luar negeri, jadi suratnya dalam bahasa Inggris. Kirimnya lewat <a href="' + att(j.url) + '" target="_blank" rel="noopener">halaman lamaran di ' + esc(j.sumber) + '</a>.</p>'
          : '<div class="chips" style="margin-top:12px">' +
            [['formal', 'Formal'], ['ringkas', 'Ringkas'], ['hangat', 'Hangat']].map(function (n) {
              return '<button class="chip' + (nadaAktif === n[0] ? ' on' : '') + '" data-nada="' + n[0] + '">' + n[1] + '</button>';
            }).join('') +
            '<button class="chip" data-acak="1">Susun ulang kalimatnya</button></div>') +
      '</div>' +

      (pt.email ? '<div class="panel"><h2>Tujuan</h2>' +
        barisSalin('Kirim ke', pt.email) +
        ((PT[j.perusahaan] || {}).wa ? barisSalin('WhatsApp', (PT[j.perusahaan] || {}).wa) : '') +
        '</div>' : '') +

      '</div></div></div>';
  }

  /* ---------- 13. profil ---------- */
  function vProfil() {
    setCrumb([{ t: 'Profil pelamar' }]); tandaiNav('#/profil');
    function f(k, label, hint, ta) {
      return '<div class="field' + (ta ? ' wide' : '') + '"><label for="p_' + k + '">' + esc(label) + '</label>' +
        (ta ? '<textarea id="p_' + k + '" data-p="' + k + '" rows="3">' + esc(PROFIL[k] || '') + '</textarea>'
            : '<input id="p_' + k + '" data-p="' + k + '" value="' + att(PROFIL[k] || '') + '">') +
        (hint ? '<span class="hint">' + esc(hint) + '</span>' : '') + '</div>';
    }
    view.innerHTML = '<h1>Profil pelamar</h1>' +
      '<p class="sub">Diisi sekali, dipakai untuk semua email lamaran. Tersimpan di perangkat Anda sendiri, tidak dikirim ke mana pun.</p>' +
      '<div class="panel"><h2>Identitas</h2><div class="form">' +
        f('nama', 'Nama lengkap', 'Seperti yang tertulis di CV') +
        f('kota', 'Domisili', 'Contoh: Magelang, Jawa Tengah') +
        f('telepon', 'Nomor telepon / WhatsApp', 'Contoh: 0812-3456-7890') +
        f('email', 'Email Anda', 'Alamat yang Anda pakai melamar') +
      '</div></div>' +
      '<div class="panel"><h2>Latar belakang</h2><div class="form">' +
        f('pendidikan', 'Pendidikan terakhir', 'Contoh: S1 Teknik Sipil Universitas Diponegoro') +
        f('lulus', 'Tahun lulus', 'Contoh: 2019') +
        f('mulai', 'Bisa mulai bekerja', 'Contoh: awal Februari, atau kapan saja') +
        f('portofolio', 'Tautan portofolio / LinkedIn', 'Boleh dikosongkan') +
        f('keahlian', 'Keahlian', 'Pisahkan dengan koma. Contoh: AutoCAD, perhitungan RAB, Excel', true) +
        f('pengalaman', 'Pengalaman kerja', 'Tulis seperti bercerita singkat. Contoh: Tiga tahun terakhir saya mengurus administrasi proyek di CV Mandiri Teknik, dari rekap absensi tukang sampai pengajuan termin.', true) +
      '</div></div>' +
      '<div class="panel"><h2>Untuk lamaran berbahasa Inggris</h2>' +
        '<p class="small muted" style="margin:0 0 12px">Dipakai saat melamar lowongan luar negeri. Kalau dikosongkan, versi Indonesia di atas yang dipakai apa adanya.</p>' +
        '<div class="form">' +
        f('pendidikan_en', 'Education (English)', 'Contoh: a bachelor\u2019s degree in civil engineering') +
        f('mulai_en', 'Availability (English)', 'Contoh: within two weeks') +
        f('pengalaman_en', 'Experience (English)', 'Contoh: For the last three years I handled project administration at a contractor in Central Java.', true) +
      '</div></div>' +
      '<div class="row" style="margin-top:16px">' +
        '<button class="btn pri" data-simpanprofil="1">Simpan profil</button>' +
        '<button class="btn" data-go="#/surat">Lanjut buat email lamaran</button>' +
      '</div>';
  }

  /* ---------- 14. data ---------- */
  function vData() {
    setCrumb([{ t: 'Data' }]); tandaiNav('#/data');
    var pakaiSendiri = !!ambilJSON(K.data, null);
    view.innerHTML = '<h1>Data</h1>' +
      '<p class="sub">Dari mana isi situs ini datang, dan bagaimana menggantinya dengan data lowongan Anda sendiri.</p>' +

      '<div class="panel"><h2>Lowongan dalam negeri</h2>' +
        '<p class="sub" style="margin:0 0 12px">' +
          (pakaiSendiri ? 'Saat ini memakai <b>data Anda sendiri</b> yang tersimpan di perangkat ini.'
            : 'Saat ini memakai <b>data contoh</b>: ' + angka((DATA.perusahaan || []).length) + ' perusahaan fiktif di ' +
              angka((DATA.kota || []).length) + ' kota. Perusahaan, alamat, email dan nomornya dibuat untuk memperagakan alurnya — bukan perusahaan sungguhan.') +
        '</p>' +
        '<div class="row">' +
          '<button class="btn pri" data-impor="1">' + IK.unduh + 'Masukkan data sendiri (JSON)</button>' +
          '<button class="btn" data-contohjson="1">Lihat contoh formatnya</button>' +
          (pakaiSendiri ? '<button class="btn" data-resetdata="1">Kembali ke data contoh</button>' : '') +
        '</div>' +
      '</div>' +

      '<div class="panel"><h2>Lowongan remote &amp; luar negeri</h2>' +
        '<p class="sub" style="margin:0 0 10px">Ditarik langsung dari bursa kerja saat halaman dibuka, lalu disimpan sebentar supaya tidak menembak server berulang kali.</p>' +
        '<dl class="kv">' +
          '<dt>RemoteOK</dt><dd><a href="https://remoteok.com" target="_blank" rel="noopener">remoteok.com</a></dd>' +
          '<dt>Remotive</dt><dd><a href="https://remotive.com" target="_blank" rel="noopener">remotive.com</a></dd>' +
          '<dt>Jobicy</dt><dd><a href="https://jobicy.com" target="_blank" rel="noopener">jobicy.com</a></dd>' +
          '<dt>Arbeitnow</dt><dd><a href="https://www.arbeitnow.com" target="_blank" rel="noopener">arbeitnow.com</a></dd>' +
          '<dt>AI Training Pay</dt><dd><a href="https://www.aitrainingpay.com/jobs" target="_blank" rel="noopener">aitrainingpay.com</a> — data terbuka CC BY 4.0</dd>' +
        '</dl>' +
        '<div class="row" style="margin-top:14px">' +
          '<button class="btn" data-segar="luar">' + IK.segar + 'Perbarui bursa remote</button>' +
          '<button class="btn" data-segar="ai">' + IK.segar + 'Perbarui AI Training</button>' +
        '</div>' +
      '</div>' +

      '<div class="panel"><h2>Tentang masa berlaku</h2>' +
        '<ul class="list">' +
          '<li>Lowongan dalam negeri punya tanggal <b>batas lamar</b>. Yang sudah lewat ditandai dan disembunyikan secara bawaan.</li>' +
          '<li>Bursa kerja internasional <b>tidak menerbitkan</b> tanggal penutupan. Yang ditampilkan tanggal posting, umur iklan, dan penilaian apakah kemungkinan masih aktif.</li>' +
          '<li>Sebelum menyiapkan berkas, buka dulu halaman sumbernya untuk memastikan lowongannya masih terbuka.</li>' +
        '</ul>' +
      '</div>' +

      '<div class="panel"><h2>Penyimpanan di perangkat ini</h2>' +
        '<dl class="kv">' +
          '<dt>Favorit</dt><dd>' + Object.keys(FAV).length + ' lowongan</dd>' +
          '<dt>Profil pelamar</dt><dd>' + (PROFIL.nama ? esc(PROFIL.nama) : 'belum diisi') + '</dd>' +
        '</dl>' +
        '<div class="row" style="margin-top:14px">' +
          '<button class="btn" data-ekspor="1">' + IK.unduh + 'Unduh favorit &amp; profil</button>' +
          '<button class="btn" data-kosongkan="1">Kosongkan favorit</button>' +
        '</div>' +
      '</div>';
  }

  /* ================= lembar ================= */
  function bukaSheet(html) {
    $('#sheetBody').innerHTML = html;
    $('#sheet').classList.add('on'); $('#sheet').setAttribute('aria-hidden', 'false');
  }
  function tutupSheet() {
    $('#sheet').classList.remove('on'); $('#sheet').setAttribute('aria-hidden', 'true');
  }

  /* ================= rute ================= */
  function rute() {
    var h = location.hash || '#/wilayah';
    var b = h.replace(/^#\//, '').split('/');
    var nama = decodeURIComponent(b[1] || '');
    window.scrollTo(0, 0);
    try {
      switch (b[0]) {
        case '': case 'wilayah': vWilayah(); break;
        case 'kota': vKota(nama); break;
        case 'pt': vPT(nama); break;
        case 'loker': vLoker(nama); break;
        case 'cari': vCari(); break;
        case 'mode': vMode(nama); break;
        case 'luar': vLuar(); break;
        case 'ai': vAI(); break;
        case 'jauh': vJauh(nama); break;
        case 'favorit': vFavorit(); break;
        case 'kontak': vKontak(); break;
        case 'surat': vSurat(nama); break;
        case 'profil': vProfil(); break;
        case 'data': vData(); break;
        default: vWilayah();
      }
    } catch (e) {
      view.innerHTML = kosong('Terjadi kesalahan', String(e && e.message || e));
    }
    $('#side').classList.remove('on'); $('#scrim').classList.remove('on');
  }

  /* ================= peristiwa ================= */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || typeof t.closest !== 'function') return;

    var fav = t.closest('[data-fav]');
    if (fav) {
      ev.preventDefault(); ev.stopPropagation();
      var id = fav.dataset.fav;
      var snap = fav.dataset.snap ? (JAUH[id] || (FAV[id] && FAV[id].snap)) : null;
      toggleFav(id, snap);
      if (fav.dataset.besar) {
        fav.classList.toggle('gold', isFav(id));
        fav.classList.toggle('pri', !isFav(id) && !fav.dataset.snap);
        var sp = fav.querySelector('span'); if (sp) sp.textContent = isFav(id) ? 'Sudah difavoritkan' : 'Tandai favorit';
      } else fav.classList.toggle('on', isFav(id));
      var r = (location.hash || '').split('/')[1];
      if (r === 'favorit' || r === 'kontak') rute();
      return;
    }

    var sal = t.closest('[data-salin]');
    if (sal) { ev.preventDefault(); ev.stopPropagation(); salin(sal.dataset.salin, sal.dataset.pesan); return; }

    var salEl = t.closest('[data-salinel]');
    if (salEl) {
      var e2 = document.getElementById(salEl.dataset.salinel);
      if (e2) salin(e2.value, 'Disalin, tinggal tempel');
      return;
    }
    if (t.closest('[data-salinsemua]')) {
      var s1 = document.getElementById('subjek'), s2 = document.getElementById('isi');
      if (s1 && s2) salin('Subjek: ' + s1.value + '\n\n' + s2.value, 'Subjek + isi disalin');
      return;
    }

    var nada = t.closest('[data-nada]');
    if (nada) { nadaAktif = nada.dataset.nada; putaran = 0; vSurat(suratId); return; }
    if (t.closest('[data-acak]')) { putaran++; vSurat(suratId); return; }

    var md = t.closest('[data-mode]');
    if (md) { filter.mode = md.dataset.mode; vMode(md.dataset.mode); return; }

    var sg = t.closest('[data-segar]');
    if (sg) {
      var mana = sg.dataset.segar;
      sg.disabled = true; sg.style.opacity = '.6';
      if (mana === 'ai') {
        window.LokerAI.muatCepat(true).then(function (p) { AI = p; toast('Data AI Training diperbarui'); if ((location.hash || '').indexOf('ai') > 0) gambarAI(); else rute(); })
          .catch(function () { toast('Gagal memperbarui'); sg.disabled = false; sg.style.opacity = ''; });
      } else {
        window.LokerLive.muat(true).then(function (p) { LIVE = p; toast('Data bursa remote diperbarui'); if ((location.hash || '').indexOf('luar') > 0) gambarLuar(); else rute(); })
          .catch(function () { toast('Gagal memperbarui'); sg.disabled = false; sg.style.opacity = ''; });
      }
      return;
    }

    if (t.closest('[data-penuh]')) {
      var b = t.closest('[data-penuh]');
      b.disabled = true; b.innerHTML = 'Mengunduh seluruh data…';
      window.LokerAI.muatPenuh().then(function (p) { AI = p; toast(angka(p.data.length) + ' lowongan dimuat'); gambarAI(); })
        .catch(function () { toast('Gagal mengunduh data penuh'); b.disabled = false; b.innerHTML = 'Muat semua lowongan'; });
      return;
    }

    if (t.closest('[data-simpanprofil]')) {
      Array.prototype.forEach.call(document.querySelectorAll('[data-p]'), function (i) { PROFIL[i.dataset.p] = i.value; });
      simpanJSON(K.profil, PROFIL); toast('Profil tersimpan'); return;
    }
    if (t.closest('[data-kosongkan]')) {
      if (confirm('Hapus semua favorit?')) { FAV = {}; simpanJSON(K.fav, FAV); hitungFav(); rute(); }
      return;
    }
    if (t.closest('[data-ekspor]')) {
      var blob = new Blob([JSON.stringify({ favorit: FAV, profil: PROFIL }, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'amatu-loker-favorit.json'; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      return;
    }
    if (t.closest('[data-contohjson]')) {
      bukaSheet('<h2 style="margin-top:0">Format data lowongan</h2>' +
        '<p class="sub">Tiga daftar: <b>kota</b>, <b>perusahaan</b>, dan <b>loker</b>. Setiap lowongan menunjuk perusahaannya lewat <code>perusahaan</code>, dan setiap perusahaan punya <code>kota</code>.</p>' +
        '<div class="field"><textarea rows="18" readonly style="font-size:12.5px;font-family:ui-monospace,Menlo,monospace">' +
        esc(JSON.stringify({
          kota: [{ nama: 'Magelang', provinsi: 'Jawa Tengah', lat: -7.4706, lon: 110.2178, pencaker: 12400, perusahaan: 1, iklan: 1, lowongan: 3, rasio: 4133.3 }],
          perusahaan: [{ id: 'c1', nama: 'CV Contoh Jaya', sektor: 'Konstruksi', ikon: 'crane', kota: 'Magelang', provinsi: 'Jawa Tengah', lat: -7.47, lon: 110.21, alamat: 'Jl. Contoh No. 1, Magelang', email: 'hrd@contohjaya.co.id', telepon: '(0293) 123456', wa: '0812-3456-7890', situs: 'www.contohjaya.co.id', owner: 'Budi Santoso', owner_sapaan: 'Pak', hrd: 'Dewi Rahayu', hrd_sapaan: 'Bu', karyawan: '10–50', berdiri: 2012, jam: 'Senin–Jumat, 08.00–17.00', tentang: 'Kontraktor bangunan di Magelang.' }],
          loker: [{ id: 'j1', perusahaan: 'c1', kota: 'Magelang', provinsi: 'Jawa Tengah', sektor: 'Konstruksi', judul: 'Drafter AutoCAD', tipe: 'Penuh waktu', pendidikan: 'D3 Sipil', gaji_min: 4000000, gaji_max: 5500000, gaji: 'Rp 4.000.000 – Rp 5.500.000 / bulan', lowongan: 3, pengalaman: 'Min. 1 tahun', posted: '2026-12-28', tutup: '2027-02-15', mode: 'Hibrida', tugas: ['Membuat gambar kerja'], syarat: ['Mahir AutoCAD'], benefit: ['BPJS Kesehatan'], catatan: 'Seleksi berkas lalu wawancara.' }]
        }, null, 2)) + '</textarea></div>' +
        '<p class="small muted"><b>mode</b> diisi salah satu: Remote, Hibrida, WFO, atau Lapangan. <b>tutup</b> adalah batas lamar (YYYY-MM-DD).</p>');
      return;
    }
    if (t.closest('[data-impor]')) {
      bukaSheet('<h2 style="margin-top:0">Masukkan data sendiri</h2>' +
        '<p class="sub">Tempel JSON dengan format di atas, lalu tekan Pakai. Data lama tetap bisa dikembalikan.</p>' +
        '<div class="field"><textarea id="imporTeks" rows="12" placeholder="{ &quot;kota&quot;: [...], &quot;perusahaan&quot;: [...], &quot;loker&quot;: [...] }"></textarea></div>' +
        '<div class="row" style="margin-top:12px"><button class="btn pri" data-pakaidata="1">Pakai data ini</button>' +
        '<button class="btn" data-tutupsheet="1">Batal</button></div>');
      return;
    }
    if (t.closest('[data-pakaidata]')) {
      var ta = document.getElementById('imporTeks');
      try {
        var d = JSON.parse(ta.value);
        if (!d.kota || !d.perusahaan || !d.loker) throw new Error('Harus berisi kota, perusahaan, dan loker.');
        simpanJSON(K.data, d); DATA = d; indeks(); tutupSheet(); toast('Data diganti'); location.hash = '#/wilayah'; rute();
      } catch (e) { toast('JSON tidak terbaca: ' + e.message); }
      return;
    }
    if (t.closest('[data-resetdata]')) {
      localStorage.removeItem(K.data); DATA = window.LOKER_DATA; indeks(); toast('Kembali ke data contoh'); rute(); return;
    }
    if (t.closest('[data-tutupsheet]') || t === $('#sheetClose') || t.closest('#sheetClose')) { tutupSheet(); return; }
    if (t === $('#sheet')) { tutupSheet(); return; }

    var go = t.closest('[data-go]');
    if (go) { ev.preventDefault(); location.hash = go.dataset.go; return; }
  });

  document.addEventListener('change', function (ev) {
    var t = ev.target;
    if (!t || !t.dataset) return;
    if (t.dataset.f) {
      filter[t.dataset.f] = t.type === 'checkbox' ? t.checked : t.value;
      if ((location.hash || '').indexOf('mode') > 0) vMode(filter.mode); else vCari();
      return;
    }
    if (t.dataset.fl) { filterLuar[t.dataset.fl] = t.value; gambarLuar(); return; }
    if (t.dataset.fa) { filterAI[t.dataset.fa] = t.dataset.fa === 'min' ? Number(t.value) : t.value; gambarAI(); return; }
    if (t.dataset.surat === 'pilih') { suratId = t.value; putaran = 0; vSurat(suratId); return; }
  });
  document.addEventListener('input', function (ev) {
    var t = ev.target;
    if (!t || !t.dataset) return;
    if (t.dataset.fl === 'q') { clearTimeout(t._d); t._d = setTimeout(function () { filterLuar.q = t.value; gambarLuar(); var n = document.querySelector('[data-fl=q]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 320); }
    if (t.dataset.fa === 'q') { clearTimeout(t._d); t._d = setTimeout(function () { filterAI.q = t.value; gambarAI(); var n = document.querySelector('[data-fa=q]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 320); }
  });

  /* pencarian di bilah atas */
  var q = $('#q');
  q.addEventListener('input', function () {
    clearTimeout(q._d);
    q._d = setTimeout(function () {
      filter.q = q.value;
      if (!q.value) { if ((location.hash || '').indexOf('cari') > 0) vCari(); return; }
      if ((location.hash || '').indexOf('cari') < 0) location.hash = '#/cari'; else vCari();
    }, 300);
  });

  /* tema */
  var tema = ambilJSON(K.tema, 'dark');
  document.documentElement.dataset.theme = tema;
  $('#themeBtn').addEventListener('click', function () {
    tema = tema === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = tema;
    simpanJSON(K.tema, tema);
    if ((location.hash || '#/wilayah').indexOf('wilayah') > 0 || location.hash === '' || location.hash === '#/') rute();
  });

  /* menu sempit */
  $('#menuBtn').addEventListener('click', function () {
    $('#side').classList.toggle('on'); $('#scrim').classList.toggle('on');
  });
  $('#scrim').addEventListener('click', function () {
    $('#side').classList.remove('on'); $('#scrim').classList.remove('on');
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') tutupSheet(); });

  window.addEventListener('hashchange', rute);
  hitungFav();
  rute();
})();
