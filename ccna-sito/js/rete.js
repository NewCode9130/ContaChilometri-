// Funzioni di base: calcoli IP, numeri casuali ripetibili, scenari di rete, disegno delle topologie.

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- numeri casuali ripetibili: lo stesso seme ricrea lo stesso esercizio ----------
function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = (min, max) => min + Math.floor(f() * (max - min + 1));
  f.pick = l => l[Math.floor(f() * l.length)];
  f.mix = l => { const x = l.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  return f;
}

// ---------- IPv4 ----------
const IP = {
  parse(s) {
    const m = String(s).trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (!m) return null;
    const p = m.slice(1).map(Number);
    return p.some(x => x > 255) ? null : p.reduce((a, x) => a * 256 + x, 0);
  },
  str: n => [n / 16777216, n / 65536, n / 256, n].map(x => Math.floor(x) % 256).join('.'),
  size: len => 2 ** (32 - len),
  mask: len => IP.str(2 ** 32 - 2 ** (32 - len)),
  wild: len => IP.str(2 ** (32 - len) - 1),
  net: (n, len) => Math.floor(n / IP.size(len)) * IP.size(len),
  bcast: (n, len) => IP.net(n, len) + IP.size(len) - 1,
  classe(n) { const a = Math.floor(n / 16777216); return a < 128 ? { c: 'A', len: 8 } : a < 192 ? { c: 'B', len: 16 } : { c: 'C', len: 24 }; },
  classful: n => IP.net(n, IP.classe(n).len),
  cidr(s) {
    const m = String(s).trim().split('/');
    const n = IP.parse(m[0]);
    if (m.length !== 2 || n === null || !/^\d{1,2}$/.test(m[1]) || +m[1] > 32) return null;
    return { n, len: +m[1] };
  },
  usabile(n) { const a = Math.floor(n / 16777216); return a > 0 && a !== 127 && a < 224; },
  privato(n) { const a = Math.floor(n / 16777216), b = Math.floor(n / 65536) % 256; return a === 10 || (a === 172 && b > 15 && b < 32) || (a === 192 && b === 168); },
};

// ---------- IPv6: si lavora su 8 gruppi di 16 bit ----------
const V6 = {
  parse(s) {
    s = String(s).trim().toLowerCase();
    if (!/^[0-9a-f:]+$/.test(s) || (s.match(/::/g) || []).length > 1 || s.includes(':::')) return null;
    let g;
    if (s.includes('::')) {
      const [a, b] = s.split('::').map(x => x ? x.split(':') : []);
      const z = 8 - a.length - b.length;
      if (z < 1) return null;
      g = [...a, ...Array(z).fill('0'), ...b];
    } else g = s.split(':');
    if (g.length !== 8 || g.some(x => !/^[0-9a-f]{1,4}$/.test(x))) return null;
    return g.map(x => parseInt(x, 16));
  },
  full: g => g.map(x => x.toString(16).padStart(4, '0')).join(':'),
  short(g) {
    let best = [0, 0], i = 0;
    while (i < 8) { if (g[i]) { i++; continue; } let j = i; while (j < 8 && !g[j]) j++; if (j - i > best[1]) best = [i, j - i]; i = j; }
    const h = g.map(x => x.toString(16));
    if (best[1] < 2) return h.join(':');
    return h.slice(0, best[0]).join(':') + '::' + h.slice(best[0] + best[1]).join(':');
  },
};

// ---------- nomi delle interfacce ----------
const IFL = s => s.replace(/^g(?=\d)/, 'GigabitEthernet').replace(/^f(?=\d)/, 'FastEthernet').replace(/^s(?=\d)/, 'Serial');

// ---------- scenario: rete di base divisa in LAN e collegamenti /30 ----------
const FORME = { linea: 'Linea', anello: 'Anello', stella: 'Stella' };

function baseCasuale(r) {
  const k = r.int(0, 2);
  if (k === 0) return { n: IP.parse(`10.${r.int(1, 250)}.0.0`), len: 16 };
  if (k === 1) return { n: IP.parse(`172.${r.int(16, 31)}.0.0`), len: 16 };
  return { n: IP.parse(`192.168.${r.int(1, 250)}.0`), len: 24 };
}

