// Generatori di esercizi. Ogni esercizio nasce da un seme: lo stesso seme ricrea gli stessi dati.
// Passo: { k: abilità, q: domanda, tipo: 'ip'|'num'|'cmd'|'testo'|'scelta', ok, opz, aiuto, perche, noti }
const plur = (n, a, b) => n === 1 ? `1 ${a}` : `${n} ${b}`;
const P = {
  // noti: valori sbagliati tipici con la spiegazione dell'errore
  ip: (k, q, ok, aiuto, perche, noti = {}) => ({ k, q, tipo: 'ip', ok: [].concat(ok), aiuto, perche, noti }),
  num: (k, q, ok, aiuto, perche, noti = {}) => ({ k, q, tipo: 'num', ok: [String(ok)], aiuto, perche, noti }),
  cmd: (k, q, ok, aiuto, perche) => ({ k, q, tipo: 'cmd', ok: [].concat(ok), aiuto, perche, noti: {} }),
  testo: (k, q, ok, aiuto, perche, noti = {}) => ({ k, q, tipo: 'testo', ok: [].concat(ok), aiuto, perche, noti }),
  // opz: la prima è quella giusta; ogni voce è [testo, perché è sbagliata]
  scelta: (r, k, q, opz, perche, aiuto) => { const l = opz.map((o, i) => { const [t, w] = [].concat(o); return { t, w, ok: !i }; }).filter((o, i, a) => a.findIndex(x => x.t === o.t) === i); return { k, q, tipo: 'scelta', opz: r.mix(l), perche, aiuto, ok: [l[0].t] }; },
};

