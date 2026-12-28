/* Cookieloze bezoekcijfers voor tabdigital.nl. Bewaart niets op het apparaat van de bezoeker,
   behalve de keuze om niet mee te tellen (link in de privacyverklaring, of ?meten=uit). */
(function () {
  'use strict';

  // Web-app-URL van het script "Websitestatistieken" (eindigt op /exec). Leeg = er wordt niets gemeten.
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbxZF7piOwyZIH_J7jEF8p8tQRf6oYYP3e1oIe8H8I8USXgS3V5CuaSbArr3DC5uqkGn3w/exec';
  var HOST = 'www.tabdigital.nl';

  var UIT = 'td-niet-meten';
  var params = new URLSearchParams(location.search);
  var uit = false;
  try {
    if (params.get('meten') === 'uit') localStorage.setItem(UIT, '1');
    if (params.get('meten') === 'aan') localStorage.removeItem(UIT);
    uit = localStorage.getItem(UIT) === '1';
  } catch (e) { uit = params.get('meten') === 'uit'; }

  document.querySelectorAll('[data-meten-status]').forEach(function (n) {
    n.textContent = uit ? 'Je bezoek telt nu niet mee in deze browser.' : 'Je bezoek telt nu mee.';
  });

  if (!ENDPOINT || uit || location.hostname !== HOST || navigator.webdriver) return;

  function stuur(gegevens) {
    gegevens.pad = location.pathname;
    var tekst = JSON.stringify(gegevens);
    // Tekst zonder eigen headers voorkomt een CORS-preflight, die Apps Script niet beantwoordt.
    if (navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, tekst)) return;
    fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', keepalive: true, body: tekst }).catch(function () {});
  }

  function kort(s) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 80); }

  // Een bezoek begint als iemand van buiten de site binnenkomt. Verversen en teruggaan tellen niet als nieuw bezoek.
  var verwijzer = '';
  try { verwijzer = new URL(document.referrer).hostname; } catch (e) { /* geen verwijzer */ }
  var intern = /(^|\.)tabdigital\.nl$/.test(verwijzer);
  var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  var nieuw = !intern && (!nav || nav.type === 'navigate');

  stuur({
    soort: 'pagina',
    bezoek: nieuw,
    bron: nieuw ? kort(params.get('utm_source') || verwijzer.replace(/^www\./, '')) : '',
    apparaat: window.innerWidth < 768 ? 'Mobiel' : 'Computer of tablet'
  });

  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('a[href],button,summary');
    if (!el) return;
    var naam = kort(el.getAttribute('aria-label') || el.textContent);
    if (naam) stuur({ soort: 'klik', naam: naam });
  }, true);

  // sheets.js meldt dit zodra een aanvraagformulier echt is verstuurd. Alleen het feit telt, niet de inhoud.
  document.addEventListener('td:aanvraag', function () { stuur({ soort: 'aanvraag' }); });
})();
