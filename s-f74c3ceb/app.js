// Gegevens staan in Supabase, per account. Alleen wie is ingelogd kan zijn eigen regels lezen en wijzigen (RLS).
// De sleutel hieronder is de publieke; die mag in de pagina staan.
// maanden/2027-01: { dagen: { '2027-01-02': 8400 }, doel: { dag, gem, tot } } (doel geldt vanaf die maand)
// gewicht/2027: { kg: { '2027-01-02': 82.4 } }, instellingen/gewicht: { streef }. Verwijderd = null.
// De trainingsapp op hetzelfde domein gebruikt 'training1'; die lezen we alleen.
const API = 'https://oidlgxkvwisgmisqmdmb.supabase.co', PUB = 'sb_publishable_bhz_RFN3XdDuSt3IjipBRw_FbZDt0HG';
const $ = s => document.querySelector(s), main = $('main');
let S = { st: {}, doelen: {}, gw: [], streef: null };
const vandaag = () => new Date().toLocaleDateString('sv');
let tab = 'stappen', dagNu = vandaag(), maand = dagNu.slice(0, 7), dagKies = dagNu, punt = null, wisId = null, melding = '';
let live = false, status = '', wacht = 0, rij = Promise.resolve(), bron = {}, sessie = null, verversing = null;
const lees = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const leg = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const weg = () => { sessie = null; live = false; bron = {}; leg('stappen-sessie', null); leg('stappen-kopie', null); bouw(); };
async function vraag(pad, body, token) {
  const a = await fetch(API + pad, { method: body ? 'POST' : 'GET', cache: 'no-store', signal: AbortSignal.timeout(15000), headers: { apikey: PUB, 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body) });
  const t = await a.text(); if (!a.ok) throw { http: a.status }; return t ? JSON.parse(t) : null;
}
const neem = s => { sessie = { a: s.access_token, r: s.refresh_token, tot: Date.now() + s.expires_in * 1000 }; leg('stappen-sessie', sessie); };
async function token() { // vernieuwt de sessie op tijd, één keer tegelijk
  if (!sessie) throw { uit: 1 };
  if (sessie.tot - Date.now() < 60000) await (verversing ||= (async () => {
    const nieuwer = lees('stappen-sessie'); if (nieuwer?.tot > sessie.tot + 1000) { sessie = nieuwer; if (sessie.tot - Date.now() > 60000) return; }
    try { const s = await vraag('/auth/v1/token?grant_type=refresh_token', { refresh_token: sessie.r }); if (!sessie) throw { uit: 1 }; neem(s); }
    catch (e) { if ([400, 401, 403].includes(e.http)) { weg(); throw { uit: 1 }; } throw e; }
  })().finally(() => verversing = null));
  return sessie.a;
}
const api = async (pad, body) => vraag('/rest/v1/' + pad, body, await token());
function samen(a, b) { const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] == 'object' ? samen(o[k] || {}, b[k]) : b[k]; return o; }
const uitgelogd = () => { weg(); status = ''; melding = 'Je bent uitgelogd. Log opnieuw in.'; toon(1); };
let bezig = false;
async function haal() {
  if (bezig || wacht || !sessie) return; bezig = true;
  try {
    const l = await api('stappen?select=pad,data'); if (wacht || !sessie) return;
    bron = Object.fromEntries(l.map(x => [x.pad, x.data])); leg('stappen-kopie', bron);
    const was = status, oud = JSON.stringify(S), eerst = !live; live = true; status = ''; bouw();
    if (eerst || was || oud != JSON.stringify(S)) ververs();
  } catch (e) {
    if (e.uit || e.http == 401) return uitgelogd();
    status = 'Geen verbinding. Wat je ziet kan verouderd zijn.'; live = false; ververs();
  } finally { bezig = false; }
}
function bouw() { // S opbouwen uit wat de database gaf
  const st = {}, doelen = {}, gw = [];
  const van = s => Object.entries(bron).filter(([p]) => p.startsWith(s + '/')).map(([p, d]) => [p.slice(s.length + 1), d]);
  for (const [m, d] of van('maanden')) {
    for (const [x, v] of Object.entries(d.dagen || {})) if (datumOk(x) && Number.isFinite(v)) st[x] = v;
    if (d.doel) doelen[m] = d.doel;
  }
  for (const [, d] of van('gewicht')) for (const [x, v] of Object.entries(d.kg || {})) if (datumOk(x) && Number.isFinite(v)) gw.push({ d: x, kg: v });
  S = { st, doelen, gw: opDatum(gw), streef: bron['instellingen/gewicht']?.streef || null };
}
// Schrijven: één tegelijk, op volgorde. Alleen de gewijzigde velden gaan mee.
function bewaar(pad, d) {
  wacht++;
  rij = rij.then(async () => {
    const doe = () => api('rpc/stappen_bewaar', { p_pad: pad, p_data: d });
    let mis = null;
    try { await doe(); } catch (e) { mis = e; if (!e.uit && (!e.http || e.http >= 500)) { await new Promise(r => setTimeout(r, 700)); try { await doe(); mis = null; } catch (x) { mis = x; } } }
    if (!mis) { bron[pad] = samen(bron[pad] || {}, d); leg('stappen-kopie', bron); }
    wacht--;
    if (mis?.uit || mis?.http == 401) return uitgelogd();
    if (mis) { $('#confetti')?.remove(); melding = 'Niet opgeslagen. Controleer je verbinding en probeer het nog eens.'; }
    if (mis || !wacht) { const oud = JSON.stringify(S); bouw(); if (mis || oud != JSON.stringify(S)) ververs(); }
  });
}
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const nl = n => Math.round(n).toLocaleString('nl-NL');
const kort = n => n < 1000 ? n : (Math.floor(n / 100) / 10).toLocaleString('nl-NL', { maximumFractionDigits: n < 1e5 ? 1 : 0 }) + 'k';
const stapOk = (v, max = 2e5) => { v = String(v).trim(); return /^(\d+|\d{1,3}([. ]\d{3})+)$/.test(v) && +v.replace(/\D/g, '') <= max ? +v.replace(/\D/g, '') : null; };
const datumOk = d => /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d)) && new Date(d + 'T12:00:00Z').toISOString().slice(0, 10) == d;
const dagNr = d => Math.round(Date.parse(d + 'T12:00:00Z') / 864e5);
const dag = (d, jaar) => new Date(d + 'T12:00:00').toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', ...(jaar && { year: 'numeric' }) });
const dagLang = d => new Date(d + 'T12:00:00').toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
const mNaam = (m, jaar = 1) => new Date(m + '-01T12:00:00').toLocaleDateString('nl-NL', { month: 'long', ...(jaar && { year: 'numeric' }) });
const mDagen = m => new Date(+m.slice(0, 4), +m.slice(5), 0).getDate();
const mPlus = (m, n) => { const d = new Date(+m.slice(0, 4), +m.slice(5) - 1 + n, 1, 12); return d.toLocaleDateString('sv').slice(0, 7); };
const groot1 = s => s[0].toUpperCase() + s.slice(1);

