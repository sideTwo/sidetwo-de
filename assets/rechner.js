/* Lieferando-Rechner (restaurants/): Monatsumsatz × Provision. Ohne JS stehen die Werte für 2.000 € und 13 % schon im HTML. */
(() => {
  const regler = document.getElementById('umsatz');
  if (!regler) return;
  const wert = document.getElementById('umsatz-wert'), monat = document.getElementById('monat'), jahr = document.getElementById('jahr');
  const euro = n => Math.round(n).toLocaleString('de-DE') + ' €';
  const rechnen = () => {
    const umsatz = +regler.value, satz = +document.querySelector('input[name="liefert"]:checked').value;
    wert.textContent = euro(umsatz);
    regler.setAttribute('aria-valuetext', euro(umsatz) + ' im Monat');
    regler.style.setProperty('--fuell', ((umsatz - regler.min) / (regler.max - regler.min) * 100).toFixed(1) + '%');
    monat.textContent = euro(umsatz * satz);
    jahr.textContent = euro(umsatz * satz * 12);
  };
  regler.addEventListener('input', rechnen);
  document.querySelectorAll('input[name="liefert"]').forEach(r => r.addEventListener('change', rechnen));
  rechnen();
})();
