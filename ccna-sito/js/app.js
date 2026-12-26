{
const $ = s => document.querySelector(s), main = $('#main');
const ORDINE = ['ipv4', 'statico', 'vlan', 'trunk', 'stp', 'ospf', 'dhcp', 'dns', 'nat', 'acl', 'ipv6', 'diag', 'rip', 'eigrp', 'ppp', 'gre'];
const seme = () => Math.floor(Math.random() * 2 ** 31);
const data = t => new Date(t).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const pct = x => Math.round(100 * x.ok / x.n);
const btn = (a, t, c = '', x = '') => `<button type="button" data-a="${a}" class="${c}" ${x}>${t}</button>`;
const link = (h, t, c = 'btn') => `<a class="${c}" href="#${h}">${t}</a>`;
const ledDi = p => p >= 80 ? 'su' : p ? 'meta' : 'no', nomeLed = { su: 'Completato', meta: 'In corso', no: 'Da iniziare' };
const icona = k => `<svg class="ic" viewBox="-34 -27 68 52" aria-hidden="true"><g class="nodo ${k}">${ICO[k]}</g></svg>`;
const fuori = t => t.esame ? '' : '<span class="tag">non è nell\'esame attuale</span>';
let cf = null; // indirizzi e topologia mostrati nelle lezioni e nei laboratori
const semeLez = {};

// ======================================================== OGGI
function piano(min) {
  const deb = deboli()[0], prossima = ORDINE.map(i => TM[i]).find(t => (st.lez[t.id]?.f || 0) < passiLez(t)), tL = prossima || TM[ORDINE[0]];
  const dueN = tutteCarte().filter(c => scade(c.id) && st.carte[c.id]).length, I = [];
  const lez = { k: 'lez', ref: tL.id, h: 'lezione-' + tL.id, n: 'Lezione: ' + tL.n, m: 8 }, tE = deb ? TM[deb.t] : tL;
  const es = { k: 'es', t: tE.id, h: 'esercizio-' + tE.es[0], n: (deb ? 'Ripeti: ' : 'Esercizio: ') + tE.n, m: 6 }, car = { k: 'carte', h: 'carte-oggi', n: dueN ? `Flashcard: ${dueN} da ripassare` : 'Flashcard: 10 carte', m: 4 };
  if (deb) I.push(es, min > 10 ? lez : car); else I.push(min > 10 ? lez : { ...lez, m: 5 }, min > 10 ? es : car);
  if (min >= 20) I.push(car);
  if (min >= 30) { const s = ORDINE.map(i => TM[i]).find(t => st.lez[t.id] && !st.sto.some(x => x.k === 'sim' && x.ref === t.id)) || tL; I.push({ k: 'sim', ref: s.id, h: 'simulazione-' + s.id, n: 'Simulazione: ' + s.n, m: 6 }); if (deb) I.push({ k: 'esame', h: 'esame', n: '10 domande miste', m: 5 }); }
  return I;
}
function fatto(k, ref, t) { const i = st.ses && st.ses.l.find(x => !x.ok && x.k === k && (!x.ref || x.ref === ref) && (!x.t || x.t === t)); if (i) { i.ok = 1; if (st.ses.l.every(x => x.ok)) st.ses.fine = Date.now(); salva(); } barra(); }
function barra() {
  const b = $('#sess'), s = st.ses;
  if (!s || s.fine) { b.hidden = true; return; }
  const i = s.l.findIndex(x => !x.ok), x = s.l[i];
  b.hidden = false; b.innerHTML = `<div class="in"><span><b>Sessione</b> passo ${i + 1} di ${s.l.length}: ${esc(x.n)}</span><span class="az">${location.hash.slice(1) === x.h ? '' : link(x.h, 'Vai al passo', 'btn chiaro')}${btn('salta', 'Salta', 'lieve')}${btn('chiudi', 'Chiudi', 'lieve')}</span></div>`;
}
function vOggi() {
  const s = st.ses && !st.ses.fine ? st.ses : null, l = s ? s.l : piano(st.min), er = errori().slice(0, 4), ult = st.sto.slice(-4).reverse(), fin = T.filter(t => avanz(t) >= 80).length;
  const tot = l.reduce((a, x) => a + x.m, 0), nx = s && s.l.find(x => !x.ok);
  return `<section class="band alto"><div class="in duo">
    <div class="mappa"><h1 tabindex="-1">La tua rete di studio</h1><p>${fin ? `${fin} argomenti su 16 completati.` : 'Scegli un dispositivo per aprire il suo argomento.'} La luce indica a che punto sei.</p>
      ${GRUPPI.map(([g, n]) => `<div class="riga ${g}"><h2>${n}</h2><div class="nodi">${T.filter(t => t.g === g).map(t => { const p = avanz(t); return `<a href="#argomento-${t.id}">${icona(t.ico)}<i class="luce ${ledDi(p)}"></i><span>${t.n.replace(' e subnetting', '')}</span><small>${nomeLed[ledDi(p)]}${p && p < 80 ? ` ${p}%` : ''}</small></a>`; }).join('')}</div></div>`).join('')}
    </div>
    <div class="piano"><h2>${s ? 'Sessione in corso' : 'Sessione di oggi'}</h2>
      ${s ? '' : `<div class="seg" role="group" aria-label="Durata">${[10, 20, 30].map(m => btn('min', m + ' min', st.min === m ? 'on' : '', `data-v="${m}" aria-pressed="${st.min === m}"`)).join('')}</div>`}
      <ol>${l.map(x => `<li class="${x.ok ? 'ok' : ''}"><a href="#${x.h}">${esc(x.n)}</a><span>${x.ok ? 'fatto' : x.m + ' min'}</span></li>`).join('')}</ol>
      ${s ? link(nx.h, 'Continua', 'btn scuro') : btn('inizia', `Inizia, circa ${tot} minuti`, 'scuro')}</div>
  </div></section>
  <section class="band"><div class="in duo pari">
    <div><h2>Da ripetere</h2>${er.length ? `<p>Sono le abilità in cui sbagli di più.</p><ul class="lista">${er.map(rigaErr).join('')}</ul>${link('ripasso', 'Vedi tutti gli errori', 'testo')}` : `<p>Qui compaiono gli argomenti in cui sbagli di più, con il pulsante per rifare lo stesso esercizio.</p>${link('esercizio-subnet', 'Fai il primo esercizio')}`}</div>
    <div><h2>Ultimi risultati</h2>${ult.length ? `<ul class="lista">${ult.map(rigaSto).join('')}</ul>${link('risultati', 'Apri la cronologia', 'testo')}` : '<p>Dopo ogni esercizio trovi qui il punteggio e la data.</p>'}</div>
  </div></section>
  <section class="band nota"><div class="in"><h2>L'esame cambia il 3 febbraio 2027</h2><div class="duo pari"><p>Fino al 2 febbraio 2027 l'esame CCNA 200-301 è nella versione 1.1. Dal 3 febbraio parte la versione 2.0. RIP, EIGRP, PPP e GRE non compaiono tra gli argomenti ufficiali: qui restano perché li hai richiesti, ma studiali per ultimi se prepari l'esame.</p><p>La versione 2.0 chiede anche argomenti che questo sito non copre: EtherChannel, OSPFv3, HSRP e VRRP, Wi-Fi, AAA, port security, IPsec, SNMP, syslog, automazione e intelligenza artificiale. <a href="https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301_CCNA_v2.0_Exam_Topics_PDF.pdf">Leggi l'elenco ufficiale Cisco</a>.</p></div></div></section>`;
}
const rigaErr = e => `<li><div><b>${esc(e.k)}</b><span>${TM[e.t].n}, ${plur(e.n, 'errore', 'errori')}</span></div>${btn('rifai', 'Rifai', '', `data-v="${e.ref.id}" data-t="${e.t}"`)}</li>`;
const nomeSto = x => x.k === 'es' ? EM[x.ref].n : x.k === 'sim' ? 'Simulazione: ' + TM[x.ref].n : x.k === 'quiz' ? 'Domande: ' + TM[x.ref].n : x.ref === 'errori' ? 'Ripasso degli errori' : 'Domande miste';
const rigaSto = x => `<li><div><b>${esc(nomeSto(x))}</b><span>${data(x.t)}</span></div><span class="voto ${pct(x) >= 80 ? 'b' : pct(x) < 50 ? 'm' : ''}">${x.ok} su ${x.n}</span></li>`;

// ======================================================== PERCORSI
const testa = (t, p, x = '') => `<section class="band testa"><div class="in"><h1 tabindex="-1">${t}</h1>${p ? `<p>${p}</p>` : ''}${x}</div></section>`;
const corpo = x => `<section class="band"><div class="in">${x}</div></section>`;
function vPercorsi() {
  return testa('Percorsi', 'Ogni percorso ha una lezione a passi brevi, esercizi, una simulazione, flashcard e un laboratorio.') + corpo(GRUPPI.map(([g, n]) => `<h2>${n}</h2><ul class="lista perc">${T.filter(t => t.g === g).map(t => { const p = avanz(t); return `<li><i class="luce ${ledDi(p)}"></i><div><a href="#argomento-${t.id}"><b>${t.n}</b></a> ${fuori(t)}<span>${t.intro}</span></div><div class="prog"><div class="bar"><i style="width:${p}%"></i></div>${p}%</div></li>`; }).join('')}</ul>`).join(''));
}
function vArg(t) {
  const p = avanz(t), f = st.lez[t.id]?.f || 0, tp = passiLez(t), ul = (k, r) => st.sto.filter(x => x.k === k && x.ref === r).at(-1), esito = x => x ? `Ultimo risultato: ${x.ok} su ${x.n}` : 'Non ancora fatto', er = errori().filter(e => e.t === t.id), due = carteDi(t.id).filter(c => scade(c.id)).length;
  return testa(t.n, t.intro + ' ' + fuori(t), `<div class="bar grande" role="img" aria-label="Avanzamento ${p}%"><i style="width:${p}%"></i></div>`) + corpo(`<ol class="tappe">
    <li><div><b>Lezione</b><span>${tp} passi brevi. ${f ? `Sei arrivato al passo ${Math.min(f, tp)}.` : ''}</span></div>${link('lezione-' + t.id, f && f < tp ? 'Continua' : f ? 'Rileggi' : 'Inizia')}</li>
    ${t.es.map(e => `<li><div><b>${EM[e].n}</b><span>${EM[e].d} ${esito(ul('es', e))}.</span></div>${link('esercizio-' + e, 'Esercizio')}</li>`).join('')}
    <li><div><b>Simulazione guidata</b><span>Scegli il comando giusto e vedi il terminale che si completa. ${esito(ul('sim', t.id))}.</span></div>${link('simulazione-' + t.id, 'Simula')}</li>
    <li><div><b>Domande di teoria</b><span>${t.quiz.length} domande. ${esito(ul('quiz', t.id))}.</span></div>${link('domande-' + t.id, 'Rispondi')}</li>
    <li><div><b>Flashcard</b><span>${t.carte.length} carte, ${due} da vedere oggi.</span></div>${link('carte-' + t.id, 'Ripassa')}</li>
    <li><div><b>Packet Tracer</b><span>${t.labTopo}</span></div>${link('lab-' + t.id, 'Apri')}</li></ol>
    ${er.length ? `<h2>I tuoi errori in questo argomento</h2><ul class="lista">${er.map(rigaErr).join('')}</ul>` : ''}`);
}

// ======================================================== IMPOSTAZIONI IP E TOPOLOGIA
function formCfg(usa, topo, nmax, id) {
  const c = st.cfg, mio = c.mode === 'mio', ex = { host: ['IP e prefisso', '192.168.10.70/26'], base: ['Rete di partenza', '192.168.10.0/24'], v6: ['Prefisso IPv6 /48', '2001:db8:10::/48'] };
  if (!usa) return '';
  const campo = ex[usa], sel = (i, n, o, v) => `<label>${n}<select id="${i}">${o.map(([a, b]) => `<option value="${a}" ${String(v) === String(a) ? 'selected' : ''}>${b}</option>`).join('')}</select></label>`;
  const nn = usa === 'switch' ? [['auto', 'A caso'], [3, '3'], [4, '4']] : [['auto', 'A caso'], ...[2, 3, 4].filter(x => !nmax || x <= nmax).map(x => [x, x])];
  return `<form class="cfg" data-f="cfg" data-usa="${usa}" data-dove="${id}">${campo ? `<div class="seg" role="group" aria-label="Indirizzi">${btn('mode', 'IP assegnati', mio ? '' : 'on', `data-v="auto" aria-pressed="${!mio}"`)}${btn('mode', 'Scelgo io', mio ? 'on' : '', `data-v="mio" aria-pressed="${mio}"`)}</div>${mio ? `<label>${campo[0]}<input id="cfg-ip" value="${esc(c[usa] || campo[1])}" autocomplete="off" spellcheck="false" autocapitalize="off"></label>` : ''}` : ''}
    ${topo || usa === 'switch' ? sel('cfg-n', usa === 'switch' ? 'Switch' : 'Router', nn, c.n) : ''}${topo && !nmax ? sel('cfg-s', 'Forma', [['auto', 'A caso'], ...Object.entries(FORME)], c.shape) : ''}
    <button class="btn">${mio && campo ? 'Usa questi dati' : 'Nuovi dati'}</button><p class="err" id="cfg-err" role="alert"></p></form>`;
}
function leggiCfg(f) {
  const u = f.dataset.usa, i = $('#cfg-ip'), c = { ...st.cfg };
  if ($('#cfg-n')) c.n = $('#cfg-n').value; if ($('#cfg-s')) c.shape = $('#cfg-s').value;
  if (c.shape === 'stella' && c.n !== 'auto' && +c.n < 4 && $('#cfg-s')) return 'La forma a stella richiede 4 router.';
  if (c.shape === 'anello' && +c.n === 2 && $('#cfg-s')) return 'La forma ad anello richiede almeno 3 router.';
  if (i) {
    const v = i.value.trim();
    if (u === 'v6') { const [a, l] = v.split('/'), p = V6.parse(a); if (!p) return 'Il prefisso IPv6 non è valido. Esempio: 2001:db8:10::/48.'; if (l !== '48') return 'Usa un prefisso /48, per esempio 2001:db8:10::/48.'; if (p.slice(3).some(Boolean)) return 'In un /48 i gruppi dopo il terzo devono essere zero.'; if ((p[0] & 0xe000) !== 0x2000 && (p[0] & 0xfe00) !== 0xfc00) return 'Usa un prefisso global unicast (2 o 3) oppure unique local (fc o fd).'; c.v6 = v; }
    else {
      const p = IP.cidr(v); if (!p) return `Scrivi 4 numeri da 0 a 255 e il prefisso. Esempio: ${u === 'host' ? '192.168.10.70/26' : '192.168.10.0/24'}.`;
      if (!IP.usabile(p.n)) return 'Questo indirizzo non si può usare per un host. Il primo numero va da 1 a 223, tranne 127.';
      if (u === 'host') { if (p.len < 8 || p.len > 30) return 'Usa un prefisso tra /8 e /30.'; if (p.n === IP.net(p.n, p.len)) return `${IP.str(p.n)} è l'indirizzo di rete di questa /${p.len}. Scegli un indirizzo di host.`; if (p.n === IP.bcast(p.n, p.len)) return `${IP.str(p.n)} è il broadcast di questa /${p.len}. Scegli un indirizzo di host.`; c.host = v; }
      else { if (p.len < 8 || p.len > 25) return 'Usa un prefisso tra /8 e /25. Così c\'è spazio per tutte le reti della topologia.'; if (p.n !== IP.net(p.n, p.len)) return `Questo non è un indirizzo di rete. Per /${p.len} la rete è ${IP.str(IP.net(p.n, p.len))}.`; c.base = v; }
    }
  }
  st.cfg = c; salva(); return '';
}
// Se il valore scritto manca o non vale più, si torna agli IP assegnati.
const cfgPer = u => ({ ...st.cfg, mode: st.cfg.mode === 'mio' && (st.cfg[u] || '') ? 'mio' : 'auto' });

// ======================================================== LEZIONE
function vLez(t) {
  const S0 = semeLez[t.id] ||= seme(), tot = passiLez(t), i = Math.min(cf?.id === t.id ? cf.i : Math.min(st.lez[t.id]?.f || 0, tot - 1), tot - 1); cf = { id: t.id, i };
  const nomi = [...t.passi.map(p => p[0]), 'Configurazione riga per riga', 'Comandi di verifica', 'Errori comuni'], n = t.passi.length;
  let c;
  if (i < n) { const [h, p, f] = t.passi[i]; c = `<h2>${h}</h2><div class="passo"><div class="testi">${p.map(x => `<p>${x}</p>`).join('')}</div><div class="fig">${f()}</div></div>`; }
  else if (i === n) { const u = t.noIp ? '' : t.id === 'ipv6' ? 'v6' : 'base', r = rng(S0), cc = cfgPer(u || 'base'), S = scenario(r, cc, t.fix), D = t.conf(S, r, cc); c = `<h2>Configurazione riga per riga</h2>${formCfg(u, !t.fix && !t.noShape, 0, 'lez')}${topoDi(t, S)}${D.map(d => `<h3>${d.titolo || 'Sul dispositivo ' + d.dev}</h3><div class="cli">${conPrompt(d.dev, d.lines).map(l => `<div class="rg"><code><span>${esc(l.p)}</span> ${esc(l.c)}</code><p>${l.w}</p></div>`).join('')}</div>${btn('copia', 'Copia i comandi', '', `data-v="${esc(d.lines.map(l => l.c).join('\n'))}"`)}`).join('')}`; }
  else if (i === n + 1) c = `<h2>Comandi di verifica</h2><p>Scrivili dopo la configurazione, dal prompt #.</p><div class="cli">${t.prove.map(([a, b]) => `<div class="rg"><code>${esc(a)}</code><p>${esc(b)}</p></div>`).join('')}</div>`;
  else c = `<h2>Errori comuni</h2>${V.righe(t.errori.map(([a, b]) => [esc(a), esc(b)]))}<p>Hai finito la lezione. Adesso prova con un esercizio.</p>`;
  return testa(t.n, fuori(t)) + corpo(`<div class="lez"><nav aria-label="Passi della lezione"><ol>${nomi.map((x, j) => `<li>${btn('passo', x, j === i ? 'on' : j < (st.lez[t.id]?.f || 0) ? 'visto' : '', `data-v="${j}" ${j === i ? 'aria-current="step"' : ''}`)}</li>`).join('')}</ol></nav>
    <article><p class="cap">Passo ${i + 1} di ${tot}</p>${c}<div class="avanti">${i ? btn('passo', 'Indietro', '', `data-v="${i - 1}"`) : ''}${i < tot - 1 ? btn('passo', 'Ho capito, avanti', 'pieno', `data-v="${i + 1}"`) : btn('finelez', 'Vai all\'esercizio', 'pieno', `data-v="${t.id}"`)}</div></article></div>`);
}

// ======================================================== ESECUZIONE DI ESERCIZI, SIMULAZIONI, DOMANDE
// st.run = { k, ref, seed, cfg, i, log:[{ v:[risposte sbagliate], m:[messaggi], ok, vista }], t0, w }
let R = null;
function creaRun(run) {
  if (run.k === 'es') return creaEs(run.ref, run.seed, run.cfg);
  if (run.k === 'sim') return creaSim(TM[run.ref], run.seed, run.cfg);
  const r = rng(run.seed);
  if (run.k === 'quiz') return { passi: creaQuiz(r, TM[run.ref].quiz.map(q => [run.ref, q])) };
  let pool = T.filter(t => run.cfg.tutti || t.esame).flatMap(t => t.quiz.map(q => [t.id, q]));
  if (run.cfg.solo) pool = T.filter(t => run.cfg.solo.includes(t.id)).flatMap(t => t.quiz.map(q => [t.id, q]));
  return { passi: creaQuiz(r, r.mix(pool).slice(0, run.cfg.q || 10)) };
}
function avvia(k, ref, cfg, seed) { st.run = { k, ref, seed: seed ?? seme(), cfg: cfg || {}, i: 0, log: [], t0: Date.now() }; R = null; salva(); }
function prendi(k, ref, cfg) { if (!st.run || st.run.k !== k || st.run.ref !== ref) avvia(k, ref, cfg); R = creaRun(st.run); return R; }
const vedi = v => { const s = String(v); return `<code>${esc(s)}</code>`; };
function vRun(titolo, sotto, form = '') {
  const x = st.run, p = R.passi, i = x.i, fine = i >= p.length, cur = p[i], g = x.log[i] || { v: [], m: [] };
  const punti = `<ol class="punti" aria-label="Avanzamento">${p.map((_, j) => `<li class="${j < i || (j === i && g.ok !== undefined) ? (x.log[j]?.ok ? 'b' : 'm') : j === i ? 'on' : ''}">${j + 1}</li>`).join('')}</ol>`;
  let dx;
  if (fine) dx = riepilogo();
  else {
    const chiuso = g.ok !== undefined;
    dx = `${punti}<div class="dom"><h2 id="q" tabindex="-1">${cur.q}</h2>${cur.out ? V.cmd(cur.out) : ''}`;
    if (cur.tipo === 'scelta') dx += `<div class="opz ${x.k === 'sim' ? 'cmd' : ''}">${cur.opz.map((o, j) => { const sb = g.v.includes(o.t); return `<button type="button" data-a="opz" data-v="${j}" ${chiuso || sb ? 'disabled' : ''} class="${sb ? 'm' : chiuso && o.ok ? 'b' : ''}">${esc(o.t)}</button>`; }).join('')}</div>`;
    else if (!chiuso) dx += `<form data-f="risp" class="risp"><label for="risp">${cur.tipo === 'cmd' ? 'Comando (puoi usare le abbreviazioni Cisco)' : 'Risposta'}</label><div><input id="risp" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ${cur.tipo === 'num' ? 'inputmode="numeric"' : ''} value="${esc(x.w || '')}"><button class="btn pieno">Controlla</button></div></form>`;
    dx += `<div aria-live="polite">${g.m.map((m, j) => `<div class="msg m"><b>${g.v[j] !== undefined ? `Risposta ${j + 1}: ${vedi(g.v[j])}` : 'Attenzione'}</b><p>${esc(m)}</p></div>`).join('')}${g.aiuto && !chiuso ? `<div class="msg a"><b>Aiuto</b><p>${esc(cur.aiuto)}</p></div>` : ''}
      ${chiuso ? `<div class="msg ${g.sol ? 'm' : 'b'}"><b>${g.sol ? 'Soluzione: ' + vedi(cur.ok[0]) : g.v.length ? 'Ora è corretto.' : 'Corretto.'}</b><p>${x.k === 'es' || x.k === 'sim' ? cur.perche.includes('<') ? cur.perche : esc(cur.perche) : esc(cur.perche)}</p></div>` : ''}</div>
      <div class="avanti">${chiuso ? btn('prox', i === p.length - 1 ? 'Vedi il risultato' : 'Passo successivo', 'pieno', 'id="prox"') : (cur.aiuto && !g.aiuto ? btn('aiuto', 'Aiuto') : '') + (g.v.length || g.aiuto ? btn('sol', 'Mostra la soluzione') : '')}</div></div>`;
    const giu = x.log.slice(0, i); if (giu.length && x.k !== 'esame' && x.k !== 'quiz' && x.k !== 'sim') dx += `<details class="fatti" open><summary>Dati già trovati</summary>${V.righe(giu.map((l, j) => [esc(p[j].k), vedi(p[j].ok[0])]))}</details>`;
  }
  let sx = R.fig ? (fine && R.fineFig) || R.fig : '';
  if (R.pannello) sx += `<div class="pan"><h3>Comandi da aprire</h3>${R.pannello.map(([d, c, o], j) => `<details data-p="${j}" ${x.ap?.includes(j) ? 'open' : ''}><summary><code>${esc(d)}${d.startsWith('PC') ? '>' : '#'} ${esc(c)}</code></summary><pre class="mini">${esc(o)}</pre></details>`).join('')}</div>`;
  if (R.righe) { const out = []; for (const l of R.righe) { if (l.s === undefined) out.push(`<span>${esc(l.p)}</span> ${esc(l.c)}`); else if (l.s < i || (l.s === i && g.ok !== undefined)) out.push(`<span>${esc(p[l.s].p)}</span> <b>${esc(p[l.s].ok[0])}</b>`); else { out.push(`<span>${esc(p[l.s].p)}</span> <i class="cur"></i>`); break; } } sx += `<pre class="term" tabindex="0" aria-label="Terminale">${out.join('\n')}</pre>`; }
  return testa(titolo, sotto) + corpo(`${form}${R.intro && x.k === 'es' ? `<p class="intro">${R.intro}</p>` : ''}<div class="run ${sx ? '' : 'solo'}">${sx ? `<div class="sx">${sx}</div>` : ''}<div class="dx">${dx}</div></div>`);
}
function riepilogo() {
  const x = st.run, p = R.passi, ok = x.log.filter(l => l.ok).length, sb = p.map((q, j) => [q, x.log[j]]).filter(([, l]) => !l.ok), t = x.k === 'es' ? EM[x.ref].t : x.k === 'esame' ? '' : x.ref;
  return `<div class="esito"><h2 tabindex="-1" id="q">${ok} su ${p.length} al primo tentativo</h2><p>${sb.length ? 'Rileggi gli errori qui sotto. Poi rifai lo stesso esercizio.' : 'Nessun errore. Prova con dati nuovi.'}</p>
    <div class="avanti">${btn('uguale', 'Rifai con gli stessi dati', sb.length ? 'pieno' : '')}${btn('nuovo', x.k === 'quiz' ? 'Ripeti in altro ordine' : 'Dati nuovi', sb.length ? '' : 'pieno')}${t ? link('lezione-' + t, 'Rileggi la lezione') : ''}</div></div>
    ${sb.length ? `<h3>Errori passo per passo</h3><ol class="revis">${sb.map(([q, l]) => `<li><h4>${q.q}</h4>${l.v.map((v, j) => `<p class="no">Hai risposto ${vedi(v)}. ${esc(l.m[j] || '')}</p>`).join('')}${l.sol && !l.v.length ? '<p class="no">Hai chiesto la soluzione.</p>' : ''}<p class="si">Risposta giusta: ${vedi(q.ok[0])}. ${q.perche.includes('<') ? q.perche : esc(q.perche)}</p></li>`).join('')}</ol>` : ''}`;
}
function rispondi(v) {
  const x = st.run, p = R.passi[x.i], g = x.log[x.i] ||= { v: [], m: [] }, c = controlla(p, v), uno = x.k === 'esame' || x.k === 'quiz';
  if (c.vuoto) return $('#risp').focus();
  if (c.ok) { g.ok = !g.v.length && !g.aiuto; x.w = ''; }
  else { g.v.push(String(v).trim().slice(0, 120)); g.m.push(c.msg); x.w = v; if (uno) { g.ok = false; g.sol = 1; } }
  salva(); disegnaV(g.ok !== undefined ? '#prox' : p.tipo === 'scelta' ? '.opz button:not(:disabled)' : '#risp');
}
function registra() {
  const x = st.run, p = R.passi; if (x.reg) return; x.reg = 1;
  const tt = x.k === 'es' ? EM[x.ref].t : x.ref;
  const now = Date.now();
  st.sto.push({ id: now + '-' + Math.random().toString(36).slice(2, 6), t: now, k: x.k, ref: x.ref, seed: x.seed, cfg: x.cfg, ok: x.log.filter(l => l.ok).length, n: p.length, s: Math.round((now - x.t0) / 1000), p: p.map((q, j) => { const l = x.log[j], b = [q.t || tt, q.k, l.ok ? 1 : 0]; return l.ok ? b : [...b, q.q.replace(/<[^>]+>/g, ''), l.v, q.ok[0]]; }) });
  st.sto = st.sto.slice(-250); salva(); fatto(x.k, x.ref, tt);
}
function rifai(x, t) { if (x.k === 'es' || x.k === 'sim') { avvia(x.k, x.ref, x.cfg, x.seed); vai((x.k === 'es' ? 'esercizio-' : 'simulazione-') + x.ref); } else { avvia('quiz', t || x.ref, {}, seme()); vai('domande-' + (t || x.ref)); } }

// ======================================================== ELENCHI
function vEs() { return testa('Esercizi', 'Gli indirizzi cambiano ogni volta. Puoi anche sceglierli tu. Ogni errore viene spiegato nel passo in cui succede.') + corpo(GRUPPI.map(([g, n]) => `<h2>${n}</h2><ul class="lista">${ES.filter(e => TM[e.t].g === g).map(e => { const u = st.sto.filter(x => x.k === 'es' && x.ref === e.id).at(-1); return `<li><div><b>${e.n}</b><span>${TM[e.t].n}. ${e.d}${e.topo ? ' La topologia cambia.' : ''}</span></div>${u ? `<span class="voto ${pct(u) >= 80 ? 'b' : pct(u) < 50 ? 'm' : ''}">${u.ok} su ${u.n}</span>` : ''}${link('esercizio-' + e.id, 'Inizia')}</li>`; }).join('')}</ul>`).join('')); }
function vSim() { return testa('Simulazioni', 'Il terminale si completa mentre scegli i comandi. Se sbagli, leggi subito perché.') + corpo(`<div class="misto"><div><h2>Domande miste</h2><p>Teoria di più argomenti, una risposta per domanda.</p></div><form data-f="esame"><label>Domande<select id="es-q"><option>10</option><option>20</option><option>40</option></select></label><label class="chk"><input type="checkbox" id="es-t"> Includi RIP, EIGRP, PPP e GRE</label><button class="btn pieno">Inizia le domande</button></form></div>
  <h2>Simulazioni guidate</h2><ul class="lista">${ORDINE.map(i => TM[i]).map(t => { const u = st.sto.filter(x => x.k === 'sim' && x.ref === t.id).at(-1); return `<li>${icona(t.ico)}<div><b>${t.n}</b> ${fuori(t)}<span>${t.labTopo}</span></div>${u ? `<span class="voto ${pct(u) >= 80 ? 'b' : pct(u) < 50 ? 'm' : ''}">${u.ok} su ${u.n}</span>` : ''}${link('simulazione-' + t.id, 'Simula')}</li>`; }).join('')}</ul>`); }
function vRipasso() { const e = errori(); return testa('Ripasso degli errori', 'Un errore resta qui finché non rispondi bene più volte.') + corpo(e.length ? `<ul class="lista">${e.map(rigaErr).join('')}</ul>${btn('misto-err', 'Domande sugli argomenti deboli', 'pieno')}` : `<p>Non ci sono errori da ripassare. Fai un esercizio: se sbagli un passo, lo ritrovi qui.</p>${link('esercizi', 'Vai agli esercizi')}`); }

// ======================================================== FLASHCARD
let mz = null;
function vCarte(f) {
  if (!f) { const d = tutteCarte().filter(c => scade(c.id)); return testa('Flashcard', 'Leggi la domanda, rispondi a mente, poi gira la carta. Le carte difficili tornano prima.') + corpo(`<div class="avanti">${link('carte-oggi', `Ripassa 10 carte di oggi (${d.length} disponibili)`, 'btn pieno')}</div><ul class="lista">${ORDINE.map(i => TM[i]).map(t => { const c = carteDi(t.id), k = c.filter(x => (st.carte[x.id]?.b || 0) >= 3).length; return `<li>${icona(t.ico)}<div><b>${t.n}</b><span>${c.length} carte, ${k} imparate, ${c.filter(x => scade(x.id)).length} da vedere oggi</span></div>${link('carte-' + t.id, 'Ripassa')}</li>`; }).join('')}</ul>`); }
  if (!mz || mz.f !== f) { const l = f === 'oggi' ? (() => { const due = tutteCarte().filter(c => scade(c.id)), gia = due.filter(c => st.carte[c.id]), w = deboli().map(x => x.t), nu = due.filter(c => !st.carte[c.id]).sort((a, b) => (w.includes(b.t) - w.includes(a.t)) || ORDINE.indexOf(a.t) - ORDINE.indexOf(b.t)); return [...rng(seme()).mix(gia), ...nu].slice(0, 10); })() : rng(seme()).mix(carteDi(f)); mz = { f, l, i: 0, g: 0, si: 0 }; }
  const n = mz.l.length, tit = f === 'oggi' ? 'Flashcard di oggi' : 'Flashcard: ' + TM[f].n;
  if (mz.i >= n) return testa(tit) + corpo(n ? `<div class="esito"><h2 id="q" tabindex="-1">Hai ricordato ${mz.si} carte su ${n}</h2><p>Le carte che non sapevi tornano oggi. Le altre tornano tra qualche giorno.</p><div class="avanti">${btn('mazzo', 'Altre carte', 'pieno')}${link('carte', 'Tutti i mazzi')}</div></div>` : `<p>Per oggi non ci sono altre carte. Puoi ripassare un singolo argomento.</p>${link('carte', 'Tutti i mazzi')}`);
  const { t, c } = mz.l[mz.i];
  return testa(tit, `Carta ${mz.i + 1} di ${n}`) + corpo(`<div class="carta ${TM[t].g} ${mz.g ? 'gira' : ''}"><div class="lato1">${icona(TM[t].ico)}<span>${TM[t].n}</span><h2 id="q" tabindex="-1">${esc(c[0])}</h2>${mz.g ? '' : btn('gira', 'Gira la carta', 'pieno', 'id="prox"')}</div>${mz.g ? `<div class="lato2" aria-live="polite"><p>${esc(c[1])}</p>${c[2]()}</div>` : ''}</div>${mz.g ? `<div class="avanti">${btn('carta', 'Non la sapevo', '', 'data-v="0"')}${btn('carta', 'La sapevo', 'pieno', 'data-v="1" id="prox"')}</div>` : ''}`);
}

// ======================================================== PACKET TRACER
function vLab(t) {
  if (!t) return testa('Packet Tracer', 'Costruisci la rete, incolla o scrivi i comandi, poi fai la verifica.') + corpo(`<div class="duo pari"><div><h2>Prima di iniziare</h2><ol class="num"><li>Scarica Packet Tracer dal sito <a href="https://www.netacad.com/resources/lab-downloads">Cisco Networking Academy</a>. Serve un account gratuito.</li><li>Trascina i dispositivi indicati nel laboratorio.</li><li>Collega i cavi e controlla le interfacce: devono corrispondere allo schema.</li><li>Apri un router o uno switch e scegli la scheda CLI.</li><li>Alla domanda «Continue with configuration dialog?» rispondi <code>no</code>.</li></ol></div><div><h2>Quali dispositivi usare</h2>${V.righe([['Router', '2911: ha g0/0, g0/1 e g0/2'], ['Switch', '2960: ha f0/1–24, g0/1 e g0/2'], ['Router e switch', 'cavo diritto'], ['PC e switch', 'cavo diritto'], ['Router e router', 'cavo incrociato'], ['Switch e switch', 'cavo incrociato'], ['Seriale', 'modulo HWIC-2T: spegni il router, inserisci il modulo, riaccendi']])}</div></div><h2>Laboratori</h2><ul class="lista">${ORDINE.map(i => TM[i]).map(t => `<li>${icona(t.ico)}<div><b>${t.n}</b><span>${t.labTopo}</span></div>${st.lab[t.id] ? '<span class="voto b">Fatto</span>' : ''}${link('lab-' + t.id, 'Apri')}</li>`).join('')}</ul>`);
  const S0 = semeLez[t.id] ||= seme(), u = t.noIp ? '' : t.id === 'ipv6' ? 'v6' : 'base', r = rng(S0), cc = cfgPer(u || 'base'), S = scenario(r, cc, t.fix), D = t.lab(S, rng(S0), cc), sw = ['vlan', 'trunk', 'stp'].includes(t.id);
  const pc = !sw && t.id !== 'nat' && t.id !== 'ipv6', att = t.atteso || `Il ping da PC1 a ${pc ? lungo(S).pcName : 'PC2'} riesce. Se il primo tentativo perde un pacchetto, ripeti il ping.`;
  return testa('Laboratorio: ' + t.n, t.labTopo + ' ' + fuori(t)) + corpo(`${formCfg(u, !t.fix && !t.noShape, 0, 'lab')}${t.id === 'ipv6' ? topoRouter(S).replace(/<text class="(net|ipn)".*?<\/text>/g, '') : topoDi(t, S)}
    <h2>1. Collega i dispositivi</h2><p>Segui lo schema.${sw ? '' : ' Tra ogni router e il suo PC metti uno switch 2960. In alternativa usa un cavo incrociato.'}</p>
    ${pc ? `<h2>2. Imposta i PC</h2><div class="scroll"><table class="stack"><thead><tr><th>PC</th><th>Indirizzo</th><th>Maschera</th><th>Gateway</th></tr></thead><tbody>${S.lans.map(l => `<tr><td>${l.pcName}</td><td>${t.id === 'dhcp' ? 'DHCP' : l.pc}</td><td>${t.id === 'dhcp' ? 'automatica' : l.mask}</td><td>${t.id === 'dhcp' ? 'automatico' : l.gw}</td></tr>`).join('')}</tbody></table></div>` : ''}
    <h2>${pc ? 3 : 2}. Configura</h2><div class="disp">${Object.entries(D).map(([k, v]) => `<div><div class="tit"><h3>${esc(k)}</h3>${btn('copia', 'Copia', '', `data-v="${esc(v)}"`)}</div><pre class="term" tabindex="0">${esc(v)}</pre></div>`).join('')}</div>
    <h2>${pc ? 4 : 3}. Verifica</h2><div class="cli">${t.prove.map(([a, b]) => `<div class="rg"><code>${esc(a)}</code><p>${esc(b)}</p></div>`).join('')}</div><p class="att"><b>Risultato atteso.</b> ${att}</p>${t.soluzione ? `<details class="fatti"><summary>Mostra la soluzione</summary><p>${esc(t.soluzione(S))}</p></details>` : ''}
    <div class="avanti">${btn('lab', st.lab[t.id] ? 'Segna come da rifare' : 'Laboratorio riuscito', 'pieno', `data-v="${t.id}"`)}${link('simulazione-' + t.id, 'Fai prima la simulazione')}</div>`);
}

// ======================================================== RISULTATI
let chiedi = false, filtro = '';
function vRis() {
  const s = st.sto, gg = new Set(s.map(x => new Date(x.t).toDateString())).size, tot = s.reduce((a, x) => a + x.n, 0), ok = s.reduce((a, x) => a + x.ok, 0), min = Math.round(s.reduce((a, x) => a + Math.min(x.s, 3600), 0) / 60);
  if (!s.length) return testa('Risultati', 'Qui trovi la cronologia di esercizi, simulazioni e domande.') + corpo(`<p>Non c'è ancora nessun risultato. Il primo compare appena finisci un esercizio.</p>${link('esercizio-subnet', 'Fai il primo esercizio')}`);
  const per = T.map(t => { let a = 0, b = 0; s.forEach(x => x.p.forEach(q => { if (q[0] === t.id) { a++; b += q[2]; } })); return { t, a, b, v: a ? Math.round(100 * b / a) : null }; }), con = per.filter(x => x.a).sort((x, y) => x.v - y.v), ult = s.slice(-20);
  const L = s.slice().reverse().filter(x => !filtro || x.p.some(q => q[0] === filtro));
  return testa('Risultati', `${plur(s.length, 'prova', 'prove')} in ${plur(gg, 'giorno', 'giorni')} di studio, circa ${plur(min, 'minuto', 'minuti')}. Hai risposto bene al primo tentativo a ${ok} passi su ${tot}.`) + corpo(`<div class="duo pari"><div><h2>Punteggio delle ultime prove</h2><div class="gra" role="img" aria-label="Punteggi delle ultime ${ult.length} prove: ${ult.map(x => pct(x) + '%').join(', ')}"><span>100%</span><span>50%</span><span>0%</span><div>${ult.map(x => `<i style="height:${Math.max(3, pct(x))}%" title="${esc(nomeSto(x))}, ${data(x.t)}: ${pct(x)}%"></i>`).join('')}</div></div><p class="cap">Dalla più vecchia alla più recente</p></div>
    <div><h2>Risposte giuste per argomento</h2><div class="barre">${con.map(x => `<div><span>${x.t.n}</span><div class="bar"><i class="${x.v < 50 ? 'm' : ''}" style="width:${x.v}%"></i></div><b>${x.v}%</b></div>`).join('')}</div></div></div>
    <div class="tit"><h2>Cronologia</h2><label>Argomento<select id="filtro"><option value="">Tutti</option>${per.filter(x => x.a).map(x => `<option value="${x.t.id}" ${filtro === x.t.id ? 'selected' : ''}>${x.t.n}</option>`).join('')}</select></label></div>
    <div class="crono">${L.slice(0, 60).map(x => { const e = x.p.filter(q => !q[2]); return `<details><summary><span class="voto ${pct(x) >= 80 ? 'b' : pct(x) < 50 ? 'm' : ''}">${x.ok} su ${x.n}</span><b>${esc(nomeSto(x))}</b><span>${data(x.t)}</span></summary>${e.length ? `<ol class="revis">${e.map(q => `<li><h4>${esc(q[3])}</h4>${q[4].map(v => `<p class="no">Hai risposto ${vedi(v)}</p>`).join('')}<p class="si">Risposta giusta: ${vedi(q[5])}</p></li>`).join('')}</ol>` : '<p>Nessun errore.</p>'}${x.k === 'esame' ? '' : btn('rifai', x.k === 'quiz' ? 'Ripeti le domande' : 'Rifai con gli stessi dati', '', `data-v="${x.id}"`)}</details>`; }).join('')}</div>
    <div class="canc">${chiedi ? `<p>Vuoi cancellare lezioni, flashcard e cronologia? Non si può annullare.</p>${btn('azzera', 'Cancella tutto', 'rosso')}${btn('annulla', 'Annulla')}` : btn('chiedi', 'Cancella i progressi', 'lieve')}</div>`);
}

// ======================================================== NAVIGAZIONE
let ultimaVista = '';
const MENU = [['oggi', 'Oggi'], ['percorsi', 'Percorsi'], ['esercizi', 'Esercizi'], ['simulazioni', 'Simulazioni'], ['carte', 'Flashcard'], ['lab', 'Packet Tracer'], ['risultati', 'Risultati']];
const vai = h => { if (location.hash === '#' + h) disegnaV('h1'); else location.hash = h; };
function vista() {
  const [v, a] = (location.hash.slice(1) || 'oggi').split(/-(.*)/), t = TM[a];
  if (v === 'percorsi') return ['percorsi', vPercorsi()];
  if (v === 'argomento' && t) return ['percorsi', vArg(t)];
  if (v === 'lezione' && t) return ['percorsi', vLez(t)];
  if (v === 'esercizi') return ['esercizi', vEs()];
  if (v === 'esercizio' && EM[a]) { const e = EM[a]; prendi('es', a, cfgPer(e.usa)); return ['esercizi', vRun(e.n, TM[e.t].n + ' ' + fuori(TM[e.t]), formCfg(e.usa, e.topo || e.nmax, e.nmax, 'es'))]; }
  if (v === 'simulazioni') return ['simulazioni', vSim()];
  if (v === 'simulazione' && t) { const u = t.noIp ? '' : t.id === 'ipv6' ? 'v6' : 'base'; prendi('sim', a, cfgPer(u || 'base')); return ['simulazioni', vRun('Simulazione: ' + t.n, t.intro, formCfg(u, !t.fix && !t.noShape, 0, 'sim'))]; }
  if (v === 'domande' && t) { prendi('quiz', a); return ['percorsi', vRun('Domande: ' + t.n, '')]; }
  if (v === 'esame') { prendi('esame', st.run?.k === 'esame' ? st.run.ref : 'misto', { q: 10 }); return ['simulazioni', vRun(st.run.ref === 'errori' ? 'Domande sugli argomenti deboli' : 'Domande miste', 'Una sola risposta per domanda.')]; }
  if (v === 'carte' && (!a || a === 'oggi' || t)) return ['carte', vCarte(a)];
  if (v === 'lab' && (!a || t)) return ['lab', vLab(t)];
  if (v === 'ripasso') return ['risultati', vRipasso()];
  if (v === 'risultati') return ['risultati', vRis()];
  return ['oggi', vOggi()];
}
function disegnaV(fuoco) {
  const h = location.hash, [m, html] = vista(), nuova = h !== ultimaVista;
  main.innerHTML = html; ultimaVista = h;
  $('#menu').innerHTML = MENU.map(([i, n]) => `<a href="#${i}" ${i === m ? 'aria-current="page"' : ''}>${n}</a>`).join('');
  const mc = $('#menu [aria-current]'), mm = $('#menu'); mm.scrollLeft = mc.offsetLeft - mm.offsetLeft - 60;
  const nv = $('.lez nav'); if (nv) { const on = nv.querySelector('.on'); nv.scrollLeft = on.offsetLeft - nv.offsetLeft - 20; }
  document.querySelectorAll('.term').forEach(e => { if (R?.righe && e.closest('.run')) e.scrollTop = e.scrollHeight; });
  barra();
  if (nuova && !fuoco) { scrollTo(0, 0); return; }
  const el = fuoco && $(fuoco); if (el) { el.focus({ preventScroll: fuoco === 'h1' }); if (fuoco === 'h1') scrollTo(0, 0); else if (el.id === 'q') el.scrollIntoView({ block: 'nearest' }); }
}
const A = {
  min: v => { st.min = +v; salva(); disegnaV(); },
  inizia: () => { st.ses = { t: Date.now(), l: piano(st.min) }; salva(); vai(st.ses.l[0].h); },
  salta: () => { const s = st.ses, x = s.l.find(q => !q.ok); x.ok = 1; const n = s.l.find(q => !q.ok); if (!n) s.fine = Date.now(); salva(); vai(n ? n.h : 'oggi'); },
  chiudi: () => { st.ses = null; salva(); disegnaV(); },
  passo: v => { const t = TM[cf.id]; cf.i = +v; const f = Math.max(st.lez[t.id]?.f || 0, +v); st.lez[t.id] = { f, t: Date.now() }; salva(); disegnaV('article h2'); const n = main.querySelector('article'); n.querySelector('h2').tabIndex = -1; n.scrollIntoView({ block: 'start' }); },
  finelez: v => { st.lez[v] = { f: passiLez(TM[v]), t: Date.now() }; cf = null; salva(); fatto('lez', v); avvia('es', TM[v].es[0], cfgPer(EM[TM[v].es[0]].usa)); vai('esercizio-' + TM[v].es[0]); },
  mode: (v, b) => { const u = b.closest('form').dataset.usa, ex = { host: '192.168.10.70/26', base: '192.168.10.0/24', v6: '2001:db8:10::/48' }; st.cfg.mode = v; if (v === 'mio' && !st.cfg[u]) st.cfg[u] = ex[u]; if (st.run) { const y = b.closest('form').dataset.dove; if (y === 'es' || y === 'sim') avvia(st.run.k, st.run.ref, cfgPer(u)); } salva(); disegnaV(v === 'mio' ? '#cfg-ip' : '.cfg button'); if (v === 'mio') $('#cfg-ip')?.select(); },
  opz: v => rispondi(R.passi[st.run.i].opz[+v].t),
  aiuto: () => { const g = st.run.log[st.run.i] ||= { v: [], m: [] }; g.aiuto = 1; salva(); disegnaV($('#risp') ? '#risp' : '.opz button:not(:disabled)'); },
  sol: () => { const g = st.run.log[st.run.i] ||= { v: [], m: [] }; g.ok = false; g.sol = 1; st.run.w = ''; salva(); disegnaV('#prox'); },
  prox: () => { const x = st.run; x.i++; x.w = ''; if (x.i >= R.passi.length) registra(); salva(); disegnaV($('#risp') || x.i >= R.passi.length ? '#q' : '#q'); if ($('#risp') && matchMedia('(min-width:900px)').matches) $('#risp').focus(); },
  uguale: () => { const x = st.run; avvia(x.k, x.ref, x.cfg, x.seed); disegnaV('#q'); },
  nuovo: () => { const x = st.run; avvia(x.k, x.ref, x.cfg); disegnaV('#q'); },
  rifai: (v, b) => { const x = st.sto.find(q => q.id === v); if (x) rifai(x, b.dataset.t); },
  'misto-err': () => { avvia('esame', 'errori', { q: 10, solo: deboli().slice(0, 4).map(x => x.t) }); vai('esame'); },
  gira: () => { mz.g = 1; disegnaV('#prox'); },
  carta: v => { const c = mz.l[mz.i], b = st.carte[c.id]?.b || 0; st.carte[c.id] = { b: +v ? Math.min(4, b + 1) : 0, t: Date.now() }; mz.si += +v; mz.i++; mz.g = 0; salva(); if (mz.i >= mz.l.length) fatto('carte'); disegnaV(mz.i < mz.l.length ? '#prox' : '#q'); },
  mazzo: () => { mz = null; disegnaV('#prox'); },
  lab: v => { if (st.lab[v]?.t && !st.lab[v].no) delete st.lab[v]; else st.lab[v] = { t: Date.now() }; salva(); disegnaV('.avanti button'); },
  copia: (v, b) => { const f = () => { const p = b.closest('.tit')?.nextElementSibling || b.previousElementSibling; getSelection().selectAllChildren(p); b.textContent = 'Testo selezionato: copialo'; }; try { navigator.clipboard.writeText(v).then(() => { const o = b.textContent; b.textContent = 'Copiato'; setTimeout(() => { b.textContent = o; }, 1600); }, f); } catch (e) { f(); } },
  chiedi: () => { chiedi = true; disegnaV('.canc .rosso'); }, annulla: () => { chiedi = false; disegnaV('.canc button'); },
  azzera: () => { const c = st.cfg; st = { ...vuoto(), cfg: c, reset: Date.now() }; chiedi = false; mz = cf = null; salva(); disegnaV('h1'); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b.dataset.v, b); });