function scenario(r, cfg = {}, fix = {}) {
  const auto = baseCasuale(r);
  const base = cfg.mode === 'mio' && cfg.base ? IP.cidr(cfg.base) : auto;
  let n = fix.n || +cfg.n || r.int(2, 4);
  let shape = fix.shape || (cfg.shape && cfg.shape !== 'auto' ? cfg.shape : r.pick(['linea', 'anello', 'stella']));
  if (shape === 'stella') { if (fix.n && fix.n < 4) shape = 'linea'; else if (+cfg.n && +cfg.n < 4) shape = 'linea'; else n = 4; }
  if (shape === 'anello' && n < 3) { if (+cfg.n === 2 || fix.n === 2) shape = 'linea'; else n = 3; }
  const net = IP.net(base.n, base.len);
  const lp = base.len <= 21 ? 24 : base.len + 3, sz = IP.size(lp);
  const S = { base: { n: net, len: base.len }, n, shape, lp, routers: [], lans: [], links: [], tun: { n: net + 6 * sz, len: 30 } };
  for (let i = 0; i < n; i++) S.routers.push({ i, name: 'R' + (i + 1), ifs: [] });
  S.routers.forEach(R => {
    if (shape === 'stella' && R.i === 0) return;
    const nn = net + S.lans.length * sz, k = S.lans.length + 1;
    const L = { id: k, r: R.i, n: nn, len: lp, net: IP.str(nn), mask: IP.mask(lp), wild: IP.wild(lp), gw: IP.str(nn + 1), pc: IP.str(nn + 10), pcName: 'PC' + k };
    S.lans.push(L);
    R.ifs.push({ name: 'g0/0', ip: L.gw, len: lp, n: nn, lan: L });
  });
  const pairs = shape === 'stella' ? [[0, 1], [0, 2], [0, 3]] : Array.from({ length: n - 1 }, (_, i) => [i, i + 1]).concat(shape === 'anello' ? [[n - 1, 0]] : []);
  pairs.forEach(([a, b], k) => {
    const nn = net + 7 * sz + 4 * k, K = { a, b, n: nn, len: 30, net: IP.str(nn), mask: IP.mask(30), wild: IP.wild(30), ipA: IP.str(nn + 1), ipB: IP.str(nn + 2) };
    const libera = R => { const u = R.ifs.map(x => x.name); return ['g0/0', 'g0/1', 'g0/2'].find(x => !u.includes(x) && (x !== 'g0/0' || (shape === 'stella' && R.i === 0))); };
    K.ifA = libera(S.routers[a]); S.routers[a].ifs.push({ name: K.ifA, ip: K.ipA, len: 30, n: nn, link: K, to: b, nh: K.ipB });
    K.ifB = libera(S.routers[b]); S.routers[b].ifs.push({ name: K.ifB, ip: K.ipB, len: 30, n: nn, link: K, to: a, nh: K.ipA });
    S.links.push(K);
  });
  // distanza in numero di router, usata per rotte e hop
  S.dist = (a, b) => { const d = { [a]: 0 }, q = [a]; while (q.length) { const x = q.shift(); if (x === b) return d[x]; S.routers[x].ifs.forEach(f => { if (f.to !== undefined && !(f.to in d)) { d[f.to] = d[x] + 1; q.push(f.to); } }); } return Infinity; };
  S.next = (a, b) => S.routers[a].ifs.filter(f => f.to !== undefined && S.dist(f.to, b) === S.dist(a, b) - 1);
  S.lanOf = i => S.lans.find(l => l.r === i);
  return S;
}

// ---------- simboli e disegno ----------
const ICO = {
  router: '<ellipse cx="0" cy="9" rx="29" ry="12"/><path class="lato" d="M-29-7V9a29 12 0 0 0 58 0V-7z"/><ellipse class="top" cx="0" cy="-7" rx="29" ry="12"/><path class="seg" d="M-15-7h9m-3-3 3 3-3 3M15-7H6m3-3-3 3 3 3M0-9v-6m-3 2 3-3 3 3M0-5v6m-3-2 3 3 3-3"/>',
  switch: '<path class="lato" d="M-31-4h54v20h-54z"/><path class="lato2" d="M23-4l8-9v20l-8 9z"/><path class="top" d="M-31-4l8-9h54l-8 9z"/><path class="seg" d="M-24 3h16m-4-3 4 3-4 3M16 10H0m4-3-4 3 4 3"/>',
  pc: '<rect class="lato" x="-22" y="-17" width="44" height="29" rx="2"/><rect class="vetro" x="-18" y="-13" width="36" height="21"/><path class="lato" d="M-5 12H5l3 7H-8z"/>',
  server: '<path class="lato" d="M-15-20h26v40h-26z"/><path class="lato2" d="M11-20l6-5v40l-6 5z"/><path class="top" d="M-15-20l6-5h26l-6 5z"/><path class="seg" d="M-10-13H6M-10-6H6M-10 1H6"/><circle class="punto" cx="4" cy="13" r="2"/>',
  cloud: '<path class="top" d="M-26 14a12 12 0 0 1-2-24 17 17 0 0 1 31-6 14 14 0 0 1 24 12 10 10 0 0 1-2 18z"/>',
};

