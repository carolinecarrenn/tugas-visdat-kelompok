/**
 * EduStat ID — Pendidikan Tinggi Indonesia per Provinsi (BPS 2018–2025)
 * Chart.js 4: kolom provinsi barat–timur, garis tren, donat PTN/PTS, sebar rasio (log).
 *
 * Penanganan data yang perlu dipahami saat presentasi:
 *  1. Universitas Terbuka (UT): tercatat di PTN DKI Jakarta (2018) lalu PTN Banten (2019+).
 *     Mode "Tanpa PTN Banten" mengeluarkan seluruh PTN Banten dan menonaktifkan tahun 2018.
 *  2. Pemekaran Papua 2023: Papua & Papua Barat tidak sebanding sebelum vs sesudah 2023.
 *  3. Dosen 2024 turun lalu naik lagi 2025: ditandai sebagai kemungkinan perubahan pencatatan.
 *  4. Nilai null BPS ("–") pada PTN tiga provinsi baru Papua dibaca sebagai 0 (tidak ada PTN).
 */
(function () {
  'use strict';

  const DATA = window.BPS_DATA;
  if (!DATA || !Array.isArray(DATA.rows)) {
    document.getElementById('headline').textContent =
      'Data tidak termuat. Pastikan file data/bps-data.js ikut diunggah bersama index.html.';
    return;
  }
  if (typeof window.Chart === 'undefined' || !window.d3) {
    document.getElementById('headline').textContent =
      'Folder vendor tidak lengkap. Ekstrak semua berkas sebelum membuka dashboard.';
    return;
  }

  // =======================================================================
  // 1. Konstanta
  // =======================================================================
  const ALL_YEARS = DATA.meta.years.slice();
  const UT_FIRST_YEAR = 2019; // tahun pertama UT tercatat di Banten
  const FIELDS = ['pt', 'dosen', 'mhs'];
  const STATUSES = ['negeri', 'swasta', 'total'];

  /** Provinsi yang angkanya tidak sebanding sebelum tahun tertentu */
  const BREAKS = {
    'DKI Jakarta': {
      from: 2019,
      why: 'Universitas Terbuka masih tercatat di DKI Jakarta pada 2018 lalu pindah ke Banten',
    },
    Banten: { from: 2019, why: 'Universitas Terbuka mulai tercatat di Banten pada 2019' },
    Papua: { from: 2023, why: 'sebagian wilayah Papua menjadi tiga provinsi baru pada 2023' },
    'Papua Barat': { from: 2023, why: 'Papua Barat Daya dimekarkan dari Papua Barat pada 2023' },
  };

  const SHORT_NAMES = {
    'Sumatera Utara': 'Sumut',
    'Sumatera Barat': 'Sumbar',
    'Sumatera Selatan': 'Sumsel',
    'Kepulauan Bangka Belitung': 'Babel',
    'Kepulauan Riau': 'Kepri',
    'DKI Jakarta': 'Jakarta',
    'Jawa Barat': 'Jabar',
    'Jawa Tengah': 'Jateng',
    'DI Yogyakarta': 'DIY',
    'Jawa Timur': 'Jatim',
    'Nusa Tenggara Barat': 'NTB',
    'Nusa Tenggara Timur': 'NTT',
    'Kalimantan Barat': 'Kalbar',
    'Kalimantan Tengah': 'Kalteng',
    'Kalimantan Selatan': 'Kalsel',
    'Kalimantan Timur': 'Kaltim',
    'Kalimantan Utara': 'Kaltara',
    'Sulawesi Utara': 'Sulut',
    'Sulawesi Tengah': 'Sulteng',
    'Sulawesi Selatan': 'Sulsel',
    'Sulawesi Tenggara': 'Sultra',
    'Sulawesi Barat': 'Sulbar',
    'Maluku Utara': 'Malut',
    'Papua Barat': 'Papua Barat',
    'Papua Barat Daya': 'PB Daya',
    'Papua Selatan': 'Papua Sel.',
    'Papua Tengah': 'Papua Teng.',
    'Papua Pegunungan': 'Papua Peg.',
  };

  const REGION_ORDER = [
    'Sumatera',
    'Jawa',
    'Bali & Nusa Tenggara',
    'Kalimantan',
    'Sulawesi',
    'Maluku & Papua',
  ];
  const REGION_LABEL = {
    Sumatera: 'Sumatera',
    Jawa: 'Jawa',
    'Bali & Nusa Tenggara': 'Bali dan Nusa Tenggara',
    Kalimantan: 'Kalimantan',
    Sulawesi: 'Sulawesi',
    'Maluku & Papua': 'Maluku dan Papua',
  };

  const IND = {
    mhs: { noun: 'mahasiswa', unit: 'orang', title: 'Mahasiswa' },
    dosen: { noun: 'dosen', unit: 'orang', title: 'Dosen' },
    pt: { noun: 'perguruan tinggi', unit: 'kampus', title: 'Perguruan tinggi' },
  };
  const STATUS_TEXT = { total: '', negeri: ' negeri', swasta: ' swasta' };

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const nfInt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  function compact(n) {
    if (n === null || n === undefined || Number.isNaN(n)) return '–';
    const a = Math.abs(n);
    if (a >= 1e6) return `${nf1.format(n / 1e6)} jt`;
    if (a >= 1e3) return `${nfInt.format(Math.round(n / 1e3))} rb`;
    return nfInt.format(n);
  }

  function pctChange(curr, prev) {
    if (typeof curr !== 'number' || typeof prev !== 'number' || prev === 0) return null;
    return ((curr - prev) / prev) * 100;
  }

  function signedPct(p) {
    return `${p >= 0 ? '+' : '−'}${nf1.format(Math.abs(p))}%`;
  }

  function escapeHtml(s) {
    return String(s).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  }

  // =======================================================================
  // 2. State
  // =======================================================================
  const DEFAULTS = {
    year: 2025,
    indicator: 'mhs',
    status: 'total',
    region: 'ALL',
    focus: null,
    order: 'geo',
    excludeUT: false,
  };

  const state = {
    ...DEFAULTS,
    tableSort: 'mhs',
    tableDir: 'desc',
    tableQuery: '',
    playing: false,
    timer: null,
  };

  const $ = (id) => document.getElementById(id);
  const charts = {};

  // =======================================================================
  // 3. Akses data
  // =======================================================================
  function availableYears() {
    return state.excludeUT ? ALL_YEARS.filter((y) => y >= UT_FIRST_YEAR) : ALL_YEARS;
  }

  function firstYear() {
    return availableYears()[0];
  }

  /** Salin baris BPS, ganti null jadi 0, dan keluarkan PTN Banten bila mode UT aktif */
  function prepareRow(raw) {
    const r = { ...raw, noPtn: raw.pt_negeri === null, utRemoved: false };
    for (const f of FIELDS) {
      for (const s of STATUSES) {
        const k = `${f}_${s}`;
        if (r[k] === null) r[k] = 0;
      }
    }
    if (state.excludeUT && r.province === 'Banten' && r.year >= UT_FIRST_YEAR) {
      for (const f of FIELDS) {
        r[`${f}_negeri`] = 0;
        r[`${f}_total`] = r[`${f}_swasta`];
      }
      r.utRemoved = true;
    }
    r.ratio = r.dosen_total > 0 ? r.mhs_total / r.dosen_total : null;
    return r;
  }

  const rowCache = new Map();
  function provinceRows(year, region = 'ALL') {
    const key = `${year}|${region}|${state.excludeUT}`;
    if (!rowCache.has(key)) {
      rowCache.set(
        key,
        DATA.rows
          .filter((r) => r.year === year && (region === 'ALL' || r.region === region))
          .map(prepareRow)
          .sort((a, b) => a.kode_wilayah.localeCompare(b.kode_wilayah)),
      );
    }
    return rowCache.get(key);
  }

  function findRow(year, province) {
    return provinceRows(year).find((r) => r.province === province) || null;
  }

  /** Agregat cakupan aktif: provinsi fokus, atau jumlah semua provinsi di wilayah */
  function aggregate(year, region = state.region, focus = state.focus) {
    if (focus) return findRow(year, focus);
    const rows = provinceRows(year, region);
    const out = { year };
    for (const f of FIELDS) {
      for (const s of STATUSES) {
        out[`${f}_${s}`] = rows.reduce((acc, r) => acc + r[`${f}_${s}`], 0);
      }
    }
    out.ratio = out.dosen_total > 0 ? out.mhs_total / out.dosen_total : null;
    return out;
  }

  function value(row, ind = state.indicator, status = state.status) {
    return row ? row[`${ind}_${status}`] : null;
  }

  function ratioOf(row, status = state.status) {
    if (!row) return null;
    const d = row[`dosen_${status}`];
    const m = row[`mhs_${status}`];
    return d > 0 ? m / d : null;
  }

  /** Tahun awal yang sah untuk membandingkan pertumbuhan pada cakupan aktif */
  function baselineYear(focus = state.focus) {
    let y = firstYear();
    if (focus && BREAKS[focus]) y = Math.max(y, BREAKS[focus].from);
    if (focus) {
      const firstWithData = availableYears().find((yy) => findRow(yy, focus));
      if (firstWithData) y = Math.max(y, firstWithData);
    }
    return y;
  }

  function scopeName() {
    if (state.focus) return state.focus;
    if (state.region === 'ALL') return 'Indonesia';
    return REGION_LABEL[state.region];
  }

  // =======================================================================
  // 4. Warna dari CSS (ikut mode gelap/terang)
  // =======================================================================
  function palette() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n) => cs.getPropertyValue(n).trim();
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      dark,
      ink: v('--ink'),
      ink2: v('--ink-2'),
      muted: v('--muted'),
      grid: v('--grid'),
      surface: v('--surface'),
      paper: v('--paper'),
      ptn: v('--ptn'),
      pts: v('--pts'),
      total: v('--total'),
      focus: v('--focus'),
      ut: v('--ut'),
      tooltip: v('--tooltip'),

      // Warna wilayah: turunan bumi dari palet sage & coklat, tetap terbedakan satu sama lain
      region: dark
        ? {
            Sumatera: '#9db58f',
            Jawa: '#d39a74',
            'Bali & Nusa Tenggara': '#ebc08f',
            Kalimantan: '#8fb4be',
            Sulawesi: '#d39aa4',
            'Maluku & Papua': '#e8dfd2',
          }
        : {
            Sumatera: '#52654d',
            Jawa: '#8c5a3c',
            'Bali & Nusa Tenggara': '#d39a64',
            Kalimantan: '#5f8590',
            Sulawesi: '#a86f7a',
            'Maluku & Papua': '#2f2a26',
          },
    };
  }

  function statusColor(c, status = state.status) {
    return status === 'negeri' ? c.ptn : status === 'swasta' ? c.pts : c.total;
  }

  function applyChartDefaults() {
    const c = palette();
    // Animasi pembuka grafik (entrance) 600 ms setiap tab dibuka
    Chart.defaults.transitions.intro = { animation: { duration: 600, easing: 'easeOutQuart' } };
    Chart.defaults.font.family = "'Plus Jakarta Sans', system-ui, sans-serif";
    Chart.defaults.font.size = 12;
    Chart.defaults.color = c.muted;
    Chart.defaults.borderColor = c.grid;
    Chart.defaults.plugins.tooltip.backgroundColor = c.tooltip;
    Chart.defaults.plugins.tooltip.titleColor = '#ffffff';
    Chart.defaults.plugins.tooltip.bodyColor = '#e7ebf0';
    Chart.defaults.plugins.tooltip.padding = 10;
    Chart.defaults.plugins.tooltip.cornerRadius = 6;
    Chart.defaults.plugins.tooltip.titleFont = { weight: '700', size: 13 };
    Chart.defaults.plugins.legend.labels.usePointStyle = true;
    Chart.defaults.plugins.legend.labels.pointStyle = 'rectRounded';
    Chart.defaults.plugins.legend.labels.boxHeight = 8;
    if (prefersReducedMotion) Chart.defaults.animation = false;
  }

  // =======================================================================
  // 5. Plugin kecil Chart.js
  // =======================================================================

  /** Garis tahun aktif + arsir tahun yang tidak sebanding + penanda anomali */
  const timeMarksPlugin = {
    id: 'timeMarks',
    beforeDatasetsDraw(chart, _args, opts) {
      if (!opts) return;
      const { ctx, chartArea, scales } = chart;
      const x = scales.x;
      const labels = chart.data.labels;
      ctx.save();
      if (opts.breakYear) {
        const idx = labels.indexOf(opts.breakYear);
        if (idx > 0) {
          const right = (x.getPixelForValue(idx - 1) + x.getPixelForValue(idx)) / 2;
          ctx.fillStyle = opts.shade;
          ctx.fillRect(
            chartArea.left,
            chartArea.top,
            right - chartArea.left,
            chartArea.bottom - chartArea.top,
          );
          ctx.fillStyle = opts.textColor;
          ctx.font = `600 11px ${Chart.defaults.font.family}`;
          ctx.textAlign = 'left';
          ctx.fillText('tidak sebanding', chartArea.left + 6, chartArea.top + 14);
        }
      }
      const yi = labels.indexOf(opts.activeYear);
      if (yi >= 0) {
        const px = x.getPixelForValue(yi);
        ctx.strokeStyle = opts.lineColor;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, chartArea.top);
        ctx.lineTo(px, chartArea.bottom);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (opts.flagYear) {
        const fi = labels.indexOf(opts.flagYear);
        if (fi >= 0) {
          const px = x.getPixelForValue(fi);
          ctx.fillStyle = opts.flagColor;
          ctx.beginPath();
          ctx.arc(px, chartArea.bottom - 8, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    },
  };

  /** Teks di tengah donat */
  const centerTextPlugin = {
    id: 'centerText',
    afterDraw(chart, _args, opts) {
      if (!opts || !opts.text) return;
      const { ctx } = chart;
      const meta = chart.getDatasetMeta(0);
      if (!meta.data.length) return;
      const { x, y } = meta.data[0];
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = opts.color;
      ctx.font = `800 20px ${Chart.defaults.font.family}`;
      ctx.fillText(opts.text, x, y - 6);
      ctx.fillStyle = opts.subColor;
      ctx.font = `500 11px ${Chart.defaults.font.family}`;
      ctx.fillText(opts.sub, x, y + 14);
      ctx.restore();
    },
  };

  // =======================================================================
  // 7. Chart 1 — kolom provinsi
  // =======================================================================
  function barData() {
    const rows = provinceRows(state.year, state.region).slice();
    if (state.order === 'value') rows.sort((a, b) => value(b) - value(a));

    // Kelompok wilayah untuk kurung di bawah sumbu
    const groups = [];
    if (state.order === 'geo') {
      rows.forEach((r, i) => {
        const last = groups[groups.length - 1];
        if (last && last.region === r.region) last.end = i;
        else
          groups.push({
            region: r.region,
            start: i,
            end: i,
            label: REGION_LABEL[r.region],
            short: r.region.split(' ')[0],
          });
      });
    }

    return { rows, groups };
  }

  let activeTab = '';
  let entering = false;
  let speed = 1;
  const duration = () => (prefersReducedMotion || entering ? 0 : state.playing ? 800 / speed : 490);
  function hideTip() {
    $('plotTip').hidden = true;
  }
  function showTip(e, r) {
    if (e.pointerType === 'touch' || state.playing) return;
    const tip = $('plotTip');
    const amount =
      r.utRemoved && state.status === 'negeri'
        ? 'Dikecualikan'
        : r.noPtn && state.status === 'negeri'
          ? 'Tidak tercatat'
          : nfInt.format(value(r));
    tip.textContent =
      r.province +
      ' · ' +
      state.year +
      '\n' +
      IND[state.indicator].title +
      ': ' +
      amount +
      '\n' +
      REGION_LABEL[r.region] +
      (r.utRemoved ? ' · tanpa PTN Banten' : '');
    tip.hidden = false;
    tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 10, e.clientX + 12)) + 'px';
    tip.style.top = Math.max(6, e.clientY - tip.offsetHeight - 14) + 'px';
  }
  function interactive(sel) {
    return sel
      .attr('type', 'button')
      .on('click', (_, r) => {
        hideTip();
        toggleFocus(r.province);
      })
      .on('pointermove', showTip)
      .on('pointerleave', hideTip)
      .on('blur', hideTip);
  }
  function applyFocus(sel, c) {
    sel
      .attr('aria-pressed', (r) => r.province === state.focus)
      .attr(
        'aria-label',
        (r) => r.province + ', ' + IND[state.indicator].title + ' ' + nfInt.format(value(r)),
      )
      .classed('dimmed', (r) => !!state.focus && state.focus !== r.province)
      .style('--region', (r) => (r.province === state.focus ? c.focus : c.region[r.region]));
  }
  function percentTween(prop, target) {
    return function (r) {
      const tween = d3.interpolateNumber(parseFloat(this.style[prop]) || 0, target(r));
      return (t) => tween(t) + '%';
    };
  }
  // Pembacaan data selalu mengikuti cakupan aktif dan tahun terpilih.
  const regionName = () => (state.region === 'ALL' ? 'Indonesia' : REGION_LABEL[state.region]);
  const subject = () =>
    state.status === 'total'
      ? IND[state.indicator].noun
      : state.indicator === 'pt'
        ? state.status === 'negeri'
          ? 'PTN'
          : 'PTS'
        : IND[state.indicator].noun + ' ' + (state.status === 'negeri' ? 'PTN' : 'PTS');
  function ranking(rows) {
    return rows
      .filter((r) => !(state.status === 'negeri' && (r.utRemoved || r.noPtn)))
      .sort((a, b) => value(b) - value(a));
  }
  function summarize(rows) {
    const total = d3.sum(rows, (r) => value(r)),
      first = rows[0],
      focus = state.focus;
    const selected = focus ? rows.find((r) => r.province === focus) : first;
    const noun = subject(),
      place = regionName();
    if (!total || !selected) {
      return [
        (focus || place) + ' tidak memiliki angka yang dapat dibandingkan',
        focus === 'Banten' && state.excludeUT
          ? 'PTN Banten dikecualikan. Nonaktifkan opsi di menu untuk menyertakannya.'
          : 'Data ' + noun + ' tidak tersedia pada ' + state.year + '.',
      ];
    }
    const n = value(selected),
      portion = nf1.format((100 * n) / total) + '%',
      name = selected.province;
    const rank = rows.findIndex((r) => value(r) === n) + 1;
    const tied = rows.filter((r) => value(r) === n).length > 1;
    const title =
      focus || tied
        ? name + ' mencatat ' + nfInt.format(n) + ' ' + noun + ' pada ' + state.year
        : name + ' memiliki ' + noun + ' terbanyak pada ' + state.year;
    const detail = focus
      ? name +
        ' menempati peringkat ' +
        rank +
        (tied ? ' bersama' : '') +
        ' dari ' +
        rows.length +
        ' provinsi di ' +
        place +
        ' (' +
        portion +
        ' dari total ' +
        nfInt.format(total) +
        ' ' +
        noun +
        ').'
      : nfInt.format(n) +
        ' dari ' +
        nfInt.format(total) +
        ' ' +
        noun +
        ' di ' +
        place +
        ' tercatat di ' +
        name +
        ' (' +
        portion +
        ').';
    return [title, detail];
  }
  function setStory(el, desc, title, text) {
    el.textContent = title;
    desc.textContent = text;
  }
  function updateSummary() {
    document
      .querySelectorAll('#metrics button')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.field === state.indicator));
    const share = $('viewMode').value === 'share';
    $('rankView').hidden = share;
    $('shareView').hidden = !share;
    if (share) {
      $('viewMode').options[0].textContent = 'Peringkat provinsi';
      $('viewMode').options[1].disabled = false;
      $('clockSummary').classList.remove('pin');
      charts.regionShare.resize();
      updateRegionShare();
    } else updateTop();
  }

  function numberTo(el, end, ms) {
    const sel = d3.select(el).interrupt('number');
    const start = el._shown;
    const paint = (n) => {
      el._shown = n;
      el.textContent = nfInt.format(Math.round(n));
    };
    if (!ms || start == null || start === end) return paint(end);
    sel
      .transition('number')
      .duration(ms)
      .ease(d3.easeCubicOut)
      .tween('number', () => (t) => paint(start + t * (end - start)));
  }
  function updateTop() {
    const rows = ranking(provinceRows(state.year, state.region));
    if (
      state.focus &&
      rows.findIndex((r) => r.province === state.focus) >= 10 &&
      $('viewMode').value === 'ten'
    )
      $('viewMode').value = 'all';
    const showAll = $('viewMode').value === 'all';
    const shown = showAll ? rows : rows.slice(0, 10);
    $('clockSummary').classList.toggle('pin', shown.length > 10);
    $('viewMode').options[0].textContent = rows.length < 10 ? 'Peringkat provinsi' : '10 provinsi teratas';
    $('viewMode').options[1].disabled = rows.length <= 10 && !showAll;
    const c = palette(),
      ms = duration();
    // Gunakan skala tetap saat tahun berganti.
    const peak = d3.max(availableYears(), (y) => d3.max(provinceRows(y, state.region), (r) => value(r))) || 1;
    setStory($('rankTitle'), $('topDesc'), ...summarize(rows));
    $('fieldLabel').textContent = 'Jumlah ' + subject();
    const prev = availableYears().includes(state.year - 1)
      ? ranking(provinceRows(state.year - 1, state.region))
      : [];
    $('changeLabel').textContent = prev.length ? 'vs. ' + (state.year - 1) : '';
    $('rankNote').textContent = prev.length
      ? 'Panah menunjukkan perubahan posisi dari tahun sebelumnya. Pilih provinsi untuk melihat porsinya.'
      : 'Pilih provinsi untuk melihat porsinya.';
    const changes = new Map(prev.map((r, i) => [r.province, prev.findIndex((a) => value(a) === value(r))]));
    const list = d3.select('#topChart');
    list.style('height', 'calc(var(--rh) * ' + shown.length + ')');
    const join = list.selectAll('button').data(shown, (r) => r.province);
    join
      .exit()
      .interrupt()
      .style('pointer-events', 'none')
      .attr('tabindex', -1)
      .transition()
      .duration(ms * 0.45)
      .style('opacity', 0)
      .remove();
    const fresh = interactive(join.enter().append('button').attr('class', 'rank-row')).style('opacity', 0);
    fresh.each(function (r, i) {
      this._slot = i + (ms ? 0.45 : 0);
    });
    fresh.html(
      '<span class="place"></span><span class="prov"></span><span class="track"><i></i><b></b></span><span class="move"></span>',
    );
    const merged = fresh.merge(join).order().interrupt().style('pointer-events', null).attr('tabindex', null);
    applyFocus(merged, c);
    merged.classed('lead-row', (r, i) =>
      state.focus ? state.focus === r.province : value(r) === value(shown[0]),
    );
    merged.select('.place').text((r) => rows.findIndex((a) => value(a) === value(r)) + 1);
    merged.select('.prov').text((r) => r.province);
    merged.each(function (r, i) {
      const slot = rows.findIndex((a) => value(a) === value(r));
      const change =
        changes.has(r.province) && BREAKS[r.province]?.from !== state.year
          ? changes.get(r.province) - slot
          : null;
      const node = this.querySelector('.move');
      node.textContent =
        change === null ? '' : change === 0 ? '–' : (change > 0 ? '↑ ' : '↓ ') + Math.abs(change);
      node.dataset.dir = !change ? '' : change > 0 ? 'up' : 'down';
      const desc = change
        ? ' · ' + (change > 0 ? 'Naik ' : 'Turun ') + Math.abs(change) + ' posisi dari ' + (state.year - 1)
        : '';
      this.setAttribute('aria-label', slot + 1 + '. ' + this.getAttribute('aria-label') + desc);
      numberTo(this.querySelector('b'), value(r), ms);
    });
    merged
      .transition()
      .duration(ms)
      .ease(d3.easeCubicInOut)
      .style('opacity', 1)
      .styleTween('transform', function (r, i) {
        const move = d3.interpolateNumber(this._slot, i);
        return (t) => {
          this._slot = move(t);
          return 'translateY(' + this._slot * 100 + '%)';
        };
      });
    merged
      .select('i')
      .interrupt()
      .transition()
      .duration(ms)
      .ease(d3.easeCubicOut)
      .styleTween(
        'width',
        percentTween('width', (r) => (100 * value(r)) / peak),
      );
  }

  function addSources() {
    const containers = document.querySelectorAll(
      '.panel:not(#panel-tentang) .tile,#panel-temuan,#summaryCredit',
    );
    containers.forEach((item) => {
      const footer = item.id === 'summaryCredit' ? item : document.createElement('footer');
      footer.className = 'credit';
      const link = document.createElement('a');
      link.href = DATA.meta.sourceUrl;
      link.rel = 'noopener noreferrer';
      link.target = '_blank';
      link.textContent = 'BPS';
      const desc = document.createElement('span');
      desc.className = 'coverage';
      footer.append('Sumber data · ', link, ' / PDDikti', desc);
      if (item !== footer) item.append(footer);
    });
  }
  function updateSources() {
    const frame = $('panel-' + activeTab);
    frame.querySelectorAll('.credit').forEach((footer) => {
      const area = footer.closest('article') || frame;
      const range = area.querySelector('#lineChart,#regionTrendChart')
        ? firstYear() + '–2025'
        : area.querySelector('#growthChart') && firstYear() !== state.year
          ? firstYear() + '–' + state.year
          : state.year;
      const note = [range];
      if (state.excludeUT) note.push('Tanpa seluruh PTN Banten, termasuk UT');
      else note.push('UT tercatat di DKI Jakarta pada 2018 dan di Banten sejak 2019');
      if (
        (state.year === 2023 ||
          area.querySelector('#lineChart,#growthChart,#regionTrendChart') ||
          (state.focus && state.focus.startsWith('Papua'))) &&
        state.year >= 2023
      )
        note.push('Pemekaran Papua mengubah cakupan provinsi sejak 2023');
      if (
        (state.indicator === 'dosen' || ['rasio', 'tabel'].includes(activeTab)) &&
        (state.year >= 2024 || area.querySelector('#lineChart,#regionTrendChart'))
      )
        note.push('Angka dosen 2024 mungkin dipengaruhi perubahan pencatatan');
      footer.querySelector('.coverage').textContent = ' · ' + note.join(' · ') + '.';
    });
  }

  function updateBar() {
    const { rows, groups } = barData();
    const geo = state.order === 'geo',
      c = palette(),
      ms = duration(),
      count = rows.length;
    const peak = d3.max(rows, (r) => value(r)) || 1;
    const scale = d3.scaleLinear().domain([0, peak]).nice(5).range([0, 100]);
    const stage = d3.select('#barChart').style('min-width', Math.max(210, count * 22) + 'px');
    stage
      .selectAll('.y-line')
      .data(scale.ticks(5))
      .join('div')
      .attr('class', 'y-line')
      .style('bottom', (v) => scale(v) + '%')
      .text((v) => (v >= 1e6 ? nf1.format(v / 1e6) + ' jt' : compact(v)));
    const join = stage.selectAll('button').data(rows, (r) => r.province);
    join.exit().interrupt().remove();
    const fresh = interactive(join.enter().append('button').attr('class', 'column')).style(
      'left',
      (_, i) => (i * 100) / count + '%',
    );
    fresh.html('<i></i><span></span>');
    const merged = fresh
      .merge(join)
      .order()
      .interrupt()
      .style('width', 100 / count + '%');
    applyFocus(merged, c);
    merged.select('span').text((r) => SHORT_NAMES[r.province] || r.province);
    merged.each(function (r, i) {
      const label = this.querySelector('span');
      label.getAnimations().forEach((a) => a.cancel());
      if (ms && Math.abs(parseFloat(this.style.left) - (i * 100) / count) > 0.5) {
        label.animate(
          [{ opacity: 1 }, { opacity: 0, offset: 0.22 }, { opacity: 0, offset: 0.78 }, { opacity: 1 }],
          { duration: ms },
        );
      }
    });
    merged
      .transition()
      .duration(ms)
      .ease(d3.easeCubicInOut)
      .styleTween('left', function (r, i) {
        const move = d3.interpolateNumber(parseFloat(this.style.left), (i * 100) / count);
        return (t) => move(t) + '%';
      });
    merged
      .select('i')
      .interrupt()
      .transition()
      .duration(ms)
      .ease(d3.easeCubicOut)
      .styleTween(
        'height',
        percentTween('height', (r) => scale(value(r))),
      );
    stage
      .selectAll('.region-label')
      .data(groups, (g) => g.region)
      .join('span')
      .attr('class', 'region-label')
      .style('left', (g) => (g.start * 100) / count + '%')
      .style('width', (g) => ((g.end - g.start + 1) * 100) / count + '%')
      .style('--region', (g) => c.region[g.region])
      .text((g) => g.label);
    const valid = ranking(rows.slice()),
      north = valid.slice(0, 3);
    const share = d3.sum(north, (r) => value(r)) / d3.sum(valid, (r) => value(r));
    if (valid.length > 3 && !state.focus && Number.isFinite(share)) {
      setStory(
        $('barTitle'),
        $('barDesc'),
        'Tiga provinsi mencakup ' + nf1.format(share * 100) + '% ' + subject() + ' di ' + regionName(),
        north[0].province +
          ', ' +
          north[1].province +
          ', dan ' +
          north[2].province +
          ' menempati tiga peringkat tertinggi pada ' +
          state.year +
          '.',
      );
    } else setStory($('barTitle'), $('barDesc'), ...summarize(valid));
    $('orderGeo').setAttribute('aria-pressed', geo);
    $('orderValue').setAttribute('aria-pressed', !geo);
  }

  function lineData() {
    const years = availableYears();
    const ind = state.indicator;
    const series = { total: [], negeri: [], swasta: [] };
    for (const y of years) {
      const a = aggregate(y);
      for (const s of STATUSES) series[s].push(a ? a[`${ind}_${s}`] : null);
    }
    return { years, series };
  }

  function lineMarks() {
    const c = palette();
    const brk = state.focus && BREAKS[state.focus] ? BREAKS[state.focus].from : null;
    return {
      activeYear: state.year,
      lineColor: c.muted,
      breakYear: brk && brk > firstYear() ? brk : null,
      shade: c.dark ? 'rgba(255,255,255,0.05)' : 'rgba(23,32,51,0.05)',
      textColor: c.muted,
      flagYear: state.indicator === 'dosen' ? 2024 : null,
      flagColor: c.pts,
    };
  }

  function buildLine() {
    const { years, series } = lineData();
    const c = palette();
    const ds = (label, data, color, width, dash) => ({
      label,
      data,
      borderColor: color,
      backgroundColor: color,
      borderWidth: width,
      borderDash: dash || [],
      pointRadius: 3,
      pointHoverRadius: 6,
      tension: 0.25,
      spanGaps: false,
    });
    charts.line = new Chart($('lineChart'), {
      type: 'line',
      data: {
        labels: years,
        datasets: [
          ds('Total', series.total, c.total, 2.5),
          ds('Negeri', series.negeri, c.ptn, 2),
          ds('Swasta', series.swasta, c.pts, 2),
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        animation: prefersReducedMotion ? false : { duration: 390, easing: 'easeOutCubic' },
        scales: {
          x: { grid: { display: false } },
          y: {
            beginAtZero: true,
            border: { display: false },
            ticks: { callback: (v) => compact(v), maxTicksLimit: 6 },
          },
        },
        plugins: {
          legend: { position: 'bottom', align: 'start' },
          timeMarks: lineMarks(),
          tooltip: {
            callbacks: {
              label: (item) => ` ${item.dataset.label}: ${item.raw === null ? '–' : nfInt.format(item.raw)}`,
            },
          },
        },
      },
      plugins: [timeMarksPlugin],
    });
  }

  function updateLine() {
    const { years, series } = lineData();
    const ch = charts.line;
    ch.data.labels = years;
    ch.data.datasets[0].data = series.total;
    ch.data.datasets[1].data = series.negeri;
    ch.data.datasets[2].data = series.swasta;
    ch.options.plugins.timeMarks = lineMarks();
    if (entering) ch.stop();
    ch.update(entering || prefersReducedMotion ? 'none' : undefined);

    // Judul dari data: perubahan sejak tahun dasar yang sah
    const base = baselineYear();
    const ind = IND[state.indicator];
    const i0 = years.indexOf(base);
    const i1 = years.indexOf(state.year);
    const v0 = series.total[i0];
    const v1 = series.total[i1];
    const p = pctChange(v1, v0);
    $('lineTitle').textContent = 'Jumlah ' + ind.noun + ' di PTN dan PTS, ' + firstYear() + '–2025';
    const valid = p != null && i1 > i0 && v1 !== null;
    setStory(
      document.querySelector('#panel-tren h2'),
      $('lineDesc'),
      valid
        ? 'Jumlah ' +
            ind.noun +
            ' di ' +
            scopeName() +
            (p === 0 ? ' tetap' : (p > 0 ? ' naik ' : ' turun ') + nf1.format(Math.abs(p)) + '%') +
            ' sejak ' +
            base
        : 'Tren jumlah ' + ind.noun + ' di ' + scopeName(),
      'Total pada ' +
        state.year +
        ' mencapai ' +
        nfInt.format(v1) +
        ' ' +
        ind.noun +
        '. Klik legenda untuk memilih seri yang ditampilkan.',
    );
    const notes = [];
    if (state.focus && BREAKS[state.focus] && BREAKS[state.focus].from > firstYear()) {
      notes.push(
        `Area berarsir: ${BREAKS[state.focus].why}, jadi tahun sebelum ${BREAKS[state.focus].from} tidak sebanding.`,
      );
    }
    if (state.indicator === 'dosen') {
      notes.push(
        'Titik kuning di 2024: jumlah dosen turun lalu naik lagi setahun kemudian, kemungkinan karena perubahan pencatatan.',
      );
    }
    $('lineNote').hidden = notes.length === 0;
    $('lineNote').textContent = notes.join(' ');
  }

  // =======================================================================
  // 9. Chart 3 — donat negeri vs swasta
  // =======================================================================
  function buildDoughnut() {
    const c = palette();
    charts.doughnut = new Chart($('doughnutChart'), {
      type: 'doughnut',
      data: {
        labels: ['Negeri', 'Swasta'],
        datasets: [{ data: [0, 0], backgroundColor: [c.ptn, c.pts], borderColor: c.paper, borderWidth: 3 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        animation: prefersReducedMotion ? false : { duration: 390, easing: 'easeOutCubic' },
        plugins: {
          legend: { display: false },
          centerText: {},
          tooltip: {
            callbacks: {
              label: (item) => {
                const total = item.dataset.data.reduce((a, b) => a + b, 0);
                const pct = total ? (item.raw / total) * 100 : 0;
                return ` ${item.label}: ${nfInt.format(item.raw)} (${nf1.format(pct)}%)`;
              },
            },
          },
        },
      },
      plugins: [centerTextPlugin],
    });
  }

  function updateDoughnut() {
    const c = palette();
    const agg = aggregate(state.year);
    const ind = state.indicator;
    const neg = agg ? agg[`${ind}_negeri`] : 0;
    const swa = agg ? agg[`${ind}_swasta`] : 0;
    const total = neg + swa;
    const ch = charts.doughnut;
    ch.data.datasets[0].data = [neg, swa];
    ch.options.plugins.centerText = {
      text: compact(total),
      sub: IND[ind].noun,
      color: c.ink,
      subColor: c.muted,
    };
    if (entering) ch.stop();
    ch.update(entering || prefersReducedMotion ? 'none' : undefined);

    const pn = total ? (neg / total) * 100 : 0;
    const ps = total ? (swa / total) * 100 : 0;
    const kind = ind === 'pt' ? 'perguruan tinggi' : IND[ind].noun;
    const mode = ps >= pn ? 'swasta' : 'negeri';
    const stat = nf1.format(Math.max(pn, ps)) + '% ' + kind + ' di ' + scopeName();
    const statement = ind === 'pt' ? stat + ' berstatus ' + mode : stat + ' berada di kampus ' + mode;
    setStory(
      document.querySelector('#panel-komposisi h2'),
      $('doughnutDesc'),
      total ? statement : 'Belum ada data untuk pilihan ini',
      'Pada ' + state.year + ', ' + scopeName() + ' mencatat ' + nfInt.format(total) + ' ' + kind + '.',
    );
    $('doughnutScope').textContent = `${scopeName()}, ${state.year}`;

    $('splitList').innerHTML = `
      <div><span class="swatch" style="background:${c.ptn}"></span><dt>Negeri</dt><dd>${nfInt.format(neg)}<small>${nf1.format(pn)}%</small></dd></div>
      <div><span class="swatch" style="background:${c.pts}"></span><dt>Swasta</dt><dd>${nfInt.format(swa)}<small>${nf1.format(ps)}%</small></dd></div>`;
  }

  // =======================================================================
  // 10. Chart 4 — sebar dosen vs mahasiswa (log)
  // =======================================================================
  function scatterRows() {
    const s = state.status;
    return provinceRows(state.year, state.region).filter((r) => r[`dosen_${s}`] > 0 && r[`mhs_${s}`] > 0);
  }

  function scopeRatio() {
    const agg = aggregate(state.year, state.region, null);
    return ratioOf(agg);
  }

  function scatterData() {
    const c = palette();
    const s = state.status;
    const rows = scatterRows();
    const avg = scopeRatio();
    const point = (r) => ({
      x: r[`dosen_${s}`],
      y: r[`mhs_${s}`],
      province: r.province,
      region: r.region,
      ratio: r[`mhs_${s}`] / r[`dosen_${s}`],
      utRaw: !state.excludeUT && r.province === 'Banten' && r.year >= UT_FIRST_YEAR,
    });

    const datasets = [];
    const regions = state.region === 'ALL' ? REGION_ORDER : [state.region];
    for (const reg of regions) {
      const pts = rows.filter((r) => r.region === reg).map(point);
      if (!pts.length) continue;
      datasets.push({
        type: 'scatter',
        label: REGION_LABEL[reg],
        data: pts,
        backgroundColor: pts.map((p) => (p.province === state.focus ? c.focus : c.region[reg])),
        borderColor: pts.map((p) => (p.province === state.focus ? c.ink : c.paper)),
        borderWidth: pts.map((p) => (p.province === state.focus ? 2 : 1)),
        pointRadius: pts.map((p) => (p.province === state.focus ? 9 : 6)),
        pointHoverRadius: 9,
      });
    }

    // Garis rata-rata: y = rasio × x (lurus di skala log)
    if (avg && rows.length) {
      const xs = rows.map((r) => r[`dosen_${s}`]);
      const lo = Math.min(...xs) * 0.8;
      const hi = Math.max(...xs) * 1.25;
      datasets.push({
        type: 'line',
        label: `Rata-rata ${nf1.format(avg)} per dosen`,
        data: [
          { x: lo, y: lo * avg },
          { x: hi, y: hi * avg },
        ],
        borderColor: c.muted,
        borderDash: [5, 5],
        borderWidth: 1.2,
        pointRadius: 0,
        pointHoverRadius: 0,
        fill: false,
        isAvg: true,
      });
    }
    return { datasets, rows, avg };
  }

  function buildScatter() {
    const { datasets } = scatterData();
    charts.scatter = new Chart($('scatterChart'), {
      type: 'scatter',
      data: { datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: prefersReducedMotion ? false : { duration: 390, easing: 'easeOutCubic' },
        scales: {
          x: {
            type: 'logarithmic',
            title: { display: true, text: 'Jumlah dosen (skala log)' },
            ticks: { callback: (v) => (isNiceLog(v) ? compact(v) : ''), autoSkip: false },
          },
          y: {
            type: 'logarithmic',
            title: { display: true, text: 'Jumlah mahasiswa (skala log)' },
            border: { display: false },
            ticks: { callback: (v) => (isNiceLog(v) ? compact(v) : ''), autoSkip: false },
          },
        },
        plugins: {
          legend: { position: 'bottom', align: 'start' },
          tooltip: {
            filter: (item) => !item.dataset.isAvg,
            callbacks: {
              title: (items) => items[0].raw.province,
              label: (item) => {
                const p = item.raw;
                return [
                  ` ${nfInt.format(p.y)} mahasiswa`,
                  ` ${nfInt.format(p.x)} dosen`,
                  ` ${nf1.format(p.ratio)} mahasiswa per dosen`,
                ];
              },
              afterLabel: (item) => (item.raw.utRaw ? ' Termasuk Universitas Terbuka' : ''),
            },
          },
        },
        onClick: (_e, els) => {
          const el = els.find((e) => !charts.scatter.data.datasets[e.datasetIndex].isAvg);
          if (el) toggleFocus(charts.scatter.data.datasets[el.datasetIndex].data[el.index].province);
        },
        onHover: (e, els) => {
          const hit = els.some((el) => !charts.scatter.data.datasets[el.datasetIndex].isAvg);
          e.native.target.style.cursor = hit ? 'pointer' : 'default';
        },
      },
    });
  }

  function isNiceLog(v) {
    const m = v / Math.pow(10, Math.floor(Math.log10(v)));
    return Math.abs(m - 1) < 1e-6 || Math.abs(m - 2) < 1e-6 || Math.abs(m - 5) < 1e-6;
  }

  function updateScatter() {
    const { datasets, rows, avg } = scatterData();
    const ch = charts.scatter;
    // Pertahankan status sembunyi legend per wilayah
    const hidden = new Set(ch.data.datasets.filter((d, i) => !ch.isDatasetVisible(i)).map((d) => d.label));
    ch.data.datasets = datasets.map((d) => ({ ...d, hidden: hidden.has(d.label) }));
    if (entering) ch.stop();
    ch.update(entering || prefersReducedMotion ? 'none' : undefined);

    const s = state.status;
    const st = STATUS_TEXT[s] ? ` di kampus${STATUS_TEXT[s]}` : '';
    setStory(
      document.querySelector('#panel-rasio h2'),
      $('scatterDesc'),
      avg ? 'Ada ' + nf1.format(avg) + ' mahasiswa per dosen di ' + regionName() : 'Rasio belum tersedia',
      'Rasio dihitung dari total mahasiswa dibagi total dosen' +
        st +
        ' pada ' +
        state.year +
        '. Angka ini tidak menunjukkan ukuran kelas.',
    );
  }

  // =======================================================================
  // 10b. Chart tambahan untuk tab-tab dashboard
  // =======================================================================

  /** Garis vertikal rata-rata pada bar horizontal */
  const avgLinePlugin = {
    id: 'avgLine',
    afterDatasetsDraw(chart, _args, opts) {
      if (!opts || !opts.value) return;
      const { ctx, chartArea, scales } = chart;
      const px = scales.x.getPixelForValue(opts.value);
      if (px < chartArea.left || px > chartArea.right) return;
      ctx.save();
      ctx.strokeStyle = opts.color;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px, chartArea.top);
      ctx.lineTo(px, chartArea.bottom);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = opts.color;
      ctx.font = `600 11px ${Chart.defaults.font.family}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(opts.label, px + 5, chartArea.bottom + 0);
      ctx.restore();
    },
  };

  function hbarOptions(extra = {}) {
    return {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      animation: prefersReducedMotion ? false : { duration: 390, easing: 'easeOutCubic' },
      scales: {
        x: {
          beginAtZero: true,
          border: { display: false },
          ticks: { callback: (v) => compact(v), maxTicksLimit: 6 },
        },
        y: { grid: { display: false }, ticks: { autoSkip: false, font: { size: 11.5 } } },
      },
      plugins: { legend: { display: false } },
      ...extra,
    };
  }

  function setBoxHeight(id, n, per = 22, pad = 48) {
    $(id).style.height = `${Math.max(160, n * per + pad)}px`;
  }

  // --- Ringkasan: 10 provinsi teratas ---
  // --- Ringkasan: porsi tiap wilayah ---
  function buildRegionShare() {
    charts.regionShare = new Chart($('regionShareChart'), {
      type: 'doughnut',
      data: { labels: [], datasets: [{ data: [], backgroundColor: [], borderWidth: 3, offset: [] }] },
      plugins: [centerTextPlugin],
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '71%',
        animation: prefersReducedMotion ? false : { duration: 390, easing: 'easeOutCubic' },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (i) => {
                const t = i.dataset.data.reduce((a, b) => a + b, 0);
                return ` ${i.label}: ${nfInt.format(i.raw)} (${nf1.format(t ? (i.raw / t) * 100 : 0)}%)`;
              },
            },
          },
        },
        onClick: (_e, els) => {
          if (!els.length) return;
          const reg = REGION_ORDER[els[0].index];
          state.region = state.region === reg ? 'ALL' : reg;
          state.focus = null;
          refresh();
        },
        onHover: (e, els) => (e.native.target.style.cursor = els.length ? 'pointer' : 'default'),
      },
    });
  }

  function updateRegionShare() {
    const c = palette();
    const vals = REGION_ORDER.map((reg) => provinceRows(state.year, reg).reduce((a, r) => a + value(r), 0));
    const total = vals.reduce((a, b) => a + b, 0);
    const ch = charts.regionShare;
    ch.options.plugins.centerText = {
      text: compact(total),
      sub: IND[state.indicator].noun,
      color: c.ink,
      subColor: c.muted,
    };
    ch.data.labels = REGION_ORDER.map((r) => REGION_LABEL[r]);
    ch.data.datasets[0].data = vals;
    ch.data.datasets[0].backgroundColor = REGION_ORDER.map((r) => c.region[r]);
    ch.data.datasets[0].borderColor = c.surface;
    ch.data.datasets[0].offset = REGION_ORDER.map((r) => (r === state.region ? 14 : 0));
    if (entering) ch.stop();
    ch.update(entering || prefersReducedMotion ? 'none' : undefined);
    const k = state.region === 'ALL' ? vals.indexOf(Math.max(...vals)) : REGION_ORDER.indexOf(state.region);
    setStory(
      $('rankTitle'),
      $('topDesc'),
      REGION_LABEL[REGION_ORDER[k]] +
        ' mencakup ' +
        nf1.format((100 * vals[k]) / total) +
        '% ' +
        subject() +
        ' di Indonesia',
      'Pada ' +
        state.year +
        ', ' +
        nfInt.format(vals[k]) +
        ' dari ' +
        nfInt.format(total) +
        ' ' +
        subject() +
        ' tercatat di wilayah ini.',
    );
    $('rankNote').textContent =
      'Pilih irisan atau nama wilayah untuk menyorot data. Grafik selalu menggunakan total nasional.';

    const focusedRegion = document.activeElement?.dataset?.reg;
    $('regionShareList').innerHTML = REGION_ORDER.map(
      (r, i) =>
        `<li><button type="button" data-reg="${escapeHtml(r)}" aria-pressed="${state.region === r}"><span class="swatch" style="background:${c.region[r]}"></span><span>${REGION_LABEL[r]}</span><span class="val">${nf1.format(total ? (vals[i] / total) * 100 : 0)}%</span></button></li>`,
    ).join('');
    if (focusedRegion)
      $('regionShareList')
        .querySelector('[data-reg="' + focusedRegion + '"]')
        ?.focus({ preventScroll: true });
  }

  // --- Tren: pertumbuhan tiap provinsi ---
  let growthRows = [];
  function buildGrowth() {
    charts.growth = new Chart($('growthChart'), {
      type: 'bar',
      data: {
        labels: [],
        datasets: [{ data: [], backgroundColor: [], borderRadius: 3, barPercentage: 0.75 }],
      },
      options: hbarOptions({
        scales: {
          x: { border: { display: false }, ticks: { callback: (v) => `${v}%`, maxTicksLimit: 7 } },
          y: { grid: { display: false }, ticks: { autoSkip: false, font: { size: 11.5 } } },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => growthRows[items[0].dataIndex].province,
              label: (i) => ` ${signedPct(i.raw)}`,
              afterLabel: (i) => {
                const g = growthRows[i.dataIndex];
                return [` ${g.base}: ${nfInt.format(g.v0)}`, ` ${state.year}: ${nfInt.format(g.v1)}`].concat(
                  g.note ? [` ${g.note}`] : [],
                );
              },
            },
          },
        },
        onClick: (_e, els) => els.length && toggleFocus(growthRows[els[0].index].province),
        onHover: (e, els) => (e.native.target.style.cursor = els.length ? 'pointer' : 'default'),
      }),
    });
  }

  function updateGrowth() {
    const c = palette();
    const base = firstYear();
    growthRows = [];
    for (const r of provinceRows(state.year, state.region)) {
      let b = base;
      let note = '';
      if (BREAKS[r.province] && BREAKS[r.province].from > b) {
        b = BREAKS[r.province].from;
        note = `Dihitung mulai ${b}: ${BREAKS[r.province].why}`;
      }
      const r0 =
        findRow(b, r.province) ||
        availableYears()
          .map((y) => findRow(y, r.province))
          .find(Boolean);
      if (!r0 || r0.year >= state.year) continue;
      if (r0.year !== b) note = `Provinsi baru, dihitung mulai ${r0.year}`;
      const p = pctChange(value(r), value(r0));
      if (p === null) continue;
      growthRows.push({ province: r.province, p, v0: value(r0), v1: value(r), base: r0.year, note });
    }
    growthRows.sort((a, b) => b.p - a.p);
    setBoxHeight('growthBox', growthRows.length);
    const ch = charts.growth;
    ch.data.labels = growthRows.map((g) => (g.note ? `${g.province} *` : g.province));
    ch.data.datasets[0].data = growthRows.map((g) => Number(g.p.toFixed(1)));
    ch.data.datasets[0].backgroundColor = growthRows.map((g) =>
      g.province === state.focus ? c.focus : g.p >= 0 ? c.ptn : c.pts,
    );
    if (entering) ch.stop();
    ch.update(entering || prefersReducedMotion ? 'none' : undefined);
    $('growthDesc').textContent = growthRows.length
      ? `Perubahan ${IND[state.indicator].noun}${STATUS_TEXT[state.status]} dari ${base} ke ${state.year}. Tanda * berarti titik awalnya digeser karena data tidak sebanding.`
      : `Pilih tahun setelah ${base} untuk melihat pertumbuhan.`;
  }

  // --- Komposisi per wilayah (100%) ---
  function buildComp() {
    const c = palette();
    charts.comp = new Chart($('compChart'), {
      type: 'bar',
      data: {
        labels: [],
        datasets: [
          { label: 'Negeri', data: [], backgroundColor: c.ptn, raw: [], borderRadius: 2 },
          { label: 'Swasta', data: [], backgroundColor: c.pts, raw: [], borderRadius: 2 },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        animation: prefersReducedMotion ? false : { duration: 390, easing: 'easeOutCubic' },
        scales: {
          x: { stacked: true, max: 100, border: { display: false }, ticks: { callback: (v) => `${v}%` } },
          y: { stacked: true, grid: { display: false } },
        },
        plugins: {
          legend: { position: 'bottom', align: 'start' },
          tooltip: {
            callbacks: {
              label: (i) =>
                ` ${i.dataset.label}: ${nf1.format(i.raw)}% (${nfInt.format(i.dataset.raw[i.dataIndex])})`,
            },
          },
        },
      },
    });
  }

  function updateComp() {
    const c = palette();
    const ind = state.indicator;
    const groups = [{ label: 'Indonesia', rows: provinceRows(state.year) }].concat(
      REGION_ORDER.map((r) => ({ label: REGION_LABEL[r], rows: provinceRows(state.year, r) })),
    );
    const neg = groups.map((g) => g.rows.reduce((a, r) => a + r[`${ind}_negeri`], 0));
    const swa = groups.map((g) => g.rows.reduce((a, r) => a + r[`${ind}_swasta`], 0));
    const ch = charts.comp;
    ch.data.labels = groups.map((g) => g.label);
    ch.data.datasets[0].data = neg.map((n, i) => (n + swa[i] ? (n / (n + swa[i])) * 100 : 0));
    ch.data.datasets[1].data = swa.map((s, i) => (neg[i] + s ? (s / (neg[i] + s)) * 100 : 0));
    ch.data.datasets[0].raw = neg;
    ch.data.datasets[1].raw = swa;
    ch.data.datasets[0].backgroundColor = c.ptn;
    ch.data.datasets[1].backgroundColor = c.pts;
    if (entering) ch.stop();
    ch.update(entering || prefersReducedMotion ? 'none' : undefined);
    const shares = REGION_ORDER.map((r, i) => ({ r, v: ch.data.datasets[0].data[i + 1] })).sort(
      (a, b) => b.v - a.v,
    );
    $('compDesc').textContent =
      `Porsi ${ind === 'pt' ? 'PTN' : IND[ind].noun + ' di PTN'} paling besar di ${REGION_LABEL[shares[0].r]} (${nf1.format(shares[0].v)}%) dan paling kecil di ${REGION_LABEL[shares[shares.length - 1].r]} (${nf1.format(shares[shares.length - 1].v)}%).`;
  }

  // --- Rasio: peringkat provinsi ---
  let ratioRows = [];
  function buildRatio() {
    charts.ratio = new Chart($('ratioChart'), {
      type: 'bar',
      data: {
        labels: [],
        datasets: [{ data: [], backgroundColor: [], borderRadius: 3, barPercentage: 0.75 }],
      },
      options: hbarOptions({
        scales: {
          x: { beginAtZero: true, border: { display: false }, ticks: { maxTicksLimit: 6 } },
          y: { grid: { display: false }, ticks: { autoSkip: false, font: { size: 11.5 } } },
        },
        plugins: {
          legend: { display: false },
          avgLine: {},
          tooltip: {
            callbacks: {
              label: (i) => ` ${nf1.format(i.raw)} mahasiswa per dosen`,
              afterLabel: (i) => ` ${REGION_LABEL[ratioRows[i.dataIndex].region]}`,
            },
          },
        },
        onClick: (_e, els) => els.length && toggleFocus(ratioRows[els[0].index].province),
        onHover: (e, els) => (e.native.target.style.cursor = els.length ? 'pointer' : 'default'),
      }),
      plugins: [avgLinePlugin],
    });
  }

  function updateRatio() {
    const c = palette();
    const s = state.status;
    ratioRows = provinceRows(state.year, state.region)
      .filter((r) => r[`dosen_${s}`] >= 100)
      .map((r) => ({ province: r.province, region: r.region, v: r[`mhs_${s}`] / r[`dosen_${s}`] }))
      .sort((a, b) => b.v - a.v);
    setBoxHeight('ratioBox', ratioRows.length, 20, 40);
    const avg = scopeRatio();
    const ch = charts.ratio;
    ch.data.labels = ratioRows.map((r) => r.province);
    ch.data.datasets[0].data = ratioRows.map((r) => Number(r.v.toFixed(2)));
    ch.data.datasets[0].backgroundColor = ratioRows.map((r) =>
      r.province === state.focus ? c.focus : c.region[r.region],
    );
    ch.options.plugins.avgLine = avg
      ? { value: avg, color: c.ink2, label: `rata-rata ${nf1.format(avg)}` }
      : {};
    if (entering) ch.stop();
    ch.update(entering || prefersReducedMotion ? 'none' : undefined);
  }

  // --- Antar wilayah: tren tiap wilayah ---
  function buildRegionTrend() {
    charts.regionTrend = new Chart($('regionTrendChart'), {
      type: 'line',
      data: { labels: [], datasets: [] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        animation: prefersReducedMotion ? false : { duration: 390, easing: 'easeOutCubic' },
        scales: {
          x: { grid: { display: false } },
          y: {
            beginAtZero: true,
            border: { display: false },
            ticks: { callback: (v) => compact(v), maxTicksLimit: 6 },
          },
        },
        plugins: {
          legend: { position: 'bottom', align: 'start' },
          tooltip: {
            itemSort: (a, b) => b.raw - a.raw,
            callbacks: { label: (i) => ` ${i.dataset.label}: ${nfInt.format(i.raw)}` },
          },
        },
      },
    });
  }

  function updateRegionTrend() {
    const c = palette();
    const years = availableYears();
    const ch = charts.regionTrend;
    const hidden = new Set(ch.data.datasets.filter((d, i) => !ch.isDatasetVisible(i)).map((d) => d.label));
    ch.data.labels = years;
    ch.data.datasets = REGION_ORDER.map((reg) => {
      const dim = state.region !== 'ALL' && state.region !== reg;
      const col = c.region[reg];
      return {
        label: REGION_LABEL[reg],
        data: years.map((y) => provinceRows(y, reg).reduce((a, r) => a + value(r), 0)),
        borderColor: dim ? `${col}55` : col,
        backgroundColor: col,
        borderWidth: state.region === reg ? 3.5 : 2,
        pointRadius: dim ? 0 : 3,
        tension: 0.25,
        hidden: hidden.has(REGION_LABEL[reg]),
      };
    });
    if (entering) ch.stop();
    ch.update(entering || prefersReducedMotion ? 'none' : undefined);

    const ind = IND[state.indicator];
    const y0 = years[0];
    const g = REGION_ORDER.map((reg) => {
      const a = provinceRows(y0, reg).reduce((s, r) => s + value(r), 0);
      const b = provinceRows(state.year, reg).reduce((s, r) => s + value(r), 0);
      return { reg, p: pctChange(b, a) };
    })
      .filter((x) => x.p !== null)
      .sort((a, b) => b.p - a.p);
    $('regionTrendTitle').textContent =
      `${ind.title}${STATUS_TEXT[state.status]} per wilayah, ${y0}–${years[years.length - 1]}`;
    const best = g[0],
      last = g[g.length - 1];
    const title =
      best && state.year > y0 && best.p > 0
        ? 'Jumlah ' + subject() + ' tumbuh paling cepat di ' + REGION_LABEL[best.reg]
        : 'Perubahan jumlah ' + subject() + ' di enam wilayah';
    setStory(
      document.querySelector('#panel-wilayah h2'),
      $('regionTrendDesc'),
      title,
      best && state.year > y0
        ? 'Perubahan dari ' +
            y0 +
            ' hingga ' +
            state.year +
            ' berkisar dari ' +
            signedPct(last.p) +
            ' di ' +
            REGION_LABEL[last.reg] +
            ' hingga ' +
            signedPct(best.p) +
            ' di ' +
            REGION_LABEL[best.reg] +
            '.'
        : 'Pilih tahun setelah ' + y0 + ' untuk membandingkan pertumbuhan wilayah.',
    );
    // Tabel wilayah
    const s = state.status;
    $('regionTableBody').innerHTML = REGION_ORDER.map((reg) => {
      const rows = provinceRows(state.year, reg);
      const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
      const d = sum(`dosen_${s}`);
      const m = sum(`mhs_${s}`);
      const ptnShare = sum(`${state.indicator}_total`)
        ? (sum(`${state.indicator}_negeri`) / sum(`${state.indicator}_total`)) * 100
        : 0;
      return `<tr class="${state.region === reg ? 'is-focus' : ''}">
        <td class="prov"><span class="region-dot" style="background:${c.region[reg]}"></span>${REGION_LABEL[reg]}</td>
        <td class="num">${rows.length}</td>
        <td class="num">${nfInt.format(sum(`pt_${s}`))}</td>
        <td class="num">${nfInt.format(d)}</td>
        <td class="num">${nfInt.format(m)}</td>
        <td class="num">${d ? nf1.format(m / d) : '–'}</td>
        <td class="num">${nf1.format(ptnShare)}%</td>
      </tr>`;
    }).join('');
  }

  // --- Baris cakupan di bar atas ---
  function updateScopeLine() {
    const parts = [
      `<strong>${IND[state.indicator].title}</strong>`,
      state.status === 'total'
        ? 'negeri dan swasta'
        : state.status === 'negeri'
          ? 'kampus negeri'
          : 'kampus swasta',
      state.focus
        ? `provinsi <strong>${escapeHtml(state.focus)}</strong>`
        : state.region === 'ALL'
          ? 'seluruh Indonesia'
          : `wilayah ${REGION_LABEL[state.region]}`,
      `tahun <strong>${state.year}</strong>`,
      state.excludeUT ? 'seluruh PTN Banten dikecualikan' : 'angka mentah termasuk Universitas Terbuka',
    ];
    $('scopeLine').innerHTML = `Sedang ditampilkan: ${parts.join(', ')}.`;
  }

  // =======================================================================
  // 10c. Tab vertikal
  // =======================================================================
  const TAB_IDS = [
    'ringkasan',
    'sebaran',
    'tren',
    'komposisi',
    'rasio',
    'wilayah',
    'temuan',
    'tabel',
    'tentang',
  ];
  const redraw = {
    ringkasan: updateSummary,
    sebaran: updateBar,
    tren: () => {
      updateLine();
      updateGrowth();
    },
    komposisi: () => {
      updateDoughnut();
      updateComp();
    },
    rasio: () => {
      updateScatter();
      updateRatio();
    },
    wilayah: updateRegionTrend,
    temuan: updateFindings,
    tabel: updateTable,
    tentang: () => {},
  };

  // Satu lapisan bergerak dengan salinan label yang dipotong mengikuti penanda.
  // Gerak berlawanan menjaga posisi huruf dan ikon tetap sama sepanjang transisi.
  let tabMarker;
  function positionTab(instant = false) {
    if (!activeTab) return;
    const tab = $('tab-' + activeTab),
      list = tab.parentElement;
    const row = getComputedStyle(list).flexDirection === 'row';
    list.setAttribute('aria-orientation', row ? 'horizontal' : 'vertical');
    if (!tabMarker) {
      tabMarker = document.createElement('div');
      tabMarker.className = 'tab-marker';
      tabMarker.setAttribute('aria-hidden', 'true');
      const duplicates = document.createElement('div');
      duplicates.className = 'marker-text';
      for (const id of TAB_IDS) {
        const label = document.createElement('div');
        label.className = 'marker-label';
        label.innerHTML = $('tab-' + id).innerHTML;
        duplicates.append(label);
      }
      tabMarker.append(duplicates);
      list.append(tabMarker);
      instant = true;
    }
    const bounds = list.getBoundingClientRect();
    function box(el) {
      const r = el.getBoundingClientRect();
      return {
        x: r.left - bounds.left + list.scrollLeft,
        y: r.top - bounds.top + list.scrollTop,
        w: r.width,
        h: r.height,
      };
    }
    if (instant) {
      tabMarker.classList.add('no-move');
      Array.from(tabMarker.firstElementChild.children).forEach((el, i) => {
        const item = box($('tab-' + TAB_IDS[i]));
        Object.assign(el.style, {
          top: item.y + 'px',
          left: item.x + 'px',
          width: item.w + 'px',
          height: item.h + 'px',
        });
      });
    }
    const { x, y, w, h } = box(tab);
    Object.assign(tabMarker.style, {
      width: w + 'px',
      height: h + 'px',
      transform: 'translate3d(' + x + 'px,' + y + 'px,0)',
    });
    tabMarker.firstElementChild.style.transform = 'translate3d(' + -x + 'px,' + -y + 'px,0)';
    if (instant) {
      void tabMarker.offsetWidth;
      tabMarker.classList.remove('no-move');
    }
    if (row && (x < list.scrollLeft || x + tab.offsetWidth > list.clientWidth + list.scrollLeft))
      list.scrollTo({ left: x - 15, behavior: prefersReducedMotion || instant ? 'instant' : 'smooth' });
  }

  let pendingPanel = null,
    exitMotion = null;
  function activateTab(name, moveFocus = false) {
    if (!TAB_IDS.includes(name)) name = 'ringkasan';
    if (name === activeTab) return;
    const previous = activeTab;
    hideTip();
    activeTab = name;
    for (const id of TAB_IDS) {
      const tab = $('tab-' + id),
        on = id === name;
      tab.setAttribute('aria-selected', on);
      tab.tabIndex = on ? 0 : -1;
    }
    positionTab();
    if (moveFocus) $('tab-' + name).focus({ preventScroll: true });
    try {
      history.replaceState(null, '', '#' + name);
    } catch (e) {}
    if (!previous || prefersReducedMotion) {
      displayPanel(name, previous);
      return;
    }
    // Klik cepat hanya membuka panel tujuan terakhir.
    if (pendingPanel !== null) return;
    const old = document.querySelector('.panel:not([hidden])');
    const current = old.id.slice(6);
    const opacity = getComputedStyle(old).opacity;
    old.getAnimations().forEach((a) => a.cancel());
    exitMotion = old.animate([{ opacity }, { opacity: 0 }], {
      duration: 100,
      easing: 'ease-in',
      fill: 'forwards',
    });
    pendingPanel = setTimeout(() => {
      pendingPanel = null;
      exitMotion.cancel();
      displayPanel(activeTab, current);
    }, 100);
  }

  function displayPanel(name, previous) {
    if (previous) {
      const old = $('panel-' + previous);
      old.querySelectorAll('canvas').forEach((cv) => Chart.getChart(cv)?.stop());
      old.getAnimations().forEach((a) => a.cancel());
    }
    for (const id of TAB_IDS) $('panel-' + id).hidden = id !== name;
    const panel = $('panel-' + name);
    const holder = $(name === 'ringkasan' ? 'clockSummary' : 'clockDefault');
    const timeline = document.querySelector('.topbar-row');
    if (timeline.parentElement !== holder) holder.append(timeline);
    timeline.hidden = name === 'tentang';
    if (name === 'tentang') stopPlay();
    entering = true;
    panel.querySelectorAll('canvas').forEach((cv) => Chart.getChart(cv)?.resize());
    refresh(true);
    entering = false;
    if (previous && !prefersReducedMotion) {
      panel.animate(
        [
          { opacity: 0 },
          { opacity: 1 },
        ],
        { duration: 200, easing: 'ease-out' },
      );
    }
    if (previous) window.scrollTo({ top: 0, behavior: 'instant' });
    if (previous) playIntro(panel);
  }

  // Animasi pembuka: grafik Chart.js tumbuh dari nol (600 ms), batang D3 tumbuh
  // dari nol (600 ms), dan angka naik dari 0 ke nilai akhir (count-up 700 ms).
  function playIntro(panel) {
    if (prefersReducedMotion) return;
    panel.querySelectorAll('canvas').forEach((cv) => {
      const ch = Chart.getChart(cv);
      if (!ch) return;
      ch.reset();
      ch.update('intro');
    });
    d3.select(panel)
      .selectAll('.rank-row i, .column i')
      .each(function () {
        const prop = this.closest('.column') ? 'height' : 'width';
        const end = this.style[prop];
        d3.select(this)
          .interrupt()
          .style(prop, '0%')
          .transition()
          .duration(600)
          .ease(d3.easeCubicOut)
          .style(prop, end);
      });
    panel.querySelectorAll('.rank-row b').forEach((el) => {
      const end = el._shown;
      if (end == null) return;
      el._shown = 0;
      numberTo(el, end, 700);
    });
    panel.querySelectorAll('#splitList dd').forEach((el) => {
      const node = el.firstChild;
      if (!node || node.nodeType !== 3) return;
      const end = Number(node.textContent.replace(/\./g, ''));
      if (!end) return;
      d3.select(el)
        .interrupt('number')
        .transition('number')
        .duration(700)
        .ease(d3.easeCubicOut)
        .tween('number', () => (t) => (node.textContent = nfInt.format(Math.round(t * end))));
    });
  }

  function bindTabs() {
    const list = document.querySelector('[role="tablist"]');
    list.addEventListener('click', (e) => {
      const t = e.target.closest('[role="tab"]');
      if (t) activateTab(t.dataset.tab);
    });
    list.addEventListener('keydown', (e) => {
      const cur = TAB_IDS.indexOf(document.activeElement.dataset.tab);
      if (cur < 0) return;
      let next = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (cur + 1) % TAB_IDS.length;
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (cur - 1 + TAB_IDS.length) % TAB_IDS.length;
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = TAB_IDS.length - 1;
      if (next !== null) {
        e.preventDefault();
        activateTab(TAB_IDS[next], true);
      }
    });
    window.addEventListener('hashchange', () => activateTab(location.hash.slice(1)));
  }

  // =======================================================================
  // 11. Temuan otomatis
  // =======================================================================
  function finding(lead, body, caution) {
    return `<li class="${caution ? 'is-caution' : ''}"><strong class="lead">${lead}</strong><p>${body}</p>${caution ? `<span class="caution">${caution}</span>` : ''}</li>`;
  }

  function updateFindings() {
    const ind = IND[state.indicator];
    const s = state.status;
    const out = [];
    const base = baselineYear();
    const scopeTxt = `${scopeName()} · ${ind.title}${STATUS_TEXT[s]} · ${state.year}`;
    $('findingsScope').textContent = scopeTxt;

    if (state.focus) {
      const row = findRow(state.year, state.focus);
      if (row && state.status === 'negeri' && (row.utRemoved || row.noPtn)) {
        $('findingsList').innerHTML = finding(
          'Data PTN tidak tersedia',
          row.utRemoved
            ? 'Seluruh PTN Banten sedang dikecualikan.'
            : 'BPS tidak mencantumkan angka PTN untuk provinsi ini.',
        );
        return;
      }
      if (!row) {
        out.push(
          finding(
            `${state.focus} belum ada pada ${state.year}`,
            'Provinsi ini baru dibentuk pada 2023. Pilih tahun 2023 atau sesudahnya.',
          ),
        );
      } else {
        const all = ranking(provinceRows(state.year));
        const rank = all.findIndex((r) => value(r) === value(row)) + 1;
        const nat = aggregate(state.year, 'ALL', null);
        const share = value(nat) ? (value(row) / value(nat)) * 100 : 0;
        out.push(
          finding(
            `Peringkat ${rank} dari ${all.length} provinsi`,
            `${state.focus} mencatat ${nfInt.format(value(row))} ${ind.noun}${STATUS_TEXT[s]}, setara ${nf1.format(share)}% dari total nasional.`,
          ),
        );

        const r = ratioOf(row);
        const natR = ratioOf(nat);
        if (r && natR) {
          out.push(
            finding(
              `${nf1.format(r)} mahasiswa per dosen`,
              `${r > natR ? 'Lebih tinggi' : 'Lebih rendah'} dari rata-rata nasional ${nf1.format(natR)}${state.excludeUT ? ' (tanpa PTN Banten)' : ''}. Ditopang ${nfInt.format(row[`dosen_${s}`])} dosen di ${nfInt.format(row[`pt_${s}`])} kampus.`,
            ),
          );
        }

        const neg = row[`${state.indicator}_negeri`];
        const tot = row[`${state.indicator}_total`];
        out.push(
          finding(
            row.noPtn
              ? 'Belum ada PTN yang tercatat'
              : `${nf1.format(tot ? (neg / tot) * 100 : 0)}% di kampus negeri`,
            row.noPtn
              ? `Seluruh ${ind.noun} di ${state.focus} tercatat di kampus swasta.`
              : `${nfInt.format(neg)} ${ind.noun} di PTN dan ${nfInt.format(tot - neg)} di PTS.`,
          ),
        );

        const r0 = findRow(base, state.focus);
        const p = r0 ? pctChange(value(row), value(r0)) : null;
        if (p !== null && state.year > base) {
          const brk = BREAKS[state.focus];
          out.push(
            finding(
              `${signedPct(p)} sejak ${base}`,
              `Dari ${nfInt.format(value(r0))} menjadi ${nfInt.format(value(row))} ${ind.noun}${STATUS_TEXT[s]}.`,
              brk && brk.from === base && base > firstYear()
                ? `Dihitung mulai ${base} karena ${brk.why}.`
                : '',
            ),
          );
        }
      }
      $('findingsList').innerHTML = out.join('');
      return;
    }

    // Mode agregat
    const rows = provinceRows(state.year, state.region)
      .filter((r) => value(r) > 0)
      .sort((a, b) => value(b) - value(a));
    const agg = aggregate(state.year);
    if (rows.length >= 2) {
      const top = rows[0];
      const low = rows[rows.length - 1];
      out.push(
        finding(
          `${top.province} terbanyak, ${low.province} paling sedikit`,
          `${nfInt.format(value(top))} berbanding ${nfInt.format(value(low))} ${ind.noun}${STATUS_TEXT[s]}. Angka ini belum disesuaikan dengan jumlah penduduk usia kuliah.`,
          !state.excludeUT && top.province === 'Banten' && state.indicator === 'mhs'
            ? 'Jumlah mahasiswa di Banten mencakup UT sejak 2019.'
            : '',
        ),
      );
    }

    if (state.region === 'ALL') {
      const jawa = provinceRows(state.year, 'Jawa').reduce((a, r) => a + value(r), 0);
      const share = value(agg) ? (jawa / value(agg)) * 100 : 0;
      out.push(
        finding(
          `${nf1.format(share)}% ada di Pulau Jawa`,
          `${nfInt.format(jawa)} ${ind.noun}${STATUS_TEXT[s]} tercatat di enam provinsi Jawa, dari total ${nfInt.format(value(agg))} secara nasional.`,
          state.excludeUT
            ? ''
            : 'UT dihitung menurut lokasi pencatatan kampus, bukan tempat tinggal mahasiswa.',
        ),
      );
    }

    // Pertumbuhan negeri vs swasta sejak tahun dasar
    const a0 = aggregate(base);
    const pn = pctChange(agg[`${state.indicator}_negeri`], a0[`${state.indicator}_negeri`]);
    const ps = pctChange(agg[`${state.indicator}_swasta`], a0[`${state.indicator}_swasta`]);
    if (pn !== null && ps !== null && state.year > base) {
      out.push(
        finding(
          `Negeri ${signedPct(pn)}, swasta ${signedPct(ps)} sejak ${base}`,
          `${ind.title} di PTN bergerak dari ${nfInt.format(a0[`${state.indicator}_negeri`])} ke ${nfInt.format(agg[`${state.indicator}_negeri`])}, di PTS dari ${nfInt.format(a0[`${state.indicator}_swasta`])} ke ${nfInt.format(agg[`${state.indicator}_swasta`])}.`,
          state.excludeUT ? '' : 'UT berpindah pencatatan dari DKI Jakarta ke Banten pada 2019.',
        ),
      );
    }

    // Rasio paling berat
    const rr = provinceRows(state.year, state.region)
      .filter((r) => r[`dosen_${s}`] >= 100)
      .map((r) => ({ p: r.province, v: r[`mhs_${s}`] / r[`dosen_${s}`] }))
      .sort((a, b) => b.v - a.v);
    const avg = scopeRatio();
    if (rr.length && avg) {
      out.push(
        finding(
          `${rr[0].p} memiliki rasio tertinggi dengan ${nf1.format(rr[0].v)} mahasiswa per dosen`,
          `Rata-rata ${state.region === 'ALL' ? 'nasional' : 'wilayah'} ${nf1.format(avg)}. Rasio terendah di ${rr[rr.length - 1].p} (${nf1.format(rr[rr.length - 1].v)}).`,
          !state.excludeUT && rr[0].p === 'Banten'
            ? 'Perhatikan cakupan UT dalam angka Banten sejak 2019.'
            : '',
        ),
      );
    }

    const noPtn = provinceRows(state.year, state.region).filter((r) => r.noPtn);
    if (noPtn.length) {
      out.push(
        finding(
          `${noPtn.length} provinsi tanpa PTN`,
          `${noPtn.map((r) => r.province).join(', ')} belum punya perguruan tinggi negeri yang tercatat di tabel BPS, sehingga kuliah di sana sepenuhnya bergantung pada kampus swasta.`,
        ),
      );
    }
    if (state.indicator === 'dosen') {
      out.push(
        finding(
          'Hati-hati dengan angka dosen 2024',
          'Jumlah dosen nasional turun 7,9% pada 2024 lalu naik lagi pada 2025. Perubahan metode pencatatan mungkin turut memengaruhi angka tersebut.',
        ),
      );
    }

    $('findingsList').innerHTML = out.join('');
  }

  // =======================================================================
  // 12. Tabel
  // =======================================================================
  function tableRows() {
    const s = state.status;
    const q = state.tableQuery.trim().toLowerCase();
    const rows = provinceRows(state.year, state.region)
      .map((r) => ({
        province: r.province,
        region: r.region,
        pt: r[`pt_${s}`],
        dosen: r[`dosen_${s}`],
        mhs: r[`mhs_${s}`],
        ratio: r[`dosen_${s}`] > 0 ? r[`mhs_${s}`] / r[`dosen_${s}`] : null,
        utRemoved: r.utRemoved,
        utRaw: !state.excludeUT && r.province === 'Banten' && r.year >= UT_FIRST_YEAR,
        noPtn: r.noPtn,
      }))
      .filter(
        (r) => !q || r.province.toLowerCase().includes(q) || REGION_LABEL[r.region].toLowerCase().includes(q),
      );

    const k = state.tableSort;
    const dir = state.tableDir === 'asc' ? 1 : -1;
    rows.sort((a, b) => {
      const va = a[k];
      const vb = b[k];
      if (typeof va === 'string') return va.localeCompare(vb, 'id') * dir;
      return ((va ?? -1) - (vb ?? -1)) * dir;
    });
    return rows;
  }

  function updateTable() {
    const rows = tableRows();
    $('tableBody').innerHTML = rows
      .map((r) => {
        const tag = r.utRemoved
          ? '<span class="tag">tanpa PTN</span>'
          : r.utRaw
            ? '<span class="tag">termasuk UT</span>'
            : r.noPtn && state.status !== 'swasta'
              ? '<span class="tag">tanpa PTN</span>'
              : '';
        return `<tr data-prov="${escapeHtml(r.province)}" tabindex="0" class="${r.province === state.focus ? 'is-focus' : ''}">
          <td class="prov">${escapeHtml(r.province)}${tag}</td>
          <td class="region">${REGION_LABEL[r.region]}</td>
          <td class="num">${nfInt.format(r.pt)}</td>
          <td class="num">${nfInt.format(r.dosen)}</td>
          <td class="num">${nfInt.format(r.mhs)}</td>
          <td class="num">${r.ratio === null ? '–' : nf1.format(r.ratio)}</td>
        </tr>`;
      })
      .join('');

    document.querySelectorAll('.sort').forEach((b) => {
      if (b.dataset.sort === state.tableSort)
        b.setAttribute('aria-sort', state.tableDir === 'asc' ? 'ascending' : 'descending');
      else b.removeAttribute('aria-sort');
    });

    const total = provinceRows(state.year, state.region).length;
    $('tableFoot').textContent =
      `${rows.length} dari ${total} provinsi, tahun ${state.year}, ${STATUS_TEXT[state.status] ? `kampus${STATUS_TEXT[state.status]}` : 'negeri dan swasta'}${state.excludeUT ? ', PTN Banten tidak dihitung' : ''}.`;
  }

  function exportCsv() {
    const rows = tableRows();
    const head = ['Provinsi', 'Wilayah', 'Perguruan tinggi', 'Dosen', 'Mahasiswa', 'Mahasiswa per dosen'];
    const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [head.map(q).join(',')].concat(
      rows.map((r) =>
        [r.province, REGION_LABEL[r.region], r.pt, r.dosen, r.mhs, r.ratio === null ? '' : r.ratio.toFixed(2)]
          .map(q)
          .join(','),
      ),
    );
    const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `pendidikan-tinggi-${state.year}-${state.status}${state.excludeUT ? '-tanpa-ptn-banten' : ''}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // =======================================================================
  // 13. Kontrol
  // =======================================================================
  function renderYears() {
    const track = $('yearTrack');
    if (!track.querySelector('button'))
      ALL_YEARS.forEach((y) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'year-btn';
        b.dataset.year = y;
        b.textContent = y;
        track.append(b);
      });
    track.querySelectorAll('button').forEach((b) => {
      b.disabled = !availableYears().includes(+b.dataset.year);
      b.title = b.disabled ? 'Tahun 2018 hanya tersedia bila PTN Banten disertakan' : '';
      b.setAttribute('aria-pressed', +b.dataset.year === state.year);
    });
    track.style.setProperty(
      '--progress',
      (ALL_YEARS.indexOf(state.year) / (ALL_YEARS.length - 1)) * 100 + '%',
    );
    $('hYear').textContent = state.year;
  }

  function populateFocus() {
    const sel = $('focusSelect');
    const rows = provinceRows(state.year, state.region);
    // Provinsi fokus yang tidak ada di wilayah/tahun terpilih dilepas
    if (state.focus && !rows.some((r) => r.province === state.focus)) state.focus = null;
    const opts = ['<option value="">Semua provinsi</option>'].concat(
      rows
        .slice()
        .sort((a, b) => a.province.localeCompare(b.province, 'id'))
        .map(
          (r) =>
            `<option value="${escapeHtml(r.province)}"${r.province === state.focus ? ' selected' : ''}>${escapeHtml(r.province)}</option>`,
        ),
    );
    if (sel.dataset.options !== opts.join('')) {
      sel.innerHTML = opts.join('');
      sel.dataset.options = opts.join('');
    }
  }

  function toggleFocus(province) {
    state.focus = state.focus === province ? null : province;
    refresh();
  }

  function setYear(y) {
    if (!availableYears().includes(y)) return;
    state.year = y;
    refresh();
  }

  function stopPlay() {
    clearTimeout(state.timer);
    state.playing = false;
    $('playBtn').setAttribute('aria-pressed', 'false');
    $('playIcon').removeAttribute('hidden');
    $('pauseIcon').setAttribute('hidden', '');
    $('playLabel').textContent = $('playBtn').title = 'Putar perubahan tahun';
  }
  function schedule() {
    clearTimeout(state.timer);
    const years = availableYears(),
      i = years.indexOf(state.year);
    if (i === years.length - 1) {
      stopPlay();
      return;
    }
    state.timer = setTimeout(() => {
      if (!state.playing) return;
      setYear(years[i + 1]);
      schedule();
    }, 1600 / speed);
  }
  function startPlay() {
    state.playing = true;
    $('playBtn').setAttribute('aria-pressed', 'true');
    $('playIcon').setAttribute('hidden', '');
    $('pauseIcon').removeAttribute('hidden');
    $('playLabel').textContent = $('playBtn').title = 'Jeda';
    if (state.year === ALL_YEARS.at(-1)) setYear(firstYear());
    schedule();
  }

  function refresh(initial = false) {
    if (!availableYears().includes(state.year)) state.year = firstYear();
    renderYears();
    populateFocus();
    $('indicatorSelect').value = state.indicator;
    $('statusSelect').value = state.status;
    $('regionSelect').value = state.region;
    $('focusSelect').value = state.focus || '';
    $('utToggle').checked = state.excludeUT;
    hideTip();
    $('statusNote').hidden = state.status === 'total';
    $('statusNote').textContent = state.status === 'negeri' ? 'PTN' : 'PTS';
    $('activeScope').hidden = !state.focus && state.status === 'total';
    $('pageName').textContent = $('tab-' + activeTab).textContent.trim();
    const compare = ['komposisi', 'tren'].includes(activeTab);
    if (compare) $('statusNote').textContent = 'Perbandingan PTN dan PTS';
    $('statusSelect').disabled = compare;
    $('indicatorSelect').disabled = ['rasio', 'tabel'].includes(activeTab);
    $('regionSelect').disabled = activeTab === 'tentang';
    $('filterBtn').disabled = activeTab === 'tentang';
    if (activeTab === 'tentang') {
      $('filterArea').hidden = true;
      $('filterBtn').setAttribute('aria-expanded', 'false');
      $('activeScope').hidden = true;
    }
    $('clearFocus').hidden = !state.focus;
    $('clearFocus').textContent = (state.focus || '') + '  ×';
    $('clearFocus').setAttribute('aria-label', 'Hapus fokus ' + state.focus);
    const filterCount = ['indicator', 'status', 'focus'].filter(
      (k) => state[k] !== DEFAULTS[k] && !$(k + 'Select').disabled,
    ).length;
    $('filterBtn').querySelector('span').textContent = filterCount
      ? 'Filter (' + filterCount + ')'
      : 'Filter';
    updateScopeLine();
    if (pendingPanel === null) {
      redraw[activeTab]();
      updateSources();
    }
  }

  function recolor(initial = false) {
    applyChartDefaults();
    const c = palette();
    for (const ch of Object.values(charts)) {
      if (!ch || !ch.options) continue;
      // Ubah konfigurasi dasar tanpa menyalin objek proxy milik Chart.js.
      const options = ch.config.options;
      for (const axis of Object.values(options.scales || {})) {
        (axis.ticks ||= {}).color = c.muted;
        (axis.grid ||= {}).color = c.grid;
        if (axis.title) axis.title.color = c.muted;
      }
      const plugins = options.plugins || {};
      if (plugins.legend) (plugins.legend.labels ||= {}).color = c.ink2;
      if (plugins.tooltip) plugins.tooltip.backgroundColor = c.tooltip;
    }
    charts.line.data.datasets[0].borderColor = charts.line.data.datasets[0].backgroundColor = c.total;
    charts.line.data.datasets[1].borderColor = charts.line.data.datasets[1].backgroundColor = c.ptn;
    charts.line.data.datasets[2].borderColor = charts.line.data.datasets[2].backgroundColor = c.pts;
    charts.doughnut.data.datasets[0].backgroundColor = [c.ptn, c.pts];
    charts.doughnut.data.datasets[0].borderColor = c.paper;
    refresh(initial);
  }

  function bind() {
    window.addEventListener('resize', () => positionTab(true));
    const navSize = new ResizeObserver(() => positionTab(true));
    navSize.observe(document.querySelector('.tabs'));
    window.addEventListener('scroll', hideTip, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopPlay();
    });
    $('speed').onclick = () => {
      speed = speed === 1 ? 2 : speed === 2 ? 0.5 : 1;
      $('speed').textContent = String(speed).replace('.', ',') + '×';
      $('speed').setAttribute('aria-label', 'Kecepatan putar ' + speed + ' kali');
      if (state.playing) schedule();
    };
    $('filterBtn').onclick = () => {
      $('filterArea').hidden = !$('filterArea').hidden;
      $('filterBtn').setAttribute('aria-expanded', !$('filterArea').hidden);
    };
    $('clearFocus').onclick = () => toggleFocus(state.focus);
    $('viewMode').onchange = () => {
      if ($('viewMode').value !== 'all') state.focus = null;
      entering = true;
      refresh();
      entering = false;
    };
    document.querySelectorAll('#metrics button').forEach((b) => {
      b.onclick = () => {
        state.indicator = b.dataset.field;
        refresh();
      };
    });
    $('regionShareList').onclick = (e) => {
      const b = e.target.closest('[data-reg]');
      if (!b) return;
      const key = b.dataset.reg;
      state.region = state.region === key ? 'ALL' : key;
      state.focus = null;
      refresh();
      $('regionShareList')
        .querySelector('[data-reg="' + key + '"]')
        .focus({ preventScroll: true });
    };
    const track = $('yearTrack');
    let dragging = false;
    function scrub(e) {
      const box = track.getBoundingClientRect();
      const index = Math.max(
        0,
        Math.min(ALL_YEARS.length - 1, Math.floor(((e.clientX - box.left) / box.width) * ALL_YEARS.length)),
      );
      if (ALL_YEARS[index] !== state.year) setYear(ALL_YEARS[index]);
    }
    track.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      stopPlay();
      dragging = true;
      track.setPointerCapture(e.pointerId);
      scrub(e);
    });
    track.addEventListener('pointermove', (e) => {
      if (dragging && e.isPrimary) scrub(e);
    });
    track.addEventListener('lostpointercapture', () => {
      dragging = false;
    });

    $('yearTrack').addEventListener('click', (e) => {
      const b = e.target.closest('.year-btn');
      if (!b || b.disabled) return;
      stopPlay();
      setYear(Number(b.dataset.year));
    });
    $('playBtn').addEventListener('click', () => (state.playing ? stopPlay() : startPlay()));
    $('utToggle').addEventListener('change', (e) => {
      stopPlay();
      state.excludeUT = e.target.checked;
      rowCache.clear();
      refresh();
    });
    $('indicatorSelect').addEventListener('change', (e) => {
      state.indicator = e.target.value;
      refresh();
    });
    $('statusSelect').addEventListener('change', (e) => {
      state.status = e.target.value;
      refresh();
    });
    $('regionSelect').addEventListener('change', (e) => {
      state.region = e.target.value;
      refresh();
    });
    $('focusSelect').addEventListener('change', (e) => {
      state.focus = e.target.value || null;
      refresh();
    });
    $('resetBtn').addEventListener('click', () => {
      stopPlay();
      $('viewMode').value = 'ten';
      Object.assign(state, DEFAULTS);
      rowCache.clear();
      state.tableQuery = '';
      $('tableSearch').value = '';
      refresh();
    });
    $('orderGeo').addEventListener('click', () => {
      state.order = 'geo';
      updateBar();
    });
    $('orderValue').addEventListener('click', () => {
      state.order = 'value';
      updateBar();
    });
    $('tableBody').addEventListener('click', (e) => {
      const tr = e.target.closest('tr[data-prov]');
      if (tr) toggleFocus(tr.dataset.prov);
    });
    $('tableBody').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const tr = e.target.closest('tr[data-prov]');
      if (tr) {
        e.preventDefault();
        toggleFocus(tr.dataset.prov);
      }
    });
    document.querySelectorAll('.sort').forEach((b) =>
      b.addEventListener('click', () => {
        const k = b.dataset.sort;
        if (state.tableSort === k) state.tableDir = state.tableDir === 'asc' ? 'desc' : 'asc';
        else {
          state.tableSort = k;
          state.tableDir = k === 'province' || k === 'region' ? 'asc' : 'desc';
        }
        updateTable();
      }),
    );
    $('tableSearch').addEventListener('input', (e) => {
      state.tableQuery = e.target.value;
      updateTable();
    });
    $('csvBtn').addEventListener('click', exportCsv);
    $('themeBtn').addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem('edustat-theme', next);
      } catch (e) {
        /* penyimpanan tidak tersedia: tema tetap berlaku untuk sesi ini */
      }
      $('themeLabel').textContent = next === 'dark' ? 'Mode terang' : 'Mode gelap';
      recolor();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.focus) toggleFocus(state.focus);
    });
  }

  // =======================================================================
  // 14. Mulai
  // =======================================================================
  function init() {
    applyChartDefaults();
    const stamp = DATA.meta.fetchedAt ? new Date(DATA.meta.fetchedAt) : null;
    $('fetchStamp').textContent =
      `${DATA.meta.totalProvinceRows} baris provinsi dan ${DATA.meta.totalNationalRows} baris nasional, diunduh dari BPS${
        stamp && !Number.isNaN(stamp.getTime())
          ? ` pada ${stamp.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`
          : ''
      }.`;

    buildLine();
    buildDoughnut();
    buildScatter();
    addSources();

    buildRegionShare();
    buildGrowth();
    buildComp();
    buildRatio();
    buildRegionTrend();
    bind();
    bindTabs();
    $('themeLabel').textContent =
      document.documentElement.getAttribute('data-theme') === 'dark' ? 'Mode terang' : 'Mode gelap';
    activateTab(location.hash.slice(1) || 'ringkasan');
    // Tunggu font siap agar ukuran label chart benar sejak awal
    const go = () => {
      positionTab(true);
      entering = true;
      recolor(true);
      entering = false;
      playIntro($('panel-' + activeTab));
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    else go();
  }

  init();
})();
