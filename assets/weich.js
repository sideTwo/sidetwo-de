/* Weiches Scrollen nach dem Prinzip von Lenis (darkroomengineering/lenis), ohne Fremdcode:
   Das Mausrad setzt nur ein Ziel, ein requestAnimationFrame gleitet mit Dämpfung dorthin und schreibt die echte
   Scrollposition. Touch, Tastatur, Scrollbalken und Sprungmarken bleiben nativ, deshalb laufen alle
   scroll-Ereignisse der Seite (Umblättern, Fortschritt, Galerie) unverändert weiter. */
(() => {
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const maus = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (ruhig || !maus) return;

  const DAEMPFUNG = 0.1;          // Anteil des Restwegs pro Bild (Lenis-Standard: lerp 0.1)
  const root = document.documentElement;
  let ziel = scrollY, ist = scrollY, geschrieben = scrollY, laeuft = false;

  const max = () => root.scrollHeight - innerHeight;
  const gesperrt = () => getComputedStyle(document.body).overflow === 'hidden' || getComputedStyle(root).overflow === 'hidden';
  // Eigener Scrollbereich unter der Maus (Anfrage-Fenster, Listen) behält sein natives Scrollen
  const eigenerBereich = el => {
    for (; el && el !== document.body && el !== root; el = el.parentElement) {
      if (el.hasAttribute && el.hasAttribute('data-weich-aus')) return true;
      const s = getComputedStyle(el);
      if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) return true;
    }
    return false;
  };

  const bild = () => {
    // Hat jemand anderes gescrollt (Tastatur, Sprungmarke, Scrollbalken)? Dann sofort loslassen.
    if (Math.abs(scrollY - geschrieben) > 2) { laeuft = false; ziel = ist = geschrieben = scrollY; return; }
    ist += (ziel - ist) * DAEMPFUNG;
    if (Math.abs(ziel - ist) < 0.4) { ist = ziel; laeuft = false; }
    scrollTo({ top: ist, behavior: 'instant' });
    geschrieben = scrollY;
    if (laeuft) requestAnimationFrame(bild);
  };

  addEventListener('wheel', e => {
    if (e.ctrlKey || e.defaultPrevented) return;                  // Zoomen
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;          // waagerecht wischen (Galerie)
    if (gesperrt() || eigenerBereich(e.target)) return;
    e.preventDefault();
    const d = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (!laeuft) ist = geschrieben = ziel = scrollY;
    ziel = Math.max(0, Math.min(max(), ziel + d));
    if (!laeuft) { laeuft = true; requestAnimationFrame(bild); }
  }, { passive: false });

  root.classList.add('weich');
})();