// nodi: {id,k,x,y,name,sub,side}  cavi: {a,b,l,la,lb,c,off}
function disegna({ w, h, nodes, edges }, alt = 'Schema della rete') {
  const N = Object.fromEntries(nodes.map(n => [n.id, n]));
  const cavi = edges.map(e => {
    const a = N[e.a], b = N[e.b], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
    const at = (d, s) => { const t = d / L; return [a.x + dx * t + (-dy / L) * s, a.y + dy * t + (dx / L) * s]; };
    const vert = Math.abs(dy) > Math.abs(dx);
    const T = (p, s, cls, anchor = 'middle') => s ? `<text class="${cls}" x="${p[0].toFixed(1)}" y="${(p[1] + 4).toFixed(1)}" text-anchor="${anchor}">${esc(s)}</text>` : '';
    const d = Math.min(60, L * .3);
    const flip = dx < 0 ? -1 : 1;
    const side = vert ? 'start' : 'middle';
    const pa = vert ? [at(d, 0)[0] + 10, at(d, 0)[1]] : at(d, -13 * flip), pb = vert ? [at(L - d, 0)[0] + 10, at(L - d, 0)[1]] : at(L - d, -13 * flip);
    const qa = vert ? null : at(d, 15 * flip), qb = vert ? null : at(L - d, 15 * flip);
    const mid = vert ? [at(L / 2, 0)[0] + 10, at(L / 2, 0)[1]] : at(L / 2, (e.ia ? -30 : e.alto ? -24 : -13) * flip);
    const led = (p, on) => `<path class="led ${on}" transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})" d="M-5 4h10L0-5z"/>`;
    return `<line class="cavo ${e.c || ''}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>` + (e.noled ? '' : led(at(38, 0), e.off === 'a' || e.off === 'ab' ? 'giu' : 'su') + led(at(L - 38, 0), e.off === 'b' || e.off === 'ab' ? 'giu' : 'su')) +
      T(mid, e.l, 'net', side) + T(pa, e.la, 'ifn', side) + T(pb, e.lb, 'ifn', side) + (vert ? '' : T(qa, e.ia, 'ipn') + T(qb, e.ib, 'ipn'));
  }).join('');
  const nn = nodes.map(n => {
    const pos = n.side === 'l' ? [-38, 0, 'end'] : n.side === 'r' ? [38, 0, 'start'] : n.side === 'b' ? [0, 38, 'middle'] : [0, n.sub ? -45 : -29, 'middle'];
    return `<g class="nodo ${n.k} ${n.hot ? 'hot' : ''}" transform="translate(${n.x} ${n.y})">${ICO[n.k]}<text class="nome" x="${pos[0]}" y="${pos[1]}" text-anchor="${pos[2]}">${esc(n.name)}</text>${n.sub ? `<text class="ipn" x="${pos[0]}" y="${pos[1] + 17}" text-anchor="${pos[2]}">${esc(n.sub)}</text>` : ''}</g>`;
  }).join('');
  return `<div class="scroll topo" tabindex="0" role="group" aria-label="${esc(alt)}"><svg viewBox="0 0 ${w} ${h}" style="min-width:${Math.min(w, 560)}px;max-width:${w}px" role="img" aria-label="${esc(alt)}">${cavi}${nn}</svg></div>`;
}

