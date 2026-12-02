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

  /* WOW: Seite eins blättert beim Scrollen in 3D um. Nur eine CSS-Variable pro Bild, der Rest ist transform. */
  const blatt = document.querySelector('.blatt');
  if (blatt) {
    const seiteZwei = blatt.querySelector('.seite-zwei');
    const ende = () => blatt.offsetTop + blatt.offsetHeight - innerHeight;
    if (!ruhig.matches) {
      let geplant = false;
      const weich = x => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
      const update = () => {
        geplant = false;
        const weg = blatt.offsetHeight - innerHeight;
        const p = weich(Math.min(1, Math.max(0, -blatt.getBoundingClientRect().top / weg)));
        blatt.style.setProperty('--p', p.toFixed(4));
        blatt.classList.toggle('ist-umgeblaettert', p > .995);
      };
      addEventListener('scroll', () => { if (!geplant) { geplant = true; requestAnimationFrame(update); } }, { passive: true });
      addEventListener('resize', update);
      update();
      // Wer per Tastatur in Seite zwei springt, bekommt sie sofort aufgeblättert
      seiteZwei.addEventListener('focusin', () => { if (scrollY < ende() - 2) scrollTo({ top: ende(), behavior: 'auto' }); });
    }
    blatt.querySelector('[data-umblaettern]')?.addEventListener('click', () => scrollTo({ top: ende(), behavior: ruhig.matches ? 'auto' : 'smooth' }));
  }

  /* Arbeiten: aktives Projekt links steuert die Bühne rechts (Kundenseite läuft einmal durch).
     Am Handy/Tablet (Bühne ausgeblendet) läuft die Vorschau im Listeneintrag. */
  const projekte = [...document.querySelectorAll('.projekt')];
  const seiten = [...document.querySelectorAll('.buehne__seite')];
  const handys = [...document.querySelectorAll('.buehne__handybild')];
  const adresse = document.querySelector('[data-buehne-adresse]');
  let aktiv = -1;
  function zeigeProjekt(i) {
    if (i === aktiv || !seiten[i]) return;
    aktiv = i;
    projekte.forEach((p, n) => p.classList.toggle('ist-aktiv', n === i));
    seiten.forEach((s, n) => { s.classList.toggle('ist-aktiv', n === i); s.classList.remove('laeuft'); });
    handys.forEach((h, n) => h.classList.toggle('ist-aktiv', n === i));
    if (adresse) adresse.textContent = projekte[i].dataset.adresse;
    const bild = seiten[i].querySelector('img');
    bild.loading = 'eager';
    if (!ruhig.matches) requestAnimationFrame(() => requestAnimationFrame(() => seiten[i].classList.add('laeuft')));
  }
  if (projekte.length && 'IntersectionObserver' in window) {
    const breit = matchMedia('(min-width: 1051px)');
    // Desktop: das Projekt in der Bildschirmmitte ist aktiv. Schmal: Vorschau im Eintrag läuft, wenn er sichtbar ist.
    const mitte = new IntersectionObserver(eintraege => eintraege.forEach(e => {
      if (!e.isIntersecting) { if (!breit.matches) e.target.classList.remove('laeuft'); return; }
      if (breit.matches) zeigeProjekt(+e.target.dataset.index);
      else if (!ruhig.matches) e.target.classList.add('laeuft');
    }), { rootMargin: '-45% 0px -45% 0px' });
    projekte.forEach(p => {
      mitte.observe(p);
      p.addEventListener('pointerenter', () => { if (breit.matches) zeigeProjekt(+p.dataset.index); });
      p.addEventListener('focusin', () => { if (breit.matches) zeigeProjekt(+p.dataset.index); });
    });
    zeigeProjekt(0);
  }

  /* Einblenden beim Scrollen */
  document.querySelectorAll('.zitat, .weg li, .leistung').forEach(el => el.setAttribute('data-auf', ''))
  const ziele = document.querySelectorAll('[data-zeigen], [data-auf]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(eintraege => eintraege.forEach(e => {
      if (e.isIntersecting) { const el = e.target; el.classList.add('ist-sichtbar'); io.unobserve(el); setTimeout(() => { el.removeAttribute('data-auf'); el.classList.remove('ist-sichtbar'); }, 700); }
    }), { threshold: .15 });
    ziele.forEach(z => io.observe(z));
  } else { ziele.forEach(z => z.classList.add('ist-sichtbar')); }

  /* Anfrage */
  const form = document.getElementById('anfrage');
  if (!form) return;
  const TEL = '0176 56967856';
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