document.addEventListener('submit', e => {
  const f = e.target.closest('form'); if (!f) return; e.preventDefault();
  if (f.dataset.f === 'risp') rispondi($('#risp').value);
  if (f.dataset.f === 'esame') { avvia('esame', 'misto', { q: +$('#es-q').value, tutti: $('#es-t').checked }); vai('esame'); }
  if (f.dataset.f === 'cfg') { const m = leggiCfg(f); if (m) { $('#cfg-err').textContent = m; $('#cfg-ip')?.focus(); return; } const d = f.dataset.dove, u = f.dataset.usa; if (d === 'es' || d === 'sim') { avvia(st.run.k, st.run.ref, cfgPer(u)); disegnaV('#q'); } else { semeLez[location.hash.slice(1).split(/-(.*)/)[1]] = seme(); disegnaV('.cfg .btn'); } }
});
document.addEventListener('input', e => { if (e.target.id === 'risp') { st.run.w = e.target.value; salva(true); } if (e.target.id === 'filtro') { filtro = e.target.value; disegnaV('#filtro'); } });
document.addEventListener('toggle', e => { const p = e.target.dataset?.p; if (p === undefined || !st.run) return; const s = new Set(st.run.ap || []); e.target.open ? s.add(+p) : s.delete(+p); st.run.ap = [...s]; salva(true); }, true);
addEventListener('hashchange', () => { chiedi = false; if (!location.hash.startsWith('#carte')) mz = null; if (location.hash.slice(1).split('-')[0] !== 'lezione') cf = null; disegnaV(); });
$('#dove').textContent = dove;
try { disegnaV(); } catch (e) { st.run = null; disegnaV(); } // un esercizio salvato da una versione vecchia non deve bloccare la pagina
collega(() => { if (document.activeElement?.tagName !== 'INPUT') disegnaV(); });
}
