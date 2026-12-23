{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const COLORS = ['#e0284f', '#1769e0', '#0a8f55', '#8a35d6', '#ee6400', '#0b8ea0'];
const NAMES = ['الصقور', 'النمور', 'الفرسان', 'البرق', 'النخبة', 'الأمواج', 'الرعد', 'النجوم'];
const CARDS = { steal: 'خطف', double: 'ضِعف', freeze: 'تجميد' };
const MAX_CUP = 32;

/* ---------- الحالة ---------- */
const fresh = () => ({
  screen: 'home', mode: 'board', letter: 'ا',
  teams: NAMES.slice(0, 2).map(name => ({ name, players: '' })),
  opts: { size: 1, ans: 10, open: 30, target: 1, cards: true, third: true, sound: true },
  used: [], custom: [], cup: null, match: null
});
const KEY = 'khaliyat-aldad-1';
let S = fresh();
const U = { hist: [], sheet: null, t: null, host: null };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

/* ---------- الصوت ---------- */
let AC;
function tone(list) {
  if (!S.opts.sound) return;
  try {
    AC ||= new AudioContext(); AC.resume();
    let t = AC.currentTime;
    for (const [f, d, type = 'triangle'] of list) {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
      o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d); t += d * .7;
    }
  } catch {}
}
const SFX = {
  buzz: () => tone([[220, .3, 'sawtooth']]), ok: () => tone([[523, .14], [659, .14], [784, .3]]),
  no: () => tone([[196, .22, 'square'], [147, .4, 'square']]), tick: () => tone([[900, .06]]),
  open: () => tone([[392, .1], [523, .16]]), end: () => tone([[330, .2, 'square'], [330, .3, 'square']]),
  win: () => tone([[523, .18], [659, .18], [784, .18], [1047, .3], [784, .16], [1047, .6]])
};
let toastT;
function toast(s) { const e = $('#toast'); e.textContent = s; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 2600); }

/* ---------- الرسوم ---------- */
const hexPts = (x, y, s) => [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 180 * (60 * i - 90); return (x + s * Math.cos(a)).toFixed(1) + ',' + (y + s * Math.sin(a)).toFixed(1); }).join(' ');
// نحلة الفريق: رسمة واحدة بلون كل فريق
const beeG = (c, crown) => `
  <ellipse cx="34" cy="30" rx="13" ry="22" fill="#fff" opacity=".92" transform="rotate(-32 34 30)"/>
  <ellipse cx="56" cy="24" rx="13" ry="23" fill="#fff" transform="rotate(12 56 24)"/>
  <path d="M8 60 L20 54 L20 67Z" fill="#2a1136"/>
  <ellipse cx="48" cy="60" rx="33" ry="25" fill="${c}"/>
  <path d="M33 38q-9 22 0 45l10 2q-9-24 0-49zM53 35.500q-8 24 0 49.500l9-2.500q-7-22 0-44z" fill="#2a1136"/>
  <path d="M20 70q26 24 56 3q-10 14-30 12q-18-2-26-15z" fill="#2a1136" opacity=".22"/>
  <circle cx="75" cy="56" r="18" fill="#ffe08a" stroke="#2a1136" stroke-width="3"/>
  <circle cx="71" cy="53" r="5" fill="#fff"/><circle cx="83" cy="53" r="5" fill="#fff"/>
  <circle cx="72.500" cy="53.500" r="2.800" fill="#2a1136"/><circle cx="84.500" cy="53.500" r="2.800" fill="#2a1136"/>
  <path d="M71 63q7 7 13 0" fill="none" stroke="#2a1136" stroke-width="3" stroke-linecap="round"/>
  <path d="M70 39q-2-12-11-13M81 39q2-12 11-12" fill="none" stroke="#2a1136" stroke-width="3" stroke-linecap="round"/>
  ${crown ? '<path d="M60 40l-3-21 10 8 8-13 8 13 10-8-3 21z" fill="#fff" stroke="#2a1136" stroke-width="3" stroke-linejoin="round"/>' : ''}`;
