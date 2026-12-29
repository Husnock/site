const $ = s => document.querySelector(s), main = $('main'), KEY = 'training1';
let S = { log: [], cur: null, v: {} };
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
if (!Array.isArray(S.gw)) S.gw = []; // gewicht: [{ d: '2026-12-29', kg: 80 }], één per dag, op datum
let tab = 'training', punt = null, kies = null, buik = null, klok = null, melding = '', wisId = null, ac = null, slot = null;
const bewaar = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { melding = 'Opslaan lukt niet in deze browser. Staat privémodus aan?'; } };
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const getal = v => { const n = parseFloat(String(v).replace(',', '.')); return n >= 0 && n < 10000 ? n : ''; };
const nl = n => String(n).replace('.', ',');
const def = (id, i, n) => { const d = { ...O[id], per: O[id].per || '', ...O[id].v[i], i }; if (n) d.sets = n; return d; };
const varnr = id => Math.min(S.v[id] || 0, O[id].v.length - 1);
const uit = x => { if (x.id) return x; const [id, i] = x.split(':'); return { id, i: i ? +i : varnr(id), vast: !!i }; };
const eenheid = { kg: 'reps', reps: 'reps', sec: 'sec', min: 'min', m: 'meter' };
const metKg = d => d.t == 'kg' || d.t == 'm';
const doel = d => `${d.sets} × ${d.doel || (d.lo == d.hi ? d.lo : d.lo + '–' + d.hi)}` + (d.t == 'sec' ? ' sec' : d.t == 'min' ? ' min' : d.t == 'm' ? ' m' : '') + (d.per ? ' ' + d.per : '');
const vorige = (id, i) => { for (let n = S.log.length; n--;) { const e = S.log[n].ex.find(e => e.id == id && e.i == i); if (e) return e; } };
const setTekst = (e, d) => {
  const k = [...new Set(e.sets.map(s => s.kg))];
  const u = d.t == 'sec' ? ' sec' : d.t == 'min' ? ' min' : d.t == 'm' ? ' m' : ' reps';
  if (!metKg(d) || k.length == 1 && k[0] === '') return e.sets.map(s => nl(s.r)).join(', ') + u;
  return k.length == 1 ? `${nl(k[0])} kg: ${e.sets.map(s => nl(s.r)).join(', ')}${u}` : e.sets.map(s => `${s.kg === '' ? '–' : nl(s.kg)} kg × ${nl(s.r)}`).join(', ');
};
const omhoog = (e, d) => !d.doel && ['kg', 'sec', 'reps'].includes(d.t) && e.sets.length >= d.sets && e.sets.every(s => s.r >= d.hi);
const datum = t => new Date(t).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' });

