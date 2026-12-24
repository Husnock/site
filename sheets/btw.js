// Prijzen tonen met of zonder btw. Standaard inclusief; de keuze geldt voor dit tabblad.
(function () {
  var knoppen = document.querySelectorAll('[data-btw] input');
  if (!knoppen.length) return;
  function toon(ex) {
    document.querySelectorAll('[data-in]').forEach(function (e) { e.textContent = ex ? e.dataset.ex : e.dataset.in; });
    knoppen.forEach(function (k) { k.checked = (k.value === 'ex') === ex; });
  }
  var ex = false;
  try { ex = sessionStorage.getItem('btw') === 'ex'; } catch (e) {}
  toon(ex);
  document.querySelectorAll('[data-btw]').forEach(function (b) { b.hidden = false; });
  knoppen.forEach(function (k) {
    k.addEventListener('change', function () {
      toon(k.value === 'ex');
      try { sessionStorage.setItem('btw', k.value); } catch (e) {}
    });
  });
})();