// topologia dei router di uno scenario
function topoRouter(S, o = {}) {
  let P, w, h;
  if (S.shape === 'linea') { const st = S.n === 4 ? 190 : 240; P = S.routers.map((_, i) => ({ x: 110 + i * st, y: 70 })); w = 260 + st * (S.n - 1); h = 250; }
  else if (S.shape === 'anello') { P = S.n === 3 ? [[230, 60], [530, 60], [530, 250]] : [[230, 60], [530, 60], [530, 250], [230, 250]]; P = P.map(([x, y]) => ({ x, y })); w = 760; h = 310; }
  else { P = [[380, 185], [230, 50], [530, 50], [530, 310]].map(([x, y]) => ({ x, y })); w = 760; h = 370; }
  const nodes = [], edges = [];
  S.routers.forEach((R, i) => nodes.push({ id: R.name, k: 'router', x: P[i].x, y: P[i].y, name: R.name, hot: o.hot === i }));
  const breve = s => '.' + s.split('.')[3];
  S.links.forEach(K => edges.push({ a: 'R' + (K.a + 1), b: 'R' + (K.b + 1), l: K.net + '/30', la: K.ifA, lb: K.ifB, ia: breve(K.ipA), ib: breve(K.ipB), c: o.seriale ? 'ser' : '' }));
  S.lans.forEach(L => {
    const p = P[L.r], lin = S.shape === 'linea', sx = p.x < 380;
    const q = lin ? { x: p.x, y: 185, side: 'b' } : { x: p.x + (sx ? -168 : 168), y: p.y, side: 'b' };
    nodes.push({ id: L.pcName, k: 'pc', ...q, name: L.pcName, sub: L.pc, hot: o.hotLan === L.id });
    edges.push({ a: 'R' + (L.r + 1), b: L.pcName, l: L.net + '/' + L.len, la: lin ? 'g0/0' : '', c: 'lan', alto: 1 });
  });
  return disegna({ w, h, nodes, edges }, `Rete con ${S.n} router, forma ${FORME[S.shape]}`);
}

// topologia con switch: porte e VLAN
function topoSwitch(o) {
  const nodes = [], edges = [], sw = o.sw, st = 330;
  sw.forEach((s, i) => {
    const x = 170 + i * st;
    nodes.push({ id: s.name, k: 'switch', x, y: o.router ? 175 : 70, name: s.name, side: o.router && !i ? 'l' : undefined });
    s.pcs.forEach((p, j) => { const px = x + (j - (s.pcs.length - 1) / 2) * 140, py = (o.router ? 175 : 70) + 130; nodes.push({ id: p.name, k: 'pc', x: px, y: py, name: p.name + (p.vlan ? ` VLAN ${p.vlan}` : ''), sub: p.ip, side: 'b' }); edges.push({ a: s.name, b: p.name, l: p.port, c: 'lan' }); });
    if (i) edges.push({ a: sw[i - 1].name, b: s.name, l: o.trunk || '', la: sw[i - 1].up || 'g0/1', lb: s.up || 'g0/1', c: 'tr' });
  });
  if (o.router) { nodes.push({ id: 'R1', k: 'router', x: 170, y: 45, name: 'R1', side: 'r' }); edges.push({ a: 'R1', b: sw[0].name, la: 'g0/0', lb: 'g0/2', c: 'tr' }); }
  return disegna({ w: 340 + st * (sw.length - 1), h: (o.router ? 175 : 70) + 200, nodes, edges }, 'Rete con switch');
}