function volgende() {
  const l = [...S.log].reverse(), k = l.find(x => x.w.some(w => w == 'A' || w == 'B')), b = l.find(x => x.w.some(w => w.startsWith('buik')));
  return { kracht: k && k.w.includes('A') ? 'B' : 'A', buik: b && b.w.includes('buikA') ? 'buikB' : 'buikA' };
}
// Geschatte seconden: 3,5 sec per herhaling, rust na elke set, 45 sec om te wisselen
const setDuur = d => (d.t == 'min' ? d.hi * 60 : d.t == 'sec' ? d.hi : d.t == 'm' ? 40 : (d.doel ? 12 : d.hi) * 3.5 * (d.per ? 2 : 1)) + d.rust;
const duur = x => { const { id, i, n } = uit(x), d = def(id, i, n); return d.sets * setDuur(d) + 45; };
const totaal = l => l.reduce((s, x) => s + duur(x), 0);
const warmVoor = k => k[0] == 'K' || k[0] == 'T' && S.plek == 'kb' ? 'warmkb' : k == 'T30' ? 'warmkort' : 'warm';
function stelSamen(k) {
  const pot = KEUZE[S.plek == 'kb' ? 'kb' : 'gym'], tijd = k.slice(1) * 60 - totaal(W[warmVoor(k)].oef), kant = {}, l = [];
  const laatst = id => S.log.findLastIndex(t => t.ex.some(e => e.id == id));
  for (const s in pot) { // wat je het langst niet deed komt eerst; na 'Andere oefeningen' is het willekeurig
    const a = pot[s].map(x => ({ ...uit(x), s, w: schud ? Math.random() : laatst(uit(x).id) })).sort((a, b) => a.w - b.w);
    kant[s] = a.map(({ w, ...x }) => ({ ...x, n: O[x.id].sets }));
  }
  for (const s of PLEKKEN) {
    if (s == 'explosief' && k == 'T30') continue;
    const n = (kant[s] || []).findIndex(x => totaal(l) + duur(x) <= tijd);
    if (n >= 0) l.push(...kant[s].splice(n, 1));
  }
  for (const x of l) { const y = { ...x, n: x.n + 1 }; if (x.n < 4 && totaal(l) - duur(x) + duur(y) <= tijd) x.n++; }
  const groep = x => ['trek', 'duw', 'benen'].includes(x.s) ? 1 : VOLGORDE.indexOf(x.s);
  return l.sort((a, b) => groep(a) - groep(b));
}
let schud = 0, plan = null;
function planVoor(k) { const h = k + S.plek + S.log.length + JSON.stringify(S.v) + schud; if (plan?.h != h) plan = { h, l: stelSamen(k) }; return plan.l; }
const oefVan = (x, k) => x[0] == 'T' ? planVoor(x) : W[x].oef;
function gekozen() {
  const v = volgende(), k = kies || v.kracht, b = k == 'buik' || !'KT'.includes(k[0]) && (buik ?? k == 'A');
  return { k, b, w: [...(k == 'buik' ? [] : [warmVoor(k), k]), ...(b ? [v.buik] : [])] };
}
function maakSets(id, i, n) {
  const d = def(id, i, n), o = vorige(id, i);
  return Array.from({ length: d.sets }, (_, n) => { const s = o && (o.sets[n] || o.sets.at(-1)); return { kg: s ? s.kg : d.kg ?? '', r: s ? s.r : d.doel ? '' : d.lo, ok: 0 }; });
}
const fig = (id, i, k = '') => `<svg class="fig ${k}" viewBox="0 0 200 150" data-id="${id}" data-i="${i}" role="img" aria-label="Voorbeeld van ${esc(O[id].v[i].naam)}"></svg>`;

