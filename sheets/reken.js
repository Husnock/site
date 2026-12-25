// Rekenhulp op /kennis/marge-berekenen-offerte/
(function () {
  const form = document.querySelector('[data-reken]');
  if (!form) return;
  const fout = form.querySelector('[data-reken-fout]');
  const euro = n => '€ ' + n.toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // "1.250,50", "1250,50" en "1250.50" zijn allemaal geldig; een leeg veld telt als 0.
  const getal = naam => {
    let t = form.elements[naam].value.replace(/[€%\s]/g, '');
    if (t.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
    return t === '' ? 0 : /^\d*\.?\d+$/.test(t) ? Number(t) : NaN;
  };
  function reken() {
    const v = Object.fromEntries(['materiaal', 'uren', 'tarief', 'onderaannemer', 'algemeen', 'onvoorzien', 'marge', 'btw'].map(k => [k, getal(k)]));
    let melding = '';
    if (Object.values(v).some(Number.isNaN)) melding = 'Vul alleen getallen van 0 of hoger in.';
    else if (v.marge >= 100) melding = 'De winstmarge moet lager zijn dan 100%.';
    fout.textContent = melding;
    const kostprijs = (v.materiaal + v.uren * v.tarief + v.onderaannemer) * (1 + v.algemeen / 100) * (1 + v.onvoorzien / 100);
    const excl = kostprijs / (1 - v.marge / 100);
    const uit = { kostprijs, winst: excl - kostprijs, excl, incl: excl * (1 + v.btw / 100) };
    for (const k in uit) form.querySelector(`[data-uit="${k}"]`).textContent = melding ? '–' : euro(uit[k]);
  }
  form.addEventListener('input', reken);
  form.addEventListener('submit', e => e.preventDefault());
  reken();
})();
