/* Isometrische Baustelle im Bild der neutralen Seite (Leistung Webseiten).
   Übernommen aus den Dachdecker-Entwürfen Ozan/Stadtmüller, nur das Haus mit Kran, Gerüst und Team,
   ohne Logo, Transporter und Firmenschild. Die Teile fallen nacheinander ein, sobald .demo-web .spielt hat.
   Zeitplan in CSS: --d pro Teil (schon mit TEMPO gerafft), Start über --szene im Stylesheet. */
(() => {
  const flaechen = document.querySelectorAll('.mock__szene');
  if (!flaechen.length) return;
  const NS = 'http://www.w3.org/2000/svg', TEMPO = .55;
  const el = (name, attrs, parent) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const shade = (hex, f) => {
    const n = parseInt(hex.slice(1), 16); const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = f > 1 ? c => Math.min(255, Math.round(c + (255 - c) * (f - 1))) : c => Math.round(c * f);
    return `rgb(${t(r)},${t(g)},${t(b)})`;
  };
  const P = (x, y, z) => [+((x - y) * 34).toFixed(2), +(((x + y) * 17) - z * 30).toFixed(2)];
  const pts = arr => arr.map(p => P(p[0], p[1], p[2]).join(',')).join(' ');
  const poly = (parent, arr, fill, o = {}) => { const a = { points: pts(arr), fill }; if (o.stroke) { a.stroke = o.stroke; a['stroke-width'] = o.sw || 1; a['stroke-linejoin'] = 'round'; } return el('polygon', a, parent); };
  const line = (parent, a, b, stroke, w) => { const p1 = P(...a), p2 = P(...b); return el('line', { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], stroke, 'stroke-width': w || 1.5, 'stroke-linecap': 'round' }, parent); };
  const box = (parent, x, y, z, w, d, h, c) => {
    const g = el('g', {}, parent);
    poly(g, [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], shade(c, .8));
    poly(g, [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], shade(c, .62));
    poly(g, [[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], shade(c, 1.16));
    return g;
  };
  const C = { grass: '#a9b89c', path: '#c3c0bc', concrete: '#d3d1ce', wall: '#f0eae4', wood: '#c08a52', deck: '#b08a60', tile: '#d9502a', steel: '#9b9ea3', team: '#EF9E39' };
  const X0 = 3, X1 = 9, Y0 = 4, Y1 = 10, RY = 7, FND = .12, WT = 2.42, RISE = 1.7, ZR = WT + RISE, OV = .5, ZE = WT - OV * (RISE / 3);

  const bau = svg => {
    const sky = el('g', {}, svg);
    [[0, 150, 56, '46s'], [0, 230, 40, '62s']].forEach((c, i) => {
      const g = el('g', { class: 'szene__wolke' }, sky);
      g.style.animationDuration = c[3]; g.style.animationDelay = (-i * 20) + 's';
      el('ellipse', { cx: c[0], cy: c[1], rx: c[2], ry: c[2] * .42, fill: '#fff', opacity: .75 }, g);
      el('ellipse', { cx: c[0] + c[2] * .7, cy: c[1] + 6, rx: c[2] * .7, ry: c[2] * .3, fill: '#fff', opacity: .6 }, g);
    });
    const S = el('g', { transform: 'translate(580,150)' }, svg);
    const teil = (d, cls) => { const g = el('g', { class: 'szene__teil' + (cls ? ' ' + cls : '') }, S); g.style.setProperty('--d', (d * TEMPO).toFixed(2) + 's'); return g; };
    const arbeiter = (parent, x, y, z, o = {}) => {
      const g = el('g', { class: o.wippt ? 'szene__wippt' : '' }, parent);
      box(g, x - .17, y - .15, z, .34, .3, .42, '#3b4250');
      box(g, x - .2, y - .18, z + .42, .4, .36, .5, C.team);
      box(g, x - .13, y - .12, z + .92, .26, .24, .26, '#e8b48c');
      box(g, x - .16, y - .15, z + 1.18, .32, .3, .13, '#f6f2ee');
      if (o.hammer) { const arm = el('g', { class: 'szene__hammer' }, g); box(arm, x + .14, y - .06, z + .72, .42, .13, .12, C.wood); box(arm, x + .5, y - .12, z + .68, .14, .26, .26, '#5b6068'); }
    };
    const reihen = (x0, x1, yE, zE, n, d0, step) => {
      for (let i = 0; i < n; i++) {
        const t0 = 1 - i / n, t1 = 1 - (i + 1) / n;
        const ya = RY + (yE - RY) * t0, za = ZR + (zE - ZR) * t0 + .08, yb = RY + (yE - RY) * t1, zb = ZR + (zE - ZR) * t1 + .08;
        const g = teil(d0 + i * step);
        poly(g, [[x0, yb, zb], [x1, yb, zb], [x1, ya, za], [x0, ya, za]], shade(C.tile, i % 2 ? 1.07 : .99));
        poly(g, [[x0, ya, za], [x1, ya, za], [x1, ya, za - .14], [x0, ya, za - .14]], shade(C.tile, .68));
        for (let sx = x0 + .75; sx < x1; sx += .75) line(g, [sx, yb, zb], [sx, ya, za], 'rgba(0,0,0,.13)', 1);
      }
    };

    box(teil(0), 0, 0, -.4, 14.5, 14.5, .4, C.grass);
    poly(teil(.15), [[4.6, 10, .01], [8, 10, .01], [8, 14.5, .01], [4.6, 14.5, .01]], C.path);
    box(teil(.3), X0 - .2, Y0 - .2, 0, 6.4, 6.4, FND, C.concrete);
    [[1.2, 1.8], [11.6, 1.2]].forEach((t, i) => {
      const g = teil(.4 + i * .12); box(g, t[0] - .12, t[1] - .12, 0, .25, .25, .85, '#8a6248');
      const c = P(t[0], t[1], 1.75); el('circle', { cx: c[0], cy: c[1], r: 30, fill: '#84a173' }, g); el('circle', { cx: c[0] - 9, cy: c[1] - 9, r: 20, fill: '#9ab98a' }, g);
    });
    const kran = teil(.7);
    box(kran, 11.7, 4.7, 0, .55, .55, 7.2, '#55555a');
    line(kran, [11.75, 5.22, .3], [12.22, 5.22, 6.9], 'rgba(0,0,0,.22)', 2); line(kran, [12.22, 5.22, .3], [11.75, 5.22, 6.9], 'rgba(0,0,0,.22)', 2);
    box(teil(.9), 11.55, 4.55, 7.2, .85, .85, .7, '#2e2e30');
    box(teil(1.05), 5.6, 4.85, 7.9, 6.5, .32, .3, '#55555a');
    box(teil(1.05), 12.3, 4.85, 7.9, 1.7, .32, .3, '#55555a');
    box(teil(1.1), 13.5, 4.72, 7.3, .55, .58, .6, C.team);
    const last = el('g', { class: 'szene__pendel' }, teil(1.3));
    line(last, [6.4, 5.01, 7.9], [6.4, 5.01, 5.3], '#3a3f45', 2); box(last, 6, 4.7, 4.95, .9, .7, .14, C.wood); box(last, 6.06, 4.76, 5.09, .78, .58, .4, C.tile);
    [[10.5, 10.5, 1.45], [11.9, 9.5, 1.6]].forEach(s => { const g = teil(s[2]); box(g, s[0], s[1], 0, 1, .9, .14, C.wood); box(g, s[0] + .07, s[1] + .07, .14, .86, .76, .5, C.tile); });
    box(teil(1.5), X0, Y0, FND, X1 - X0, Y1 - Y0, WT - FND, C.wall);
    poly(teil(1.75), [[X1, Y0, WT], [X1, Y1, WT], [X1, RY, ZR]], shade(C.wall, .62));
    const o1 = teil(1.95);
    poly(o1, [[5.35, Y1 + .03, FND], [6.25, Y1 + .03, FND], [6.25, Y1 + .03, 1.75], [5.35, Y1 + .03, 1.75]], '#3a3f45');
    poly(o1, [[3.7, Y1 + .03, 1], [4.8, Y1 + .03, 1], [4.8, Y1 + .03, 1.95], [3.7, Y1 + .03, 1.95]], '#cfe8f2', { stroke: '#fff', sw: 2 });
    poly(o1, [[7.1, Y1 + .03, 1], [8.2, Y1 + .03, 1], [8.2, Y1 + .03, 1.95], [7.1, Y1 + .03, 1.95]], '#cfe8f2', { stroke: '#fff', sw: 2 });
    const o2 = teil(2.05);
    poly(o2, [[X1 + .03, 5, 1], [X1 + .03, 6.1, 1], [X1 + .03, 6.1, 1.95], [X1 + .03, 5, 1.95]], '#b8d8e6', { stroke: '#fff', sw: 2 });
    poly(o2, [[X1 + .03, 6.6, 2.7], [X1 + .03, 7.4, 2.7], [X1 + .03, 7.4, 3.4], [X1 + .03, 6.6, 3.4]], '#b8d8e6', { stroke: '#fff', sw: 2 });
    [4, 6, 8].forEach((xi, i) => { const g = teil(2.2 + i * .15); line(g, [xi, Y0, WT], [xi, RY, ZR], C.wood, 5); line(g, [xi, Y1, WT], [xi, RY, ZR], C.wood, 5); line(g, [xi, Y0, WT], [xi, Y1, WT], shade(C.wood, .8), 4); });
    line(teil(2.6), [X0 - .2, RY, ZR], [X1 + .2, RY, ZR], shade(C.wood, .7), 5);
    poly(teil(2.85), [[X0 - .35, RY, ZR], [X1 + .35, RY, ZR], [X1 + .35, Y0 - OV, ZE], [X0 - .35, Y0 - OV, ZE]], shade(C.deck, 1.12));
    poly(teil(3), [[X0 - .35, RY, ZR], [X1 + .35, RY, ZR], [X1 + .35, Y1 + OV, ZE], [X0 - .35, Y1 + OV, ZE]], C.deck);
    box(teil(3.12), X0 - .35, Y1 + OV, ZE - .22, (X1 - X0) + .7, .08, .2, '#f4efe6');
    [3.2, 5.2, 7.2, 9.2].forEach((x, i) => box(teil(3.2 + i * .07), x, 10.85, 0, .12, .12, 2.7, C.steel));
    box(teil(3.5), 3.1, 10.72, 1.25, 6.3, .5, .12, C.wood);
    box(teil(3.6), 3.1, 10.72, 2.55, 6.3, .5, .12, C.wood);
    arbeiter(teil(3.75), 5, 10.95, 2.67, { hammer: true });
    arbeiter(teil(3.85), 10.4, 10.6, 0);
    reihen(X0 - .4, X1 + .4, Y0 - OV, ZE, 5, 4, .16);
    const kamin = teil(4.85); box(kamin, 7.3, 6.1, 3.4, .75, .75, 1.7, '#a8523a'); box(kamin, 7.22, 6.02, 5.1, .91, .91, .14, '#8f8f96');
    arbeiter(teil(4.95), 6.6, 8.6, 3.3, { wippt: true });
    reihen(X0 - .4, X1 + .4, Y1 + OV, ZE, 7, 5.1, .2);
    const first = teil(6.6);
    poly(first, [[X0 - .45, RY, ZR + .22], [X1 + .45, RY, ZR + .22], [X1 + .45, RY + .35, ZR + .02], [X0 - .45, RY + .35, ZR + .02]], shade(C.tile, .8));
    poly(first, [[X0 - .45, RY, ZR + .22], [X1 + .45, RY, ZR + .22], [X1 + .45, RY - .35, ZR + .02], [X0 - .45, RY - .35, ZR + .02]], shade(C.tile, 1.1));
    arbeiter(teil(6.9), 4.3, 7, ZR + .2, { wippt: true });
    const busch = teil(7.1), bc = P(2.3, 11.7, .4);
    el('circle', { cx: bc[0], cy: bc[1], r: 17, fill: '#84a173' }, busch); el('circle', { cx: bc[0] - 6, cy: bc[1] - 5, r: 11, fill: '#9ab98a' }, busch);
  };
  flaechen.forEach(bau);
})();
