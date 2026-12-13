// Grafik SVG buatan sendiri tanpa pustaka eksternal (Bar Chart Batang Membulat + Donut Chart Tebal)
window.Charts = (function () {
  var PALETTE = ['#8B5CF6', '#F472B6', '#FB923C', '#FBBF24', '#34D399', '#60A5FA', '#A78BFA'];

  function barChart(items, maxVal) {
    maxVal = maxVal || 180;
    if (!items || !items.length) {
      return '<div style="text-align:center;padding:36px;color:#5B6980">Belum ada data riwayat skor.</div>';
    }
    var w = 440, h = 190, padL = 34, padB = 28, padT = 12;
    var plotW = w - padL - 10, plotH = h - padB - padT;
    var step = plotW / items.length;
    var barW = Math.min(28, step * 0.55);

    var svg = '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto;display:block">';
    [0, 60, 120, 180].forEach(function (tick) {
      var y = padT + plotH - (tick / maxVal) * plotH;
      svg += '<line x1="' + padL + '" y1="' + y + '" x2="' + (w - 8) + '" y2="' + y + '" stroke="#EFEAE4" stroke-dasharray="4 4"/>';
      svg += '<text x="' + (padL - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="10" fill="#5B6980">' + tick + '</text>';
    });

    items.forEach(function (it, i) {
      var val = Math.min(maxVal, Math.max(0, Number(it.score || 0)));
      var bh = Math.max(6, (val / maxVal) * plotH);
      var x = padL + i * step + (step - barW) / 2;
      var y = padT + plotH - bh;
      var col = PALETTE[i % PALETTE.length];
      svg += '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + bh + '" rx="' + (barW / 2) + '" fill="' + col + '"><title>' + it.label + ': ' + val + '</title></rect>';
      svg += '<text x="' + (x + barW / 2) + '" y="' + (h - 8) + '" text-anchor="middle" font-size="11" font-weight="600" fill="#5B6980">' + it.label + '</text>';
    });
    svg += '</svg>';
    return svg;
  }

  function donutChart(cats) {
    var entries = [
      { key: 'GOI_KANJI', label: 'Goi / Kanji', val: Number((cats && cats.GOI_KANJI) || 0), col: '#8B5CF6' },
      { key: 'BUNPOU', label: 'Bunpou', val: Number((cats && cats.BUNPOU) || 0), col: '#F472B6' },
      { key: 'DOKKAI', label: 'Dokkai', val: Number((cats && cats.DOKKAI) || 0), col: '#FB923C' },
      { key: 'CHOUKAI', label: 'Choukai', val: Number((cats && cats.CHOUKAI) || 0), col: '#34D399' }
    ];
    var total = entries.reduce(function (s, e) { return s + Math.max(1, e.val); }, 0);
    var r = 56, cx = 76, cy = 76, circ = 2 * Math.PI * r, offset = 0;

    var svg = '<svg viewBox="0 0 152 152" style="width:146px;height:146px;flex-shrink:0">';
    svg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#F1F5F9" stroke-width="22"/>';
    entries.forEach(function (e) {
      var frac = Math.max(1, e.val) / total;
      var dash = frac * circ;
      svg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + e.col + '" stroke-width="22" stroke-dasharray="' + dash + ' ' + circ + '" stroke-dashoffset="' + (-offset) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>';
      offset += dash;
    });
    svg += '<text x="' + cx + '" y="' + (cy + 5) + '" text-anchor="middle" font-size="13" font-weight="700" fill="#1E1B4B">JLPT</text></svg>';

    var legend = '<div style="display:flex;flex-direction:column;gap:8px;flex:1">';
    entries.forEach(function (e) {
      legend += '<div style="display:flex;align-items:center;justify-content:space-between;font-size:13px">' +
        '<span style="display:flex;align-items:center;gap:8px"><span style="width:10px;height:10px;border-radius:999px;background:' + e.col + ';display:inline-block"></span>' + e.label + '</span>' +
        '<strong style="color:#1E1B4B">' + e.val + '%</strong></div>';
    });
    legend += '</div>';
    return '<div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap">' + svg + legend + '</div>';
  }

  return { barChart: barChart, donutChart: donutChart };
})();
