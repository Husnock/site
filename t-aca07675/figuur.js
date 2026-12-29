// Tekent de bewegende voorbeelden: poses worden vloeiend in elkaar overgezet.
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function knik(p, q, l, z) { // twee even lange botten van p naar q, geeft [gewricht, eindpunt]
  let dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1;
  if (d > 2 * l) { q = [p[0] + dx / d * 2 * l, p[1] + dy / d * 2 * l]; dx = q[0] - p[0]; dy = q[1] - p[1]; d = 2 * l; }
  const o = Math.sqrt(Math.max(0, l * l - d * d / 4)) * z;
  return [[(p[0] + q[0]) / 2 + dy / d * o, (p[1] + q[1]) / 2 - dx / d * o], q];
}
function teken(v, tijd) {
  const n = v.p.length, x = tijd % n, i = Math.floor(x), P = v.p[i], Q = v.p[(i + 1) % n];
  const r = x - i, t = r < .5 ? 2 * r * r : 1 - 2 * (1 - r) ** 2, c = {};
  for (const j in P) c[j] = Array.isArray(P[j]) && Q[j] ? mix(P[j], Q[j], t) : P[j];
  if (P.k && !Q.k || Q.k && !P.k) { // hoofd: overgang tussen vaste en berekende plek
    const kop = q => { if (q.k) return q.k; const d = Math.hypot(q.s[0] - q.h[0], q.s[1] - q.h[1]); return [q.s[0] + (q.s[0] - q.h[0]) / d * 16, q.s[1] + (q.s[1] - q.h[1]) / d * 16]; };
    c.k = mix(kop(P), kop(Q), t);
  }
  const L = (k, ...p) => `<polyline class="${k}" points="${p.map(q => q.map(z => z.toFixed(1)).join()).join(' ')}"/>`;
  const C = (k, p, r) => `<circle class="${k}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}"/>`;
  let ver = '', na = '', a = c.a;
  if (c.top) {
    const l = [80, 102], q = [120, 102], h1 = knik(l, a, 25, -1), h2 = knik(q, a, 25, 1);
    na += L('lijf', l, q) + L('lid', l, h1[0], a) + L('lid', q, h2[0], a) + C('kop', [100, 102], 11);
  } else {
    const arm = (h, e, z) => e ? [e, h] : knik(c.s, h, 19.5, z);
    if (c.g) { const [k, e] = knik(c.h, c.g, 24.5, 1); ver += L('lid ver', c.h, k, e); }
    if (c.b) { const [k, e] = arm(c.b, c.d, -1); c.b = e; ver += L('lid ver', c.s, k, e); }
    if (c.f) { const [k, e] = knik(c.h, c.f, 24.5, 1); na += L('lid', c.h, k, e); }
    na += L('lijf', c.h, c.s);
    const [k, e] = arm(a, c.e, c.bend || -1); a = c.a = e;
    const d = Math.hypot(c.s[0] - c.h[0], c.s[1] - c.h[1]);
    na += C('kop', c.k || [c.s[0] + (c.s[0] - c.h[0]) / d * 16, c.s[1] + (c.s[1] - c.h[1]) / d * 16], 9);
    na += L('rand', c.s, k, a) + L('lid arm', c.s, k, a) + (c.w ? L('lid arm', a, c.w) : '');
  }
  let ach = c.top ? '' : L('vloer', [12, 141], [188, 141]), voor = '';
  for (const s of v.x || []) {
    const [w, ...g] = s.split(' '), m = g.map(Number), h = c[g[0]];
    if (w == 'kabel') ach += L('kabel', m, a) + C('ding', m, 4);
    if (w == 'stok') ach += L('ding dik', m, a);
    if (w == 'lijn') ach += L('ding', [m[0], m[1]], [m[2], m[3]]);
    if (w == 'bank') ach += L('ding dik', [m[0], m[2]], [m[1], m[2]]) + L('ding', [m[0] + 10, m[2]], [m[0] + 10, 139]) + L('ding', [m[1] - 10, m[2]], [m[1] - 10, 139]);
    if (w == 'band') voor += L('kabel', c.b, a);
    if (w == 'stang') voor += L('gew dik', [a[0] - 14, a[1] - 2], [a[0] + 14, a[1] + 2]);
    if (w == 'bal') voor += C('gewv', a, 10);
    if (w == 'db') voor += L('gew', [h[0] - 9, h[1]], [h[0] + 9, h[1]]) + L('gew blok', [h[0] - 9, h[1] - 4], [h[0] - 9, h[1] + 4]) + L('gew blok', [h[0] + 9, h[1] - 4], [h[0] + 9, h[1] + 4]);
    if (w == 'kb' || w == 'kbop' || w == 'kbv') {
      let u = w == 'kb' ? [0, 13] : [0, -13];
      if (w == 'kbv') { const d = Math.hypot(h[0] - c.s[0], h[1] - c.s[1]); u = [(h[0] - c.s[0]) / d * 13, (h[1] - c.s[1]) / d * 13]; }
      voor += C('gewring', [h[0] + u[0] * .3, h[1] + u[1] * .3], 5) + C('gewv', [h[0] + u[0], h[1] + u[1]], 8.5);
    }
  }
  return ach + ver + na + voor;
}