function doelVan(m) { // laatste doel tot en met deze maand; voor oudere maanden het eerste doel
  const k = Object.keys(S.doelen).sort(), n = k.filter(x => x <= m).at(-1) ?? k[0], d = S.doelen[n] || {};
  return { ...d, gemDoel: d.gem || d.dag || null, totDoel: d.tot || (d.gem || d.dag || 0) * mDagen(m) || null };
}
function cijfers(m) {
  const v = Object.keys(S.st).filter(d => d.startsWith(m)).map(d => S.st[d]), tot = v.reduce((a, b) => a + b, 0), D = doelVan(m);
  return { n: v.length, tot, gem: v.length ? tot / v.length : 0, gehaald: D.dag ? v.filter(x => x >= D.dag).length : 0, D };
}
const tabs = () => `<nav class="tabs">${[['stappen', 'Stappen'], ['gewicht', 'Gewicht'], ['maanden', 'Maanden']].map(([id, t]) => `<button data-tab="${id}" ${tab == id ? 'aria-current="page"' : ''}>${t}</button>`).join('')}</nav>`;
const meld = () => status ? `<p class="meld" role="status">${esc(status)}</p>` : melding ? `<p class="meld" role="status">${esc(melding)}</p>` : '';

// Het pad loopt door de heuvels; de wandelaar staat op het deel van je maanddoel dat je gehad hebt
const padX = t => 24 + t * 312, padY = t => 104 - 30 * t - 9 * Math.sin(t * Math.PI * 3);
function landschap(p) {
  const punten = (a, b) => Array.from({ length: 41 }, (_, i) => a + (b - a) * i / 40).map(t => `${padX(t).toFixed(1)},${padY(t).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 360 132" role="img" aria-label="${p == null ? 'Nog geen maanddoel' : Math.floor(p * 100) + '% van je maanddoel'}">
  <circle cx="284" cy="52" r="42" fill="#ffe8cf"/>
  <path d="M0 70Q60 30 130 62T260 58T360 44V132H0Z" fill="#ffa0bd"/><path d="M0 92Q80 62 170 84T360 62V132H0Z" fill="#d3a8ea"/><path d="M0 122Q70 104 150 112T360 92V132H0Z" fill="#fff3ee"/>
  ${p == null ? '' : `<polyline points="${punten(0, 1)}" fill="none" stroke="#6b2f8f" stroke-width="3" stroke-dasharray="1 8" stroke-linecap="round"/>
  ${p > 0 ? `<polyline points="${punten(0, Math.min(p, 1))}" fill="none" stroke="#6b2f8f" stroke-width="5" stroke-linecap="round"/>` : ''}
  <path d="M${padX(1)} ${padY(1)}v-26l16 6-16 7" fill="#ff8a3d" stroke="#6b2f8f" stroke-width="2.5" stroke-linejoin="round"/>
  <circle cx="${padX(Math.min(p, 1))}" cy="${padY(Math.min(p, 1))}" r="8" fill="#ff8a3d" stroke="#6b2f8f" stroke-width="3"/>`}</svg>`;
}
const KLEUR = ['#ff8f45', '#ee6fa5', '#a66bd0', '#ffd166', '#ff6f7d'];
const slinger = () => { // hangt boven de maand als de gekozen dag gehaald is
  const y = x => 4 + 26 * Math.abs(Math.sin(x / 120 * Math.PI));
  return `<svg id="slinger" viewBox="0 0 360 52" aria-hidden="true"><path d="M${Array.from({ length: 73 }, (_, i) => `${i * 5} ${y(i * 5).toFixed(1)}`).join('L')}" fill="none" stroke="#6b2f8f" stroke-width="1.5"/>${Array.from({ length: 15 }, (_, i) => { const x = 12 + i * 24; return `<path d="M${x - 8} ${y(x - 8).toFixed(1)}L${x + 8} ${y(x + 8).toFixed(1)}L${x} ${(y(x) + 19).toFixed(1)}Z" fill="${KLEUR[i % 5]}"/>`; }).join('')}</svg>`;
};
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $('#confetti')?.remove(); const v = document.createElement('div'); v.id = 'confetti'; v.setAttribute('aria-hidden', 'true'); document.body.append(v);
  for (let i = 0; i < 110; i++) {
    const s = document.createElement('i'), zij = Math.random() * 160 - 80; s.style.cssText = `left:${Math.random() * 100}%;background:${KLEUR[i % 5]}`; v.append(s);
    s.animate([{ transform: 'none' }, { transform: `translate(${zij}px,${innerHeight + 50}px) rotate(${Math.random() * 1400 - 700}deg) rotateX(${Math.random() * 1400}deg)` }], { duration: 2200 + Math.random() * 1800, delay: Math.random() * 900, easing: 'cubic-bezier(.3,.2,.7,1)', fill: 'both' });
  }
  setTimeout(() => v.remove(), 5200);
}
function stand(c) {
  const { D } = c, m = maand, nuM = dagNu.slice(0, 7);
  if (!D.totDoel) return 'Stel hieronder je doel in.';
  const rest = D.totDoel - c.tot;
  if (rest <= 0) return `Maanddoel van ${nl(D.totDoel)} gehaald.`;
  if (m < nuM) return `${nl(rest)} onder je maanddoel van ${nl(D.totDoel)}.`;
  const over = mDagen(m) - +dagNu.slice(8) + (dagNu in S.st ? 0 : 1);
  return `stappen van ${nl(D.totDoel)}. ${over ? `Nog ${nl(Math.ceil(rest / over))} per dag nodig.` : `Nog ${nl(rest)} te gaan.`}`;
}
function kalender(D) {
  const leeg = (new Date(maand + '-01T12:00:00').getDay() + 6) % 7;
  return `<div class="kal">${['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map(x => `<small aria-hidden="true">${x}</small>`).join('')}${'<span></span>'.repeat(leeg)}${Array.from({ length: mDagen(maand) }, (_, i) => {
    const d = `${maand}-${String(i + 1).padStart(2, '0')}`, v = S.st[d], ok = v != null && D.dag && v >= D.dag;
    return `<button data-dag="${d}" ${d > dagNu ? 'disabled' : ''} class="${ok ? 'ok ' : ''}${d == dagNu ? 'nu ' : ''}${d == dagKies ? 'kies' : ''}" aria-pressed="${d == dagKies}" aria-label="${dagLang(d)}: ${v == null ? 'niet ingevuld' : nl(v) + ' stappen' + (ok ? ', doel gehaald' : '')}">${v && D.dag && !ok ? `<i style="height:${v / D.dag * 100}%"></i>` : ''}<span>${i + 1}${ok ? ' ✓' : ''}</span><b>${v == null ? '' : kort(v)}</b></button>`;
  }).join('')}</div>`;
}
function stappen() {
  const c = cijfers(maand), { D } = c, v = S.st[dagKies], kaal = mNaam(maand, 0), feest = D.dag && v >= D.dag;
  main.innerHTML = `${tabs()}<header class="top ${feest ? 'feest' : ''}">${feest ? slinger() : ''}<div class="maand"><button data-m="-1" aria-label="Vorige maand">‹</button><b>${groot1(mNaam(maand))}</b><button data-m="1" aria-label="Volgende maand" ${maand >= dagNu.slice(0, 7) ? 'disabled' : ''}>›</button></div>
    <h1>${nl(c.tot)}</h1><p>${c.tot && !D.totDoel ? 'stappen in totaal. ' : ''}${stand(c)}</p>${landschap(D.totDoel ? c.tot / D.totDoel : null)}</header>
  <div class="cijfers"><div><b>${c.n ? nl(c.gem) : '–'}</b><span>gemiddeld per dag${D.gemDoel ? `, doel ${nl(D.gemDoel)}` : ''}</span></div>
    <div><b>${D.dag ? `${c.gehaald} van ${c.n}` : c.n}</b><span>${D.dag ? 'ingevulde dagen dagdoel gehaald' : 'dagen ingevuld'}</span></div></div>
  ${meld()}
  <form id="stform"><label>Stappen<input id="stn" inputmode="numeric" autocomplete="off" placeholder="8.000" value="${v == null ? '' : nl(v)}"></label>
    <label>Datum<input id="stdag" type="date" value="${dagKies}" max="${dagNu}"></label><button class="groot">${v == null ? 'Bewaar stappen' : 'Pas stappen aan'}</button>
    ${v == null ? '' : `<button type="button" class="stil" data-stwis="${dagKies}">Verwijder ${dag(dagKies)}</button>`}</form>
  ${kalender(D)}
  <p class="tipje">Tik op een dag om die in te vullen of aan te passen.${D.dag ? ' Oranje met een vinkje is dagdoel gehaald.' : ''}</p>
  <h2>Doelen vanaf ${kaal}</h2>
  <form id="doelform"><label class="breed">Stappen per dag<input id="ddag" inputmode="numeric" autocomplete="off" placeholder="10.000" value="${D.dag ? nl(D.dag) : ''}"></label>
    <label>Gemiddeld per dag<input id="dgem" inputmode="numeric" autocomplete="off" placeholder="${D.dag ? nl(D.dag) : 'mag leeg'}" value="${D.gem ? nl(D.gem) : ''}"></label>
    <label>Totaal per maand<input id="dtot" inputmode="numeric" autocomplete="off" placeholder="${D.gemDoel ? nl(D.gemDoel * mDagen(maand)) : 'mag leeg'}" value="${D.tot ? nl(D.tot) : ''}"></label><button class="groot">Bewaar doelen</button></form>
  <p class="tipje">Gemiddeld en totaal mogen leeg blijven. Dan rekent de app ze uit met je dagdoel. Doelen blijven gelden tot je ze in een latere maand verandert.</p>`;
}

