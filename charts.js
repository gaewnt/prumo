(function (global) {
  'use strict';

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /**
   * Renders a responsive SVG vertical bar chart.
   * items: [{ label, value, color?, tooltip? }]
   */
  function renderBarChart(container, items, opts) {
    if (!container) return;
    opts = opts || {};
    if (!items || !items.length) {
      container.innerHTML = '<div class="chart-empty">Sem dados suficientes para exibir o gráfico.</div>';
      return;
    }

    var height = opts.height || 176;
    var width = 420;
    var padTop = 24;
    var padBottom = 28;
    var padLeft = 10;
    var padRight = 10;
    var plotH = height - padTop - padBottom;
    var plotW = width - padLeft - padRight;

    var maxVal = Math.max.apply(null, items.map(function (it) { return Number(it.value) || 0; }));
    if (opts.goalValue && opts.goalValue > maxVal) maxVal = opts.goalValue;
    if (maxVal <= 0) maxVal = 1;

    var count = items.length;
    var step = plotW / count;
    var barW = Math.min(34, step * 0.56);

    var svg = '<svg class="svg-chart" viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + esc(opts.ariaLabel || 'Gráfico de barras') + '">';

    // subtle horizontal baseline and mid-line
    var midY = padTop + plotH * 0.5;
    var baseY = padTop + plotH;
    svg += '<line x1="' + padLeft + '" y1="' + midY + '" x2="' + (width - padRight) + '" y2="' + midY + '" class="chart-grid-line" stroke-dasharray="3 4"/>';
    svg += '<line x1="' + padLeft + '" y1="' + baseY + '" x2="' + (width - padRight) + '" y2="' + baseY + '" class="chart-axis-line"/>';

    if (opts.goalValue && opts.goalValue > 0) {
      var goalY = padTop + plotH - (opts.goalValue / maxVal) * plotH;
      svg += '<line x1="' + padLeft + '" y1="' + goalY.toFixed(1) + '" x2="' + (width - padRight) + '" y2="' + goalY.toFixed(1) + '" class="chart-goal-line" stroke-dasharray="4 3"/>';
    }

    items.forEach(function (it, idx) {
      var val = Math.max(0, Number(it.value) || 0);
      var h = (val / maxVal) * plotH;
      if (val > 0 && h < 4) h = 4;
      var x = padLeft + idx * step + (step - barW) / 2;
      var y = baseY - h;
      var color = it.color || 'var(--primary)';
      var valText = opts.formatValue ? opts.formatValue(val) : String(val);

      svg += '<g class="chart-bar-group">';
      svg += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="6" fill="' + esc(color) + '" opacity="0.92">';
      svg += '<title>' + esc((it.tooltip || it.label) + ': ' + valText) + '</title>';
      svg += '</rect>';
      if (val > 0) {
        svg += '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + Math.max(12, y - 5).toFixed(1) + '" text-anchor="middle" class="chart-val-label">' + esc(valText) + '</text>';
      }
      svg += '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (height - 7) + '" text-anchor="middle" class="chart-x-label">' + esc(it.label) + '</text>';
      svg += '</g>';
    });

    svg += '</svg>';
    container.innerHTML = svg;
  }

  /**
   * Renders a responsive SVG donut chart with legend.
   * items: [{ label, value, color }]
   */
  function renderDonutChart(container, items, opts) {
    if (!container) return;
    opts = opts || {};
    var valid = (items || []).filter(function (it) { return Number(it.value) > 0; });
    if (!valid.length) {
      container.innerHTML = '<div class="chart-empty">' + esc(opts.emptyText || 'Sem lançamentos no período.') + '</div>';
      return;
    }

    var total = valid.reduce(function (acc, it) { return acc + Number(it.value); }, 0);
    var size = 148;
    var cx = size / 2;
    var cy = size / 2;
    var radius = 52;
    var strokeW = 20;
    var circumference = 2 * Math.PI * radius;

    var svg = '<svg class="svg-donut" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="' + esc(opts.ariaLabel || 'Gráfico de distribuição') + '">';
    svg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + radius + '" fill="none" class="chart-donut-track" stroke-width="' + strokeW + '"/>';

    var offset = 0;
    valid.forEach(function (it) {
      var val = Number(it.value);
      var frac = val / total;
      var segLen = frac * circumference;
      var dashArray = segLen.toFixed(2) + ' ' + circumference.toFixed(2);
      var dashOffset = (-offset).toFixed(2);
      offset += segLen;

      var valFormatted = opts.formatValue ? opts.formatValue(val) : String(val);
      svg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + radius + '" fill="none" stroke="' + esc(it.color || '#3b82f6') + '" stroke-width="' + strokeW + '" stroke-dasharray="' + dashArray + '" stroke-dashoffset="' + dashOffset + '" transform="rotate(-90 ' + cx + ' ' + cy + ')">';
      svg += '<title>' + esc(it.label + ': ' + valFormatted + ' (' + Math.round(frac * 100) + '%)') + '</title>';
      svg += '</circle>';
    });

    var centerTitle = opts.centerTitle || 'Total';
    var centerValue = opts.centerValue || (opts.formatValue ? opts.formatValue(total) : String(total));
    svg += '<text x="' + cx + '" y="' + (cy - 5) + '" text-anchor="middle" class="chart-donut-sub">' + esc(centerTitle) + '</text>';
    svg += '<text x="' + cx + '" y="' + (cy + 13) + '" text-anchor="middle" class="chart-donut-main">' + esc(centerValue) + '</text>';
    svg += '</svg>';

    var legend = '<div class="chart-legend">';
    valid.slice(0, opts.maxLegend || 6).forEach(function (it) {
      var pct = Math.round((Number(it.value) / total) * 100);
      var valFormatted = opts.formatValue ? opts.formatValue(Number(it.value)) : String(it.value);
      legend += '<div class="chart-legend-row">';
      legend += '<span class="chart-legend-left"><span class="legend-dot" style="background:' + esc(it.color) + '"></span><span class="legend-name">' + esc(it.label) + '</span></span>';
      legend += '<span class="chart-legend-right"><strong>' + esc(valFormatted) + '</strong> <small>(' + pct + '%)</small></span>';
      legend += '</div>';
    });
    legend += '</div>';

    container.innerHTML = '<div class="donut-layout">' + svg + legend + '</div>';
  }

  /**
   * Renders a smooth-ish SVG line + area chart.
   * points: [{ label, value }]
   */
  function renderLineChart(container, points, opts) {
    if (!container) return;
    opts = opts || {};
    var valid = (points || []).filter(function (p) { return p.value !== null && p.value !== undefined && !isNaN(Number(p.value)); });
    if (!valid.length) {
      container.innerHTML = '<div class="chart-empty">' + esc(opts.emptyText || 'Adicione registros para ver a evolução.') + '</div>';
      return;
    }

    var width = 420;
    var height = opts.height || 172;
    var padTop = 24;
    var padBottom = 28;
    var padLeft = 46;
    var padRight = 18;
    var plotW = width - padLeft - padRight;
    var plotH = height - padTop - padBottom;

    var vals = valid.map(function (p) { return Number(p.value); });
    if (opts.targetValue !== undefined && opts.targetValue !== null && !isNaN(Number(opts.targetValue))) {
      vals.push(Number(opts.targetValue));
    }
    var minVal = Math.min.apply(null, vals);
    var maxVal = Math.max.apply(null, vals);
    if (minVal === maxVal) {
      minVal -= 1;
      maxVal += 1;
    } else {
      var margin = (maxVal - minVal) * 0.15;
      minVal -= margin;
      maxVal += margin;
    }

    var color = opts.color || '#0d9488';
    var gradId = 'grad_' + Math.random().toString(36).slice(2, 8);

    function getX(i) {
      if (valid.length === 1) return padLeft + plotW / 2;
      return padLeft + (i / (valid.length - 1)) * plotW;
    }
    function getY(v) {
      return padTop + plotH - ((v - minVal) / (maxVal - minVal)) * plotH;
    }

    var svg = '<svg class="svg-chart" viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + esc(opts.ariaLabel || 'Gráfico de evolução') + '">';
    svg += '<defs><linearGradient id="' + gradId + '" x1="0" y1="0" x2="0" y2="1">';
    svg += '<stop offset="0%" stop-color="' + esc(color) + '" stop-opacity="0.28"/>';
    svg += '<stop offset="100%" stop-color="' + esc(color) + '" stop-opacity="0.02"/>';
    svg += '</linearGradient></defs>';

    // Y axis grid ticks (min, mid, max)
    [minVal, (minVal + maxVal) / 2, maxVal].forEach(function (tick) {
      var y = getY(tick);
      svg += '<line x1="' + padLeft + '" y1="' + y.toFixed(1) + '" x2="' + (width - padRight) + '" y2="' + y.toFixed(1) + '" class="chart-grid-line" stroke-dasharray="3 4"/>';
      var lbl = opts.formatTick ? opts.formatTick(tick) : tick.toFixed(1);
      svg += '<text x="' + (padLeft - 6) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="end" class="chart-y-label">' + esc(lbl) + '</text>';
    });

    // Optional target line
    if (opts.targetValue !== undefined && opts.targetValue !== null && !isNaN(Number(opts.targetValue))) {
      var ty = getY(Number(opts.targetValue));
      svg += '<line x1="' + padLeft + '" y1="' + ty.toFixed(1) + '" x2="' + (width - padRight) + '" y2="' + ty.toFixed(1) + '" class="chart-goal-line" stroke-dasharray="5 3"/>';
    }

    var coords = valid.map(function (p, i) {
      return { x: getX(i), y: getY(Number(p.value)), label: p.label, value: Number(p.value) };
    });

    if (coords.length > 1) {
      var linePath = coords.map(function (c, i) {
        return (i === 0 ? 'M ' : 'L ') + c.x.toFixed(1) + ' ' + c.y.toFixed(1);
      }).join(' ');
      var areaPath = linePath + ' L ' + coords[coords.length - 1].x.toFixed(1) + ' ' + (padTop + plotH) + ' L ' + coords[0].x.toFixed(1) + ' ' + (padTop + plotH) + ' Z';
      svg += '<path d="' + areaPath + '" fill="url(#' + gradId + ')"/>';
      svg += '<path d="' + linePath + '" fill="none" stroke="' + esc(color) + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
    }

    coords.forEach(function (c, idx) {
      var valTxt = opts.formatValue ? opts.formatValue(c.value) : c.value.toFixed(1);
      var anchor = 'middle';
      if (coords.length > 1) {
        if (idx === 0) anchor = 'start';
        else if (idx === coords.length - 1) anchor = 'end';
      }
      svg += '<circle cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="4.2" fill="var(--surface)" stroke="' + esc(color) + '" stroke-width="2.5">';
      svg += '<title>' + esc(c.label + ': ' + valTxt) + '</title>';
      svg += '</circle>';
      // Show value on first, last, or if <= 6 points
      if (coords.length <= 6 || idx === 0 || idx === coords.length - 1) {
        svg += '<text x="' + c.x.toFixed(1) + '" y="' + Math.max(12, c.y - 8).toFixed(1) + '" text-anchor="' + anchor + '" class="chart-val-label">' + esc(valTxt) + '</text>';
      }
      // X labels (avoid crowding)
      var stepLabel = coords.length > 7 ? Math.ceil(coords.length / 6) : 1;
      if (idx % stepLabel === 0 || idx === coords.length - 1) {
        svg += '<text x="' + c.x.toFixed(1) + '" y="' + (height - 6) + '" text-anchor="' + anchor + '" class="chart-x-label">' + esc(c.label) + '</text>';
      }
    });

    svg += '</svg>';
    container.innerHTML = svg;
  }

  global.PrumoCharts = {
    renderBarChart: renderBarChart,
    renderDonutChart: renderDonutChart,
    renderLineChart: renderLineChart
  };
})(window);