// ---------- STP: calcolo della topologia ad anello ----------
const COSTI = { '100 Mb/s': 19, '1 Gb/s': 4, '10 Gb/s': 2 };
function stp(r, n) {
  const mac = r.mix(['0001.42A1.10', '0002.16B3.20', '0005.5E07.30', '000A.41C9.40', '00D0.BA12.50']);
  const sw = Array.from({ length: n }, (_, i) => ({ i, name: 'SW' + (i + 1), pri: 32769, mac: mac[i] + r.int(10, 99) }));
  if (r() < .55) sw[r.int(0, n - 1)].pri = r.pick([24577, 28673, 4097]);
  if (r() < .3) sw[r.int(0, n - 1)].pri = 28673;
  const links = sw.map((s, i) => ({ a: i, b: (i + 1) % n, v: r.pick(Object.keys(COSTI)) })); // sw i: g0/1 verso il successivo, g0/2 verso il precedente
  const better = (a, b) => sw[a].pri - sw[b].pri || (sw[a].mac < sw[b].mac ? -1 : 1);
  const root = sw.map(s => s.i).sort(better)[0];
  const cost = Array(n).fill(Infinity), rp = Array(n).fill(null); cost[root] = 0;
  const ports = i => [{ p: 'g0/1', l: i, o: (i + 1) % n }, { p: 'g0/2', l: (i + n - 1) % n, o: (i + n - 1) % n }];
  for (let k = 0; k < n; k++) sw.forEach(s => ports(s.i).forEach(q => { cost[s.i] = Math.min(cost[s.i], cost[q.o] + COSTI[links[q.l].v]); }));
  sw.forEach(s => { if (s.i !== root) rp[s.i] = ports(s.i).slice().sort((x, y) => (cost[x.o] + COSTI[links[x.l].v]) - (cost[y.o] + COSTI[links[y.l].v]) || better(x.o, y.o))[0].p; });
  let blk = null;
  links.forEach((l, k) => { const des = cost[l.a] - cost[l.b] || better(l.a, l.b); const other = des < 0 ? l.b : l.a; const p = ports(other).find(q => q.l === k).p; if (rp[other] !== p) blk = { sw: other, port: p, link: k }; });
  const P = n === 3 ? [[180, 80], [560, 80], [370, 270]] : [[180, 80], [560, 80], [560, 270], [180, 270]];
  const svg = show => disegna({ w: 740, h: 340, nodes: sw.map((s, i) => ({ id: s.name, k: 'switch', x: P[i][0], y: P[i][1], name: s.name, side: P[i][1] > 200 ? 'b' : undefined })), edges: links.map((l, k) => ({ a: sw[l.a].name, b: sw[l.b].name, l: l.v, la: 'g0/1', lb: 'g0/2', c: 'tr', off: show && blk.link === k ? (l.a === blk.sw ? 'a' : 'b') : '' })) }, 'Switch collegati ad anello');
  return { sw, links, root, cost, rp, blk, ports, svg };
}

// ---------- CLI: prompt Cisco ----------
function conPrompt(dev, lines) {
  let m = '>', d = dev;
  return lines.map(l => {
    const c = l.c, pc = c.match(/^(PC\d*|C:\\)>\s*/);
    if (pc) return { ...l, p: pc[1] + '>', c: c.slice(pc[0].length) };
    const p = d + m, x = c.toLowerCase();
    if (x === 'enable') m = '#';
    else if (x.startsWith('configure')) m = '(config)#';
    else if (x === 'end') m = '#';
    else if (x === 'exit') m = '(config)#';
    else if (m !== '#' && m !== '>') {
      if (x.startsWith('hostname')) d = c.split(' ')[1];
      if (/^interface \S*\d\.\d/.test(x)) m = '(config-subif)#';
      else if (/^interface/.test(x)) m = '(config-if)#';
      else if (/^(ipv6 )?router /.test(x)) m = '(config-router)#';
      else if (/^vlan \d/.test(x)) m = '(config-vlan)#';
      else if (/^ip dhcp pool/.test(x)) m = '(dhcp-config)#';
      else if (/^ip access-list ext/.test(x)) m = '(config-ext-nacl)#';
      else if (/^ip access-list sta/.test(x)) m = '(config-std-nacl)#';
      else if (/^(ip route|ipv6 route|access-list|username|ip nat inside source|ip name-server|spanning-tree (mode|vlan)|ip dhcp excl|ip host|ip domain|ipv6 unicast)/.test(x)) m = '(config)#';
    }
    return { ...l, p };
  });
}

// ---------- confronto dei comandi: accetta le abbreviazioni Cisco ----------
const normCmd = s => String(s).trim().toLowerCase().replace(/\s+/g, ' ').replace(/\b(gigabitethernet|gigabit|gig|gi|g)\s?(?=\d)/g, 'g').replace(/\b(fastethernet|fast|fa|f)\s?(?=\d\/)/g, 'f').replace(/\b(serial|ser|se|s)\s?(?=\d\/)/g, 's').replace(/\b(tunnel|tun|tu)\s?(?=\d)/g, 'tunnel');
function cmdDiff(user, exp) {
  const a = normCmd(user).split(' '), b = normCmd(exp).split(' ');
  for (let i = 0; i < b.length; i++) {
    if (a[i] === undefined) return { i, manca: exp.split(' ')[i] };
    if (a[i] === b[i]) continue;
    if (/^[a-z-]+$/.test(b[i]) && a[i].length >= 2 && b[i].startsWith(a[i])) continue;
    return { i, dato: a[i], serve: b[i] };
  }
  return a.length > b.length ? { i: b.length, extra: a[b.length] } : null;
}
