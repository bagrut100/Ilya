/* Shared graph drawing for the whole site (one place to change graphs).
   Pages call PhysGraph.gb(o, units, nf) (builders) or PhysGraph.g(o, units) (practice/tests).
   o: {w,h,mini, x0,x1,y0,y1, xt:[ticks], yt:[ticks], xl,yl (axis labels), s:[series]}
   series: {p:[[x,y],...] | f:fn,a,b ; c:color, dot, d (dashed), lab, lp, lo}
   units: {symbol: unit}. A bare label like 'v' becomes 'v (m/s)'; labels with ( ) stay as they are.
   Axes get arrowheads; style comes from the page CSS: svg.gr .ga / .gah / .gg / .gl / .gn */
(function (w) {
  'use strict';
  function arrows(xe, ya, xa, ye, mini) {
    var a = mini ? 6 : 10, b = mini ? 3 : 4.5;
    return '<polygon class="gah" points="' + (xe + 2) + ',' + ya + ' ' + (xe + 2 - a) + ',' + (ya - b) + ' ' + (xe + 2 - a) + ',' + (ya + b) + '"/>' +
      '<polygon class="gah" points="' + xa + ',' + (ye - 2) + ' ' + (xa - b) + ',' + (ye - 2 + a) + ' ' + (xa + b) + ',' + (ye - 2 + a) + '"/>';
  }
  function unit(l, U) { return (l && U && Object.prototype.hasOwnProperty.call(U, l)) ? l + ' (' + U[l] + ')' : l; }
  function minus(v) { return String(v).replace('-', '−'); }

  /* builders' style: ticks through nf(), colors via style="", default curve color var(--accent) */
  function gb(o, U, nf) {
    nf = nf || minus;
    var W = o.w || 320, H = o.h || 200, mini = o.mini, L = mini ? 14 : 44, R = mini ? 8 : 14, T = mini ? 8 : 14, B = mini ? 14 : 30;
    var x0 = o.x0 || 0, x1 = o.x1, y0 = o.y0 || 0, y1 = o.y1;
    function X(t) { return +(L + (t - x0) / (x1 - x0) * (W - L - R)).toFixed(1); }
    function Y(v) { return +(T + (y1 - v) / (y1 - y0) * (H - T - B)).toFixed(1); }
    var ya = (y0 <= 0 && y1 >= 0) ? Y(0) : Y(y0);
    var s = '<svg class="gr" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img">';
    (o.xt || []).forEach(function (t) { s += '<line x1="' + X(t) + '" y1="' + T + '" x2="' + X(t) + '" y2="' + (H - B) + '" class="gg"/><text x="' + X(t) + '" y="' + (H - B + 14) + '" text-anchor="middle">' + nf(t) + '</text>'; });
    (o.yt || []).forEach(function (v) { s += '<line x1="' + L + '" y1="' + Y(v) + '" x2="' + (W - R) + '" y2="' + Y(v) + '" class="gg"/><text x="' + (L - 5) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + nf(v) + '</text>'; });
    s += '<line x1="' + L + '" y1="' + ya + '" x2="' + (W - R + 4) + '" y2="' + ya + '" class="ga"/><line x1="' + L + '" y1="' + (H - B + (mini ? 6 : 0)) + '" x2="' + L + '" y2="' + (T - 6) + '" class="ga"/>'; s += arrows(W - R + 4, ya, L, T - 6, mini);
    s += '<text x="' + (W - R) + '" y="' + (ya - 5) + '" text-anchor="end" class="gl">' + unit(o.xl || 't (s)', U) + '</text><text x="' + (L + 5) + '" y="' + (T + 4) + '" class="gl">' + unit(o.yl || '', U) + '</text>';
    (o.s || []).forEach(function (q) {
      var p = q.p;
      if (q.f) { p = []; for (var i = 0; i <= 60; i++) { var t = q.a + (q.b - q.a) * i / 60; p.push([t, q.f(t)]); } }
      var c = q.c || 'var(--accent)';
      if (q.dot) p.forEach(function (pt) { s += '<circle cx="' + X(pt[0]) + '" cy="' + Y(pt[1]) + '" r="3.5" style="fill:' + c + '"/>'; });
      else s += '<polyline points="' + p.map(function (pt) { return X(pt[0]) + ',' + Y(pt[1]); }).join(' ') + '" style="fill:none;stroke:' + c + ';stroke-width:' + (mini ? 2.5 : 3) + ';stroke-linejoin:round"' + (q.d ? ' stroke-dasharray="6 4"' : '') + '/>';
      if (q.lab) { var lp = q.lp || p[p.length - 1], lo = q.lo || [6, -6]; s += '<text x="' + (X(lp[0]) + lo[0]) + '" y="' + (Y(lp[1]) + lo[1]) + '" class="gn" style="fill:' + c + '">' + q.lab + '</text>'; }
    });
    return s + '</svg>';
  }

  /* practice/test style: ticks with a real minus sign, colors via attributes, default curve color #2563eb */
  function g(o, U) {
    var W = o.w || 300, H = o.h || 190, L = o.mini ? 14 : 42, R = o.mini ? 8 : 14, T = o.mini ? 8 : 14, B = o.mini ? 14 : 30;
    var x0 = o.x0 || 0, x1 = o.x1, y0 = o.y0 || 0, y1 = o.y1;
    function X(t) { return +(L + (t - x0) / (x1 - x0) * (W - L - R)).toFixed(1); }
    function Y(v) { return +(T + (y1 - v) / (y1 - y0) * (H - T - B)).toFixed(1); }
    var ya = (y0 <= 0 && y1 >= 0) ? Y(0) : Y(y0);
    var s = '<svg class="gr" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" direction="ltr" role="img">';
    (o.xt || []).forEach(function (t) { s += '<line x1="' + X(t) + '" y1="' + T + '" x2="' + X(t) + '" y2="' + (H - B) + '" class="gg"/><text x="' + X(t) + '" y="' + (H - B + 14) + '" text-anchor="middle">' + minus(t) + '</text>'; });
    (o.yt || []).forEach(function (v) { s += '<line x1="' + L + '" y1="' + Y(v) + '" x2="' + (W - R) + '" y2="' + Y(v) + '" class="gg"/><text x="' + (L - 5) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + minus(v) + '</text>'; });
    s += '<line x1="' + L + '" y1="' + ya + '" x2="' + (W - R + 4) + '" y2="' + ya + '" class="ga"/><line x1="' + L + '" y1="' + (H - B + (o.mini ? 6 : 0)) + '" x2="' + L + '" y2="' + (T - 6) + '" class="ga"/>'; s += arrows(W - R + 4, ya, L, T - 6, o.mini);
    s += '<text x="' + (W - R) + '" y="' + (ya - 5) + '" text-anchor="end" class="gl">' + unit(o.xl || 't (s)', U) + '</text><text x="' + (L + 5) + '" y="' + (T + 4) + '" class="gl">' + unit(o.yl || '', U) + '</text>';
    (o.s || []).forEach(function (q) {
      var p = q.p;
      if (q.f) { p = []; for (var i = 0; i <= 60; i++) { var t = q.a + (q.b - q.a) * i / 60; p.push([t, q.f(t)]); } }
      var c = q.c || '#2563eb';
      if (q.dot) p.forEach(function (pt) { s += '<circle cx="' + X(pt[0]) + '" cy="' + Y(pt[1]) + '" r="3.5" fill="' + c + '"/>'; });
      else s += '<polyline points="' + p.map(function (pt) { return X(pt[0]) + ',' + Y(pt[1]); }).join(' ') + '" fill="none" stroke="' + c + '" stroke-width="' + (o.mini ? 2.5 : 3) + '" stroke-linejoin="round"' + (q.d ? ' stroke-dasharray="6 4"' : '') + '/>';
      if (q.lab) { var lp = q.lp || p[p.length - 1], lo = q.lo || [6, -6]; s += '<text x="' + (X(lp[0]) + lo[0]) + '" y="' + (Y(lp[1]) + lo[1]) + '" class="gn" style="fill:' + c + '">' + q.lab + '</text>'; }
    });
    return s + '</svg>';
  }

  w.PhysGraph = { gb: gb, g: g, arrows: arrows, unit: unit };
})(window);
