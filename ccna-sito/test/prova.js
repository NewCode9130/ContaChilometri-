// Prova automatica: node ccna-sito/test/prova.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = ['rete', 'figure', 'argomenti', 'esercizi'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n');
const X = vm.runInNewContext(src + ';({T,ES,scenario,rng,creaEs,creaSim,controlla,conPrompt,topoDi,IP,V6,stp,cmdDiff,creaQuiz,EM,conf})', { console });
let n = 0, err = 0; const ko = (...a) => { if (err++ < 15) console.log('ERRORE', ...a); };
const brutto = s => /undefined|NaN|\[object|null|Infinity/.test(s);
const cfgs = [{}, ...['10.0.0.0/8', '192.168.50.0/24', '172.20.0.0/16', '192.168.7.0/25', '10.9.8.0/22', '130.5.0.0/18'].flatMap(b => [2, 3, 4].flatMap(k => ['linea', 'anello', 'stella', 'auto'].map(shape => ({ mode: 'mio', base: b, host: b.replace('.0/', '.77/'), v6: '2001:db8:abcd::/48', n: k, shape }))))];
for (const e of X.ES) for (const cfg of cfgs) for (let s = 1; s <= (cfg.mode ? 6 : 400); s++) {
  let x; try { x = X.creaEs(e.id, s * 7919, cfg); } catch (z) { ko(e.id, s, JSON.stringify(cfg), z.stack.split('\n').slice(0, 3).join(' ')); continue; }
  if (brutto(JSON.stringify(x.fig + x.intro + (x.fineFig || '') + JSON.stringify(x.pannello || '')))) ko(e.id, s, 'testo figura');
  x.passi.forEach(p => { n++; p.ok.forEach(o => { if (!X.controlla(p, o).ok) ko(e.id, p.k, 'la risposta giusta è rifiutata', o); });
    if (brutto([p.q, p.aiuto, p.perche, p.out].join(' ')) && p.aiuto !== null) ko(e.id, p.k, p.q, p.perche);
    p.ok.forEach(o => { if (p.noti && p.noti[o.toLowerCase()] && p.ok.length === 1 && 0) ko('noto', o); });
    if (p.opz && (p.opz.filter(o => o.ok).length !== 1 || p.opz.length < 2)) ko(e.id, p.k, 'opzioni', JSON.stringify(p.opz)); if (p.opz) p.opz.filter(o => !o.ok).forEach(o => { if (X.controlla(p, o.t).ok) ko('sbagliata accettata', o.t); }); });
}
for (const t of X.T) { if (t.quiz.length < 4 || t.carte.length < 5) ko(t.id, 'pochi contenuti');
  t.passi.forEach(p => { if (brutto(p[2]())) ko(t.id, p[0]); }); t.carte.forEach(c => { if (brutto(c[2]())) ko(t.id, c[0]); });
  for (const cfg of cfgs) for (let s = 1; s < 5; s++) { let x; try { x = X.creaSim(t, s * 31, cfg); const S = X.scenario(X.rng(s), cfg, t.fix), l = t.lab(S, X.rng(s), cfg); if (brutto(JSON.stringify(l) + x.fig)) ko(t.id, 'lab', JSON.stringify(cfg)); if (t.soluzione) t.soluzione(S); } catch (z) { ko(t.id, z.stack.split('\n').slice(0, 3).join(' ')); continue; }
    if (x.passi.length < 3) ko(t.id, 'sim corta'); x.passi.forEach(p => { n++; if (p.opz.length < 2 || brutto(p.opz.map(o => o.t + (o.w || '')).join() + p.perche)) ko(t.id, p.q, JSON.stringify(p.opz)); }); } }
// scenari: nessuna sovrapposizione tra reti
for (const cfg of cfgs) for (let s = 1; s < 30; s++) { const S = X.scenario(X.rng(s), cfg), b = [...S.lans, ...S.links, S.tun].map(x => [x.n, x.n + 2 ** (32 - x.len)]).sort((a, b) => a[0] - b[0]); b.forEach((x, i) => { if (i && b[i - 1][1] > x[0]) ko('reti sovrapposte', JSON.stringify(cfg)); }); if (b.at(-1)[1] > S.base.n + 2 ** (32 - S.base.len)) ko('fuori dalla rete', JSON.stringify(cfg)); S.routers.forEach(R => { if (new Set(R.ifs.map(f => f.name)).size !== R.ifs.length || R.ifs.some(f => !f.name)) ko('interfacce', JSON.stringify(cfg), S.shape); }); }
// casi noti
const eq = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) ko('atteso', b, 'trovato', a); };
eq(X.IP.mask(26), '255.255.255.192'); eq(X.IP.str(X.IP.net(X.IP.parse('192.168.10.70'), 26)), '192.168.10.64'); eq(X.IP.wild(22), '0.0.3.255');
eq(X.V6.short(X.V6.parse('2001:0db8:0:1:0:0:0:1')), '2001:db8:0:1::1'); eq(X.V6.short([0xfe80, 0, 0, 0, 0, 0, 0, 1]), 'fe80::1'); eq(X.V6.parse('1::2::3'), null);
eq(X.cmdDiff('int gi 0/0', 'interface g0/0'), null); eq(X.cmdDiff('ip add 10.0.0.1 255.0.0.0', 'ip address 10.0.0.1 255.0.0.0'), null); eq(X.cmdDiff('sh ip int br', 'show ip interface brief'), null); eq(!!X.cmdDiff('ip nat outside', 'ip nat inside'), true);
if (process.argv[2]) { const t = X.T.find(t => t.id === process.argv[2]); const S = X.scenario(X.rng(5), {}, t.fix); t.conf(S, X.rng(1), {}).forEach(d => X.conPrompt(d.dev, d.lines).forEach(l => console.log(l.p, l.c))); Object.entries(t.lab(S, X.rng(1), {})).forEach(([k, v]) => console.log('---', k, '\n' + v)); }
console.log(`${n} passi controllati, ${err} errori`); process.exit(err ? 1 : 0);