// Controllo della risposta: restituisce { ok, msg } con l'errore preciso.
function controlla(p, v) {
  v = String(v).trim();
  if (!v) return { ok: false, vuoto: true, msg: 'Scrivi una risposta prima di controllare.' };
  if (p.tipo === 'scelta') { const o = p.opz.find(x => x.t === v); return o && o.ok ? { ok: true } : { ok: false, msg: (o && o.w) || 'Questa risposta non è corretta.' }; }
  if (p.tipo === 'cmd') {
    const d = p.ok.map(o => [cmdDiff(v, o), o]);
    if (d.some(x => !x[0])) return { ok: true };
    const [e, o] = d.sort((a, b) => b[0].i - a[0].i)[0];
    const pos = `Parola ${e.i + 1}`;
    if (e.extra) return { ok: false, msg: `C'è una parola in più: «${e.extra}». Il comando finisce prima.` };
    if (e.manca) return { ok: false, msg: `Il comando è incompleto. L'inizio è giusto, ma manca la parola ${e.i + 1}.` };
    if (/^\d+(\.\d+){3}$/.test(e.serve)) return { ok: false, msg: `${pos}: hai scritto «${e.dato}». Qui serve un altro ${/^(255|0)\./.test(e.serve) ? 'valore di maschera o wildcard' : 'indirizzo'}. Le parole precedenti sono giuste.` };
    return { ok: false, msg: `${pos}: hai scritto «${e.dato}». Qui serve un'altra parola. ${e.i ? 'Le parole precedenti sono giuste.' : 'Controlla con quale parola inizia il comando.'}` };
  }
  const n = p.tipo === 'num' ? v.replace(/^\//, '').replace(/[.\s](?=\d{3}\b)/g, '') : v.toLowerCase().replace(/\s+/g, ' ');
  if (p.ok.some(o => o.toLowerCase() === n)) return { ok: true };
  if (p.noti[n]) return { ok: false, msg: p.noti[n] };
  if (p.tipo === 'num') return { ok: false, msg: !/^-?\d+$/.test(n) ? 'Scrivi solo un numero.' : +n > +p.ok[0] ? `Hai scritto ${n}. È troppo alto.` : `Hai scritto ${n}. È troppo basso.` };
  if (p.tipo === 'ip') {
    if (IP.parse(v) === null) return { ok: false, msg: 'Il formato non è valido. Scrivi 4 numeri da 0 a 255 separati da punti.' };
    const a = v.split('.').map(Number), b = p.ok[0].split('.').map(Number), i = a.findIndex((x, j) => x !== b[j]);
    return { ok: false, msg: `Hai scritto ${v}. ${i ? `I primi ${i === 1 ? 'numeri sono giusti fino al primo' : i + ' numeri sono giusti'}. ` : ''}L'errore è nel ${['primo', 'secondo', 'terzo', 'quarto'][i]} numero: ${a[i]} è troppo ${a[i] > b[i] ? 'alto' : 'basso'}.`.replace('I primi numeri sono giusti fino al primo', 'Il primo numero è giusto') };
  }
  return { ok: false, msg: `Hai scritto «${v}». Non corrisponde.` };
}

const ORD = ['primo', 'secondo', 'terzo', 'quarto'];
const vlen = (S, i) => S.lans[i].net + '/' + S.lans[i].len;

const ES = [
{ id: 'subnet', t: 'ipv4', n: 'Trova rete, host e broadcast', d: 'Un indirizzo con prefisso. Trovi tutti i dati della rete.', usa: 'host',
  make(r, cfg) {
    let n, len;
    if (cfg.mode === 'mio' && cfg.host) ({ n, len } = IP.cidr(cfg.host));
    else { len = r.pick([20, 21, 22, 23, 25, 26, 26, 27, 27, 28, 28, 29, 30]); const b = baseCasuale(r); n = b.len === 24 && len < 24 ? IP.parse(`172.${r.int(16, 31)}.${r.int(0, 255)}.0`) + r.int(1, 254) : b.n + (b.len === 24 ? 0 : r.int(0, 250) * 256) + r.int(1, 254); if (n === IP.net(n, len)) n++; if (n === IP.bcast(n, len)) n--; }
    const o = Math.ceil(len / 8) - 1, m = IP.mask(len), mo = +m.split('.')[o], blk = 256 - mo, net = IP.net(n, len), bc = IP.bcast(n, len), ip = IP.str(n), oct = +ip.split('.')[o], S = IP.str;
    const noti = { [S(net)]: 'Questo è l\'indirizzo di rete. Qui è richiesto un altro valore.', [S(bc)]: 'Questo è il broadcast. Qui è richiesto un altro valore.', [S(net + 1)]: 'Questo è il primo host. Qui è richiesto un altro valore.', [S(bc - 1)]: 'Questo è l\'ultimo host. Qui è richiesto un altro valore.', [ip]: 'Questo è l\'indirizzo di partenza. Devi calcolare un altro valore.', [S(bc + 1)]: 'Questo è l\'inizio della rete successiva.' };
    return { intro: `Un PC ha indirizzo <b>${ip}/${len}</b>.`, fig: `<div class="dato">${ip}<b>/${len}</b></div>` + V.bits(len, n), passi: [
      P.ip('Maschera', `Scrivi la maschera di /${len} in decimale.`, m, `I primi ${len} bit valgono 1. Ogni gruppo di 8 bit a 1 vale 255.`, `${len} bit a 1 danno ${m}.`, { [IP.wild(len)]: 'Questa è la wildcard. Qui serve la maschera.' }),
      P.num('Dimensione del blocco', `Guarda il ${ORD[o]} numero della maschera: ${mo}. Qual è la dimensione del blocco?`, blk, 'Calcola 256 meno il numero della maschera.', `256 − ${mo} = ${blk}. Le reti iniziano ogni ${blk} nel ${ORD[o]} numero.`, { [mo]: `${mo} è il numero della maschera. Devi sottrarlo da 256.` }),
      P.ip('Indirizzo di rete', 'Scrivi l\'indirizzo di rete.', S(net), `Nel ${ORD[o]} numero cerca il multiplo di ${blk} più vicino a ${oct}, senza superarlo.${o < 3 ? ' I numeri dopo diventano 0.' : ''}`, `Il multiplo di ${blk} che non supera ${oct} è ${S(net).split('.')[o]}. La rete è ${S(net)}.`, noti),
      P.ip('Primo host', 'Scrivi il primo host utilizzabile.', S(net + 1), 'È l\'indirizzo subito dopo la rete.', `Rete + 1 = ${S(net + 1)}.`, noti),
      P.ip('Broadcast', 'Scrivi l\'indirizzo di broadcast.', S(bc), 'È l\'indirizzo subito prima della rete successiva.', `La rete successiva è ${S(bc + 1)}. Togli 1: ${S(bc)}.`, noti),
      P.ip('Ultimo host', 'Scrivi l\'ultimo host utilizzabile.', S(bc - 1), 'È l\'indirizzo subito prima del broadcast.', `Broadcast − 1 = ${S(bc - 1)}.`, noti),
      P.num('Numero di host', 'Quanti host utilizzabili ci sono?', IP.size(len) - 2, `I bit di host sono 32 − ${len} = ${32 - len}. Calcola 2 elevato a ${32 - len}, poi togli 2.`, `2 elevato a ${32 - len} = ${IP.size(len)}. Meno 2 = ${IP.size(len) - 2}.`, { [IP.size(len)]: 'Questo è il totale. Togli rete e broadcast.' })] };
  } },
{ id: 'vlsm', t: 'ipv4', n: 'Dividi una rete in parti diverse (VLSM)', d: 'Tre reparti chiedono un numero diverso di host.', usa: 'base', topo: 0,
  make(r, cfg) {
    const b = cfg.mode === 'mio' ? IP.cidr(cfg.base) : { n: baseCasuale(r).n, len: r.pick([22, 23, 24, 24, 24, 25]) }, net = IP.net(b.n, b.len), sz = IP.size(b.len);
    const nomi = r.mix(['Vendite', 'Tecnici', 'Contabilità', 'Magazzino', 'Direzione']).slice(0, 3);
    const req = nomi.map((n, i) => { const bl = sz / 2 ** (i + 1); return { n, bl, h: r.int(bl / 2 - 1, bl - 2), len: b.len + i + 1 }; });
    let p = net; req.forEach(q => { q.net = p; p += q.bl; });
    const passi = [P.scelta(r, 'Ordine delle richieste', 'Quale reparto assegni per primo?', [`${req[0].n} (${req[0].h} host)`, [`${req[1].n} (${req[1].h} host)`, 'Si parte dalla richiesta con più host.'], [`${req[2].n} (${req[2].h} host)`, 'Questa è la richiesta più piccola. Va per ultima.']], 'Si assegna prima la richiesta più grande.', 'Confronta il numero di host.')];
    req.forEach((q, i) => {
      passi.push(P.num('Scelta del prefisso', `${q.n}: servono ${q.h} host. Quale prefisso usi? Scrivi solo il numero.`, q.len, `Cerca la potenza di 2 che contiene ${q.h} host più 2 indirizzi. Poi calcola 32 meno i bit di host.`, `${q.h} + 2 = ${q.h + 2}. Il blocco che basta è ${q.bl}, cioè /${q.len}.`, { [q.len + 1]: `/${q.len + 1} ha ${q.bl / 2 - 2} host utilizzabili. Non bastano.`, [q.len - 1]: `/${q.len - 1} funziona, ma spreca indirizzi. Esiste un blocco più piccolo che basta.` }));
      passi.push(P.ip('Rete successiva', `${q.n}: scrivi l'indirizzo di rete.`, IP.str(q.net), i ? `Parti dall'indirizzo dopo il broadcast precedente, ${IP.str(q.net - 1)}.` : 'La prima rete inizia dall\'inizio del blocco.', i ? `Il broadcast precedente è ${IP.str(q.net - 1)}. L'indirizzo dopo è ${IP.str(q.net)}.` : `La prima rete parte da ${IP.str(net)}.`, i ? { [IP.str(q.net - 1)]: 'Questo è il broadcast della rete precedente. Aggiungi 1.' } : {}));
    });
    return { intro: `Hai la rete <b>${IP.str(net)}/${b.len}</b>. Assegna a ogni reparto il blocco più piccolo che basta. Il gateway è già compreso nel numero di host.`, fig: V.righe(r.mix(req).map(q => [q.n, `${q.h} host`])), passi };
  } },
{ id: 'ipv6', t: 'ipv6', n: 'Leggi e costruisci indirizzi IPv6', d: 'Accorci, espandi e trovi l\'interface ID EUI-64.', usa: 'v6',
  make(r, cfg) {
    const pre = v6di(r, cfg), sub = r.int(1, 0xff), h = r.int(1, 0xfff), a = [...pre, sub, 0, 0, 0, h];
    const z = [...pre.slice(0, 2), 0, r.int(1, 15), 0, 0, r.int(1, 0xff), r.int(1, 0xfff)];
    const mac = Array.from({ length: 6 }, (_, i) => i ? r.int(0, 255) : r.pick([0x00, 0x04, 0x08, 0x0c, 0x10])), hx = x => x.toString(16).padStart(2, '0');
    const e = [mac[0] ^ 2, mac[1], mac[2], 0xff, 0xfe, mac[3], mac[4], mac[5]], g = [0, 2, 4, 6].map(i => e[i] * 256 + e[i + 1]), eui = g.map(x => x.toString(16)).join(':'), eui4 = g.map(x => x.toString(16).padStart(4, '0')).join(':');
    const noF = [mac[0], ...e.slice(1)], g2 = [0, 2, 4, 6].map(i => (noF[i] * 256 + noF[i + 1]).toString(16)).join(':');
    const nz = V6.short([...pre, sub, 0, 0, 0, 0]), tipo = r.pick([['fe80::' + h.toString(16), 'Link-local'], ['ff02::5', 'Multicast'], ['fd12:3456::' + h.toString(16), 'Unique local'], [V6.short(a), 'Global unicast']]), tutti = ['Link-local', 'Multicast', 'Unique local', 'Global unicast'];
    const zf = V6.full(z);
    return { intro: 'Lavora su questi indirizzi. Nelle risposte usa lettere minuscole o maiuscole: non cambia.', fig: V.righe([['Indirizzo A', V6.full(a)], ['Indirizzo B', V6.short(z)], ['MAC del PC', mac.map(hx).join(':')]]), passi: [
      P.testo('Accorciare un indirizzo', 'Scrivi l\'indirizzo A nella forma più corta.', V6.short(a), 'Togli gli zeri iniziali in ogni gruppo. Poi sostituisci la sequenza di zeri più lunga con ::.', `La forma corta è ${V6.short(a)}.`, { [V6.full(a)]: 'Questa è la forma completa.', [a.map(x => x.toString(16)).join(':')]: 'Hai tolto gli zeri iniziali. Ora sostituisci i gruppi a zero con ::.' }),
      P.testo('Espandere un indirizzo', 'Scrivi l\'indirizzo B in forma completa: 8 gruppi da 4 cifre.', zf, 'Aggiungi gli zeri a sinistra in ogni gruppo. Poi sostituisci :: con i gruppi 0000 che mancano per arrivare a 8.', `La forma completa è ${zf}.`, { [V6.short(z)]: 'Questa è già la forma corta. Serve quella completa.' }),
      P.testo('Trovare il prefisso', 'L\'indirizzo A usa /64. Scrivi la rete, senza /64.', [nz, V6.full([...pre, sub, 0, 0, 0, 0])], 'Tieni i primi 4 gruppi. Tutti gli altri diventano zero, quindi chiudi con ::.', `I primi 64 bit sono 4 gruppi. La rete è ${nz}.`, { [V6.short(a)]: 'Questo è l\'indirizzo del dispositivo. Azzera gli ultimi 4 gruppi.' }),
      P.testo('EUI-64', 'Scrivi l\'interface ID EUI-64 ricavato dal MAC. Sono 4 gruppi.', [eui, eui4], 'Dividi il MAC a metà. Inserisci fffe. Poi nel primo byte aggiungi 2 (qui il settimo bit è 0).', `Il primo byte ${hx(mac[0])} diventa ${hx(mac[0] ^ 2)}. Al centro va fffe. Risultato: ${eui}.`, { [g2]: 'Hai inserito fffe, ma non hai invertito il settimo bit del primo byte.' }),
      P.scelta(r, 'Tipo di indirizzo', `Che tipo di indirizzo è ${tipo[0]}?`, [tipo[1], ...tutti.filter(x => x !== tipo[1]).map(x => [x, `Un indirizzo ${x} inizia con ${{ 'Link-local': 'fe80', Multicast: 'ff', 'Unique local': 'fc o fd', 'Global unicast': '2 o 3' }[x]}.`])], `Inizia con ${tipo[0].slice(0, 4)}: è ${tipo[1]}.`, 'Guarda le prime cifre.')] };
  } },
{ id: 'dhcp', t: 'dhcp', n: 'Configura un server DHCP', d: 'Scrivi i comandi del pool e scegli dove mettere il relay.', usa: 'base', fix: { n: 2, shape: 'linea' },
  make(r, cfg, S) {
    const l = r.pick(S.lans), k = r.int(3, 6), u = IP.str(l.n + k), R = S.routers[l.r].name, o = S.routers[1 - l.r].name, srv = l.r === 0 ? S.links[0].ipB : S.links[0].ipA;
    return { S, hotLan: l.id, intro: `I PC della LAN ${l.id} (${l.net}/${l.len}) devono ricevere l'indirizzo in automatico. I primi ${k} indirizzi host sono riservati.`, passi: [
      P.scelta(r, 'Messaggi DHCP', 'Quale messaggio manda per primo il PC?', ['Discover', ['Offer', 'Offer arriva dal server.'], ['Request', 'Request arriva dopo l\'offerta.'], ['Ack', 'Ack è la conferma finale del server.']], 'Il PC manda Discover in broadcast.', 'Il PC non conosce ancora il server.'),
      P.cmd('Indirizzi esclusi', `Escludi gli indirizzi da ${l.gw} a ${u}. Scrivi il comando.`, `ip dhcp excluded-address ${l.gw} ${u}`, 'ip dhcp excluded-address PRIMO ULTIMO', `Il comando è: ip dhcp excluded-address ${l.gw} ${u}.`),
      P.cmd('Creare il pool', `Crea un pool chiamato LAN${l.id}.`, `ip dhcp pool LAN${l.id}`, 'ip dhcp pool NOME', `Il comando è: ip dhcp pool LAN${l.id}.`),
      P.cmd('Rete del pool', 'Indica la rete del pool con la maschera.', `network ${l.net} ${l.mask}`, `network RETE MASCHERA. Il prefisso è /${l.len}.`, `/${l.len} corrisponde a ${l.mask}. Il comando è: network ${l.net} ${l.mask}.`),
      P.cmd('Gateway nel pool', 'Indica il gateway che i PC riceveranno.', `default-router ${l.gw}`, 'default-router INDIRIZZO. È l\'indirizzo del router su questa LAN.', `Il router ha ${l.gw} su questa LAN.`),
      P.num('Indirizzi disponibili', 'Quanti indirizzi restano per i PC?', IP.size(l.len) - 2 - k, `Calcola gli host utilizzabili di /${l.len}. Poi togli i ${k} riservati.`, `${IP.size(l.len) - 2} − ${k} = ${IP.size(l.len) - 2 - k}.`, { [IP.size(l.len) - 2]: 'Hai dimenticato di togliere gli indirizzi riservati.' }),
      P.cmd('Relay DHCP', `Ora il server DHCP è ${o}, con indirizzo ${srv}. Sei su ${R}, nell'interfaccia g0/0. Scrivi il comando di relay.`, `ip helper-address ${srv}`, 'ip helper-address INDIRIZZO-DEL-SERVER', `${R} manda le richieste a ${srv}: ip helper-address ${srv}.`)] };
  } },
{ id: 'dns', t: 'dns', n: 'Risolvi i problemi con i nomi', d: 'Scegli il record giusto e leggi i sintomi.', usa: 'base', fix: { n: 2, shape: 'linea' },
  make(r, cfg, S) {
    const d = S.lans[1].pc, h = r.pick(['www', 'intranet', 'corsi', 'file']), dom = r.pick(['example.com', 'example.net', 'example.org']), web = IP.str(S.lans[1].n + 11), v6 = `2001:db8:${r.int(1, 99)}::11`;
    const casi = r.mix([['Il browser deve aprire il sito usando IPv4.', 'A'], [`Il nome deve portare all'indirizzo ${v6}.`, 'AAAA'], [`shop.${dom} deve puntare al nome ${h}.${dom}.`, 'CNAME'], [`La posta di ${dom} deve arrivare al server mail.${dom}.`, 'MX'], [`Partendo da ${web} si deve trovare il nome.`, 'PTR'], [`Bisogna indicare il server DNS autorevole di ${dom}.`, 'NS']]).slice(0, 3), tipi = { A: 'nome → IPv4', AAAA: 'nome → IPv6', CNAME: 'nome → altro nome', MX: 'server di posta', PTR: 'IP → nome', NS: 'server DNS del dominio' };
    const guasto = r.int(0, 2), sint = [[`ping ${web}: riuscito\nping ${h}.${dom}: host non trovato`, 'Il DNS non risolve il nome'], [`ping ${web}: tempo scaduto\nping ${h}.${dom}: tempo scaduto (${web})`, 'Il server web o la rete verso il server'], [`nslookup ${h}.${dom}\nAddress: ${IP.str(S.lans[1].n + 12)}\nIndirizzo vero del server: ${web}`, 'Il record contiene un indirizzo sbagliato']][guasto];
    return { S, hotLan: 2, intro: `Il server DNS è al posto di PC2: <b>${d}</b>. Il sito <b>${h}.${dom}</b> si trova su <b>${web}</b>.`, passi: [
      ...casi.map(([q, t]) => P.scelta(r, 'Tipi di record', q + ' Quale record serve?', [t, ...r.mix(Object.keys(tipi).filter(x => x !== t)).slice(0, 3).map(x => [x, `${x} serve per: ${tipi[x]}.`])], `${t} serve per: ${tipi[t]}.`, 'Chiediti che cosa si conosce e che cosa si cerca.')),
      P.cmd('DNS sul router', 'Fai usare a R1 questo server DNS. Scrivi il comando.', `ip name-server ${d}`, 'ip name-server INDIRIZZO', `Il comando è: ip name-server ${d}.`),
      P.cmd('Nome locale', `Su R1 associa il nome SRV1 all'indirizzo ${web}.`, `ip host SRV1 ${web}`, 'ip host NOME INDIRIZZO', `Prima il nome, poi l'indirizzo: ip host SRV1 ${web}.`),
      { ...P.scelta(r, 'Leggere i sintomi', 'Leggi le prove. Dov\'è il problema?', [sint[1], ...['Il DNS non risolve il nome', 'Il server web o la rete verso il server', 'Il record contiene un indirizzo sbagliato', 'Il PC non ha un indirizzo IP'].filter(x => x !== sint[1]).slice(0, 3).map(x => [x, 'Le prove non indicano questo. Confronta il risultato verso l\'IP con quello verso il nome.'])], `Le prove indicano: ${sint[1].toLowerCase()}.`, 'Il nome viene tradotto? L\'indirizzo è quello giusto? L\'indirizzo risponde?'), out: sint[0] }] };
  } },
{ id: 'statico', t: 'statico', n: 'Scrivi una rotta statica', d: 'Guardi la topologia, trovi destinazione e next-hop, scrivi il comando.', usa: 'base', topo: 1,
  make(r, cfg, S) {
    const src = r.pick(S.routers.filter(R => S.lans.some(l => l.r !== R.i))), l = r.pick(S.lans.filter(x => x.r !== src.i)), nx = S.next(src.i, l.r), nh = nx.map(f => f.nh), f = nx[0];
    const noti = { [l.gw]: `${l.gw} è il router di destinazione sulla sua LAN. Serve l'indirizzo del vicino sul collegamento con ${src.name}.`, [l.pc]: 'Questo è il PC di destinazione.' };
    src.ifs.forEach(x => { noti[x.ip] = `${x.ip} appartiene a ${src.name} stesso. Il next-hop è il vicino.`; if (x.nh && !nh.includes(x.nh)) noti[x.nh] = 'Questo vicino non è sul percorso più corto.'; });
    const via = nh.map(x => `ip route ${l.net} ${l.mask} ${x}`), back = S.next(l.r, src.i), sl = S.lanOf(src.i);
    const passi = [
      P.ip('Rete di destinazione', `Sei su ${src.name}. Vuoi raggiungere ${l.pcName}. Qual è la rete di destinazione?`, l.net, `Trova ${l.pcName} nello schema e leggi la rete della sua LAN.`, `${l.pcName} è nella rete ${l.net}/${l.len}.`, { [l.pc]: 'Questo è il PC. Serve la rete.', [l.gw]: 'Questo è il gateway. Serve la rete.' }),
      P.ip('Maschera della rotta', `Scrivi la maschera di /${l.len}.`, l.mask, `I primi ${l.len} bit valgono 1.`, `/${l.len} corrisponde a ${l.mask}.`, { [l.wild]: 'Questa è la wildcard. ip route usa la maschera.' }),
      P.ip('Next-hop', `Qual è il next-hop da ${src.name} verso questa rete?`, nh, `Trova il primo router dopo ${src.name}. Leggi il suo indirizzo sul collegamento con ${src.name}.`, `Il router successivo è ${nx.map(x => S.routers[x.to].name).join(' oppure ')}. Il suo indirizzo è ${nh.join(' oppure ')}.`, noti),
      P.cmd('Comando ip route', 'Scrivi il comando completo.', via, 'ip route RETE MASCHERA NEXT-HOP', `Il comando è: ${via[0]}.`)];
    if (sl) passi.push(P.scelta(r, 'Rotta di ritorno', `Quale rotta serve su ${S.routers[l.r].name} per far tornare la risposta a ${sl.pcName}?`, [`ip route ${sl.net} ${sl.mask} ${back[0].nh}`, [`ip route ${l.net} ${l.mask} ${back[0].nh}`, `Questa è la rete già collegata a ${S.routers[l.r].name}.`], [`ip route ${sl.net} ${sl.mask} ${back[0].ip}`, `Questo next-hop è ${S.routers[l.r].name} stesso.`], [`ip route ${sl.net} ${sl.wild} ${back[0].nh}`, 'Qui è usata la wildcard al posto della maschera.']], `La risposta va verso ${sl.net}. Il vicino è ${back[0].nh}.`, 'La destinazione del ritorno è la LAN di partenza.'));
    passi.push(P.cmd('Rotta predefinita', `Su ${src.name} manda tutto il traffico sconosciuto a ${f.nh}.`, `ip route 0.0.0.0 0.0.0.0 ${f.nh}`, 'Usa 0.0.0.0 sia come rete sia come maschera.', `Il comando è: ip route 0.0.0.0 0.0.0.0 ${f.nh}.`));
    return { S, hot: src.i, hotLan: l.id, intro: `Configura <b>${src.name}</b> per raggiungere <b>${l.pcName}</b>.`, passi };
  } },
{ id: 'rip', t: 'rip', n: 'Configura RIP v2', d: 'Trovi la rete di classe e scrivi i comandi.', usa: 'base', topo: 1,
  make(r, cfg, S) {
    const R = r.pick(S.routers), f = R.ifs[0], c = IP.classe(f.n), cl = IP.str(IP.classful(f.n)), l = r.pick(S.lans.filter(x => x.r !== R.i)), hop = S.dist(R.i, l.r);
    return { S, hot: R.i, hotLan: l.id, intro: `Configura RIP v2 su <b>${R.name}</b>.`, passi: [
      P.cmd('Attivare RIP', 'Entra nella configurazione di RIP.', 'router rip', 'router NOME-PROTOCOLLO', 'Il comando è: router rip.'),
      P.cmd('Versione 2', 'Scegli la versione 2.', 'version 2', 'version NUMERO', 'Il comando è: version 2.'),
      P.cmd('Annunci precisi', 'Annuncia le sottoreti precise, senza riassunto automatico.', 'no auto-summary', 'Metti no davanti alla funzione di riassunto automatico.', 'Il comando è: no auto-summary.'),
      P.scelta(r, 'Classe della rete', `L'interfaccia ${f.name} ha indirizzo ${f.ip}. A quale classe appartiene?`, ['Classe ' + c.c, ...['A', 'B', 'C'].filter(x => x !== c.c).map(x => ['Classe ' + x, `La classe ${x} ha il primo numero ${{ A: 'tra 1 e 126', B: 'tra 128 e 191', C: 'tra 192 e 223' }[x]}.`])], `Il primo numero è ${f.ip.split('.')[0]}: classe ${c.c}, prefisso /${c.len}.`, 'Guarda il primo numero. A: 1–126. B: 128–191. C: 192–223.'),
      P.cmd('Comando network', `Scrivi il comando network per ${f.ip}.`, 'network ' + cl, `Tieni i primi ${c.len / 8} numeri. Gli altri diventano 0. Non scrivere la maschera.`, `Classe ${c.c}: network ${cl}.`),
      P.num('Numero di hop', `Quanti hop vede ${R.name} verso la LAN ${l.id}?`, hop, `Conta i router da attraversare dopo ${R.name}, fino a quello della LAN ${l.id} compreso.`, `Il percorso più corto ha ${plur(hop, 'hop', 'hop')}.`, { [hop + 1]: `Hai contato anche ${R.name}. Si contano solo i router successivi.` }),
      P.num('Limite di RIP', 'Quale numero di hop significa «rete non raggiungibile»?', 16, 'Il massimo valido è 15.', '15 è ancora valido. 16 significa non raggiungibile.', { 15: '15 è l\'ultimo valore valido.' })] };
  } },
{ id: 'eigrp', t: 'eigrp', n: 'Configura EIGRP e trova la riserva', d: 'Wildcard, comandi network, successor e feasible successor.', usa: 'base', topo: 1,
  make(r, cfg, S) {
    const R = r.pick(S.routers), as = r.int(1, 9) * 10, f = r.pick(R.ifs), n = IP.str(f.n), w = IP.wild(f.len);
    const u = 256, fd = r.int(20, 40) * u * 10, v = r.mix([{ m: fd, rd: fd - r.int(5, 9) * u * 10 }, { m: fd + r.int(3, 9) * u * 10, rd: fd - r.int(1, 4) * u * 10 }, { m: fd + r.int(1, 2) * u * 10, rd: fd + r.int(0, 1) * u * 5 }]).map((x, i) => ({ ...x, n: 'Vicino ' + 'ABC'[i] })), s = v.find(x => x.m === fd), fs = v.find(x => x.m > fd && x.rd < fd), no = v.find(x => x !== s && x !== fs);
    const bw = r.pick([[100000, '100 Mb/s'], [10000, '10 Mb/s'], [1000000, '1 Gb/s']]), del = r.int(2, 20) * 10, met = 256 * (1e7 / bw[0] + del / 10);
    return { S, hot: R.i, intro: `Configura EIGRP con AS ${as} su <b>${R.name}</b>. Poi leggi la tabella dei vicini.`, dopo: `<div class="scroll"><table><thead><tr><th>Percorso</th><th>Metrica totale</th><th>RD del vicino</th></tr></thead><tbody>${v.map(x => `<tr><td>${x.n}</td><td>${x.m}</td><td>${x.rd}</td></tr>`).join('')}</tbody></table></div>`, passi: [
      P.cmd('Attivare EIGRP', `Attiva EIGRP con AS ${as}.`, 'router eigrp ' + as, 'router eigrp NUMERO-AS', `Il comando è: router eigrp ${as}.`),
      P.ip('Wildcard mask', `Scrivi la wildcard di ${n}/${f.len}.`, w, `La maschera è ${IP.mask(f.len)}. Per ogni numero calcola 255 − valore.`, `255.255.255.255 − ${IP.mask(f.len)} = ${w}.`, { [IP.mask(f.len)]: 'Questa è la maschera. La wildcard è il contrario.' }),
      P.cmd('Comando network', `Attiva EIGRP su ${f.name}, rete ${n}/${f.len}.`, `network ${n} ${w}`, 'network RETE WILDCARD', `Il comando è: network ${n} ${w}.`),
      P.scelta(r, 'Successor', 'Quale percorso è il successor?', [s.n, ...v.filter(x => x !== s).map(x => [x.n, `La sua metrica totale è ${x.m}. Esiste un valore più basso.`])], `${s.n} ha la metrica totale più bassa: ${fd}. Questo valore è la FD.`, 'Cerca la metrica totale più bassa.'),
      P.scelta(r, 'Feasible successor', 'Quale percorso è feasible successor?', [fs.n, [no.n, `La sua RD è ${no.rd}. Non è minore della FD ${fd}.`], [s.n, 'Questo è il successor, non la riserva.']], `${fs.n} ha RD ${fs.rd}, minore di ${fd}.`, `Confronta la RD di ogni altro vicino con la FD ${fd}. Deve essere minore.`),
      P.num('Calcolo della metrica', `Banda minima ${bw[1]} (${bw[0]} kbit/s). Ritardo totale ${del} microsecondi. Calcola la metrica classica.`, met, `256 × (10.000.000 ÷ ${bw[0]} + ${del} ÷ 10)`, `10.000.000 ÷ ${bw[0]} = ${1e7 / bw[0]}. ${del} ÷ 10 = ${del / 10}. La somma è ${1e7 / bw[0] + del / 10}. Per 256 = ${met}.`, { [1e7 / bw[0] + del / 10]: 'La somma è giusta. Ora moltiplica per 256.', [256 * (1e7 / bw[0] + del)]: 'Il ritardo va diviso per 10.' })] };
  } },
{ id: 'ospf', t: 'ospf', n: 'Configura OSPF e calcola il costo', d: 'Wildcard, area 0, costo del percorso e DR.', usa: 'base', topo: 1,
  make(r, cfg, S) {
    const R = r.pick(S.routers), f = r.pick(R.ifs), n = IP.str(f.n), w = IP.wild(f.len), id = Array(4).fill(R.i + 1).join('.');
    const V3 = r.mix(['1.1.1.1', '2.2.2.2', '3.3.3.3', '4.4.4.4']).slice(0, 3).map((x, i) => ({ n: 'R' + 'ABC'[i], id: x, p: 1 }));
    const m = r.int(0, 2); if (m) r.pick(V3).p = r.pick([0, 50, 100]);
    const ord = V3.filter(x => x.p).sort((a, b) => b.p - a.p || (a.id < b.id ? 1 : -1)), dr = ord[0];
    const tipi = [['Ethernet 10 Mb/s', 10], ['FastEthernet', 1], ['Gigabit', 1], ['Seriale 1,544 Mb/s', 64]], per = [r.pick(tipi), r.pick(tipi), r.pick(tipi.slice(1, 3))], tot = per.reduce((a, x) => a + x[1], 0);
    return { S, hot: R.i, intro: `Configura OSPF su <b>${R.name}</b>, processo 1, area 0.`, dopo: `<div class="scroll"><table><thead><tr><th>Router sulla stessa LAN</th><th>Priorità</th><th>Router ID</th></tr></thead><tbody>${V3.map(x => `<tr><td>${x.n}</td><td>${x.p}</td><td>${x.id}</td></tr>`).join('')}</tbody></table></div>`, passi: [
      P.cmd('Attivare OSPF', 'Entra in OSPF con processo 1.', 'router ospf 1', 'router ospf NUMERO-PROCESSO', 'Il comando è: router ospf 1.'),
      P.cmd('Router ID', `Imposta il router ID ${id}.`, 'router-id ' + id, 'router-id SEGUITO DALL\'ID', `Il comando è: router-id ${id}.`),
      P.ip('Wildcard mask', `Scrivi la wildcard di ${n}/${f.len}.`, w, `La maschera è ${IP.mask(f.len)}. Per ogni numero calcola 255 − valore.`, `255.255.255.255 − ${IP.mask(f.len)} = ${w}.`, { [IP.mask(f.len)]: 'Questa è la maschera. La wildcard è il contrario.' }),
      P.cmd('Comando network', `Attiva OSPF su ${f.name}, rete ${n}/${f.len}, area 0.`, `network ${n} ${w} area 0`, 'network RETE WILDCARD area NUMERO', `Il comando è: network ${n} ${w} area 0.`),
      P.num('Costo OSPF', `Un percorso attraversa: ${per.map(x => x[0]).join(', ')}. Riferimento 100 Mb/s. Qual è il costo totale?`, tot, 'Ethernet 10. FastEthernet 1. Gigabit 1. Seriale 64. Somma i valori.', `${per.map(x => x[1]).join(' + ')} = ${tot}.`),
      P.scelta(r, 'Elezione del DR', 'I tre router della tabella si accendono insieme. Chi diventa DR?', [dr.n, ...V3.filter(x => x !== dr).map(x => [x.n, x.p === 0 ? 'Ha priorità 0. Non può diventare DR.' : x.p < dr.p ? `Ha priorità ${x.p}. Un altro router ha priorità più alta.` : 'La priorità è uguale, ma un altro router ha un ID più alto.'])], `${dr.n} vince: priorità ${dr.p}, ID ${dr.id}.`, 'Vince la priorità più alta. Se è uguale, vince l\'ID più alto. Priorità 0 non partecipa.')] };
  } },
{ id: 'vlan', t: 'vlan', n: 'Assegna le porte alle VLAN', d: 'Leggi la tabella, scrivi i comandi e dici chi può comunicare.', usa: 'base', fix: { n: 2, shape: 'linea' },
  make(r, cfg, S) {
    const v = r.mix([10, 20, 30, 40, 50]).slice(0, 2).sort((a, b) => a - b), np = r.int(3, 4), ports = r.mix(Array.from({ length: 12 }, (_, i) => i + 1)).slice(0, np).sort((a, b) => a - b), asg = r.mix([0, 1, ...Array.from({ length: np - 2 }, () => r.int(0, 1))]);
    const pcs = ports.map((p, i) => ({ name: 'PC' + (i + 1), port: 'f0/' + p, vlan: v[asg[i]], ip: IP.str(S.lans[asg[i]].n + 10 + i), a: asg[i] })), x = r.pick(pcs), y = r.pick(pcs.filter(q => q !== x)), same = x.vlan === y.vlan;
    return { intro: 'Lo switch è nuovo. Tutte le porte sono nella VLAN 1. Configuralo come nello schema.', fig: topoSwitch({ sw: [{ name: 'SW1', pcs }] }), passi: [
      P.cmd('Creare la VLAN', `Crea la VLAN ${v[0]}.`, 'vlan ' + v[0], 'vlan NUMERO', `Il comando è: vlan ${v[0]}.`),
      P.cmd('Scegliere la porta', `Entra nella porta di ${x.name}.`, 'interface ' + x.port, 'interface PORTA. Leggi la porta nello schema.', `${x.name} è su ${x.port}: interface ${x.port}.`),
      P.cmd('Porta access', 'Imposta la porta per un solo PC.', 'switchport mode access', 'switchport mode TIPO', 'Il comando è: switchport mode access.'),
      P.cmd('Assegnare la VLAN', `Metti ${x.name} nella sua VLAN.`, 'switchport access vlan ' + x.vlan, 'switchport access vlan NUMERO', `${x.name} è in VLAN ${x.vlan}: switchport access vlan ${x.vlan}.`),
      P.scelta(r, 'Chi comunica', `Senza router, ${x.name} riesce a fare ping a ${y.name}?`, same ? ['Sì, sono nella stessa VLAN', ['No, le VLAN sono diverse', `Leggi lo schema: entrambi sono in VLAN ${x.vlan}.`], ['No, le porte sono diverse', 'La porta non conta. Conta la VLAN.']] : ['No, le VLAN sono diverse', ['Sì, lo switch è lo stesso', 'Lo switch non inoltra i frame tra VLAN diverse.'], ['Sì, se la maschera è uguale', 'Anche con la stessa maschera le VLAN restano separate.']], same ? `Sono entrambi in VLAN ${x.vlan}.` : `${x.name} è in VLAN ${x.vlan}. ${y.name} è in VLAN ${y.vlan}. Serve un livello 3.`, 'Confronta le due VLAN.'),
      P.num('Domini di broadcast', `Un broadcast di ${x.name} arriva a quanti altri PC?`, pcs.filter(q => q !== x && q.vlan === x.vlan).length, `Conta gli altri PC in VLAN ${x.vlan}.`, `Il broadcast resta nella VLAN ${x.vlan}.`),
      P.cmd('Verifica', 'Quale comando mostra le VLAN e le loro porte?', ['show vlan brief', 'show vlan'], 'show vlan …', 'Il comando è: show vlan brief.')] };
  } },
{ id: 'trunk', t: 'trunk', n: 'Trunk e router-on-a-stick', d: 'Fai passare le VLAN e crei i gateway.', usa: 'base', fix: { n: 2, shape: 'linea' },
  make(r, cfg, S) {
    const v = r.mix([10, 20, 30, 40, 50, 60]).slice(0, 2).sort((a, b) => a - b), nat = r.pick([99, 100, 999]), k = r.int(0, 1), l = S.lans[k], ex = r.pick([70, 80, 90]);
    const sw = s => ({ name: 'SW' + s, pcs: [0, 1].map(i => ({ name: 'PC' + ((s - 1) * 2 + i + 1), port: 'f0/' + (i + 1), vlan: v[i], ip: IP.str(S.lans[i].n + 9 + s) })) });
    return { intro: `SW1 e SW2 sono collegati con g0/1. R1 è collegato a SW1. VLAN ${v[0]}: ${vlen(S, 0)}. VLAN ${v[1]}: ${vlen(S, 1)}. VLAN nativa: ${nat}.`, fig: topoSwitch({ router: 1, trunk: 'trunk', sw: [sw(1), sw(2)] }), passi: [
      P.cmd('Modalità trunk', 'Sei nella porta g0/1 di SW1. Impostala come trunk.', 'switchport mode trunk', 'switchport mode TIPO', 'Il comando è: switchport mode trunk.'),
      P.cmd('VLAN nativa', `Imposta la VLAN nativa ${nat}.`, 'switchport trunk native vlan ' + nat, 'switchport trunk native vlan NUMERO', `Il comando è: switchport trunk native vlan ${nat}.`),
      P.cmd('VLAN permesse', `Permetti solo le VLAN ${v[0]}, ${v[1]} e ${nat}. Scrivile in ordine, separate da virgole senza spazi.`, `switchport trunk allowed vlan ${v[0]},${v[1]},${nat}`, 'switchport trunk allowed vlan LISTA', `Il comando è: switchport trunk allowed vlan ${v[0]},${v[1]},${nat}.`),
      P.cmd('Aggiungere una VLAN', `Aggiungi la VLAN ${ex} senza cancellare le altre.`, `switchport trunk allowed vlan add ${ex}`, 'Usa la parola add prima del numero.', `Senza add la lista viene sostituita. Il comando è: switchport trunk allowed vlan add ${ex}.`),
      P.cmd('Sottointerfaccia', `Sei su R1. Crea la sottointerfaccia di g0/0 per la VLAN ${v[k]}. Usa lo stesso numero della VLAN.`, `interface g0/0.${v[k]}`, 'interface PORTA.NUMERO', `Il comando è: interface g0/0.${v[k]}.`),
      P.cmd('Incapsulamento', `Collega la sottointerfaccia alla VLAN ${v[k]}.`, `encapsulation dot1Q ${v[k]}`, 'encapsulation dot1Q NUMERO', `Il comando è: encapsulation dot1Q ${v[k]}.`),
      P.cmd('Gateway della VLAN', `Assegna il primo host della rete ${l.net}/${l.len}.`, `ip address ${l.gw} ${l.mask}`, 'ip address INDIRIZZO MASCHERA', `Il primo host è ${l.gw}: ip address ${l.gw} ${l.mask}.`)] };
  } },
{ id: 'stp', t: 'stp', n: 'Trova root bridge e porta bloccata', d: 'Priorità, MAC e velocità cambiano ogni volta.', usa: 'switch',
  make(r, cfg) {
    const n = +cfg.n === 3 || +cfg.n === 4 ? +cfg.n : r.int(3, 4), X = stp(r, n), root = X.sw[X.root], altri = X.sw.filter(s => s.i !== X.root), s = r.pick(altri), minP = Math.min(...X.sw.map(q => q.pri)), pari = X.sw.filter(q => q.pri === minP).length > 1, b = X.sw[X.blk.sw];
    const strade = X.ports(s.i).map(q => q.p + ': ' + (X.cost[q.o] + COSTI[X.links[q.l].v]));
    return { intro: 'Gli switch sono collegati ad anello. Ogni switch usa g0/1 verso il successivo e g0/2 verso il precedente. Costi: 100 Mb/s = 19, 1 Gb/s = 4, 10 Gb/s = 2.', fig: X.svg(false) + `<div class="scroll"><table><thead><tr><th>Switch</th><th>Priorità</th><th>MAC</th></tr></thead><tbody>${X.sw.map(q => `<tr><td>${q.name}</td><td>${q.pri}</td><td>${q.mac}</td></tr>`).join('')}</tbody></table></div>`, fineFig: X.svg(true), passi: [
      P.scelta(r, 'Root bridge', 'Quale switch è il root bridge?', [root.name, ...altri.map(q => [q.name, q.pri > minP ? `La sua priorità è ${q.pri}. Esiste una priorità più bassa: ${minP}.` : 'La priorità è uguale, ma il suo MAC è più alto.'])], pari ? `La priorità più bassa è ${minP} e l'hanno più switch. Vince il MAC più basso: ${root.name}.` : `${root.name} ha la priorità più bassa: ${minP}.`, 'Cerca la priorità più bassa. Se è uguale, cerca il MAC più basso.'),
      P.num('Costo verso il root', `Qual è il costo più basso da ${s.name} a ${root.name}?`, X.cost[s.i], 'Ci sono due percorsi, uno per direzione. Somma i costi di ognuno e tieni il più basso.', `Da ${s.name} i costi sono ${strade.join('; ')}. Il più basso è ${X.cost[s.i]}.`),
      P.scelta(r, 'Root port', `Qual è la root port di ${s.name}?`, [X.rp[s.i], [X.rp[s.i] === 'g0/1' ? 'g0/2' : 'g0/1', 'Da questa porta il costo è più alto, oppure è uguale ma il vicino ha un bridge ID più alto.']], `La porta con il percorso migliore è ${X.rp[s.i]}.`, 'È la porta da cui parte il percorso con costo più basso.'),
      P.scelta(r, 'Switch con la porta bloccata', 'Quale switch ha la porta bloccata?', [b.name, ...X.sw.filter(q => q !== b).map(q => [q.name, q.i === X.root ? 'Il root bridge non blocca queste porte: sono tutte designated.' : 'Sul collegamento rimasto questo switch ha il costo o il bridge ID migliore, oppure usa le sue porte come root e designated.'])], `Il collegamento ${X.sw[X.links[X.blk.link].a].name}–${X.sw[X.links[X.blk.link].b].name} non contiene root port. Lo switch con costo o bridge ID peggiore blocca: ${b.name}.`, 'Segna la root port di ogni switch. Sul collegamento senza root port, blocca lo switch con costo maggiore. A parità, blocca quello con bridge ID maggiore.'),
      P.scelta(r, 'Porta bloccata', `Quale porta di ${b.name} è bloccata?`, [X.blk.port, [X.rp[b.i], 'Questa è la sua root port. Deve restare attiva.']], `${X.rp[b.i]} è la root port. Resta ${X.blk.port}.`, 'Non è la root port.'),
      P.cmd('Cambiare il root', `Vuoi che ${altri[0].name} diventi root della VLAN 1. Scrivi il comando con root primary.`, 'spanning-tree vlan 1 root primary', 'spanning-tree vlan NUMERO root primary', 'Il comando è: spanning-tree vlan 1 root primary.')] };
  } },
{ id: 'acl', t: 'acl', n: 'Leggi e scrivi una ACL', d: 'Trovi la regola che corrisponde e scrivi quella che manca.', usa: 'base', fix: { n: 2, shape: 'linea' },
  make(r, cfg, S) {
    const [a, b] = S.lans, sv = r.pick([[80, 'HTTP', 'tcp'], [443, 'HTTPS', 'tcp'], [22, 'SSH', 'tcp'], [23, 'Telnet', 'tcp'], [53, 'DNS', 'udp']]), pc2 = IP.str(a.n + 11);
    const rules = [`10 deny ${sv[2]} host ${a.pc} host ${b.pc} eq ${sv[0]}`, `20 permit ${sv[2]} ${a.net} ${a.wild} host ${b.pc} eq ${sv[0]}`, `30 permit icmp ${a.net} ${a.wild} any`];
    const pk = r.mix([[a.pc, `${sv[2].toUpperCase()} porta ${sv[0]}`, 0], [pc2, `${sv[2].toUpperCase()} porta ${sv[0]}`, 1], [pc2, 'ICMP (ping)', 2], [a.pc, 'ICMP (ping)', 2], [pc2, 'TCP porta 21', 3]]).slice(0, 3), nm = ['Regola 10', 'Regola 20', 'Regola 30', 'Deny nascosto'];
    return { S, hot: 0, intro: `Su R1 questa ACL è applicata in ingresso su g0/0. Il server è al posto di PC2: ${b.pc}.`, dopo: V.cmd(rules.join('\n')), passi: [
      P.ip('Wildcard mask', `Scrivi la wildcard di ${a.net}/${a.len}.`, a.wild, `La maschera è ${a.mask}. Per ogni numero calcola 255 − valore.`, `La wildcard è ${a.wild}.`, { [a.mask]: 'Questa è la maschera. La wildcard è il contrario.' }),
      ...pk.map(([o, t, k]) => P.scelta(r, 'Prima regola che corrisponde', `Pacchetto da ${o} a ${b.pc}, ${t}. Quale regola lo decide?`, [nm[k], ...nm.filter((_, i) => i !== k).map(x => [x, 'Leggi dall\'alto. Controlla protocollo, origine, destinazione e porta di ogni regola.'])], k === 3 ? 'Nessuna regola visibile corrisponde. Il deny nascosto blocca il pacchetto.' : `La ${nm[k].toLowerCase()} è la prima che corrisponde. Il pacchetto viene ${k ? 'permesso' : 'bloccato'}.`, 'Fermati alla prima regola che corrisponde in tutti i campi.')),
      P.cmd('Scrivere una regola', `Scrivi una regola che blocca ${sv[1]} (${sv[2]}, porta ${sv[0]}) dall'host ${pc2} all'host ${b.pc}. Usa la parola host.`, `deny ${sv[2]} host ${pc2} host ${b.pc} eq ${sv[0]}`, 'deny PROTOCOLLO host ORIGINE host DESTINAZIONE eq PORTA', `Prima l'origine, poi la destinazione: deny ${sv[2]} host ${pc2} host ${b.pc} eq ${sv[0]}.`),
      P.cmd('Permettere il resto', 'Scrivi la regola che permette tutto il traffico IP.', 'permit ip any any', 'permit ip ORIGINE DESTINAZIONE. Usa any due volte.', 'Il comando è: permit ip any any.'),
      P.cmd('Applicare la ACL', 'La ACL si chiama FILTRO. Sei su g0/0. Applicala al traffico che entra.', 'ip access-group FILTRO in', 'ip access-group NOME DIREZIONE', 'Il comando è: ip access-group FILTRO in.')] };
  } },
{ id: 'nat', t: 'nat', n: 'Configura NAT e PAT', d: 'Riconosci gli indirizzi e scrivi i comandi.', usa: 'base', fix: { n: 2, shape: 'linea' },
  make(r, cfg, S) {
    const l = S.lans[0], n = natNet(S), srv = IP.str(l.n + 5), port = r.int(1100, 60000);
    const dom = r.mix([['Inside local', l.pc], ['Inside global', n.pub], ['Outside global', n.web]]).slice(0, 2), sp = { 'Inside local': 'È l\'indirizzo privato del PC.', 'Inside global': 'È l\'indirizzo pubblico con cui il PC è visto su Internet.', 'Outside global': 'È l\'indirizzo pubblico del server su Internet.' };
    const chi = { [l.pc]: `${l.pc} è l'inside local.`, [n.pub]: `${n.pub} è l'inside global.`, [n.web]: `${n.web} è l'outside global.` };
    return { intro: `PC1 (${l.pc}, porta ${port}) apre il sito ${n.web}. R1 usa PAT con l'indirizzo di g0/1: ${n.pub}.`, fig: topoIsp(S), passi: [
      ...dom.map(([t, v]) => P.ip('Nomi degli indirizzi NAT', `Qual è l'indirizzo ${t.toLowerCase()}?`, v, sp[t], `${sp[t]} Qui è ${v}.`, chi)),
      P.cmd('Indirizzi da tradurre', `Crea la ACL 1 che seleziona la rete ${l.net}/${l.len}.`, `access-list 1 permit ${l.net} ${l.wild}`, 'access-list NUMERO permit RETE WILDCARD', `La wildcard di /${l.len} è ${l.wild}.`),
      P.cmd('Comando PAT', 'Traduci la lista 1 con l\'indirizzo di g0/1, per molti PC.', 'ip nat inside source list 1 interface g0/1 overload', 'ip nat inside source list NUMERO interface PORTA overload', 'overload permette a molti PC di usare un solo indirizzo.'),
      P.cmd('Lato interno', 'Sei su g0/0, verso la LAN. Indica il lato.', 'ip nat inside', 'ip nat LATO', 'La LAN è inside.'),
      P.cmd('Lato esterno', 'Sei su g0/1, verso il provider. Indica il lato.', 'ip nat outside', 'ip nat LATO', 'Internet è outside.'),
      P.cmd('NAT statico', `Rendi il server interno ${srv} raggiungibile con l'indirizzo pubblico 203.0.113.9.`, `ip nat inside source static ${srv} 203.0.113.9`, 'ip nat inside source static PRIVATO PUBBLICO', `Prima il privato, poi il pubblico: ip nat inside source static ${srv} 203.0.113.9.`)] };
  } },
{ id: 'ppp', t: 'ppp', n: 'Collegamento PPP con CHAP', d: 'Nomi dei router, indirizzi e password cambiano.', usa: 'base', fix: { n: 2, shape: 'linea' },
  make(r, cfg, S) {
    const nn = r.mix(['ROMA', 'MILANO', 'NAPOLI', 'TORINO', 'BARI', 'GENOVA']).slice(0, 2), pw = r.pick(['ccna301', 'lab2911', 'rete123']), k = S.links[0], me = r.int(0, 1), ip = [k.ipA, k.ipB], sta = r.pick([['up / down', 'Un lato usa HDLC e l\'altro PPP'], ['administratively down / down', 'Manca no shutdown'], ['down / down', 'Il cavo è staccato o l\'altro lato è spento']]);
    const fig = topoPpp(S).replace('R1 (DCE)', nn[0] + ' (DCE)').replace('R2 (DTE)', nn[1] + ' (DTE)');
    return { intro: `Configura il collegamento seriale su <b>${nn[me]}</b>. L'altro router è ${nn[1 - me]}. Password: ${pw}.`, fig, passi: [
      P.cmd('Utente CHAP', `Su ${nn[me]} salva il nome dell'altro router e la password.`, `username ${nn[1 - me]} password ${pw}`, 'username ALTRO-ROUTER password PASSWORD', `CHAP cerca il nome dell'altro router: username ${nn[1 - me]} password ${pw}.`),
      P.cmd('Indirizzo della seriale', `Sei su s0/0/0 di ${nn[me]}. Assegna il suo indirizzo. Rete ${k.net}/30.`, `ip address ${ip[me]} 255.255.255.252`, `ip address INDIRIZZO MASCHERA. ${nn[0]} usa il primo host, ${nn[1]} il secondo.`, `${nn[me]} usa ${ip[me]}. /30 è 255.255.255.252.`),
      P.cmd('Incapsulamento PPP', 'Sostituisci HDLC con PPP.', 'encapsulation ppp', 'encapsulation PROTOCOLLO', 'Il comando è: encapsulation ppp.'),
      P.cmd('Autenticazione CHAP', 'Attiva CHAP.', 'ppp authentication chap', 'ppp authentication TIPO', 'Il comando è: ppp authentication chap.'),
      P.scelta(r, 'Clock rate', 'Su quale router scrivi clock rate?', [`${nn[0]}`, [`${nn[1]}`, 'Questo è il lato DTE. Riceve il clock.'], ['Su entrambi', 'Solo il lato DCE genera il clock.']], `${nn[0]} è il lato DCE.`, 'Cerca il lato DCE nello schema.'),
      P.scelta(r, 'Leggere lo stato', `La seriale mostra: ${sta[0]}. Qual è la causa probabile?`, [sta[1], ...['Un lato usa HDLC e l\'altro PPP', 'Manca no shutdown', 'Il cavo è staccato o l\'altro lato è spento'].filter(x => x !== sta[1]).map(x => [x, 'Questa causa produce uno stato diverso.'])], `${sta[0]}: ${sta[1].charAt(0).toLowerCase() + sta[1].slice(1)}.`, 'Primo valore: livello 1. Secondo valore: livello 2.')] };
  } },
{ id: 'gre', t: 'gre', n: 'Crea un tunnel GRE', d: 'Distingui indirizzi fisici e indirizzi del tunnel.', usa: 'base', fix: { n: 3, shape: 'linea' },
  make(r, cfg, S) {
    const A = r.int(0, 1), k1 = S.links[0], k2 = S.links[1], t = S.tun.n, d = A ? { n: 'R3', o: 'R1', f: k2.ifB, src: k2.ipB, dst: k1.ipA, me: 2, ot: 1, lan: S.lans[0] } : { n: 'R1', o: 'R3', f: k1.ifA, src: k1.ipA, dst: k2.ipB, me: 1, ot: 2, lan: S.lans[2] };
    const tm = IP.str(t + d.me), to = IP.str(t + d.ot);
    return { intro: `Configura il lato <b>${d.n}</b> del tunnel. Rete del tunnel: ${IP.str(t)}/30. R1 usa il primo host, R3 il secondo.`, fig: topoGre(S), passi: [
      P.cmd('Creare il tunnel', 'Crea l\'interfaccia Tunnel 0.', 'interface tunnel 0', 'interface tunnel NUMERO', 'Il comando è: interface tunnel 0.'),
      P.cmd('Indirizzo del tunnel', `Assegna a ${d.n} il suo indirizzo nel tunnel.`, `ip address ${tm} 255.255.255.252`, 'ip address INDIRIZZO MASCHERA. /30 è 255.255.255.252.', `${d.n} usa ${tm}.`),
      P.ip('Indirizzo fisico di origine', `Qual è l'indirizzo fisico di ${d.n} verso R2?`, d.src, `Leggi l'indirizzo di ${d.n} sul collegamento con R2.`, `È ${d.src}, su ${d.f}.`, { [tm]: 'Questo è l\'indirizzo nel tunnel. Serve quello fisico.' }),
      P.cmd('Tunnel source', 'Indica l\'origine usando il nome dell\'interfaccia.', [`tunnel source ${d.f}`, `tunnel source ${d.src}`], 'tunnel source INTERFACCIA', `Il comando è: tunnel source ${d.f}.`),
      P.cmd('Tunnel destination', `Indica la destinazione, cioè ${d.o}.`, `tunnel destination ${d.dst}`, `tunnel destination INDIRIZZO-FISICO. Leggi l'indirizzo di ${d.o} verso R2.`, `L'indirizzo fisico di ${d.o} è ${d.dst}.`),
      P.cmd('Rotta nel tunnel', `Manda nel tunnel il traffico verso la LAN di ${d.o}: ${d.lan.net}/${d.lan.len}.`, `ip route ${d.lan.net} ${d.lan.mask} ${to}`, 'ip route RETE MASCHERA NEXT-HOP. Il next-hop è l\'altro lato del tunnel.', `L'altro lato del tunnel è ${to}.`),
      P.num('MTU del tunnel', 'La MTU fisica è 1500. Quanti byte restano nel tunnel GRE?', 1476, 'GRE aggiunge 24 byte.', '1500 − 24 = 1476.', { 1496: 'Hai tolto solo i 4 byte di GRE. C\'è anche la nuova intestazione IP da 20 byte.' })] };
  } },
{ id: 'diag', t: 'diag', n: 'Trova il guasto', d: 'La rete ha un errore. Leggi i comandi e trova la causa.', usa: 'base', fix: { shape: 'linea' }, nmax: 3,
  make(r, cfg, S) {
    const A = S.lans[0], B = lungo(S), last = S.routers[S.n - 1], R1 = S.routers[0], g = r.int(0, 4), nhA = S.next(0, B.r)[0], nhB = S.next(B.r, 0)[0];
    const gwBad = IP.str(A.n + 2), nhBad = IP.str(nhA.n + 0 + (nhA.nh === IP.str(nhA.n + 2) ? 1 : 2));
    const lnomi = last.name;
    const G = [
      { c: 'Il gateway di PC1 è sbagliato', fix: P.ip('Correzione del guasto', 'Quale gateway devi scrivere su PC1?', A.gw, `Leggi l'indirizzo di R1 su g0/0.`, `R1 ha ${A.gw} su questa LAN.`, { [gwBad]: 'Questo è il valore sbagliato già presente su PC1.' }), w: `PC1 usa ${gwBad} come gateway, ma R1 ha ${A.gw}.` },
      { c: 'L\'interfaccia g0/0 di R1 è spenta', fix: P.cmd('Correzione del guasto', 'Sei in g0/0 di R1. Scrivi il comando che risolve.', 'no shutdown', 'Bisogna accendere l\'interfaccia.', 'Il comando è: no shutdown.'), w: 'show ip interface brief mostra g0/0 administratively down.' },
      { c: `Su R1 manca la rotta verso ${B.pcName}`, fix: P.cmd('Correzione del guasto', 'Sei su R1. Scrivi la rotta che manca.', `ip route ${B.net} ${B.mask} ${nhA.nh}`, 'ip route RETE MASCHERA NEXT-HOP', `Il comando è: ip route ${B.net} ${B.mask} ${nhA.nh}.`), w: `Nella tabella di R1 non c'è ${B.net}/${B.len}.` },
      { c: `Su ${lnomi} manca la rotta di ritorno`, fix: P.cmd('Correzione del guasto', `Sei su ${lnomi}. Scrivi la rotta che manca.`, `ip route ${A.net} ${A.mask} ${nhB.nh}`, `La destinazione è la LAN di PC1: ${A.net}/${A.len}.`, `Il comando è: ip route ${A.net} ${A.mask} ${nhB.nh}.`), w: `Nella tabella di ${lnomi} non c'è ${A.net}/${A.len}.` },
      { c: 'Su R2 l\'interfaccia verso R1 è spenta', fix: P.cmd('Correzione del guasto', 'Sei nell\'interfaccia di R2 verso R1. Scrivi il comando che risolve.', 'no shutdown', 'Bisogna accendere l\'interfaccia.', 'Il comando è: no shutdown.'), w: `Su R2 ${S.links[0].ifB} è administratively down. Su R1 l'altro lato diventa down/down.` }];
    const off = (i, f) => (g === 1 && i === 0 && f.name === 'g0/0') || (g === 4 && i === 1 && f.link === S.links[0]) ? 'administratively down  down' : g === 4 && i === 0 && f.link === S.links[0] ? 'down                   down' : 'up                     up';
    const brief = i => 'Interface          IP-Address       Status                 Protocol\n' + S.routers[i].ifs.map(f => IFL(f.name).padEnd(19) + f.ip.padEnd(17) + off(i, f)).join('\n');
    const su = (i, f) => off(i, f).startsWith('up');
    const route = i => { const R = S.routers[i], x = []; R.ifs.forEach(f => { if (su(i, f)) { x.push(`C    ${IP.str(f.n)}/${f.len} is directly connected, ${IFL(f.name)}`); x.push(`L    ${f.ip}/32 is directly connected, ${IFL(f.name)}`); } }); S.lans.filter(l => l.r !== i).forEach(l => { if ((g === 2 && i === 0 && l === B) || (g === 3 && i === B.r && l === A)) return; const h = S.next(i, l.r)[0]; if (su(i, h)) x.push(`S    ${l.net}/${l.len} [1/0] via ${h.nh}`); }); return x.join('\n') || '(nessuna rotta)'; };
    const ko = 'Request timed out.\nRequest timed out.\nRequest timed out.\nRequest timed out.', un = `Reply from ${A.gw}: Destination host unreachable.\n`.repeat(4).trim(), si = x => `Reply from ${x}: bytes=32 time<1ms TTL=255\n`.repeat(4).trim();
    const pannello = [
      ['PC1', 'ipconfig', `IPv4 Address. . . . . : ${A.pc}\nSubnet Mask . . . . . : ${A.mask}\nDefault Gateway . . . : ${g === 0 ? gwBad : A.gw}`],
      ['PC1', 'ping ' + A.gw, g === 1 ? ko : si(A.gw)],
      ['PC1', 'ping ' + B.pc, g === 2 || g === 4 ? un : ko],
      ...S.routers.flatMap((R, i) => [[R.name, 'show ip interface brief', brief(i)], [R.name, 'show ip route', route(i)]])];
    const primo = g === 1;
    return { S, guasto: g, hotLan: B.id, intro: `PC1 (${A.pc}) non raggiunge ${B.pcName} (${B.pc}). C'è <b>un solo errore</b>. Apri i comandi, leggi i risultati e rispondi. Negli output le righe sono ridotte all'essenziale.`, pannello, passi: [
      P.scelta(r, 'Ping al gateway', `Apri il ping di PC1 verso ${A.gw}. R1 risponde?`, primo ? ['No, R1 non risponde', ['Sì, R1 risponde', 'Leggi l\'output: compare «Request timed out».']] : ['Sì, R1 risponde', ['No, R1 non risponde', 'Leggi l\'output: compare «Reply from».']], primo ? 'Il problema è tra PC1 e R1.' : 'Il tratto tra PC1 e R1 funziona.', 'Apri il comando ping nel pannello.'),
      P.scelta(r, 'Trovare la causa', 'Apri gli altri comandi. Qual è la causa?', [G[g].c, ...r.mix(G.filter((_, i) => i !== g)).slice(0, 3).map(x => [x.c, 'Gli output non mostrano questo errore. Controlla di nuovo i dati.'])], G[g].w, `Controlla in ordine: gateway di PC1, stato delle interfacce, rotta di andata su R1, rotta di ritorno su ${lnomi}.`),
      G[g].fix,
      P.scelta(r, 'Verifica finale', 'Hai corretto l\'errore. Che cosa fai adesso?', [`Ripeto il ping da PC1 a ${B.pc}`, ['Cambio anche un\'altra impostazione', 'Prima verifica se il problema è risolto.'], ['Riavvio tutti i router', 'Riavviare senza salvare può cancellare la correzione.']], 'Si ripete la prova iniziale. Se riesce, si salva la configurazione.', 'Torna alla prova che prima falliva.')] };
  } },
];
const EM = Object.fromEntries(ES.map(e => [e.id, e]));

// Crea un esercizio completo da seme e impostazioni.
function creaEs(id, seed, cfg = {}) {
  const e = EM[id], r = rng(seed); let S;
  if (e.usa === 'base' && e.topo !== 0) { const fix = { ...(e.fix || {}) }; if (e.nmax) fix.n = [2, 3].includes(+cfg.n) ? +cfg.n : r.int(2, e.nmax); S = scenario(r, cfg, fix); }
  const x = e.make(r, cfg, S);
  if (!x.fig && x.S) x.fig = topoRouter(x.S, { hot: x.hot, hotLan: x.hotLan });
  if (x.dopo) x.fig += x.dopo;
  return x;
}

// Simulazione guidata: le righe di configurazione con risposte sbagliate diventano domande.
function creaSim(t, seed, cfg = {}) {
  const r = rng(seed), S = scenario(r, cfg, t.fix), righe = [], passi = [];
  t.conf(S, r, cfg).forEach(d => conPrompt(d.dev, d.lines).forEach(l => {
    if (l.bad && l.g) { passi.push({ ...P.scelta(r, 'Comandi: ' + t.n, l.g, [l.c0 || l.c, ...l.bad.map(([c, w]) => [c.replace(/^(PC1|R1)>\s*/, ''), w])], l.w, null), p: l.p, dev: d.dev }); righe.push({ s: passi.length - 1 }); }
    else righe.push({ p: l.p, c: l.c });
  }));
  return { S, fig: topoDi(t, S), righe, passi, intro: t.intro };
}

// Domande teoriche come passi
const creaQuiz = (r, l) => l.map(([t, [q, o, w]]) => ({ ...P.scelta(r, 'Teoria: ' + TM[t].n, q, o, w), t }));