function thuis() {
  const { k, b, w } = gekozen(), v = volgende();
  const knop = (id, t) => `<button data-kies="${id}" aria-pressed="${k == id}">${t}</button>`;
  main.className = 'thuis';
  main.innerHTML = `${tabs()}<header><h1>${k == 'buik' ? W[v.buik].naam : W[k].naam}${k != 'buik' && b ? ' + buik' : ''}</h1>
    <p>${W[k]?.sub ? W[k].sub + '. ' : k[0] == 'T' ? 'Automatisch samengesteld. ' : ''}${!kies ? 'Deze is nu aan de beurt. ' : ''}Duurt ongeveer ${Math.round(totaal(w.flatMap(x => oefVan(x))) / 60)} minuten.</p></header>
  <div class="keuze">${knop('A', 'Kracht A')}${knop('B', 'Kracht B')}${knop('buik', 'Alleen buik')}${['K1', 'K2', 'K3'].map(x => knop(x, W[x].naam)).join('')}</div>
  <h2>Op tijd</h2>
  <div class="keuze vijf">${TIJDEN.map(t => `<button data-kies="T${t}" aria-pressed="${k == 'T' + t}" aria-label="${t} minuten">${t}<small> min</small></button>`).join('')}</div>
  ${k[0] == 'T' ? `<div class="keuze twee"><button data-plek="gym" aria-pressed="${S.plek != 'kb'}">Gym</button><button data-plek="kb" aria-pressed="${S.plek == 'kb'}">Kettlebell</button></div><button class="stil" data-schud>Andere oefeningen</button>` : ''}
  ${k == 'buik' || 'KT'.includes(k[0]) ? '' : `<label class="aan"><input type="checkbox" id="buik" ${b ? 'checked' : ''}> ${W[v.buik].naam} erbij doen</label>`}
  <button class="groot" data-start>Start training</button>
  ${melding ? `<p class="meld" role="status">${esc(melding)}</p>` : ''}
  ${w.map(x => `<h2>${W[x].naam}</h2><ul class="lijst">${oefVan(x).map(x => { const { id, i, n } = uit(x), d = def(id, i, n); return `<li>${fig(id, d.i, 'mini')}<div><b>${d.naam}</b><span>${doel(d)}</span></div></li>`; }).join('')}</ul>`).join('')}`;
}
const tabs = () => `<nav class="tabs">${[['training', 'Training'], ['gewicht', 'Gewicht'], ['gedaan', 'Gedaan']].map(([id, t]) => `<button data-tab="${id}" ${tab == id ? 'aria-current="page"' : ''}>${t}</button>`).join('')}</nav>`;
const vandaag = () => new Date().toLocaleDateString('sv');
const dagNr = d => Math.round(Date.parse(d + 'T12:00:00Z') / 864e5);
const dag = (d, jaar) => new Date(d + 'T12:00:00').toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', ...(jaar && { year: 'numeric' }) });
const kg1 = n => n.toLocaleString('nl-NL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const plusmin = n => (Math.abs(n) < .05 ? '' : n > 0 ? '+' : '−') + kg1(Math.abs(n));
function perWeek(l) { // helling van de rechte lijn door de laatste 4 weken
  const eind = dagNr(l.at(-1).d), p = l.filter(m => eind - dagNr(m.d) <= 28).map(m => [dagNr(m.d), m.kg]);
  if (p.length < 3 || eind - p[0][0] < 7) return null;
  const x = p.reduce((s, q) => s + q[0], 0) / p.length, y = p.reduce((s, q) => s + q[1], 0) / p.length;
  return 7 * p.reduce((s, q) => s + (q[0] - x) * (q[1] - y), 0) / p.reduce((s, q) => s + (q[0] - x) ** 2, 0);
}
function grafiek() {
  const l = S.gw, B = Math.min(innerWidth, 560) - 32, H = 220, L = 38, R = 14, T = 14, O2 = 26, st = S.streef;
  const w = l.map(m => m.kg).concat(st || []), stap = [1, 2, 5, 10, 20, 50].find(s => (Math.max(...w) - Math.min(...w)) / s <= 4) || 100;
  let lo = Math.floor(Math.min(...w) / stap) * stap, hi = Math.ceil(Math.max(...w) / stap) * stap; if (hi - lo < 2 * stap) { hi += stap; if (hi - lo < 2 * stap) lo -= stap; }
  const a = dagNr(l[0].d), z = dagNr(l.at(-1).d), X = d => L + (dagNr(d) - a) / (z - a) * (B - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - O2);
  let s = ''; for (let v = lo; v <= hi; v += stap) s += `<line class="ras" x1="${L}" x2="${B - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
  if (st) s += `<line class="streef" x1="${L}" x2="${B - R}" y1="${Y(st)}" y2="${Y(st)}"/><text class="goud" x="${L + 4}" y="${Y(st) - 6}">Streefgewicht</text>`;
  s += `<text x="${L}" y="${H - 6}">${dag(l[0].d)}</text><text x="${B - R}" y="${H - 6}" text-anchor="end">${dag(l.at(-1).d)}</text>`;
  s += `<polyline class="lijn" points="${l.map(m => X(m.d).toFixed(1) + ',' + Y(m.kg).toFixed(1)).join(' ')}"/>`;
  const p = l.find(m => m.d == punt) || l.at(-1);
  if (l.length <= 31) s += l.map(m => `<circle class="stip" cx="${X(m.d)}" cy="${Y(m.kg)}" r="4"/>`).join('');
  s += `<circle class="stip nu" cx="${X(p.d)}" cy="${Y(p.kg)}" r="7"/>`;
  return `<p class="punt" aria-live="polite"><b>${kg1(p.kg)} kg</b> op ${dag(p.d, 1)}</p><svg id="grafiek" width="${B}" height="${H}" role="img" aria-label="Verloop van je gewicht, van ${kg1(l[0].kg)} naar ${kg1(l.at(-1).kg)} kg">${s}</svg>`;
}
function gewicht() {
  const l = S.gw, n = l.at(-1), e = l[0], w = n && perWeek(l), v = n && n.kg - e.kg, st = S.streef;
  main.className = 'thuis';
  main.innerHTML = `${tabs()}<header><h1>${n ? kg1(n.kg) + ' kg' : 'Gewicht'}</h1>
    <p>${!n ? 'Vul je eerste meting in. Je gewicht blijft alleen op dit toestel.' : l.length < 2 ? `Eerste meting op ${dag(n.d)}. Vanaf de tweede zie je hier je verloop.`
      : `${Math.abs(v) < .05 ? 'Gelijk gebleven' : plusmin(v) + ' kg'} sinds ${dag(e.d)}.${w == null ? '' : Math.abs(w) < .05 ? ' De laatste weken stabiel.' : ` Nu ongeveer ${plusmin(w)} kg per week.`}`}${n && st ? (n.kg > st + .05 ? ` Nog ${kg1(n.kg - st)} kg tot je streefgewicht.` : n.kg > st - .05 ? ' Je zit op je streefgewicht.' : ` Je zit ${kg1(st - n.kg)} kg onder je streefgewicht.`) : ''}</p></header>
  ${melding ? `<p class="meld" role="status">${esc(melding)}</p>` : ''}
  <form id="gwform" class="gwform"><label>Gewicht in kg<input id="gwkg" inputmode="decimal" autocomplete="off" placeholder="${n ? kg1(n.kg) : '80,0'}"></label>
    <label>Datum<input id="gwdag" type="date" value="${vandaag()}" max="${vandaag()}"></label><button class="groot">Bewaar gewicht</button></form>
  ${l.length > 1 ? grafiek() : ''}
  <p class="tipje">Weeg je op een vast moment, bijvoorbeeld 's ochtends voor het ontbijt. Een kilo schommeling per dag is normaal, dus kijk naar de lijn over weken.</p>
  <div class="gwform"><label>Streefgewicht in kg (mag leeg)<input id="streef" inputmode="decimal" autocomplete="off" value="${st ? esc(nl(st)) : ''}"></label></div>
  ${l.length ? `<h2>Metingen</h2><ul class="lijst">${l.map((m, i) => `<li><b>${kg1(m.kg)} kg</b><span>${dag(m.d, 1)}${i ? `, ${plusmin(m.kg - l[i - 1].kg)}` : ''}</span><button class="stil" data-gwwis="${esc(m.d)}">${wisId == 'g' + m.d ? 'Tik nog eens' : 'Verwijder'}</button></li>`).reverse().join('')}</ul>` : ''}`;
}
function gedaan() {
  main.className = 'thuis';
  main.innerHTML = `${tabs()}<h1>Gedaan</h1>
  ${melding ? `<p class="meld" role="status">${esc(melding)}</p>` : ''}
  ${S.log.length ? [...S.log].reverse().slice(0, 40).map(l => `<details><summary><b>${datum(l.d)}</b> ${l.w.filter(x => !x.startsWith('warm') || l.w.length == 1).map(x => W[x].naam).join(' + ')}</summary>
    <dl>${l.ex.map(e => { const d = def(e.id, e.i); return `<dt>${d.naam}</dt><dd>${setTekst(e, d)}</dd>`; }).join('')}</dl>
    <button class="stil" data-wis="${l.d}">${wisId == l.d ? 'Tik nog eens om te verwijderen' : 'Verwijder training'}</button></details>`).join('') : '<p>Nog geen trainingen. Na je eerste training zie je hier je gewichten en herhalingen terug.</p>'}
  <h2>Back-up</h2><p>Je trainingen en gewicht staan alleen op dit toestel. Bewaar af en toe een back-up.</p>
  <div class="keuze twee"><button data-export>Bewaar back-up</button><label class="knop">Zet terug<input type="file" id="import" accept=".json,application/json"></label></div>`;
}

function oefening() {
  const c = S.cur, e = c.ex[c.n], d = def(e.id, e.i, e.n), o = vorige(e.id, e.i), laatste = c.n == c.ex.length - 1;
  const kg = metKg(d), tijd = d.t == 'sec' || d.t == 'min';
  main.className = 'bezig';
  main.innerHTML = `<nav><button class="stil" data-stop>Sluit</button><span>${W[e.w].naam}, ${c.n + 1} van ${c.ex.length}</span><button class="stil" data-klaar>Klaar</button></nav>
  <div class="stap">${c.ex.map((x, n) => `<button data-n="${n}" aria-label="${esc(def(x.id, x.i).naam)}" class="${x.sets.every(s => s.ok) ? 'ok' : ''}" ${n == c.n ? 'aria-current="step"' : ''}></button>`).join('')}</div>
  <div class="beeld">${fig(e.id, e.i)}${d.noot ? `<small>${d.noot}</small>` : ''}<a href="https://www.youtube.com/results?search_query=${encodeURIComponent(d.zoek)}" target="_blank" rel="noopener noreferrer">Bekijk video</a></div>
  <h1>${d.naam}</h1><p class="doel">${doel(d)}</p>
  ${O[e.id].v.length > 1 && !e.vast ? `<div class="keuze twee">${O[e.id].v.map((v, i) => `<button data-var="${i}" aria-pressed="${i == e.i}">${i ? 'Alternatief' : 'Gym'}</button>`).join('')}</div>` : ''}
  <p>${d.tip}${e.w.startsWith('buik') ? ' Eerste twee weken: 2 sets.' : ''}</p>
  ${o ? `<p class="vorig">Vorige keer ${setTekst(o, d)}.${omhoog(o, d) ? `<b> Alles gehaald: ${d.t == 'sec' ? 'doe er 5 seconden bij' : d.t == 'reps' ? 'maak het iets zwaarder' : 'pak een stap zwaarder'}.</b>` : ''}</p>` : ''}
  <div class="sets ${kg ? '' : 'een'}">${e.sets.map((s, n) => `<div class="set ${s.ok ? 'ok' : ''}"><span>${n + 1}</span>
    ${kg ? veld(n, 'kg', s.kg, 'kg', 0.5) : ''}${veld(n, 'r', s.r, eenheid[d.t], tijd && d.t == 'sec' ? 5 : 1)}
    <button class="vink" data-ok="${n}" aria-pressed="${!!s.ok}" aria-label="Set ${n + 1} gedaan"><svg viewBox="0 0 24 24"><path d="M5 13l5 5 9-11"/></svg></button></div>`).join('')}</div>
  <div class="setknop"><button class="stil" data-min ${e.sets.length < 2 ? 'disabled' : ''}>Set minder</button><button class="stil" data-plus>Set erbij</button>${tijd ? '<button class="stil" data-stopwatch>Start stopwatch</button>' : ''}</div>
  <div class="onder"><button data-n="${c.n - 1}" ${c.n ? '' : 'disabled'}>Vorige</button>${laatste ? '<button class="hoofd" data-klaar>Training klaar</button>' : `<button class="hoofd" data-n="${c.n + 1}">Volgende: ${def(c.ex[c.n + 1].id, c.ex[c.n + 1].i).naam}</button>`}</div>`;
}
const veld = (n, k, v, u, st) => `<div class="veld"><button data-st="${-st}" data-k="${k}" data-s="${n}" aria-label="${u} minder">−</button><label><input inputmode="decimal" autocomplete="off" id="${k}${n}" data-k="${k}" data-s="${n}" value="${esc(nl(v))}" placeholder="–" aria-label="${u}, set ${n + 1}"><small>${u}</small></label><button data-st="${st}" data-k="${k}" data-s="${n}" aria-label="${u} meer">+</button></div>`;

function toon(top) {
  S.cur ? oefening() : ({ gewicht, gedaan }[tab] || thuis)();
  if (top) scrollTo(0, 0);
  figs = [...document.querySelectorAll('.fig')]; beweeg(performance.now(), 1);
}
let figs = [], vorigF = 0;
const stil = matchMedia('(prefers-reduced-motion: reduce)');
function beweeg(t, een) {
  if (een || t - vorigF > 33) {
    if (!een) vorigF = t;
    for (const f of figs) {
      const mini = f.classList.contains('mini');
      if (mini && !een) continue;
      f.innerHTML = teken(O[f.dataset.id].v[f.dataset.i], mini || stil.matches ? 1 : t / 1300);
    }
  }
  if (!een) requestAnimationFrame(n => beweeg(n));
}

const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function piep() {
  navigator.vibrate?.([200, 100, 200]);
  try { const o = ac.createOscillator(), g = ac.createGain(); o.connect(g).connect(ac.destination); o.frequency.value = 880; g.gain.value = .25; o.start(); o.stop(ac.currentTime + .35); } catch {}
}
function tik() {
  const b = $('#klok'); b.hidden = !klok;
  document.body.classList.toggle('metklok', !!klok);
  if (!klok) return;
  if (klok.op) { b.querySelector('b').textContent = mmss(Math.floor((Date.now() - klok.op) / 1000)); return; }
  const r = Math.ceil((klok.tot - Date.now()) / 1000);
  if (r <= 0) { klok = null; piep(); return tik(); }
  b.querySelector('b').textContent = mmss(r); b.style.setProperty('--p', r / klok.duur);
}
function startKlok(k) {
  klok = k; const b = $('#klok'); b.style.setProperty('--p', 1);
  b.querySelector('span').textContent = k.op ? 'Bezig' : 'Rust';
  b.innerHTML = b.innerHTML; b.querySelector('[data-erbij]').hidden = !!k.op; b.querySelector('[data-over]').textContent = k.op ? 'Stop' : 'Sla over'; tik();
}
async function wakker() { try { slot = S.cur ? await navigator.wakeLock.request('screen') : (slot?.release(), null); } catch {} }

function stopwatchKlaar() {
  const e = S.cur.ex[klok.n], d = def(e.id, e.i), sec = Math.round((Date.now() - klok.op) / 1000), i = e.sets.findIndex(s => !s.ok);
  const s = i < 0 ? e.sets.at(-1) : e.sets[i];
  s.r = d.t == 'min' ? Math.max(1, Math.round(sec / 60)) : sec; s.ok = 1; klok = null; bewaar();
  if (d.rust) startKlok({ tot: Date.now() + d.rust * 1000, duur: d.rust });
  tik(); toon();
}
function klaar() {
  const c = S.cur, ex = c.ex.map(e => ({ id: e.id, i: e.i, w: e.w, sets: e.sets.filter(s => s.ok && s.r !== '').map(s => ({ kg: s.kg, r: s.r })) })).filter(e => e.sets.length);
  if (ex.length) { S.log.push({ d: Date.now(), w: [...new Set(ex.map(e => e.w))], ex: ex.map(({ w, ...e }) => e) }); melding = 'Training opgeslagen. Goed gedaan.'; }
  else melding = 'Er waren geen sets afgevinkt, dus er is niets opgeslagen.';
  S.cur = null; klok = null; kies = buik = null; bewaar(); tik(); wakker(); toon(1);
}
const kgOk = v => { const n = getal(v); return n >= 30 && n <= 300 ? Math.round(n * 10) / 10 : null; };
function leesGewicht(t) {
  const j = JSON.parse(t);
  return { gw: (Array.isArray(j.gw) ? j.gw : []).map(m => ({ d: String(m.d), kg: kgOk(m.kg) })).filter(m => /^\d{4}-\d\d-\d\d$/.test(m.d) && dagNr(m.d) > 0 && m.kg), streef: kgOk(j.streef) };
}
function leesBackup(t) {
  const j = JSON.parse(t); if (!Array.isArray(j.log)) throw 0;
  return j.log.map(l => ({ d: Number(l.d), w: l.w.filter(w => Object.hasOwn(W, w)), ex: l.ex.filter(e => Object.hasOwn(O, e.id) && O[e.id].v[e.i]).map(e => ({ id: e.id, i: Number(e.i), sets: e.sets.map(s => ({ kg: getal(s.kg), r: getal(s.r) })) })) })).filter(l => l.d > 0 && l.ex.length);
}

document.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b || b.disabled) return;
  const q = b.dataset, c = S.cur, e = c && c.ex[c.n];
  try { ac ||= new AudioContext(); ac.resume(); } catch {}
  if (!('wis' in q) && !('gwwis' in q)) wisId = null;
  if ('over' in q) { if (klok?.op) return stopwatchKlaar(); klok = null; return tik(); }
  if ('erbij' in q) { klok.tot += 15000; klok.duur += 15; return tik(); }
  if (q.tab) { tab = q.tab; melding = ''; punt = null; return toon(1); }
  if (q.gwwis) { if (wisId == 'g' + q.gwwis) { S.gw = S.gw.filter(m => m.d != q.gwwis); wisId = punt = null; melding = ''; bewaar(); toon(); } else { wisId = 'g' + q.gwwis; b.textContent = 'Tik nog eens'; } return; }
  if (q.kies) { kies = q.kies; buik = null; schud = 0; melding = ''; return toon(); }
  if (q.plek) { S.plek = q.plek; schud = 0; bewaar(); return toon(); }
  if ('schud' in q) { schud++; return toon(); }
  if ('start' in q) {
    const { w } = gekozen(); melding = '';
    S.cur = { n: 0, ex: w.flatMap(x => oefVan(x).map(o => { const { id, i, vast, n } = uit(o); return { id, i, vast, n, w: x, sets: maakSets(id, i, n) }; })) };
    navigator.storage?.persist?.().catch(() => {}); bewaar(); wakker(); return toon(1);
  }
  if ('wis' in q) { if (wisId == q.wis) { S.log = S.log.filter(l => l.d != q.wis); wisId = null; bewaar(); toon(); } else { wisId = q.wis; b.textContent = 'Tik nog eens om te verwijderen'; } return; }
  if ('export' in q) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ log: S.log, gw: S.gw, streef: S.streef })], { type: 'application/json' }));
    a.download = `training-${new Date().toLocaleDateString('sv')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return;
  }
  if (!c) return;
  if ('klaar' in q) { if (klok?.op) stopwatchKlaar(); return klaar(); }
  if ('stop' in q) { // open training blijft niet hangen: afgevinkte sets worden bewaard
    return c.ex.some(e => e.sets.some(s => s.ok)) ? klaar() : (S.cur = null, klok = null, bewaar(), tik(), wakker(), toon(1));
  }
  if (q.n) { if (klok?.op) stopwatchKlaar(); c.n = +q.n; bewaar(); return toon(1); }
  if (q.var) { if (+q.var == e.i) return; e.i = S.v[e.id] = +q.var; e.sets = maakSets(e.id, e.i, e.n); if (klok?.op) klok = null; bewaar(); tik(); return toon(); }
  if (q.st) {
    const s = e.sets[q.s], v = Math.max(0, Math.round(((+s[q.k] || 0) + +q.st) * 100) / 100); s[q.k] = v;
    $(`#${q.k}${q.s}`).value = nl(v); return bewaar();
  }
  if (q.ok) {
    const s = e.sets[q.ok], d = def(e.id, e.i);
    if (!s.ok && s.r === '') { $(`#r${q.ok}`).focus(); return; }
    s.ok = s.ok ? 0 : 1; const nog = e.sets[+q.ok + 1];
    if (s.ok && nog && !nog.ok && metKg(d)) nog.kg = s.kg;
    if (s.ok && d.rust) startKlok({ tot: Date.now() + d.rust * 1000, duur: d.rust });
    bewaar(); return toon();
  }
  if ('plus' in q) { e.sets.push({ ...e.sets.at(-1), ok: 0 }); bewaar(); return toon(); }
  if ('min' in q) { e.sets.pop(); bewaar(); return toon(); }
  if ('stopwatch' in q) return startKlok({ op: Date.now(), n: c.n });
});
document.addEventListener('input', ev => { const q = ev.target.dataset; if (S.cur && q.k) { S.cur.ex[S.cur.n].sets[q.s][q.k] = getal(ev.target.value); bewaar(); } });
document.addEventListener('focusin', ev => ev.target.matches('.veld input') && ev.target.select());
document.addEventListener('change', async ev => {
  if (ev.target.id == 'buik') { buik = ev.target.checked; toon(); }
  if (ev.target.id == 'streef') { const v = ev.target.value.trim(); S.streef = v ? kgOk(v) : null; melding = v && !S.streef ? 'Vul een streefgewicht in tussen 30 en 300 kg, of laat het leeg.' : ''; bewaar(); toon(); }
  if (ev.target.id == 'import') {
    try {
      const tekst = await ev.target.files[0].text(), g = leesGewicht(tekst), dagen = new Set(S.gw.map(m => m.d)), gbij = g.gw.filter(m => !dagen.has(m.d)), n = leesBackup(tekst), heb = new Set(S.log.map(l => l.d)), bij = n.filter(l => !heb.has(l.d));
      S.log = [...S.log, ...bij].sort((a, b) => a.d - b.d); melding = `Back-up teruggezet: ${bij.length} ${bij.length == 1 ? 'training' : 'trainingen'} en ${gbij.length} ${gbij.length == 1 ? 'gewichtsmeting' : 'gewichtsmetingen'} toegevoegd.`;
      S.gw = [...S.gw, ...gbij].sort((a, b) => a.d < b.d ? -1 : 1); S.streef ||= g.streef; bewaar();
    } catch { melding = 'Dit bestand is geen back-up van deze app.'; }
    toon(1);
  }
});
document.addEventListener('submit', ev => {
  ev.preventDefault(); const kg = kgOk($('#gwkg').value), d = $('#gwdag').value || vandaag();
  if (!kg || d > vandaag()) { melding = kg ? 'Kies vandaag of een eerdere datum.' : 'Vul een gewicht in tussen 30 en 300 kg.'; const w = $('#gwkg').value; toon(); $('#gwkg').value = w; $('#gwdag').value = d; return; }
  const was = S.gw.some(m => m.d == d); S.gw = [...S.gw.filter(m => m.d != d), { d, kg }].sort((a, b) => a.d < b.d ? -1 : 1);
  punt = d; melding = `${was ? 'Meting aangepast' : 'Bewaard'}: ${kg1(kg)} kg op ${dag(d)}.`; navigator.storage?.persist?.().catch(() => {}); bewaar(); toon(1);
});
// Tik of sleep over de grafiek om een meting af te lezen
const wijs = ev => {
  const g = ev.target.closest?.('#grafiek'); if (!g || ev.type == 'pointermove' && ev.pointerType == 'touch' && !ev.isPrimary) return;
  const x = ev.clientX - g.getBoundingClientRect().left, l = S.gw, a = dagNr(l[0].d), z = dagNr(l.at(-1).d), t = a + (x - 38) / (g.clientWidth - 52) * (z - a);
  const p = l.reduce((b, m) => Math.abs(dagNr(m.d) - t) < Math.abs(dagNr(b.d) - t) ? m : b).d;
  if (p != punt) { punt = p; const h = document.createElement('div'); h.innerHTML = grafiek(); $('.punt').innerHTML = h.querySelector('.punt').innerHTML; g.innerHTML = h.querySelector('svg').innerHTML; }
};
document.addEventListener('pointerdown', wijs); document.addEventListener('pointermove', wijs);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { wakker(); tik(); } });
setInterval(tik, 250); toon(); tik(); wakker(); requestAnimationFrame(n => beweeg(n));
if (location.protocol == 'https:') navigator.serviceWorker?.register('sw.js?v=5').catch(() => {});
