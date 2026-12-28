/* Pakketkeuze en aanvraagformulier voor de Google Sheets-pagina's van TabDigital. */
(function () {
  'use strict';

  // Web-app-URL uit Google Apps Script (eindigt op /exec).
  // Als dit leeg is, opent het formulier het mailprogramma van de bezoeker.
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbwR4yoq3bdDt4trjzh8xMrFn1Z1T7wSPigVivzW8tGUQmCByvwZGqjovJossEULDB3gLg/exec';
  var MAILTO = ['stijn', 'tabdigital.nl'].join('@');

  var root = document.querySelector('[data-sheet]');
  if (!root) return;
  var product = root.getAttribute('data-sheet');
  var radios = root.querySelectorAll('input[name="pakket"]');
  var confirmBtn = root.querySelector('[data-confirm]');
  var panel = document.getElementById('aanvraag');
  var form = panel.querySelector('form');
  var done = panel.querySelector('[data-done]');
  var errorBox = form.querySelector('[data-error]');
  var submit = form.querySelector('[type="submit"]');
  var openedAt = 0;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function chosen() { return root.querySelector('input[name="pakket"]:checked'); }

  function sync() {
    var c = chosen();
    if (!c) return;
    if (confirmBtn) confirmBtn.querySelector('span').textContent = 'Bevestig ' + c.dataset.name;
    panel.querySelectorAll('[data-chosen-name]').forEach(function (n) { n.textContent = c.dataset.name; });
    panel.querySelectorAll('[data-chosen-price]').forEach(function (n) { n.textContent = c.dataset.price; });
    // Vragen die niet bij dit pakket horen, verdwijnen en worden niet meegestuurd.
    form.querySelectorAll('[data-tiers]').forEach(function (f) {
      var on = f.dataset.tiers.split(',').indexOf(c.value) > -1;
      f.hidden = !on;
      f.querySelectorAll('input,textarea').forEach(function (i) { i.disabled = !on; });
    });
  }

  function goTo(el) { el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); }

  radios.forEach(function (r) { r.addEventListener('change', sync); });
  // De maatwerkpagina heeft geen pakketten: daar staat het formulier meteen open.
  if (!confirmBtn) openedAt = Date.now();
  else {
    confirmBtn.addEventListener('click', function () {
      sync();
      panel.hidden = false;
      form.hidden = false;
      done.hidden = true;
      openedAt = openedAt || Date.now();
      goTo(panel);
      panel.querySelector('h2').focus({ preventScroll: true });
    });
    panel.querySelector('[data-change]').addEventListener('click', function () {
      goTo(document.getElementById('pakketten'));
      chosen().focus({ preventScroll: true });
    });
  }

  function setError(field, message) {
    var note = field.querySelector('[data-field-error]');
    field.classList.toggle('has-error', !!message);
    note.textContent = message || '';
    field.querySelectorAll('input,textarea').forEach(function (i) {
      if (message) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid');
    });
  }

  function valueOf(field) {
    var checks = field.querySelectorAll('input[type="radio"],input[type="checkbox"]');
    if (checks.length) {
      return Array.prototype.filter.call(checks, function (i) { return i.checked; })
        .map(function (i) { return i.value; }).join(', ');
    }
    return field.querySelector('input,textarea').value.trim();
  }

  function check(field) {
    var v = valueOf(field), msg = '';
    if (field.dataset.required === '1' && !v) msg = field.dataset.missing;
    else if (field.dataset.id === 'email' && !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/.test(v)) msg = 'Controleer je e-mailadres, bijvoorbeeld naam@bedrijf.nl.';
    setError(field, msg);
    return !msg;
  }

  function activeFields() {
    return Array.prototype.filter.call(form.querySelectorAll('[data-id]'), function (f) { return !f.hidden; });
  }

  form.addEventListener('input', function (e) {
    var f = e.target.closest('[data-id]');
    if (f && f.classList.contains('has-error')) check(f);
  });

  function mailto(data) {
    var lines = data.answers.map(function (a) { return a.label + '\n' + (a.value || '-'); });
    return 'mailto:' + MAILTO +
      '?subject=' + encodeURIComponent('Aanvraag ' + data.product + ' - ' + data.tier) +
      '&body=' + encodeURIComponent('Pakket: ' + data.tier + ' (' + data.price + ')\n\n' + lines.join('\n\n'));
  }

  function finish(viaMail) {
    form.hidden = true;
    done.hidden = false;
    done.querySelector('[data-sent]').hidden = viaMail;
    done.querySelector('[data-mail]').hidden = !viaMail;
    goTo(panel);
    done.querySelector(viaMail ? '[data-mail] h3' : '[data-sent] h3').focus({ preventScroll: true });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errorBox.hidden = true;
    var fields = activeFields();
    var wrong = fields.filter(function (f) { return !check(f); });
    if (wrong.length) { wrong[0].querySelector('input,textarea').focus(); return; }

    var c = chosen();
    var data = {
      product: product, tier: c.dataset.name, price: c.dataset.price,
      answers: fields.map(function (f) { return { id: f.dataset.id, label: f.dataset.label, value: valueOf(f) }; }),
      website: form.elements.website.value, seconds: Math.round((Date.now() - openedAt) / 1000),
      page: location.href.split('#')[0].split('?')[0]
    };
    done.querySelectorAll('[data-mail-link]').forEach(function (a) { a.href = mailto(data); });
    errorBox.querySelector('a').href = mailto(data);

    if (!ENDPOINT) { window.location.href = mailto(data); finish(true); return; }

    submit.disabled = true;
    submit.querySelector('span').textContent = 'Versturen…';
    var abort = new AbortController();
    var timer = setTimeout(function () { abort.abort(); }, 25000);
    // text/plain voorkomt een CORS-preflight, die Apps Script niet beantwoordt.
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data), signal: abort.signal })
      .then(function (r) { return r.json(); })
      .then(function (r) { if (!r.ok) throw new Error(r.error || 'onbekend'); finish(false); document.dispatchEvent(new Event('td:aanvraag')); })
      .catch(function () { errorBox.hidden = false; errorBox.focus(); })
      .then(function () {
        clearTimeout(timer);
        submit.disabled = false;
        submit.querySelector('span').textContent = 'Verstuur aanvraag';
      });
  });

  sync();
})();
