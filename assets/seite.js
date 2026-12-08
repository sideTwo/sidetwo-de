/* sideTwo – Einblenden, Magnet-Knöpfe, Anfrage in drei Schritten, Anfrage-Karte als Fenster.
   Ohne JavaScript stehen alle Schritte untereinander und das Formular geht klassisch an kontakt.php → danke.html. */
(() => {
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');

  /* Magnet-Knöpfe: folgen der Maus ein Stück (nur Maus, nur transform) */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !ruhig.matches) {
    document.querySelectorAll('[data-magnet]').forEach(el => {
      const staerke = el.classList.contains('rundknopf') ? .35 : .22;
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * staerke}px, ${(e.clientY - r.top - r.height / 2) * staerke}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* Höhe der Kopfleiste als CSS-Variable: Die Hero-Bühne rutscht darunter und ist so von Anfang an ganz sichtbar. */
  const kopf = document.querySelector('.kopf');
  let kopfH = 70;
  const kopfMessen = () => { if (kopf) { kopfH = kopf.offsetHeight; document.documentElement.style.setProperty('--kopf-h', `${kopfH}px`); } };
  kopfMessen();
  addEventListener('resize', kopfMessen);

  /* WOW: Seite eins blättert beim Scrollen in 3D um. Nur eine CSS-Variable pro Bild, der Rest ist transform. */
  const blatt = document.querySelector('.blatt');
  if (blatt) {
    const seiteZwei = blatt.querySelector('.seite-zwei');
    const akzentZwei = seiteZwei.querySelector('.wort-akzent');
    const ende = () => blatt.offsetTop + blatt.offsetHeight - innerHeight;

    /* Großer Bildschirm auf Seite zwei: spielt die Highlights nacheinander. Lädt erst, wenn das Blatt sich hebt.
       Alle Projekte stehen als Browser-Reiter oben, der aktive füllt sich orange mit der Laufzeit; Klick wechselt. */
    const schirm = seiteZwei.querySelector('[data-schirm]');
    let schirmAn = () => {};
    if (schirm) {
      const liste = JSON.parse(schirm.dataset.schirm);
      const mitFilm = !ruhig.matches && !(navigator.connection && navigator.connection.saveData);
      const video = schirm.querySelector('[data-schirm-video]'), bild = schirm.querySelector('[data-schirm-bild]');
      const name = schirm.querySelector('[data-schirm-name]'), was = schirm.querySelector('[data-schirm-was]');
      const reiter = [...schirm.querySelectorAll('[data-schirm-reiter] button')];
      let nr = 0, laeuft = false, sichtbar = true, weiter = 0, wechsel = 0;
      const fortschritt = () => {
        if (video.duration) reiter[nr].style.setProperty('--t', (video.currentTime / video.duration).toFixed(3));
        if (!video.paused && !video.ended) requestAnimationFrame(fortschritt);
      };
      video.addEventListener('playing', () => { video.classList.add('laeuft'); requestAnimationFrame(fortschritt); });
      const zeige = (i, sofort) => {
        clearTimeout(weiter); clearTimeout(wechsel);
        nr = i; const e = liste[i];
        reiter.forEach((r, k) => { r.classList.toggle('ist-an', k === i); r.style.setProperty('--t', 0); });
        video.classList.remove('laeuft'); video.pause();
        wechsel = setTimeout(() => {
          bild.src = e.b; name.textContent = e.n; was.textContent = e.w;
          if (!mitFilm) return;
          video.src = e.v;
          if (sichtbar) video.play().catch(() => {});
        }, sofort ? 0 : 450);
      };
      // Nach dem letzten Bild kurz stehen lassen, dann das nächste Highlight
      video.addEventListener('ended', () => { reiter[nr].style.setProperty('--t', 1); weiter = setTimeout(() => zeige((nr + 1) % liste.length), 1400); });
      reiter.forEach((r, k) => r.addEventListener('click', () => { laeuft = true; zeige(k); }));
      schirmAn = () => { if (laeuft || !mitFilm) return; laeuft = true; zeige(0, true); };
      if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; if (!laeuft) return; sichtbar ? video.play().catch(() => {}) : video.pause(); }).observe(blatt);
    }

    if (!ruhig.matches) {
      /* Weiches Papier: Das Blatt wird beim Umblättern in schmale Streifen geteilt. Jeder knickt ein paar Grad weiter als
         der vorige, so läuft die freie Kante voraus und das Blatt biegt sich. Die Streifen sind stumme Kopien und liegen
         alle flach nebeneinander in einer 3D-Ebene (nicht ineinander verschachtelt – das zerlegt Chrome in Treppen).
         Lage und Winkel jedes Streifens rechnet JS aus.
         Tempo: Pro Bild nur transform und opacity direkt am Element setzen. Eine CSS-Variable am Blatt würde den Stil
         aller Kopien neu berechnen und die Schatten neu malen lassen → niedrige FPS in Chrome. */
      const seiteEins = blatt.querySelector('.seite-eins');
      const vorne = seiteEins.querySelector('.seite-eins__vorne');
      const lichter = [vorne.querySelector('.seite-eins__licht')];
      const schatten2 = (f) => {
        const g = document.createElement('i'); g.className = 'streifen__grund';
        const v = document.createElement('i'); v.className = 'streifen__verlauf';
        f.append(g, v);
        return [g, v];
      };
      const N = innerWidth < 700 ? 6 : 9, KURVE = innerWidth < 700 ? 48 : 64;
      /* Ohne Grafikbeschleunigung (Chrome-Schalter aus, alte Firmen-PCs) ruckeln die Streifen. Dann bleibt es beim
         einfachen Umblättern als ganzes Blatt. failIfMajorPerformanceCaveat liefert null, wenn nur Software rendert. */
      let mitGrafikkarte = null; // erst beim ersten Umblättern prüfen, nicht beim Laden
      const grafikkarteDa = () => {
        try {
          const gl = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
          if (!gl) return false;
          const info = gl.getExtension('WEBGL_debug_renderer_info');
          const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
          gl.getExtension('WEBGL_lose_context')?.loseContext();
          return !/swiftshader|llvmpipe|software|basic render/i.test(name);
        } catch (e) { return false; }
      };
      let streifen = null, sw = 0;
      const masse = () => { sw = seiteEins.offsetWidth / N; seiteEins.style.setProperty('--bw', seiteEins.offsetWidth + 'px'); };
      seiteEins.style.setProperty('--n', N);
      const flaeche = (k, art) => {
        const f = document.createElement('div');
        f.className = 'streifen streifen--' + art; f.setAttribute('aria-hidden', 'true'); f.inert = true; f.style.setProperty('--k', k);
        seiteEins.append(f);
        return f;
      };
      const bauen = () => {
        streifen = [];
        for (let k = 1; k < N; k++) {
          const v = flaeche(k, 'vorne');
          const kopie = vorne.cloneNode(true);
          kopie.querySelector('[data-umblaettern]')?.removeAttribute('data-umblaettern');
          kopie.querySelectorAll('.wort-akzent').forEach(a => a.classList.add('ist-gezogen'));
          lichter.push(kopie.querySelector('.seite-eins__licht'));
          v.append(kopie);
          const h = flaeche(k, 'hinten');
          streifen.push({ v, h, sv: schatten2(v), sh: schatten2(h) });
        }
      };
      const summe = N * (N - 1) / 2, grad = Math.PI / 180;
      const zeichnen = p => {
        blatt.wert = p;
        seiteZwei.style.setProperty('--p', p.toFixed(4));
        seiteEins.style.transform = `rotateY(${(p * -96).toFixed(2)}deg)`;
        blatt.classList.toggle('ist-umgeblaettert', p > .995);
        if (mitGrafikkarte === null && p > .0005) mitGrafikkarte = grafikkarteDa();
        const biegt = !!mitGrafikkarte && p > .0005 && p < .995;
        if (biegt && !streifen) bauen();
        blatt.classList.toggle('biegt', biegt);
        const licht = Math.min(1, p * 1.4).toFixed(3);
        lichter.forEach(l => { if (l) l.style.opacity = licht; });
        if (biegt) {
          // Kante hebt sich zuerst (Spitze bei ~37 %), am Ende liegt das Blatt wieder glatt
          const bogen = KURVE * Math.sin(Math.PI * p ** .7);
          let knick = 0, x = sw, z = 0, schattenAlt = 0;
          streifen.forEach(({ v, h, sv, sh }, i) => {
            knick += bogen * (i + 1) / summe;
            const schatten = .5 * (1 - Math.cos(knick * grad));
            const lage = `translate3d(${x.toFixed(2)}px, 0, ${z.toFixed(2)}px) rotateY(${(-knick).toFixed(2)}deg)`;
            v.style.transform = lage;
            h.style.transform = `${lage} translateX(${sw.toFixed(2)}px) rotateY(180deg)`;
            // Schatten als Verlauf von „Ende voriger Streifen“ zu „Ende dieser Streifen“: Fläche + Verlauf, beide nur opacity
            for (const [g, vl] of [sv, sh]) { g.style.opacity = schattenAlt.toFixed(3); vl.style.opacity = (schatten - schattenAlt).toFixed(3); }
            schattenAlt = schatten;
            x += sw * Math.cos(knick * grad);
            z += sw * Math.sin(knick * grad);
          });
        }
        if (p > .8 && akzentZwei && !akzentZwei.classList.contains('ist-gezogen')) akzentZwei.classList.add('ist-gezogen');
        if (p > .04) schirmAn();
      };
      // Nachlauf: --p folgt dem Scrollen weich statt in Mausrad-Sprüngen
      const weich = x => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
      const ziel = () => Math.min(1, Math.max(0, -blatt.getBoundingClientRect().top / (blatt.offsetHeight - innerHeight)));
      let jetzt = ziel(), geplant = false;
      const schritt = () => {
        const z = ziel();
        jetzt += (z - jetzt) * .2;
        if (Math.abs(z - jetzt) < .0005) jetzt = z;
        fortschritt(); // erst messen, dann schreiben – sonst erzwingt Chrome jedes Bild eine Stil-Neuberechnung
        zeichnen(weich(jetzt));
        if (jetzt !== z) requestAnimationFrame(schritt); else geplant = false;
      };
      addEventListener('scroll', () => { if (!geplant) { geplant = true; requestAnimationFrame(schritt); } }, { passive: true });
      addEventListener('resize', () => { masse(); jetzt = ziel(); zeichnen(weich(jetzt)); });
      masse();
      zeichnen(weich(jetzt));
      // Wer per Tastatur in Seite zwei springt, bekommt sie sofort aufgeblättert
      seiteZwei.addEventListener('focusin', () => { if (scrollY < ende() - 2) scrollTo({ top: ende(), behavior: 'auto' }); });
    }
    blatt.querySelector('[data-umblaettern]')?.addEventListener('click', () => scrollTo({ top: ende(), behavior: ruhig.matches ? 'auto' : 'smooth' }));
  }

  const io = 'IntersectionObserver' in window;
  const einmal = (els, fn, opt) => {
    if (!io) { els.forEach(fn); return; }
    const beob = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { fn(e.target); beob.unobserve(e.target); } }), opt);
    els.forEach(el => beob.observe(el));
  };

  /* Fortschritt pro Abschnitt (--p 0…1). Ein rAF pro Bild, nur CSS-Variablen schreiben. */
  const galerie = document.querySelector('.galerie');
  const ablauf = document.querySelector('.ablauf');
  const dienste = [...document.querySelectorAll('.dienst')];
  const dAlt = dienste.map(() => -1);
  // Kopf: hell/dunkel je nach Seite darunter, Kolumnentitel (Seite 01 … Rückseite), aktiver Menüpunkt
  const zonen = [...document.querySelectorAll('[data-zone]')];
  const folios = [...document.querySelectorAll('[data-folio]')];
  const folio = kopf && kopf.querySelector('.kopf__folio');
  const menue = { 2: '#arbeiten', 3: '#leistungen', 4: '#ablauf', 5: '#stimmen' };
  const menueLinks = kopf ? [...kopf.querySelectorAll('.kopf__nav a')] : [];
  let kopfDunkel = null, kopfBlatt = null, folioAlt = -1;
  function fortschritt() {
    // erst alles messen, dann schreiben (kein Layout-Hin-und-Her)
    const zRects = zonen.map(z => z.getBoundingClientRect());
    const fRects = folios.map(f => f.getBoundingClientRect());
    const aRect = ablauf ? ablauf.getBoundingClientRect() : null;
    const dTops = dienste.map(d => d.getBoundingClientRect().top);
    const dHoehen = dienste.map(d => d.offsetHeight);
    if (aRect) {
      const p = Math.min(1, Math.max(0, (innerHeight * .85 - aRect.top) / (aRect.height * .9)));
      ablauf.style.setProperty('--p', ruhig.matches ? 1 : p.toFixed(4));
    }
    if (kopf) {
      const blattP = blatt ? (ruhig.matches ? 1 : (blatt.wert || 0)) : 1;
      const yKopf = kopfH / 2, yFolio = innerHeight * .4;
      let dunkel = false, aufBlatt = false, s = 0;
      zonen.forEach((z, i) => { if (zRects[i].top <= yKopf && zRects[i].bottom > yKopf) { dunkel = z.dataset.zone === 'blatt' ? blattP > .45 : z.dataset.zone === 'dunkel'; aufBlatt = z.dataset.zone === 'blatt' && !dunkel; } });
      if (aufBlatt !== kopfBlatt) { kopfBlatt = aufBlatt; kopf.classList.toggle('ist-blatt', aufBlatt); }
      folios.forEach((f, i) => { if (fRects[i].top <= yFolio && fRects[i].bottom > yFolio) s = f.dataset.folio === 'blatt' ? (blattP > .5 ? 1 : 0) : +f.dataset.folio; });
      if (dunkel !== kopfDunkel) { kopfDunkel = dunkel; kopf.classList.toggle('ist-dunkel', dunkel); }
      if (s !== folioAlt) {
        folioAlt = s;
        if (folio) folio.style.setProperty('--s', s);
        menueLinks.forEach(a => a.classList.toggle('ist-aktiv', a.getAttribute('href') === menue[s]));
      }
    }
    // Leistungsseiten: die untere weicht zurück, während die nächste sie überdeckt
    if (!ruhig.matches) dienste.forEach((d, i) => {
      const n = i + 1 < dienste.length ? Math.min(1, Math.max(0, (dHoehen[i] - dTops[i + 1]) / dHoehen[i])) : 0;
      const w = Math.round(n * 100) / 100;
      if (w !== dAlt[i]) { dAlt[i] = w; d.style.setProperty('--d', w); }
    });
  }
  let fGeplant = false;
  addEventListener('scroll', () => { if (!fGeplant) { fGeplant = true; requestAnimationFrame(() => { fGeplant = false; fortschritt(); }); } }, { passive: true });
  addEventListener('resize', fortschritt);
  fortschritt();
  addEventListener('load', fortschritt);

  /* Marker: auf Seite eins nach dem Auftritt, sonst sobald das Schlagwort im Bild ist (Seite zwei: beim Umblättern) */
  const akzentEins = document.querySelector('.seite-eins .wort-akzent');
  if (akzentEins) setTimeout(() => akzentEins.classList.add('ist-gezogen'), ruhig.matches ? 0 : 650);
  einmal([...document.querySelectorAll('.wort-akzent')].filter(a => !a.closest('.blatt')), el => el.classList.add('ist-gezogen'), { threshold: .8 });

  /* Footer: Licht geht einmal an und folgt der Maus ein Stück */
  const fuss = document.querySelector('.fuss');
  if (fuss) {
    einmal([fuss], el => el.classList.add('ist-an'), { threshold: .2 });
    if (matchMedia('(hover: hover) and (pointer: fine)').matches && !ruhig.matches) {
      fuss.addEventListener('pointermove', e => {
        const r = fuss.getBoundingClientRect();
        fuss.style.setProperty('--lx', `${Math.round((e.clientX - r.left - r.width / 2) * .35)}px`);
      }, { passive: true });
    }
  }

  /* Arbeiten: waagerecht wischen (Finger, Trackpad, Maus ziehen, Pfeile). Zähler und Balken folgen. */
  const spur = galerie && galerie.querySelector('.galerie__spur');
  if (spur) {
    const karten = [...spur.querySelectorAll('.werk')];
    const nrFeld = galerie.querySelector('[data-galerie-nr]');
    const zurueckK = galerie.querySelector('[data-galerie="zurueck"]');
    const vorK = galerie.querySelector('[data-galerie="vor"]');
    let nrAlt = 1, sGeplant = false;
    const stand = () => {
      sGeplant = false;
      const max = spur.scrollWidth - spur.clientWidth;
      const p = max > 0 ? Math.min(1, spur.scrollLeft / max) : 0;
      galerie.style.setProperty('--p', p.toFixed(3));
      const nr = Math.round(p * (karten.length - 1)) + 1;
      if (nr !== nrAlt && nrFeld) { nrAlt = nr; nrFeld.textContent = String(nr).padStart(2, '0'); }
      if (zurueckK) zurueckK.disabled = spur.scrollLeft < 4;
      if (vorK) vorK.disabled = spur.scrollLeft > max - 4;
    };
    spur.addEventListener('scroll', () => { if (!sGeplant) { sGeplant = true; requestAnimationFrame(stand); } }, { passive: true });
    addEventListener('resize', stand); stand();
    const schritt = () => karten[0].offsetWidth + parseFloat(getComputedStyle(spur).columnGap || 0);
    const verhalten = ruhig.matches ? 'auto' : 'smooth';
    zurueckK && zurueckK.addEventListener('click', () => spur.scrollBy({ left: -schritt(), behavior: verhalten }));
    vorK && vorK.addEventListener('click', () => spur.scrollBy({ left: schritt(), behavior: verhalten }));
    // Mit der Maus ziehen; ein Zug löst keinen Klick auf den Link aus
    let x0 = 0, l0 = 0, druck = false, gezogen = false;
    spur.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; druck = true; gezogen = false; x0 = e.clientX; l0 = spur.scrollLeft; });
    addEventListener('pointermove', e => {
      if (!druck) return;
      const dx = e.clientX - x0;
      if (!gezogen && Math.abs(dx) > 6) { gezogen = true; spur.classList.add('zieht'); }
      if (gezogen) spur.scrollLeft = l0 - dx;
    });
    addEventListener('pointerup', () => {
      if (!druck) return; druck = false;
      if (gezogen) { spur.classList.remove('zieht'); const w = schritt(); spur.scrollTo({ left: Math.round(spur.scrollLeft / w) * w, behavior: verhalten }); }
    });
    spur.addEventListener('click', e => { if (gezogen) { e.preventDefault(); e.stopPropagation(); gezogen = false; } }, true);
  }

  /* Kundenseiten gleiten langsam durchs Bild: immer nur die am weitesten sichtbare Karte. Die anderen zeigen das Standbild.
     Das lange Bild lädt erst, wenn seine Karte dran ist. */
  // Drei Karten zeigen ihr Highlight als Video: einmal von vorn abspielen, das letzte Bild bleibt stehen.
  const lange = [...document.querySelectorAll('.werk__lang, .werk__video')];
  const sparen = ruhig.matches || (navigator.connection && navigator.connection.saveData);
  if (lange.length && io && !sparen) {
    const anteil = new Map();
    let aktiv = null;
    const zeige = b => { if (b === aktiv) b.classList.add('laeuft'); };
    const halte = b => {
      b.classList.remove('laeuft');
      if (b.tagName === 'VIDEO') { b.pause(); setTimeout(() => { if (b !== aktiv) b.currentTime = 0; }, 650); }
    };
    const waehle = () => {
      let best = null, max = .6;
      anteil.forEach((a, b) => { if (a > max) { max = a; best = b; } });
      if (best === aktiv) return;
      if (aktiv) halte(aktiv);
      aktiv = best;
      if (!best) return;
      if (!best.src) best.src = best.dataset.src;
      if (best.tagName === 'VIDEO') {
        best.addEventListener('playing', () => zeige(best), { once: true });
        best.currentTime = 0; best.play().catch(() => {});
      } else if (best.complete && best.naturalWidth) zeige(best);
      else best.addEventListener('load', () => zeige(best), { once: true });
    };
    const lBeob = new IntersectionObserver(es => { es.forEach(e => anteil.set(e.target.querySelector('.werk__lang, .werk__video'), e.isIntersecting ? e.intersectionRatio : 0)); waehle(); },
      { threshold: [0, .3, .6, .75, .9, 1] });
    lange.forEach(b => lBeob.observe(b.parentElement));
  }

  /* Leistungen: Demo läuft einmal, sobald die Seite oben liegt */
  einmal(document.querySelectorAll('.demo'), el => el.classList.add('spielt'), { threshold: .55 });
  einmal(document.querySelectorAll('.seo-bericht'), el => el.classList.add('spielt'), { threshold: .45 });

  /* Leistung Webseiten: Fenster und Handy kippen leicht mit der Maus (nur mit Maus, nur transform über --kx/--ky) */
  const kipp = document.querySelector('.demo-web');
  if (kipp && !ruhig.matches && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const flaeche = kipp.closest('.dienst') || kipp.parentElement;
    let zx = 0, zy = 0, x = 0, y = 0, laeuft = false;
    const schritt = () => {
      x += (zx - x) * .08; y += (zy - y) * .08;
      kipp.style.setProperty('--kx', x.toFixed(2) + 'deg');
      kipp.style.setProperty('--ky', y.toFixed(2) + 'deg');
      if (Math.abs(zx - x) > .01 || Math.abs(zy - y) > .01) requestAnimationFrame(schritt); else laeuft = false;
    };
    const los = () => { if (!laeuft) { laeuft = true; requestAnimationFrame(schritt); } };
    flaeche.addEventListener('pointermove', e => {
      const r = kipp.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width / 2 + 200)));
      const ny = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (r.height / 2 + 200)));
      zy = nx * 9; zx = -ny * 7; los();
    });
    flaeche.addEventListener('pointerleave', () => { zx = 0; zy = 0; los(); });
  }

  /* Überschriften Wort für Wort */
  document.querySelectorAll('.wortweise').forEach(h => {
    if (ruhig.matches || h.children.length) return;
    const worte = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', h.textContent.trim());
    h.innerHTML = worte.map(w => `<span class="wort" aria-hidden="true"><span>${w}</span></span>`).join(' ');
    // Zeile für Zeile: Wörter derselben Zeile starten fast gleichzeitig, jede Zeile etwas später
    let zeile = -1, oben = null, inZeile = 0;
    h.querySelectorAll('.wort').forEach(w => {
      if (w.offsetTop !== oben) { oben = w.offsetTop; zeile++; inZeile = 0; }
      w.style.setProperty('--v', `${zeile * 110 + inZeile++ * 30}ms`);
    });
    h.classList.add('ist-geteilt');
  });
  einmal(document.querySelectorAll('.wortweise'), el => el.classList.add('ist-sichtbar'), { threshold: .4 });

  /* 5,0 zählt hoch */
  einmal(document.querySelectorAll('[data-zaehlen]'), el => {
    if (ruhig.matches) return;
    const ziel = parseFloat(el.dataset.zaehlen.replace(',', '.')); const t0 = performance.now();
    const schritt = jetzt => { const x = Math.min(1, (jetzt - t0) / 1100); el.textContent = (ziel * (1 - (1 - x) ** 3)).toFixed(1).replace('.', ','); if (x < 1) requestAnimationFrame(schritt); };
    requestAnimationFrame(schritt);
  }, { threshold: .6 });

  /* Stimmen: Papierstapel zum Durchblättern (Knöpfe, Wischen, Pfeiltasten) */
  const deck = document.querySelector('.deck');
  if (deck) {
    const karten = [...deck.querySelectorAll('.zitat')];
    const nrFeld = document.querySelector('[data-deck-nr]');
    let reihe = karten.map((_, i) => i), sperre = false;
    /* Automatisch weiter: Lesezeit nach Wortzahl (2 s + 0,28 s pro Wort, 5–15 s). Die Uhr unter „1 / 6“ ist eine
       CSS-Animation, ihr Ende blättert weiter. Pause, solange die Maus auf dem Stapel liegt, etwas fokussiert ist
       oder der Abschnitt nicht im Bild ist. Bei reduzierter Bewegung kein Automatismus. */
    const stimmen = deck.closest('.stimmen'), uhr = document.querySelector('.deck__uhr'), stand = document.querySelector('.deck__stand');
    const lesezeit = karten.map(k => { const w = (k.querySelector('blockquote')?.textContent || '').trim().split(/\s+/).length; return Math.min(15, Math.max(5, 2 + w * .28)); });
    const automatisch = uhr && !ruhig.matches;
    const uhrStart = () => { if (!automatisch) return; uhr.classList.remove('laeuft'); uhr.style.setProperty('--dauer', lesezeit[reihe[0]].toFixed(1) + 's'); void uhr.offsetWidth; uhr.classList.add('laeuft'); };
    const ordnen = () => { reihe.forEach((k, n) => { karten[k].style.setProperty('--n', n); karten[k].setAttribute('aria-hidden', n ? 'true' : 'false'); }); if (nrFeld) nrFeld.textContent = reihe[0] + 1; uhrStart(); };
    if (automatisch) {
      const pause = { bild: true, maus: false, fokus: false };
      const setzen = () => stimmen.classList.toggle('pausiert', pause.bild || pause.maus || pause.fokus);
      stimmen.classList.add('pausiert');
      if (io) new IntersectionObserver(([e]) => { pause.bild = !e.isIntersecting; setzen(); }, { threshold: .4 }).observe(deck); else { pause.bild = false; setzen(); }
      deck.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { pause.maus = true; setzen(); } });
      deck.addEventListener('pointerleave', () => { pause.maus = false; setzen(); });
      // nur Tastatur-Fokus pausiert; nach einem Mausklick auf die Pfeile läuft es weiter
      stimmen.addEventListener('focusin', e => { pause.fokus = e.target.matches(':focus-visible'); setzen(); });
      stimmen.addEventListener('focusout', () => { pause.fokus = false; setzen(); });
      // Beim automatischen Weiterblättern nichts vorlesen, nur bei Klicks
      uhr.addEventListener('animationend', () => { stand.setAttribute('aria-live', 'off'); vor(); });
      stimmen.addEventListener('click', e => { if (e.target.closest('[data-deck]')) stand.setAttribute('aria-live', 'polite'); });
    }
    const vor = () => {
      if (sperre) return; sperre = true;
      const oben = karten[reihe[0]]; oben.classList.add('fliegt');
      setTimeout(() => { reihe.push(reihe.shift()); oben.classList.remove('fliegt'); oben.style.transform = ''; ordnen(); sperre = false; }, ruhig.matches ? 0 : 480);
    };
    const zurueck = () => { if (sperre) return; reihe.unshift(reihe.pop()); ordnen(); };
    document.querySelector('[data-deck="vor"]')?.addEventListener('click', vor);
    document.querySelector('[data-deck="zurueck"]')?.addEventListener('click', zurueck);
    deck.tabIndex = 0;
    deck.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); vor(); } if (e.key === 'ArrowLeft') { e.preventDefault(); zurueck(); } });
    let start = null, dx = 0;
    deck.addEventListener('pointerdown', e => { if (sperre) return; start = e.clientX; dx = 0; karten[reihe[0]].classList.add('zieht'); deck.setPointerCapture(e.pointerId); });
    deck.addEventListener('pointermove', e => { if (start === null) return; dx = e.clientX - start; karten[reihe[0]].style.transform = `translate3d(${dx}px, 0, 0) rotate(${dx / 25}deg)`; });
    const loslassen = () => { if (start === null) return; const k = karten[reihe[0]]; k.classList.remove('zieht'); start = null; if (Math.abs(dx) > 90) vor(); else k.style.transform = ''; };
    deck.addEventListener('pointerup', loslassen); deck.addEventListener('pointercancel', loslassen);
    ordnen();
  }

  /* Eigener Zeiger: ersetzt den Mauszeiger (nur Maus). Groß mit Text über Projekten,
     größer über Klickbarem, ausgeblendet über Textfeldern (dort normaler Textcursor). */
  const zeiger = document.querySelector('.zeiger');
  if (zeiger && matchMedia('(hover: hover) and (pointer: fine)').matches && !ruhig.matches) {
    const punkt = zeiger.querySelector('span');
    const wurzel = document.documentElement;
    const klickbar = 'a, button, summary, label, select, [role="button"], .zitat';
    const textfeld = 'input:not([type="radio"]):not([type="checkbox"]):not([type="file"]):not([type="submit"]):not([type="button"]), textarea, select';
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      zeiger.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      if (!zeiger.classList.contains('ist-an')) { zeiger.classList.add('ist-an'); wurzel.classList.add('zeiger-an'); }
    }, { passive: true });
    document.addEventListener('pointerleave', () => { zeiger.classList.remove('ist-an'); wurzel.classList.remove('zeiger-an'); });
    document.addEventListener('pointerover', e => {
      const t = e.target instanceof Element ? e.target : null;
      if (!t) return;
      const gross = t.closest('[data-zeiger]');
      const text = !gross && t.closest(textfeld);
      if (gross && punkt.textContent !== gross.dataset.zeiger) punkt.textContent = gross.dataset.zeiger;
      zeiger.classList.toggle('ist-gross', !!gross);
      zeiger.classList.toggle('ist-text', !!text);
      zeiger.classList.toggle('ist-link', !gross && !text && !!t.closest(klickbar));
    });
  }

  /* Einblenden beim Scrollen (einfach) */
  document.querySelectorAll('.kontakt__links, .fragen__liste').forEach(el => el.setAttribute('data-auf', ''));
  einmal(document.querySelectorAll('[data-auf]'), el => { el.classList.add('ist-sichtbar'); setTimeout(() => { el.removeAttribute('data-auf'); el.classList.remove('ist-sichtbar'); }, 700); }, { threshold: .15 });

  /* Anfrage */
  const form = document.getElementById('anfrage');
  if (!form) return;
  const TEL = '0155 65466995';
  const schritte = [...form.querySelectorAll('[data-schritt]')];
  const status = form.querySelector('.anfrage__status');
  const nrAnzeige = form.querySelector('[data-schritt-nr]');
  const kette = [...form.querySelectorAll('.anfrage__balken span')];
  const knopf = { zurueck: form.querySelector('[data-zurueck]'), weiter: form.querySelector('[data-weiter]'), senden: form.querySelector('[data-senden]') };
  const fotos = form.querySelector('#fotos');
  const fotosInfo = form.querySelector('#fotos-info');
  const fotosText = fotosInfo.textContent;
  const MAX_DATEIEN = 5, MAX_BYTES = 20 * 1024 * 1024;
  let nr = 1, sendet = false;

  form.classList.add('ist-mehrschritt');
  form.noValidate = true;
  form.elements.ts.value = Math.floor(Date.now() / 1000);

  function zeige(n, fokus) {
    nr = n;
    schritte.forEach((s, i) => { s.hidden = i !== n - 1; });
    nrAnzeige.textContent = n;
    kette.forEach((k, i) => k.classList.toggle('aktiv', i < n));
    knopf.zurueck.hidden = n === 1;
    knopf.weiter.hidden = n === schritte.length;
    knopf.senden.hidden = n !== schritte.length;
    if (fokus) {
      const legend = schritte[n - 1].querySelector('legend');
      legend.tabIndex = -1;
      legend.focus({ preventScroll: true });
      if (!form.classList.contains('ist-offen') && form.getBoundingClientRect().top < 0) form.scrollIntoView({ block: 'start', behavior: ruhig.matches ? 'auto' : 'smooth' });
    }
  }

  function fehler(text) { status.className = 'anfrage__status fehler'; status.textContent = text; }
  function hinweis(text) { status.className = 'anfrage__status'; status.textContent = text; }

  /* Rückweg: Rückruf → Telefon Pflicht, E-Mail → E-Mail Pflicht */
  function rueckweg() {
    const perMail = form.elements.rueckweg.value === 'E-Mail';
    form.elements.telefon.required = !perMail;
    form.elements.email.required = perMail;
    form.querySelector('[data-hinweis="telefon"]').textContent = perMail ? 'freiwillig' : 'für den Rückruf';
    form.querySelector('[data-hinweis="email"]').textContent = perMail ? 'für die Antwort' : 'freiwillig';
    form.elements.email.dataset.fehler = perMail ? 'Für eine Antwort per E-Mail brauche ich eure E-Mail-Adresse.' : 'Bitte prüft eure E-Mail-Adresse.';
  }
  form.querySelectorAll('input[name="rueckweg"]').forEach(r => r.addEventListener('change', rueckweg));
  rueckweg();

  /* „Noch nichts“ schließt die anderen Häkchen aus */
  const vorhanden = [...form.querySelectorAll('input[name="vorhanden[]"]')];
  vorhanden.forEach(v => v.addEventListener('change', () => {
    if (!v.checked) return;
    vorhanden.forEach(a => { if (a !== v && (v.value === 'Noch nichts' || a.value === 'Noch nichts')) a.checked = false; });
  }));

  /* Dateien prüfen */
  function dateienOk() {
    const liste = [...fotos.files];
    fotosInfo.classList.remove('ist-fehler');
    if (!liste.length) { fotosInfo.textContent = fotosText; return true; }
    const summe = liste.reduce((s, f) => s + f.size, 0);
    if (liste.length > MAX_DATEIEN) { fotosInfo.textContent = `Bitte höchstens ${MAX_DATEIEN} Dateien anhängen.`; fotosInfo.classList.add('ist-fehler'); return false; }
    if (summe > MAX_BYTES) { fotosInfo.textContent = 'Die Dateien sind zusammen größer als 20 MB. Bitte weniger oder kleinere Fotos wählen.'; fotosInfo.classList.add('ist-fehler'); return false; }
    fotosInfo.textContent = `${liste.length} ${liste.length === 1 ? 'Datei' : 'Dateien'} angehängt (${(summe / 1048576).toFixed(1).replace('.', ',')} MB)`;
    return true;
  }
  fotos.addEventListener('change', dateienOk);

  function schrittOk(n) {
    const felder = [...schritte[n - 1].querySelectorAll('input, textarea')].filter(f => f.type !== 'hidden' && f.name !== 'webseite');
    for (const f of felder) {
      if (!f.checkValidity()) {
        fehler(f.dataset.fehler || f.validationMessage);
        (f.type === 'radio' ? f.closest('.chip') : f).scrollIntoView({ block: 'center', behavior: ruhig.matches ? 'auto' : 'smooth' });
        f.focus({ preventScroll: true });
        return false;
      }
    }
    if (n === 1 && !dateienOk()) { fehler(fotosInfo.textContent); return false; }
    status.textContent = '';
    return true;
  }

  knopf.weiter.addEventListener('click', () => { if (schrittOk(nr)) zeige(nr + 1, true); });
  knopf.zurueck.addEventListener('click', () => { status.textContent = ''; zeige(nr - 1, true); });
  /* Enter in einem Textfeld springt weiter statt abzuschicken */
  form.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('input:not([type="checkbox"]):not([type="radio"])') && nr < schritte.length) {
      e.preventDefault(); knopf.weiter.click();
    }
  });

  function fertig(text) {
    const box = document.createElement('div');
    box.className = 'anfrage__danke'; box.tabIndex = -1;
    const t = document.createElement('p'); t.className = 'anfrage__danke-titel'; t.textContent = 'Danke, eure Anfrage ist da.';
    const p = document.createElement('p'); p.textContent = text || 'Ich melde mich persönlich bei euch.';
    box.append(t, p);
    form.querySelector('.anfrage__koerper').replaceWith(box);
    form.querySelector('.anfrage__fuss').remove();
    form.querySelector('.anfrage__notiz').remove();
    form.querySelector('.anfrage__schritt').textContent = 'Gesendet';
    kette.forEach(k => k.classList.add('aktiv'));
    status.textContent = '';
    box.focus();
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (sendet) return;
    for (let n = 1; n <= schritte.length; n++) { if (!schrittOk(n)) { if (n !== nr) zeige(n, false); return; } }
    sendet = true; knopf.senden.disabled = true; hinweis('Anfrage wird gesendet …');
    const ersatz = `Die Anfrage konnte gerade nicht gesendet werden. Ruft mich bitte an: ${TEL}, oder schreibt an info@sidetwo.de.`;
    try {
      const antwort = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'X-Requested-With': 'fetch' }, credentials: 'same-origin' });
      const daten = await antwort.json().catch(() => null);
      if (antwort.ok && daten?.ok) fertig(daten.text);
      else fehler(daten?.text || ersatz);
    } catch { fehler(ersatz); }
    finally { sendet = false; if (knopf.senden.isConnected) knopf.senden.disabled = false; }
  });

  zeige(1, false);

  /* ---------- Anfrage-Karte öffnet sich als Fenster ----------
     Jeder Knopf mit data-anfrage-oeffnen holt die echte Karte (gleiches Formular, gleicher Stand) nach vorn.
     Sie wächst aus dem Knopf heraus und fliegt an ihren Platz; im Kontaktbereich bleibt eine gestrichelte Mulde.
     Ohne JavaScript springen die Knöpfe einfach zu #kontakt. */
  const oeffner = document.querySelectorAll('[data-anfrage-oeffnen]');
  const zuKnopf = form.querySelector('[data-schliessen]');
  const heimat = form.parentElement;
  const EASE = 'cubic-bezier(.16, 1, .3, 1)';
  let hintergrund, dialog, mulde, ausloeser, offen = false, laeuft = false, spaeterZu = false;

  function baueDialog() {
    hintergrund = document.createElement('div');
    hintergrund.className = 'anfrage-hintergrund';
    dialog = document.createElement('div');
    dialog.className = 'anfrage-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', 'Projekt anfragen');
    document.body.append(hintergrund, dialog);
    hintergrund.addEventListener('click', schliessen);
    mulde = document.createElement('div');
    mulde.className = 'anfrage-mulde';
    mulde.innerHTML = '<span class="anfrage-mulde__punkt"></span><p>Die Anfrage ist gerade geöffnet.</p>';
  }

  const imBild = r => r.bottom > 0 && r.top < innerHeight && r.width > 0;

  // Karte fliegt von „von“ (Rechteck) an ihren jetzigen Platz. Ist „von“ kleiner (ein Knopf), wächst sie dabei aus ihm heraus.
  // Nur transform + opacity: das rechnet die Grafikkarte, ohne die Karte in jedem Bild neu zu zeichnen (clip-path wäre teuer).
  function fliegen(von, rueckwaerts) {
    const nach = form.getBoundingClientRect();
    const klein = von.width < nach.width * .8;
    const s = klein ? Math.max(.25, von.width / nach.width) : 1;
    const start = {
      transform: `translate(${von.left - nach.left}px, ${von.top - nach.top}px) scale(${s})`,
      opacity: klein ? 0 : 1,
    };
    const ziel = { transform: 'translate(0, 0) scale(1)', opacity: 1 };
    const bilder = rueckwaerts ? [ziel, start] : [start, ziel];
    form.style.transformOrigin = '0 0';
    return form.animate(bilder, { duration: ruhig.matches ? 0 : (klein ? 460 : 420), easing: EASE, fill: 'none' }).finished.catch(() => {});
  }

  async function oeffnen(e) {
    e?.preventDefault();  // immer zuerst: sonst springt die Seite zu #kontakt, wenn gerade eine Animation läuft
    if (offen || laeuft) return;
    if (!dialog) baueDialog();
    laeuft = true;
    ausloeser = e?.currentTarget || null;
    const platz = form.getBoundingClientRect();
    const von = imBild(platz) ? platz : (ausloeser ? ausloeser.getBoundingClientRect() : platz);
    mulde.style.height = `${platz.height}px`;
    heimat.insertBefore(mulde, form);
    dialog.append(form);
    form.classList.add('ist-offen');
    zuKnopf.hidden = false;
    document.documentElement.classList.add('anfrage-offen');
    requestAnimationFrame(() => { hintergrund.classList.add('ist-an'); dialog.classList.add('ist-an'); });
    await fliegen(von, false);
    offen = true; laeuft = false;
    if (spaeterZu) { spaeterZu = false; schliessen(); return; }
    const erstes = form.querySelector('.anfrage__koerper fieldset:not([hidden]) input, .anfrage__koerper fieldset:not([hidden]) textarea');
    (erstes || zuKnopf).focus({ preventScroll: true });
  }

  async function schliessen() {
    if (laeuft && !offen) { spaeterZu = true; return; }  // während des Öffnens gedrückt: danach schließen
    if (!offen || laeuft) return;
    laeuft = true;
    const platz = mulde.getBoundingClientRect();
    const ziel = imBild(platz) ? platz : (ausloeser && imBild(ausloeser.getBoundingClientRect()) ? ausloeser.getBoundingClientRect() : null);
    hintergrund.classList.remove('ist-an');
    if (ziel) await fliegen(ziel, true);
    else await form.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(24px) scale(.97)' }], { duration: ruhig.matches ? 0 : 280, easing: 'ease-in' }).finished.catch(() => {});
    dialog.classList.remove('ist-an');
    form.classList.remove('ist-offen');
    zuKnopf.hidden = true;
    heimat.insertBefore(form, mulde);
    mulde.remove();
    document.documentElement.classList.remove('anfrage-offen');
    offen = false; laeuft = false;
    ausloeser?.focus({ preventScroll: true });
  }

  oeffner.forEach(o => o.addEventListener('click', oeffnen));
  zuKnopf.addEventListener('click', schliessen);
  document.addEventListener('keydown', e => {
    if (!offen && !laeuft) return;
    if (e.key === 'Escape') { e.preventDefault(); schliessen(); return; }
    if (!offen) return;
    if (e.key !== 'Tab') return;
    // Fokus bleibt in der Karte
    const ziele = [...form.querySelectorAll('button:not([hidden]):not([disabled]), input:not([type="hidden"]):not([tabindex="-1"]), textarea, a[href], [tabindex="0"]')].filter(el => el.offsetParent !== null);
    if (!ziele.length) return;
    const erstes = ziele[0], letztes = ziele[ziele.length - 1];
    if (e.shiftKey && document.activeElement === erstes) { e.preventDefault(); letztes.focus(); }
    else if (!e.shiftKey && document.activeElement === letztes) { e.preventDefault(); erstes.focus(); }
  });
})();