const kg1 = n => n.toLocaleString('nl-NL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const plusmin = n => (Math.abs(n) < .05 ? '' : n > 0 ? '+' : '−') + kg1(Math.abs(n));
const kgOk = v => { const s = String(v ?? '').trim().replace(',', '.'), n = /^\d+(\.\d+)?$/.test(s) ? +s : 0; return n >= 30 && n <= 300 ? Math.round(n * 10) / 10 : null; };
const gwLijst = l => (Array.isArray(l) ? l : []).map(m => ({ d: String(m?.d), kg: kgOk(m?.kg) })).filter(m => datumOk(m.d) && m.kg);
const opDatum = l => l.sort((a, b) => a.d < b.d ? -1 : 1);
function voegGw(l) { const heb = new Set(S.gw.map(m => m.d)), bij = l.filter(m => !heb.has(m.d) && heb.add(m.d)); S.gw = opDatum([...S.gw, ...bij]); return bij.length; }
function uitTraining() { // alleen lezen
  try { const t = JSON.parse(localStorage.getItem('training1') || '{}'), heb = new Set(S.gw.map(m => m.d)); return { l: gwLijst(t.gw).filter(m => !heb.has(m.d)), streef: kgOk(t.streef) }; } catch { return { l: [] }; }
}
function perWeek(l) { // helling van de rechte lijn door de laatste 4 weken
  const eind = dagNr(l.at(-1).d), p = l.filter(m => eind - dagNr(m.d) <= 28).map(m => [dagNr(m.d), m.kg]);
  if (p.length < 3 || eind - p[0][0] < 7) return null;
  const x = p.reduce((s, q) => s + q[0], 0) / p.length, y = p.reduce((s, q) => s + q[1], 0) / p.length;
  return 7 * p.reduce((s, q) => s + (q[0] - x) * (q[1] - y), 0) / p.reduce((s, q) => s + (q[0] - x) ** 2, 0);
}
function grafiek() {
  const l = S.gw, B = Math.min(document.documentElement.clientWidth, 560) - 32, H = 220, L = 38, R = 14, T = 14, O = 26, st = S.streef;
  const w = l.map(m => m.kg).concat(st || []), stap = [1, 2, 5, 10, 20, 50].find(s => (Math.max(...w) - Math.min(...w)) / s <= 4) || 100;
  let lo = Math.floor(Math.min(...w) / stap) * stap, hi = Math.ceil(Math.max(...w) / stap) * stap; if (hi - lo < 2 * stap) { hi += stap; if (hi - lo < 2 * stap) lo -= stap; }
  const a = dagNr(l[0].d), z = dagNr(l.at(-1).d), X = d => L + (dagNr(d) - a) / (z - a) * (B - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - O);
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
  const l = S.gw, n = l.at(-1), e = l[0], w = n && perWeek(l), v = n && n.kg - e.kg, st = S.streef, tr = uitTraining().l.length;
  main.innerHTML = `${tabs()}<header class="kop"><h1>${n ? kg1(n.kg) + ' kg' : 'Gewicht'}</h1>
    <p>${!n ? 'Vul je eerste meting in.' : l.length < 2 ? `Eerste meting op ${dag(n.d)}. Vanaf de tweede zie je hier je verloop.`
      : `${Math.abs(v) < .05 ? 'Gelijk gebleven' : plusmin(v) + ' kg'} sinds ${dag(e.d)}.${w == null ? '' : Math.abs(w) < .05 ? ' De laatste weken stabiel.' : ` Nu ongeveer ${plusmin(w)} kg per week.`}`}${n && st ? (n.kg > st + .05 ? ` Nog ${kg1(n.kg - st)} kg tot je streefgewicht.` : n.kg > st - .05 ? ' Je zit op je streefgewicht.' : ` Je zit ${kg1(st - n.kg)} kg onder je streefgewicht.`) : ''}</p></header>
  ${meld()}
  ${tr ? `<button data-training style="width:100%">Neem ${tr} ${tr == 1 ? 'meting' : 'metingen'} over uit je trainingsapp</button>` : ''}
  <form id="gwform"><label>Gewicht in kg<input id="gwkg" inputmode="decimal" autocomplete="off" placeholder="${n ? kg1(n.kg) : '80,0'}"></label>
    <label>Datum<input id="gwdag" type="date" value="${dagNu}" max="${dagNu}"></label><button class="groot">Bewaar gewicht</button></form>
  ${l.length > 1 ? `<div id="graf">${grafiek()}</div>` : ''}
  <p class="tipje">Weeg je op een vast moment, bijvoorbeeld 's ochtends voor het ontbijt. Een kilo schommeling per dag is normaal, dus kijk naar de lijn over weken.</p>
  <form id="streefform" style="align-items:end"><label>Streefgewicht in kg<input id="streef" inputmode="decimal" autocomplete="off" placeholder="mag leeg" value="${st ? kg1(st) : ''}"></label><button style="height:56px">Bewaar</button></form>
  ${l.length ? `<h2>Metingen</h2><ul class="lijst">${l.map((m, i) => `<li><b>${kg1(m.kg)} kg</b><span>${dag(m.d, 1)}${i ? `, ${plusmin(m.kg - l[i - 1].kg)}` : ''}</span><button class="stil" data-gwwis="${m.d}">Verwijder</button></li>`).reverse().join('')}</ul>` : ''}`;
}
function maanden() {
  const l = [...new Set(Object.keys(S.st).map(d => d.slice(0, 7)))].sort().reverse().map(m => ({ m, ...cijfers(m) })), max = Math.max(1, ...l.map(x => x.tot));
  main.innerHTML = `${tabs()}<header class="kop"><h1>Maanden</h1><p>${l.length ? `${nl(l.reduce((s, x) => s + x.tot, 0))} stappen in totaal. Tik op een maand om hem te openen.` : 'Nog geen stappen ingevuld. Elke maand komt hier onder elkaar te staan.'}</p></header>
  ${meld()}
  ${l.map(x => `<button class="mnd" data-open="${x.m}"><span>${groot1(mNaam(x.m))}<b>${nl(x.tot)}</b></span><i style="width:${x.tot / max * 100}%"></i><small>Gemiddeld ${nl(x.gem)} per dag${x.D.dag ? `, ${x.gehaald} van ${x.n} dagen gehaald` : ''}</small></button>`).join('')}
  <p style="margin-top:28px"><button data-uit>Log uit</button></p>`;
}
function inlog() {
  main.innerHTML = `<header class="top" style="padding-top:40px"><h1 style="font-size:44px">Stappen</h1><p>Log in met hetzelfde account als je Maandbudget.</p>${landschap(null).replace('Nog geen maanddoel', 'Heuvels bij zonsondergang')}</header>
  ${meld()}<form id="inform"><label class="breed">E-mailadres<input id="inmail" type="email" autocomplete="username" required></label><label class="breed">Wachtwoord<input id="inww" type="password" autocomplete="current-password" required></label><button class="groot">Log in</button></form>`;
}
// Opnieuw tekenen na nieuws uit de database, zonder te wissen wat je aan het typen bent
const getypt = () => [...document.querySelectorAll('input[id]')].filter(i => i.value != i.defaultValue).map(i => [i.id, i.value]);
const vulIn = l => { for (const [id, v] of l) { const i = $('#' + id); if (i) i.value = v; } };
function ververs() { const l = getypt(), f = document.activeElement?.id; toon(); vulIn(l); if (f) document.getElementById(f)?.focus({ preventScroll: true }); }
function toon(top) { (sessie ? { stappen, gewicht, maanden }[tab] : inlog)(); if (top) scrollTo(0, 0); }
function zeker(b, id) { if (wisId == id) { wisId = null; return true; } wisId = id; b.textContent = 'Tik nog eens'; }

document.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b || b.disabled) return;
  const q = b.dataset;
  if (!q.stwis && !q.gwwis) wisId = null; else if (!live) return;
  if (q.tab) { tab = q.tab; melding = ''; punt = null; return toon(1); }
  if (q.m) { maand = mPlus(maand, +q.m); dagKies = maand == dagNu.slice(0, 7) ? dagNu : maand + '-01'; melding = ''; return toon(); }
  if (q.open) { tab = 'stappen'; maand = q.open; dagKies = maand == dagNu.slice(0, 7) ? dagNu : maand + '-01'; melding = ''; return toon(1); }
  if (q.dag) { dagKies = q.dag; melding = ''; toon(); const i = $('#stn'); i.focus(); i.select(); return; }
  if (q.stwis && zeker(b, q.stwis)) { delete S.st[q.stwis]; melding = `${groot1(dag(q.stwis))} verwijderd.`; bewaar('maanden/' + q.stwis.slice(0, 7), { dagen: { [q.stwis]: null } }); return toon(); }
  if (q.gwwis && zeker(b, q.gwwis)) { S.gw = S.gw.filter(m => m.d != q.gwwis); punt = null; melding = ''; bewaar('gewicht/' + q.gwwis.slice(0, 4), { kg: { [q.gwwis]: null } }); return toon(); }
  if ('training' in q && live) {
    const t = uitTraining(), jaren = {}; for (const m of t.l) (jaren[m.d.slice(0, 4)] ||= {})[m.d] = m.kg;
    const n = voegGw(t.l); for (const y in jaren) bewaar('gewicht/' + y, { kg: jaren[y] });
    if (!S.streef && t.streef) { S.streef = t.streef; bewaar('instellingen/gewicht', { streef: t.streef }); }
    melding = `${n} ${n == 1 ? 'meting' : 'metingen'} overgenomen.`; return toon(1);
  }
  if ('uit' in q) { const t = sessie?.a; weg(); melding = ''; status = ''; tab = 'stappen'; toon(1); if (t) vraag('/auth/v1/logout?scope=local', {}, t).catch(() => {}); }
});
const fout = t => { // melding tonen zonder in te typen waarden te wissen
  const was = [...document.querySelectorAll('input[id]')].map(i => [i.id, i.value]); melding = t; toon(); for (const [id, v] of was) $('#' + id).value = v;
  $('.meld').scrollIntoView({ block: 'center' });
};
document.addEventListener('submit', ev => {
  ev.preventDefault(); const id = ev.target.id, nu = vandaag();
  if (id == 'inform') {
    const k = ev.target.querySelector('button'); if (k.disabled) return; k.disabled = true; k.textContent = 'Bezig…';
    vraag('/auth/v1/token?grant_type=password', { email: $('#inmail').value.trim(), password: $('#inww').value })
      .then(s => { neem(s); melding = ''; status = 'Gegevens laden…'; toon(1); haal(); })
      .catch(e => fout(e.http == 400 ? 'E-mailadres of wachtwoord klopt niet.' : e.http == 429 ? 'Te veel pogingen. Wacht even en probeer het opnieuw.' : 'Inloggen lukt nu niet. Controleer je verbinding.'));
    return;
  }
  if (!live) { if (!status) fout('Nog geen verbinding. Probeer het zo weer.'); return; }
  if (id == 'stform') {
    const n = stapOk($('#stn').value), d = $('#stdag').value;
    if (n == null) return fout('Vul een heel aantal stappen in, bijvoorbeeld 8432.');
    if (!datumOk(d) || d > nu) return fout('Kies vandaag of een eerdere datum.');
    const was = S.st[d]; S.st[d] = n; dagKies = d; maand = d.slice(0, 7); const D = doelVan(maand), na = cijfers(maand).tot, rond = D.totDoel && na >= D.totDoel && na - n + (was || 0) < D.totDoel;
    melding = `${nl(n)} stappen bewaard op ${dag(d)}.${D.dag ? n >= D.dag ? ' Dagdoel gehaald!' : ` Nog ${nl(D.dag - n)} tot je dagdoel.` : ''}${rond ? ' Maanddoel gehaald!' : ''}`; bewaar('maanden/' + maand, { dagen: { [d]: n } }); toon(1); if (D.dag && n >= D.dag || rond) confetti(); return;
  }
  if (id == 'doelform') {
    const [g, e, t] = ['ddag', 'dgem', 'dtot'].map((x, i) => { const v = $('#' + x).value.trim(); return v ? stapOk(v, i == 2 ? 62e5 : 2e5) || NaN : null; });
    if ([g, e, t].some(Number.isNaN)) return fout('Vul bij je doelen hele aantallen in, bijvoorbeeld 10000.');
    S.doelen[maand] = { dag: g, gem: e, tot: t }; melding = 'Doelen bewaard.'; bewaar('maanden/' + maand, { doel: S.doelen[maand] }); return toon(1);
  }
  if (id == 'streefform') {
    const v = $('#streef').value.trim(), k = kgOk(v); if (v && !k) return fout('Vul een streefgewicht in tussen 30 en 300 kg, of laat het leeg.');
    S.streef = k; melding = k ? 'Streefgewicht bewaard.' : 'Streefgewicht verwijderd.'; bewaar('instellingen/gewicht', { streef: k }); return toon(1);
  }
  const kg = kgOk($('#gwkg').value), d = $('#gwdag').value;
  if (!kg) return fout('Vul een gewicht in tussen 30 en 300 kg.');
  if (!datumOk(d) || d > nu) return fout('Kies vandaag of een eerdere datum.');
  const was = S.gw.some(m => m.d == d); S.gw = opDatum([...S.gw.filter(m => m.d != d), { d, kg }]);
  punt = d; melding = `${was ? 'Meting aangepast' : 'Bewaard'}: ${kg1(kg)} kg op ${dag(d)}.`; bewaar('gewicht/' + d.slice(0, 4), { kg: { [d]: kg } }); toon(1);
});
// Tik of sleep over de grafiek om een meting af te lezen
const wijs = ev => {
  const g = ev.target.closest?.('#grafiek'); if (!g) return;
  const x = ev.clientX - g.getBoundingClientRect().left, l = S.gw, a = dagNr(l[0].d), z = dagNr(l.at(-1).d), t = a + (x - 38) / (g.clientWidth - 52) * (z - a);
  const p = l.reduce((b, m) => Math.abs(dagNr(m.d) - t) < Math.abs(dagNr(b.d) - t) ? m : b).d;
  if (p != punt) { punt = p; const h = document.createElement('div'); h.innerHTML = grafiek(); $('.punt').innerHTML = h.querySelector('.punt').innerHTML; g.innerHTML = h.querySelector('svg').innerHTML; }
};
document.addEventListener('pointerdown', wijs); document.addEventListener('pointermove', wijs);
addEventListener('resize', () => { const g = $('#graf'); if (g && $('#grafiek').clientWidth != Math.min(document.documentElement.clientWidth, 560) - 32) g.innerHTML = grafiek(); });
document.addEventListener('visibilitychange', () => { // na middernacht weer op de nieuwe dag staan
  const n = vandaag(); if (document.hidden) return; haal(); if (n == dagNu) return;
  if (dagKies == dagNu) { dagKies = n; maand = n.slice(0, 7); } dagNu = n; melding = ''; toon();
});
sessie = lees('stappen-sessie');
if (sessie) { bron = lees('stappen-kopie') || {}; bouw(); status = 'Gegevens laden…'; }
toon(); haal();
addEventListener('online', haal);
if (location.protocol == 'https:') navigator.serviceWorker?.register('sw.js?v=1').catch(() => {});