const bee = (c, crown, cls = '') => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${beeG(c, crown)}</svg>`;
const hexLetter = (l, s = 100) => `<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="${hexPts(50, 50, 47)}" fill="#ffc524"/><polygon points="${hexPts(50, 50, 38)}" fill="none" stroke="#fff" stroke-width="3"/><text x="50" y="66" text-anchor="middle" font-family="Lalezar,Tahoma" font-size="48" fill="#2a1136">${l}</text></svg>`;
const trophy = `<svg class="trophy" viewBox="0 0 120 130" aria-hidden="true"><path d="M28 22H8q0 34 30 38M92 22h20q0 34-30 38" fill="none" stroke="#2a1136" stroke-width="8"/><path d="M26 10h68q2 58-34 66Q24 68 26 10z" fill="#fff" stroke="#2a1136" stroke-width="5"/><path d="M60 13h31q2 53-31 60z" fill="#ffe08a"/><path d="M54 76h12v20H54z" fill="#2a1136"/><path d="M34 96h52l8 26H26z" fill="#e0284f" stroke="#2a1136" stroke-width="5" stroke-linejoin="round"/><text x="60" y="54" text-anchor="middle" font-family="Lalezar,Tahoma" font-size="36" fill="#2a1136">ض</text></svg>`;
// إطار داخلي مختلف لكل فريق حتى لا يعتمد التمييز على اللون وحده
const DASH = ['none', '19 19', '3 7', '30 8', '10 9', '19 6 3 6'];

/* ---------- اللوحة ---------- */
const W = Math.sqrt(3) * 50;
// مقاسات اللوحة (صغيرة، متوسطة، كبيرة) لكل عدد فرق، ومتوسط عدد الأسئلة التقريبي من محاكاة المباريات
const SIZES = { 2: [5, 6, 7], 3: [3, 4, 5], 4: [7, 8, 9], 5: [3, 4, 5], 6: [3, 4, 5] };
const ABOUT = { 2: [8, 12, 15], 3: [24, 36, 51], 4: [33, 44, 56], 5: [36, 57, 82], 6: [43, 68, 100] };
const kindOf = n => n === 2 ? 'duo' : n === 4 ? 'quad' : 'hex';
function makeCells(kind, n) {
  const out = [], add = (q, r, sides, core) => out.push({ q, r, x: W * (q + r / 2), y: 75 * r, sides, core: !!core, owner: -1, letter: '' });
  if (kind === 'hex') {
    for (let r = -n; r <= n; r++) for (let q = -n; q <= n; q++) {
      if (Math.abs(q + r) > n) continue;
      add(q, r, [r === -n, q === n, q + r === n, r === n, q === -n, q + r === -n].flatMap((v, i) => v ? [i] : []), !q && !r);
    }
  } else {
    const mid = n >> 1;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++)
      add(c - (r - (r & 1)) / 2, r, [r === 0, c === n - 1, r === n - 1, c === 0].flatMap((v, i) => v ? [i] : []), kind === 'quad' && r === mid && c === mid);
  }
  let pool = [];
  for (const c of out) {
    if (c.core) { c.letter = 'ض'; continue; }
    if (!pool.length) pool = shuffle(LETTERS.filter(l => kind === 'duo' || l !== 'ض'));
    c.letter = pool.pop();
  }
  return out;
}
const near = (a, b) => { const q = a.q - b.q, r = a.r - b.r; return (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) === 2; };
const nbrs = (m, i) => m.cells.flatMap((c, j) => near(c, m.cells[i]) ? [j] : []);
// أي فريق يملك كل ضلع من أضلاع اللوحة
function sideTeams(m) {
  const n = m.teams.length, k = m.round;
  if (m.kind === 'duo') return [0, 1, 0, 1].map(t => (t + k) % 2);
  if (m.kind === 'quad') return [0, 1, 2, 3].map(t => (t + k) % 4);
  if (n === 3) return [0, 1, 2, 0, 1, 2].map(t => (t + k) % 3);
  return [0, 1, 2, 3, 4, 5].map(t => { t = (t + k) % 6; return t < n ? t : -1; });
}
// ضلع البداية والضلع المقابل الذي يجب الوصول إليه
function route(m, t) { const st = sideTeams(m), i = st.indexOf(t); return [i, i + st.length / 2 < st.length ? i + st.length / 2 : i - st.length / 2]; }
const DIRS = { 4: ['الأعلى', 'اليمين', 'الأسفل', 'اليسار'], 6: ['الأعلى', 'أعلى اليمين', 'أسفل اليمين', 'الأسفل', 'أسفل اليسار', 'أعلى اليسار'] };
const goalText = (m, t) => { const d = DIRS[m.kind === 'hex' ? 6 : 4], [a, b] = route(m, t); return `من ${d[a]} إلى ${d[b]}`; };
function walk(m, starts, pass, goal) {
  const prev = new Map(), todo = [];
  for (const i of starts) if (pass(i)) { prev.set(i, -1); todo.push(i); }
  while (todo.length) {
    const i = todo.shift();
    if (goal(i)) { const p = []; for (let k = i; k !== -1; k = prev.get(k)) p.push(k); return p; }
    for (const j of nbrs(m, i)) if (!prev.has(j) && pass(j)) { prev.set(j, i); todo.push(j); }
  }
  return null;
}
// مسار الفريق من ضلعه إلى الضلع المقابل، ومع withFree: هل ما زال ممكنًا عبر الخلايا الفارغة؟
function linked(m, t, withFree) {
  const [from, to] = route(m, t), on = (i, s) => m.cells[i].sides.includes(s);
  const pass = i => m.cells[i].owner === t || (withFree && m.cells[i].owner === -1);
  return walk(m, m.cells.map((_, i) => i).filter(i => on(i, from)), pass, i => on(i, to));
}
const blocked = (m, t) => !linked(m, t, true);
function chain(m, t) {
  const seen = new Set(); let best = 0;
  m.cells.forEach((c, i) => {
    if (c.owner !== t || seen.has(i)) return;
    const st = [i]; let n = 0; seen.add(i);
    while (st.length) { const k = st.pop(); n++; for (const j of nbrs(m, k)) if (m.cells[j].owner === t && !seen.has(j)) { seen.add(j); st.push(j); } }
    best = Math.max(best, n);
  });
  return best;
}
const count = (m, t) => m.cells.filter(c => c.owner === t).length;

function boardSVG(m, demo) {
  const xs = m.cells.map(c => c.x), ys = m.cells.map(c => c.y), hex = m.kind === 'hex';
  const st = sideTeams(m), col = t => t < 0 ? '#4a2160' : m.teams[t].col;
  let corners, vb, cx, cy;
  if (hex) {
    const R = 132 + W * Math.max(...m.cells.map(c => c.r)); cx = cy = 0;
    corners = [240, 300, 0, 60, 120, 180].map(a => [R * Math.cos(a * Math.PI / 180), R * Math.sin(a * Math.PI / 180)]);
    const h = R * .866 + 12; vb = [-R - 12, -h, 2 * R + 24, 2 * h];
  } else {
    const p = 98, x0 = Math.min(...xs) - p, x1 = Math.max(...xs) + p, y0 = Math.min(...ys) - p, y1 = Math.max(...ys) + p;
    cx = (x0 + x1) / 2; cy = (y0 + y1) / 2;
    corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; vb = [x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20];
  }
  const P = a => a.map(p => p.map(v => v.toFixed(1)).join(',')).join(' '), n = corners.length;
  const wedges = corners.map((c, i) => `<polygon points="${P([c, corners[(i + 1) % n], [cx, cy]])}" fill="${col(st[i])}" stroke="${col(st[i])}"/>`).join('');
  const bees = corners.map((c, i) => {
    if (st[i] < 0) return '';
    const d = corners[(i + 1) % n], mx = (c[0] + d[0]) / 2, my = (c[1] + d[1]) / 2, L = Math.hypot(mx - cx, my - cy), k = (L - 26) / L;
    return `<g transform="translate(${(cx + (mx - cx) * k - 24).toFixed(1)} ${(cy + (my - cy) * k - 25).toFixed(1)}) scale(.48)">${beeG('#fff')}</g>`;
  }).join('');
  const q = m.q, bonus = m.bonus?.cells || [];
  const cells = m.cells.map((c, i) => {
    const own = c.owner >= 0, cls = ['cell', own && 'own', c.core && 'core', q?.i === i && 'on', bonus.includes(i) && 'pick', m.path?.includes(i) && 'path'].filter(Boolean).join(' ');
    const t = own ? m.teams[c.owner] : null;
    return `<g class="${cls}" ${demo ? '' : `tabindex="0" role="button" data-act="cell" data-i="${i}" aria-label="حرف ${c.letter}${t ? '، ' + esc(t.name) : ''}"`} style="--c:${t ? t.col : ''}">
      <polygon points="${hexPts(c.x, c.y + 5, 47)}" fill="#2a1136"/>
      <polygon class="face" points="${hexPts(c.x, c.y, 45)}" fill="#fff" stroke="#2a1136" stroke-width="4" stroke-linejoin="round"/>
      <text x="${c.x.toFixed(1)}" y="${(c.y + 14).toFixed(1)}" font-size="${c.core ? 54 : 44}" fill="${own && q?.i !== i ? '#fff' : '#2a1136'}">${c.letter}</text>
      ${own ? `<polygon points="${hexPts(c.x, c.y, 37)}" fill="none" stroke="#fff" stroke-width="3" opacity=".8" stroke-dasharray="${DASH[c.owner]}"/>` : ''}</g>`;
  }).join('');
  return `<svg class="board ${demo ? 'demo' : ''}" viewBox="${vb.map(v => v.toFixed(0)).join(' ')}" ${demo ? 'aria-hidden="true"' : 'role="group" aria-label="لوحة الحروف"'}>
    <polygon points="${P(corners)}" fill="#2a1136" stroke="#2a1136" stroke-width="20" stroke-linejoin="round"/>${wedges}${bees}${cells}</svg>`;
}

/* ---------- المباراة ---------- */
const splitP = s => String(s || '').split(/[,،\n]/).map(x => x.trim()).filter(Boolean);
function newMatch(teams, cols, ref = null, size = SIZES[teams.length][S.opts.size]) {
  const m = { teams: teams.map((t, i) => ({ name: t.name, players: splitP(t.players), col: cols[i], wins: 0 })), kind: kindOf(teams.length), size, round: 0, ref, turn: Math.random() * teams.length | 0 };
  return newRound(m);
}
function newRound(m) {
  m.cells = makeCells(m.kind, m.size || SIZES[m.teams.length][S.opts.size]);
  for (const t of m.teams) t.cards = { steal: 1, double: 1, freeze: 1 };
  Object.assign(m, { q: null, armed: null, frozen: [], dbl: [], bonus: null, path: null, won: null, tie: null, last: null });
  return m;
}
const snap = () => { U.hist.push(JSON.stringify(S.match)); if (U.hist.length > 50) U.hist.shift(); };
const qid = (l, q) => l + '|' + q;
function drawQ(l) {
  const all = [...BANK[l], ...S.custom.filter(c => c.l === l)];
  let pool = all.filter(x => !S.used.includes(qid(l, x.q)));
  if (!pool.length) { S.used = S.used.filter(u => u[0] !== l); pool = all; }
  const x = pool[Math.random() * pool.length | 0];
  S.used.push(qid(l, x.q));
  return { text: x.q, ans: x.a };
}
function timer(sec, kind) { U.t = sec ? { end: Date.now() + sec * 1000, total: sec, kind, last: 99 } : null; }
setInterval(() => {
  const t = U.t; if (!t) return;
  const left = Math.max(0, (t.end - Date.now()) / 1000), s = Math.ceil(left);
  for (const d of [document, hostDoc()]) {
    const b = d?.querySelector('.bar'); if (!b) continue;
    b.firstElementChild.style.width = left / t.total * 100 + '%'; b.classList.toggle('low', left < 4);
    const n = d.querySelector('.sec'); if (n) n.textContent = s;
  }
  if (s !== t.last && s <= 3 && s > 0) SFX.tick();
  t.last = s;
  if (!left) { U.t = null; SFX.end(); toast(t.kind === 'ans' ? 'انتهى وقت الإجابة' : 'انتهى وقت السؤال'); }
}, 100);

function openCell(i) {
  const m = S.match, c = m.cells[i];
  if (m.won != null || m.tie) return;
  if (m.bonus) {
    if (!m.bonus.cells.includes(i)) return toast('اختر خلية من الخلايا المضيئة');
    snap(); c.owner = m.bonus.team; m.bonus = null; SFX.ok(); return settle();
  }
  if (m.q) return toast('أنهِ السؤال الحالي أولًا');
  if (m.armed?.card === 'freeze') return toast('اختر الفريق الذي تريد تجميده');
  const steal = m.armed?.card === 'steal' ? m.armed.team : null;
  if (steal != null) {
    if (c.owner < 0 || c.owner === steal) return toast('اختر خلية يملكها فريق منافس');
  } else if (c.owner === m.turn) return toast('هذه الخلية لفريقك');
  else if (c.owner >= 0 && !blocked(m, m.turn)) return toast('هذه الخلية محجوزة، ولا تُفتح إلا لفريق انسد طريقه');
  let locked = [...m.frozen];
  snap();
  if (steal != null) { m.teams[steal].cards.steal = 0; m.armed = null; locked = m.teams.map((_, t) => t).filter(t => t !== steal); }
  else m.frozen = [];
  m.q = { i, letter: c.letter, ...drawQ(c.letter), by: steal, locked, show: false, steal: steal != null };
  steal != null ? timer(S.opts.ans, 'ans') : timer(S.opts.open, 'open');
  SFX.open(); draw();
  if (innerWidth <= 860) $('.ask')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
}
function buzz(t) {
  const m = S.match, q = m?.q;
  if (m?.armed?.card === 'freeze' && !q) {
    if (t === m.armed.team) return toast('اختر فريقًا منافسًا');
    return freeze(m.armed.team, t);
  }
  if (!q || q.by != null || !m.teams[t]) return;
  if (q.locked.includes(t)) return toast(m.teams[t].name + ' خارج هذا السؤال');
  snap(); q.by = t; timer(S.opts.ans, 'ans'); SFX.buzz(); draw();
}
function freeze(from, to) {
  const m = S.match; snap(); m.teams[from].cards.freeze = 0; m.armed = null; m.frozen.push(to); draw();
  toast(m.teams[to].name + ' مجمّد في السؤال القادم');
}
function judge(ok) {
  const m = S.match, q = m?.q; if (!q || q.by == null) return;
  snap(); const t = q.by, c = m.cells[q.i], gold = c.core && c.owner < 0;
  if (!ok) {
    SFX.no(); q.locked.push(t); q.by = null;
    if (q.steal || q.locked.length >= m.teams.length) return closeQ(true);
    timer(S.opts.open, 'open'); return draw();
  }
  U.t = null; m.last = { ans: q.ans, letter: q.letter }; m.turn = t; m.q = null; c.owner = t;
  const dbl = m.dbl.includes(t); m.dbl = [];
  SFX.ok();
  if (dbl || gold) { const free = nbrs(m, q.i).filter(j => m.cells[j].owner < 0); if (free.length && !linked(m, t)) { m.bonus = { team: t, cells: free, gold }; return draw(); } }
  settle();
}
function closeQ(noSnap) {
  const m = S.match; if (!m?.q) return; if (!noSnap) snap();
  U.t = null; m.last = { ans: m.q.ans, letter: m.q.letter }; m.q = null; m.dbl = []; draw();
}
function settle() {
  const m = S.match;
  for (let t = 0; t < m.teams.length; t++) { const p = linked(m, t); if (p) { m.path = p; return win(t, 'وصل إلى الجهة المقابلة'); } }
  draw();
}
// إنهاء مبكر باختيار المقدّم: أطول سلسلة ثم أكثر خلايا ثم سؤال فاصل
function finish() {
  const m = S.match, T = m.teams.map((_, t) => t); snap();
  const sc = T.map(t => chain(m, t) * 1000 + count(m, t)), top = Math.max(...sc), best = T.filter(t => sc[t] === top);
  if (best.length === 1) return win(best[0], 'أُنهيت الجولة مبكرًا، وحُسمت بأطول سلسلة متصلة');
  m.tie = { teams: best, ...drawQ(shuffle(LETTERS)[0]), show: false }; SFX.end(); draw();
}
function win(t, why) {
  const m = S.match; U.t = null; m.tie = null; m.won = { t, why }; m.teams[t].wins++; m.over = m.teams[t].wins >= S.opts.target; SFX.win(); draw();
}

/* ---------- البطولة ---------- */
function makeCup(teams) {
  const n = teams.length; let p = 2; while (p < n) p *= 2;
  const order = shuffle(teams.map((_, i) => i)), half = p / 2, bits = Math.log2(half);
  const rounds = []; for (let k = half; k >= 1; k /= 2) rounds.push(Array.from({ length: k }, () => ({ a: null, b: null, w: null, s: null })));
  // توزيع الإعفاءات بالتساوي على جانبي الشجرة
  const seq = Array.from({ length: half }, (_, i) => { let r = 0; for (let b = 0; b < bits; b++) if (i >> b & 1) r |= 1 << (bits - 1 - b); return r; });
  for (let i = 0; i < half; i++) rounds[0][i].a = order[i];
  for (let i = 0; i < n - half; i++) rounds[0][seq[i]].b = order[half + i];
  for (const g of rounds[0]) if (g.b == null) { g.bye = true; g.w = g.a; }
  const cup = { teams: teams.map((t, i) => ({ name: t.name, players: t.players, col: i % 6 })), rounds, third: S.opts.third && n >= 4 ? { a: null, b: null, w: null, s: null } : null };
  flow(cup); return cup;
}
function flow(c) {
  c.rounds.forEach((r, k) => { if (k) r.forEach((g, i) => { g.a = c.rounds[k - 1][i * 2].w; g.b = c.rounds[k - 1][i * 2 + 1].w; }); });
  const semi = c.rounds.at(-2);
  if (c.third && semi) { const lose = g => g.w == null || g.bye ? null : g.w === g.a ? g.b : g.a; c.third.a = lose(semi[0]); c.third.b = lose(semi[1]); }
}
const gameAt = (c, ref) => ref === 'third' ? c.third : c.rounds[+ref.split('-')[0]][+ref.split('-')[1]];
const nextPlayed = (c, ref) => { if (ref === 'third') return false; const [k, i] = ref.split('-').map(Number); return !!(c.rounds[k + 1] && c.rounds[k + 1][i >> 1].w != null) || (k === c.rounds.length - 2 && c.third?.w != null); };
const champ = c => c?.rounds.at(-1)[0].w;
const roundName = (c, k) => { const n = c.rounds[k].length; return n === 1 ? 'النهائي' : n === 2 ? 'نصف النهائي' : n === 4 ? 'ربع النهائي' : 'دور الـ' + n * 2; };

/* ---------- الشاشات ---------- */
const head = () => `<header><div class="wrap"><button class="logo" data-act="go" data-to="home">${hexLetter('ض')}خلية الضاد</button>
  ${S.screen === 'game' ? `<button data-act="undo" ${U.hist.length ? '' : 'disabled'}>تراجع</button>${top === self ? '<button data-act="host">شاشة المقدّم</button>' : ''}<button data-act="full">ملء الشاشة</button>` : ''}
  ${S.cup && S.screen !== 'cup' ? '<button data-act="go" data-to="cup">الشجرة</button>' : ''}
  ${S.screen !== 'game' ? '<button data-act="go" data-to="bank">الأسئلة</button>' : ''}
  <button data-act="sound" aria-pressed="${S.opts.sound}">${S.opts.sound ? 'الصوت يعمل' : 'الصوت مغلق'}</button></div></header>`;

let demo;
function home() {
  if (!demo) {
    demo = newMatch(NAMES.slice(0, 6).map(name => ({ name })), COLORS, null, 3);
    const seq = [0, 0, -1, 1, -1, -1, 0, -1, 1, 1, 5, 5, -1, -1, 1, 2, 4, 5, -1, 2, 2, -1, 4, 4, 3, -1, 2, 4, -1, 3, 3, -1, -1, 4, 3, -1, 3];
    demo.cells.forEach((c, i) => { if (!c.core) c.owner = seq[i] ?? -1; });
  }
  return `${head()}<main class="wrap hero"><div><h1>خلية الضاد</h1>
    <p>اختر حرفًا، وأجب عن سؤال جوابه يبدأ به، وابنِ طريقك عبر الخلية قبل المنافسين.</p>
    <div class="modes"><button data-act="mode" data-m="board"><b>لوحة واحدة</b>من فريقين إلى ٦ فرق معًا، واللوحة تنقسم بألوانهم</button>
    <button data-act="mode" data-m="cup"><b>بطولة تصفيات</b>حتى ٣٢ فريقًا في شجرة مثل كأس العالم</button></div>
    <div class="row">${S.match ? '<button data-act="go" data-to="game">أكمل المباراة الجارية</button>' : ''}${S.cup ? '<button data-act="go" data-to="cup">أكمل البطولة</button>' : ''}</div></div>
    ${boardSVG(demo, true)}</main>
  <section class="rules"><div class="wrap"><h2>طريقة اللعب</h2><div class="cols">
    <div><h3>فريقان</h3><ul><li>فريق يوصل الأعلى بالأسفل، والآخر يوصل اليمين باليسار، ولا بد أن يصل أحدهما</li><li>الأسرع ضغطًا يجيب. إن أخطأ انتقلت الفرصة لخصمه.</li><li>المجيب يأخذ الخلية ويختار الحرف التالي.</li></ul></div>
    <div><h3>من ٣ إلى ٦ فرق</h3><ul><li>ينطلق كل فريق من ضلعه، ولا يفوز حتى يصل إلى الضلع المقابل.</li><li>إن انسد طريق الفريق صاحب الدور، حق له أن يفتح خلايا منافسيه، ومن يجيب أولًا يأخذها.</li><li>خلية الضاد الذهبية تمنح أول من يأخذها خلية مجاورة إضافية.</li></ul></div>
    <div><h3>البطاقات</h3><ul><li><b>خطف:</b> سؤال لفريقك وحده على خلية منافس، والصحيح ينقلها إليك.</li><li><b>ضِعف:</b> فعّلها قبل السؤال، فإن أجبت أخذت خلية مجاورة أيضًا.</li><li><b>تجميد:</b> فريق منافس يغيب عن السؤال القادم.</li></ul>
    <p style="margin-top:12px">لوحة المفاتيح: <kbd>1</kbd>–<kbd>6</kbd> جرس الفرق، <kbd>Enter</kbd> صح، <kbd>Backspace</kbd> خطأ، <kbd>Space</kbd> إظهار الجواب.</p></div>
  </div></div></section>`;
}
const opt = (k, label, vals) => `<label for="o-${k}">${label}<select id="o-${k}" data-opt="${k}">${vals.map(([v, t]) => `<option value="${v}" ${S.opts[k] == v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
const chk = (k, label) => `<label for="o-${k}">${label}<input type="checkbox" id="o-${k}" data-opt="${k}" ${S.opts[k] ? 'checked' : ''}></label>`;
function setup() {
  const cup = S.mode === 'cup', max = cup ? MAX_CUP : 6, n = S.teams.length;
  return `${head()}<main class="wrap page"><h1>الفرق واللاعبون</h1>
  <div class="seg"><button data-act="mode" data-m="board" aria-pressed="${!cup}">لوحة واحدة</button><button data-act="mode" data-m="cup" aria-pressed="${cup}">بطولة تصفيات</button></div>
  <div class="two"><div>${S.teams.map((t, i) => `<div class="team">${bee(COLORS[i % 6])}<input id="tn${i}" data-team="${i}" data-f="name" value="${esc(t.name)}" placeholder="اسم الفريق" aria-label="اسم الفريق ${i + 1}" maxlength="24">
    <input class="pl" id="tp${i}" data-team="${i}" data-f="players" value="${esc(t.players)}" placeholder="اللاعبون، بينهم فاصلة" aria-label="لاعبو الفريق ${i + 1}"><button class="x" data-act="del" data-i="${i}" ${n <= 2 ? 'disabled' : ''} aria-label="حذف الفريق ${i + 1}">×</button></div>`).join('')}
    <div class="row"><button data-act="add" ${n >= max ? 'disabled' : ''}>إضافة فريق</button><span>${n} من ${max}</span></div>
    <details id="auto"><summary>عندي أسماء لاعبين فقط، وزّعهم على فرق عشوائيًا</summary>
      <textarea id="names" placeholder="اكتب كل اسم في سطر، أو افصل بين الأسماء بفاصلة" aria-label="أسماء اللاعبين"></textarea>
      <div class="row"><label for="cnt">عدد الفرق</label><input id="cnt" type="number" min="2" max="${max}" value="${Math.min(4, max)}" style="width:90px"><button class="main" data-act="split">وزّع الأسماء</button></div></details></div>
  <aside class="box"><h2>إعدادات المباراة</h2>
    ${opt('size', 'اللوحة', ['صغيرة', 'متوسطة', 'كبيرة'].map((x, i) => [i, `${x} (نحو ${ABOUT[cup ? 2 : n][i]} سؤالًا)`]))}
    ${opt('target', 'الفوز بعد', [[1, 'جولة واحدة'], [2, 'جولتين'], [3, '٣ جولات']])}
    ${opt('ans', 'وقت الإجابة', [[5, '٥ ثوانٍ'], [10, '١٠ ثوانٍ'], [15, '١٥ ثانية'], [20, '٢٠ ثانية'], [0, 'بلا وقت']])}
    ${opt('open', 'وقت السؤال', [[15, '١٥ ثانية'], [30, '٣٠ ثانية'], [60, 'دقيقة'], [0, 'بلا وقت']])}
    ${chk('cards', 'بطاقات خطف وضِعف وتجميد')}${cup ? chk('third', 'مباراة المركز الثالث') : ''}
    <button class="go" style="width:100%;margin-top:8px" data-act="start">${cup ? 'اسحب القرعة' : 'ابدأ اللعب'}</button></aside></div></main>`;
}
function askPanel(m) {
  const q = m.q, T = m.teams;
  if (m.bonus) return `<section class="ask"><h2>${m.bonus.gold ? 'الضاد الذهبية' : 'بطاقة ضِعف'}</h2><p>${esc(T[m.bonus.team].name)} يختار خلية إضافية من الخلايا المضيئة.</p></section>`;
  if (!q) {
    const shut = blocked(m, m.turn);
    const a = m.armed;
    return `<section class="ask"><h2>${a ? 'بطاقة ' + CARDS[a.card] : esc(T[m.turn].name) + ' يختار الحرف'}</h2>
      <p>${a ? (a.card === 'steal' ? `${esc(T[a.team].name)} يختار خلية يملكها منافس.` : `${esc(T[a.team].name)} يختار الفريق الذي يجمّده.`) : shut ? 'طريقه مسدود، فيحق له أن يفتح أي خلية لمنافسيه أو خلية فارغة. من يجيب أولًا يأخذها.' : 'اضغط على أي خلية فارغة لفتح سؤالها.'}</p>
      ${m.dbl.length ? `<p>ضِعف مفعّلة: ${m.dbl.map(t => esc(T[t].name)).join('، ')}</p>` : ''}
      ${m.frozen.length ? `<p>مجمّد في السؤال القادم: ${m.frozen.map(t => esc(T[t].name)).join('، ')}</p>` : ''}
      ${m.last ? `<p style="margin-top:auto">جواب السؤال السابق (${m.last.letter}): <b>${esc(m.last.ans)}</b></p>` : ''}${m.cells.some(c => c.owner >= 0) && !a ? '<div class="acts"><button class="dim" data-act="finish">إنهاء الجولة الآن</button></div>' : ''}</section>`;
  }
  return `<section class="ask"><div class="q">${hexLetter(q.letter)}<p>${esc(q.text)}</p></div>
    ${U.t ? `<div class="row" style="margin:0;flex-wrap:nowrap"><div class="bar" style="flex:1"><i></i></div><b class="sec" style="width:28px;text-align:center"></b></div>` : ''}
    ${q.show ? `<div class="ans">${esc(q.ans)}</div>` : ''}
    <p>${q.by != null ? `${esc(T[q.by].name)} يجيب الآن` : 'من يضغط الجرس أولًا؟ اضغط على الفريق أو رقمه في لوحة المفاتيح'}</p>
    <div class="acts">${q.by != null ? '<button class="ok" data-act="ok">إجابة صحيحة</button><button class="no" data-act="no">إجابة خاطئة</button>' : ''}
      ${q.show ? '' : '<button class="dim" data-act="show">أظهر الجواب</button>'}<button class="dim" data-act="swap">سؤال آخر</button><button class="dim" data-act="close">لم يجب أحد</button></div></section>`;
}
function game() {
  const m = S.match; if (!m) { S.screen = 'home'; return home(); }
  const q = m.q, idle = !q && !m.bonus && m.won == null && !m.tie;
  const sides = m.teams.map((t, i) => {
    const out = q ? q.locked.includes(i) : m.frozen.includes(i);
    return `<div class="side ${idle && m.turn === i ? 'turn' : ''} ${q?.by === i ? 'lit' : ''} ${out ? 'out' : ''}" style="--c:${t.col}"><button class="hit" data-act="buzz" data-i="${i}" aria-label="جرس ${esc(t.name)}">${bee('#ffc524')}<span><b>${esc(t.name)}</b><small>${esc(t.players.join('، '))}</small><small>${goalText(m, i)}</small><small>المفتاح ${i + 1}${S.opts.target > 1 ? ` · فاز بـ ${t.wins}` : ''}</small></span><span class="n">${count(m, i)}<small>خلية</small></span></button>
    ${S.opts.cards ? `<div class="cards">${Object.keys(CARDS).map(c => `<button class="${(m.armed?.team === i && m.armed.card === c) || (c === 'double' && m.dbl.includes(i)) ? 'armed' : ''}" data-act="card" data-c="${c}" data-i="${i}" ${t.cards[c] && idle ? '' : 'disabled'}>${CARDS[c]}</button>`).join('')}</div>` : ''}</div>`;
  }).join('');
  return `${head()}<main class="wrap game"><div>${boardSVG(m)}</div><div>${askPanel(m)}<div class="buzz">${sides}</div></div></main>${endSheet(m)}`;
}
const confetti = () => `<div class="fall" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<i style="left:${i * 2.8}%;background:${[...COLORS, '#fff'][i % 7]};animation-duration:${3 + i * 7 % 5 * .6}s;animation-delay:-${i * 13 % 40 / 10}s"></i>`).join('')}</div>`;
function endSheet(m) {
  if (m.tie) return `<div class="veil"><div class="sheet" role="dialog" aria-label="تعادل"><h2>تعادل: سؤال فاصل</h2><p style="font-size:22px;font-weight:600;margin-block:14px">${esc(m.tie.text)}</p>${m.tie.show ? `<div class="ans" style="background:#fff">${esc(m.tie.ans)}</div>` : '<button data-act="tieshow">أظهر الجواب</button>'}<p style="margin-top:14px">من أجاب أولًا؟</p><div class="row">${m.tie.teams.map(t => `<button data-act="tie" data-i="${t}" style="background:${m.teams[t].col};color:#fff">${esc(m.teams[t].name)}</button>`).join('')}</div></div></div>`;
  if (m.won == null || U.peek) return m.won != null ? `<div class="row wrap" style="padding-bottom:24px"><button class="main" data-act="peek">عرض النتيجة</button></div>` : '';
  const t = m.teams[m.won.t];
  return `<div class="veil"><div class="sheet" role="dialog" aria-label="نتيجة الجولة">${bee(t.col, true, 'big')}<h2>${m.over ? 'فاز ' : 'الجولة لـ '}${esc(t.name)}</h2><p>${m.won.why}</p>${t.players.length ? `<p><b>${esc(t.players.join('، '))}</b></p>` : ''}
    ${S.opts.target > 1 ? `<p>${m.teams.map(x => esc(x.name) + ' ' + x.wins).join(' · ')}</p>` : ''}
    <div class="row">${!m.over ? '<button class="go" data-act="next">الجولة التالية</button>' : m.ref ? '<button class="go" data-act="confirm">اعتمد النتيجة في الشجرة</button>' : '<button class="go" data-act="again">العبها مرة أخرى</button><button data-act="go" data-to="setup">غيّر الفرق</button>'}</div>
    <div class="row"><button class="plain" data-act="peek">اعرض اللوحة</button><button class="plain" data-act="undo">تراجع</button></div></div></div>${m.over ? confetti() : ''}`;
}
function cupView() {
  const c = S.cup; if (!c) { S.screen = 'home'; return home(); }
  const R = c.rounds.length, line = (g, k) => {
    const id = g[k], t = id == null ? null : c.teams[id], cls = g.w == null || !t || g.bye ? '' : g.w === id ? 'w' : 'l';
    return `<span class="${cls}" style="--c:${t ? COLORS[t.col] : ''}"><i></i>${t ? esc(t.name) : g.bye ? 'تأهل مباشر' : 'ينتظر'}<b>${g.s && t ? g.s[k === 'a' ? 0 : 1] : ''}</b></span>`;
  };
  const card = (g, ref) => `<button class="m ${g.a != null && g.b != null && g.w == null ? 'ready' : ''}" data-act="match" data-ref="${ref}" ${g.a == null || g.b == null ? 'disabled style="opacity:1"' : ''}>${line(g, 'a')}${line(g, 'b')}</button>`;
  const col = (k, from, to) => `<div class="col">${c.rounds[k].slice(from, to).map((g, i) => card(g, `${k}-${i + from}`)).join('')}</div>`;
  let right = '', left = '';
  for (let k = 0; k < R - 1; k++) { const h = c.rounds[k].length / 2; right += col(k, 0, h); left = col(k, h, h * 2) + left; }
  const w = champ(c), all = [...c.rounds.flatMap((r, k) => r.map((g, i) => [g, `${k}-${i}`])), ...(c.third ? [[c.third, 'third']] : [])];
  const next = all.filter(([g, r]) => g.a != null && g.b != null && g.w == null).sort((x, y) => (x[1] === 'third' ? R - 1.5 : +x[1][0]) - (y[1] === 'third' ? R - 1.5 : +y[1][0]))[0];
  const done = all.some(([g]) => g.w != null && !g.bye);
  return `${head()}<main class="wrap page"><h1>${w != null ? 'البطل: ' + esc(c.teams[w].name) : 'شجرة البطولة'}</h1>
    <div class="row">${next ? `<button class="go" data-act="match" data-ref="${next[1]}">${esc(c.teams[next[0].a].name)} ضد ${esc(c.teams[next[0].b].name)}</button><span>المباراة التالية، ${next[1] === 'third' ? 'المركز الثالث' : roundName(c, +next[1][0])}</span>` : ''}
      ${done ? '' : '<button data-act="redraw">أعد القرعة</button>'}<button class="plain" data-act="endcup">${U.endcup ? 'اضغط مرة أخرى لإنهاء البطولة' : 'إنهاء البطولة'}</button></div></main>
    <div class="scroll wrap"><div class="tree" id="tree"><svg aria-hidden="true"></svg>${right}<div class="col mid"><div>${w != null ? bee(COLORS[c.teams[w].col], true, 'trophy') : trophy}<h3 style="margin-bottom:8px">النهائي</h3>${card(c.rounds[R - 1][0], `${R - 1}-0`)}${c.third ? `<h3 style="margin:22px 0 8px">المركز الثالث</h3>${card(c.third, 'third')}` : ''}</div></div>${left}</div></div>
    ${matchSheet(c)}${w != null && !U.sheet ? confetti() : ''}`;
}
function matchSheet(c) {
  if (!U.sheet) return '';
  const g = gameAt(c, U.sheet), A = c.teams[g.a], B = c.teams[g.b], one = t => `<div>${bee(COLORS[t.col])}<h3>${esc(t.name)}</h3><p>${esc(splitP(t.players).join('، '))}</p></div>`;
  const live = S.match?.ref === U.sheet;
  return `<div class="veil" data-act="shut"><div class="sheet" role="dialog" aria-label="المباراة"><h2>${U.sheet === 'third' ? 'المركز الثالث' : roundName(c, +U.sheet.split('-')[0])}</h2><div class="vs">${one(A)}<em>ضد</em>${one(B)}</div>
    ${g.w == null ? `<button class="go" data-act="play">${live ? 'أكمل المباراة' : 'ابدأ المباراة'}</button><p style="margin-top:18px">أو سجّل الفائز يدويًا</p><div class="row"><button data-act="manual" data-i="${g.a}">${esc(A.name)}</button><button data-act="manual" data-i="${g.b}">${esc(B.name)}</button></div>`
      : `<p>الفائز: <b>${esc(c.teams[g.w].name)}</b></p><div class="row"><button data-act="clear" ${nextPlayed(c, U.sheet) ? 'disabled' : ''}>ألغِ النتيجة</button></div>`}
    <button class="plain" data-act="shut">إغلاق</button></div></div>`;
}
function wires() {
  const tree = $('#tree'); if (!tree) return;
  const box = tree.getBoundingClientRect(), at = r => tree.querySelector(`[data-ref="${r}"]`)?.getBoundingClientRect();
  let d = '';
  S.cup.rounds.forEach((r, k) => { if (k === S.cup.rounds.length - 1) return; r.forEach((_, i) => {
    const a = at(`${k}-${i}`), b = at(`${k + 1}-${i >> 1}`); if (!a || !b) return;
    const toLeft = a.left > b.left, x1 = (toLeft ? a.left : a.right) - box.left, x2 = (toLeft ? b.right : b.left) - box.left, y1 = a.top + a.height / 2 - box.top, y2 = b.top + b.height / 2 - box.top, mx = (x1 + x2) / 2;
    d += `M${x1} ${y1}H${mx}V${y2}H${x2}`;
  }); });
  tree.firstElementChild.innerHTML = `<path d="${d}"/>`;
}
function bank() {
  const l = S.letter, mine = S.custom.filter(c => c.l === l);
  return `${head()}<main class="wrap page"><h1>بنك الأسئلة</h1><div class="chips">${LETTERS.map(x => `<button data-act="letter" data-l="${x}" aria-pressed="${x === l}">${x}</button>`).join('')}</div>
    <div class="two" style="margin-top:0"><table><tbody>${mine.map(c => `<tr><td>${esc(c.q)}</td><td>${esc(c.a)} <button class="plain" data-act="delq" data-i="${S.custom.indexOf(c)}">حذف</button></td></tr>`).join('')}${BANK[l].map(x => `<tr><td>${esc(x.q)}</td><td>${esc(x.a)}</td></tr>`).join('')}</tbody></table>
    <aside class="box"><h2>أضف أسئلتك</h2><p>كل سؤال في سطر، وبعده علامة = ثم الجواب. يُصنَّف تلقائيًا حسب أول حرف في الجواب بعد حذف «ال».</p><textarea id="newq" placeholder="ما عاصمة اليابان؟ = طوكيو" aria-label="أسئلة جديدة"></textarea><button class="main" data-act="addq">أضف للبنك</button>
    <p style="margin-top:16px">استُخدم ${S.used.length} سؤالًا، ولا يتكرر سؤال حتى تنتهي أسئلة حرفه.</p><button class="plain" data-act="resetused">ابدأ الأسئلة من جديد</button></aside></div></main>`;
}
const firstLetter = a => { a = a.trim().replace(/[\u064B-\u0652\u0640]/g, '').replace(/^ال(?=.{2})/, ''); const c = a[0]; return 'أإآٱ'.includes(c) ? 'ا' : c; };

/* ---------- شاشة المقدّم (نافذة ثانية يظهر فيها الجواب) ---------- */
const hostDoc = () => { try { return U.host && !U.host.closed ? U.host.document : null; } catch { return null; } };
function drawHost() {
  const d = hostDoc(), m = S.match; if (!d) return;
  const q = m?.q;
  d.getElementById('h').innerHTML = !m || S.screen !== 'game' ? '<h2>لا توجد مباراة جارية</h2>' : q ? `<section class="ask"><div class="q">${hexLetter(q.letter)}<p>${esc(q.text)}</p></div><div class="ans">${esc(q.ans)}</div>
    ${U.t ? '<div class="bar"><i></i></div>' : ''}<p>${q.by != null ? esc(m.teams[q.by].name) + ' يجيب الآن' : 'بانتظار الجرس'}</p>
    <div class="acts">${q.by != null ? '<button class="ok" data-act="ok">صحيحة</button><button class="no" data-act="no">خاطئة</button>' : m.teams.map((t, i) => q.locked.includes(i) ? '' : `<button data-act="buzz" data-i="${i}" style="background:${t.col};color:#fff">${esc(t.name)}</button>`).join('')}
    <button class="dim" data-act="show">أظهر الجواب للجميع</button><button class="dim" data-act="swap">سؤال آخر</button><button class="dim" data-act="close">لم يجب أحد</button></div></section>` : askPanel(m);
}
function openHost() {
  const w = open('', 'khaliyat-host', 'width=560,height=620');
  if (!w) return toast('المتصفح منع النافذة. اسمح بالنوافذ المنبثقة ثم أعد المحاولة');
  U.host = w; const d = w.document;
  d.documentElement.lang = 'ar'; d.documentElement.dir = 'rtl';
  d.head.innerHTML = [...document.querySelectorAll('link[rel=stylesheet],style')].map(e => e.href ? `<link rel="stylesheet" href="${e.href}">` : e.outerHTML).join('') + '<title>شاشة المقدّم</title>';
  d.body.innerHTML = '<main id="h" style="padding:16px"></main>';
  d.onclick = onClick; d.onkeydown = onKey; drawHost();
}

/* ---------- الرسم والأحداث ---------- */
const VIEW = { home, setup, game, cup: cupView, bank };
function draw() {
  const y = scrollY, sx = $('.scroll')?.scrollLeft;
  $('#app').innerHTML = VIEW[S.screen]();
  if (S.screen === 'cup') { wires(); if (sx != null) $('.scroll').scrollLeft = sx; }
  scrollTo(0, y); save(); drawHost();
}
const go = s => { S.screen = s; U.sheet = null; U.peek = false; U.endcup = false; draw(); scrollTo(0, 0); };
const cleanTeams = () => S.teams.map((t, i) => ({ name: t.name.trim() || 'الفريق ' + (i + 1), players: t.players }));
function startMatch(teams, cols, ref) { S.match = newMatch(teams, cols, ref); U.hist = []; U.t = null; go('game'); }
function setResult(ref, w, s) { const g = gameAt(S.cup, ref); g.w = w; g.s = s; flow(S.cup); if (S.match?.ref === ref) S.match = null; }

const ACT = {
  go: d => { if (d.to !== 'game') U.t = null; go(d.to); },
  mode: d => { S.mode = d.m; if (S.mode === 'board') S.teams = S.teams.slice(0, 6); else while (S.teams.length < 4) S.teams.push({ name: NAMES[S.teams.length], players: '' }); go('setup'); },
  add: () => { S.teams.push({ name: NAMES.find(n => !S.teams.some(t => t.name === n)) || 'الفريق ' + (S.teams.length + 1), players: '' }); draw(); const e = $('#tn' + (S.teams.length - 1)); e.focus(); e.select(); },
  del: d => { S.teams.splice(+d.i, 1); draw(); },
  split: () => {
    const max = S.mode === 'cup' ? MAX_CUP : 6, names = shuffle(splitP($('#names').value)), n = Math.max(2, Math.min(max, +$('#cnt').value || 2));
    if (names.length < n) return toast('عدد الأسماء أقل من عدد الفرق');
    const g = Array.from({ length: n }, () => []); names.forEach((x, i) => g[i % n].push(x));
    S.teams = g.map((p, i) => ({ name: NAMES[i] || 'الفريق ' + (i + 1), players: p.join('، ') })); draw(); toast(`وُزّع ${names.length} لاعبًا على ${n} فرق`);
  },
  start: () => {
    const t = cleanTeams();
    if (new Set(t.map(x => x.name)).size < t.length) return toast('يوجد فريقان بالاسم نفسه، غيّر أحدهما');
    if (S.mode === 'cup') { S.cup = makeCup(t); if (S.match?.ref) S.match = null; go('cup'); SFX.win(); } else startMatch(t, COLORS);
  },
  cell: d => openCell(+d.i), buzz: d => buzz(+d.i), ok: () => judge(true), no: () => judge(false), close: () => closeQ(),
  show: () => { if (S.match?.q) { S.match.q.show = true; draw(); } },
  swap: () => { const q = S.match?.q; if (!q) return; snap(); Object.assign(q, drawQ(q.letter), { show: false }); if (!q.steal) q.by = null; q.steal ? timer(S.opts.ans, 'ans') : timer(S.opts.open, 'open'); draw(); },
  card: d => {
    const m = S.match, t = +d.i, c = d.c; if (m.q || m.bonus || !m.teams[t].cards[c]) return;
    if (m.armed?.team === t && m.armed.card === c) { m.armed = null; return draw(); }
    if (c === 'double') { snap(); m.teams[t].cards.double = 0; m.dbl.push(t); draw(); return toast('ضِعف مفعّلة للسؤال القادم'); }
    if (c === 'freeze' && m.teams.length === 2) return freeze(t, 1 - t);
    if (c === 'steal' && !m.cells.some(x => x.owner >= 0 && x.owner !== t)) return toast('لا توجد خلايا للمنافسين بعد');
    m.armed = { team: t, card: c }; draw();
  },
  undo: () => { if (!U.hist.length) return toast('لا يوجد ما يمكن التراجع عنه'); S.match = JSON.parse(U.hist.pop()); U.t = null; U.peek = false; draw(); },
  peek: () => { U.peek = !U.peek; draw(); },
  finish: () => { const m = S.match; if (m && !m.q && !m.bonus && m.won == null) finish(); },
  next: () => { const m = S.match; m.round++; m.turn = m.won.t; newRound(m); U.hist = []; U.peek = false; draw(); },
  again: () => { const m = S.match; startMatch(m.teams.map(t => ({ name: t.name, players: t.players.join('،') })), m.teams.map(t => t.col), null); },
  tie: d => { snap(); win(+d.i, 'حسم السؤال الفاصل'); }, tieshow: () => { S.match.tie.show = true; draw(); },
  confirm: () => { const m = S.match, g = gameAt(S.cup, m.ref); setResult(m.ref, m.won.t ? g.b : g.a, m.teams.map(t => t.wins)); go('cup'); if (champ(S.cup) != null) SFX.win(); },
  match: d => { U.sheet = d.ref; draw(); }, shut: () => { U.sheet = null; draw(); },
  play: () => {
    if (S.match?.ref === U.sheet) return go('game');
    const c = S.cup, g = gameAt(c, U.sheet), A = c.teams[g.a], B = c.teams[g.b];
    startMatch([A, B], [COLORS[A.col], COLORS[A.col === B.col ? (B.col + 1) % 6 : B.col]], U.sheet);
  },
  manual: d => { setResult(U.sheet, +d.i, null); U.sheet = null; draw(); if (champ(S.cup) != null) SFX.win(); },
  clear: () => { setResult(U.sheet, null, null); U.sheet = null; draw(); },
  redraw: () => { S.cup = makeCup(S.cup.teams); if (S.match?.ref) S.match = null; draw(); toast('أُعيدت القرعة'); },
  endcup: () => { if (!U.endcup) { U.endcup = true; return draw(); } S.cup = null; if (S.match?.ref) S.match = null; go('setup'); },
  letter: d => { S.letter = d.l; draw(); },
  addq: () => {
    let n = 0, bad = 0;
    for (const line of $('#newq').value.split('\n')) { if (!line.trim()) continue; const k = line.lastIndexOf('='), q = line.slice(0, k).trim(), a = line.slice(k + 1).trim(), l = a && firstLetter(a); if (k > 0 && q && BANK[l]) { S.custom.push({ l, q, a }); S.letter = l; n++; } else bad++; }
    draw(); toast(n ? `الأسئلة المضافة: ${n}${bad ? `، وأسطر لم تُفهم: ${bad}` : ""}` : 'اكتب السؤال ثم = ثم الجواب');
  },
  delq: d => { S.custom.splice(+d.i, 1); draw(); }, resetused: () => { S.used = []; draw(); },
  sound: () => { S.opts.sound = !S.opts.sound; draw(); SFX.open(); },
  full: () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => toast('ملء الشاشة غير متاح هنا، جرّب F11')); },
  host: openHost
};
function onClick(e) {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  if (b.classList.contains('veil') && e.target !== b) return;
  ACT[b.dataset.act]?.(b.dataset);
}
function onKey(e) {
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.key === 'Escape' && U.sheet) return ACT.shut();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('.cell') && !S.match?.q) { e.preventDefault(); return openCell(+e.target.closest('.cell').dataset.i); }
  if (S.screen !== 'game' || e.repeat) return;
  const n = /^(?:Digit|Numpad)([1-6])$/.exec(e.code);
  if (n) return buzz(n[1] - 1);
  if (!S.match?.q) return;
  const f = { Enter: () => judge(true), Backspace: () => judge(false), Space: ACT.show }[e.code === 'NumpadEnter' ? 'Enter' : e.code];
  if (f) { e.preventDefault(); f(); }
}
document.addEventListener('click', onClick);
document.addEventListener('keydown', onKey);
document.addEventListener('input', e => {
  const d = e.target.dataset;
  if (d.team != null) S.teams[+d.team][d.f] = e.target.value;
  else if (d.opt) S.opts[d.opt] = e.target.type === 'checkbox' ? e.target.checked : +e.target.value;
  else return;
  save();
});
addEventListener('resize', wires);
document.fonts?.ready.then(wires);
function start(saved) {
  const base = fresh();
  try { const old = saved?.screen ? saved : JSON.parse(localStorage.getItem(KEY)); if (old) S = { ...base, ...old, opts: { ...base.opts, ...old.opts } }; } catch {}
  draw();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => S);
hot?.ready ? hot.ready(start) : start(hot?.data);
}
