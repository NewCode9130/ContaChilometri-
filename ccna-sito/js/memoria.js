// Progressi: salvati nel browser e, quando possibile, nell'account (spazio privato dell'artifact).
const CHIAVE = 'ccna-studio-1', GG = 864e5;
const vuoto = () => ({ v: 1, reset: 0, lez: {}, carte: {}, lab: {}, sto: [], cfg: { mode: 'auto', n: 'auto', shape: 'auto', host: '', base: '', v6: '' }, run: null, ses: null, min: 20 });
let st = vuoto(), dove = 'Salvato in questo browser', cloud = null, timer = 0;
try { st = { ...vuoto(), ...JSON.parse(localStorage.getItem(CHIAVE) || '{}') }; } catch (e) { dove = 'Il browser non permette di salvare i progressi'; }

function unisci(a, b) { // unisce due copie senza perdere risultati
  const reset = Math.max(a.reset || 0, b.reset || 0), ok = x => (x.t || 0) > reset, o = { ...a, reset };
  o.sto = [...new Map([...(b.sto || []), ...(a.sto || [])].filter(ok).map(x => [x.id, x])).values()].sort((x, y) => x.t - y.t).slice(-250);
  for (const k of ['lez', 'carte', 'lab']) { o[k] = {}; for (const s of [a[k] || {}, b[k] || {}]) for (const [i, x] of Object.entries(s)) if (ok(x) && (!o[k][i] || x.t > o[k][i].t)) o[k][i] = k === 'lez' && o[k][i] ? { ...x, f: Math.max(x.f, o[k][i].f) } : x; }
  return o;
}
const perCloud = () => ({ v: 1, reset: st.reset, lez: st.lez, carte: st.carte, lab: st.lab, sto: st.sto });
function salva(subito) {
  try { localStorage.setItem(CHIAVE, JSON.stringify(st)); } catch (e) { /* si continua senza salvataggio locale */ }
  if (cloud && !subito) { clearTimeout(timer); timer = setTimeout(manda, 1500); }
}
let occupato = false, ancora = false, ultimo = '';
async function manda() {
  if (occupato) { ancora = true; return; }
  const d = JSON.stringify(perCloud()); if (d === ultimo) return;
  occupato = true;
  try { await cloud.set(JSON.parse(d)); ultimo = d; stato('Salvato nel tuo account'); } catch (e) { stato('Salvato in questo browser. L\'account non risponde'); }
  occupato = false; if (ancora) { ancora = false; manda(); }
}
function stato(s) { dove = s; const e = document.getElementById('dove'); if (e) e.textContent = s; }
async function collega(quando) {
  try {
    if (!window.claude?.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = user && await user.id(); if (!db || !id) return;
    const doc = db.doc('data/users/' + id + '/progressi');
    let pronto = false;
    doc.onSnapshot(s => {
      if (s.metadata?.fromCache) return; // una copia vecchia non deve cancellare i dati nuovi
      const prima = JSON.stringify(perCloud());
      if (s.exists) { ultimo = JSON.stringify(s.data()); st = { ...st, ...unisci(st, s.data()) }; }
      cloud = doc; stato('Salvato nel tuo account'); salva(true);
      if (JSON.stringify(perCloud()) !== prima) quando();
      if (!pronto) { pronto = true; manda(); }
    }, () => stato('Salvato in questo browser'));
  } catch (e) { stato('Salvato in questo browser'); }
}

// ---------- statistiche ricavate dalla cronologia ----------
function errori() { // abilità sbagliate: ogni errore pesa 2, ogni risposta giusta successiva toglie 1
  const m = {};
  st.sto.forEach(x => x.p.forEach(([t, k, ok]) => { const i = t + '|' + k; if (!ok) { m[i] = m[i] || { t, k, w: 0, n: 0 }; m[i].w = Math.min(m[i].w + 2, 8); m[i].n++; m[i].ref = x; } else if (m[i]) m[i].w--; if (m[i] && m[i].w <= 0) delete m[i]; }));
  return Object.values(m).sort((a, b) => b.w - a.w || b.ref.t - a.ref.t);
}
function deboli() { const m = {}; errori().forEach(e => { m[e.t] = (m[e.t] || 0) + e.w; }); return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([t, w]) => ({ t, w })); }
const passiLez = t => t.passi.length + 3;
function avanz(t) { // 50% lezione, 30% esercizi, 20% simulazione guidata
  const l = st.lez[t.id] ? Math.min(1, st.lez[t.id].f / passiLez(t)) : 0;
  const best = (k, ref) => Math.max(0, ...st.sto.filter(x => x.k === k && x.ref === ref).slice(-3).map(x => x.ok / x.n));
  const e = t.es.reduce((a, id) => a + best('es', id), 0) / t.es.length;
  return Math.round(l * 50 + e * 30 + best('sim', t.id) * 20);
}
const carteDi = t => TM[t].carte.map((c, i) => ({ id: t + '-' + i, t, c }));
const tutteCarte = () => T.flatMap(t => carteDi(t.id));
const SCAD = [0, 1, 3, 7, 21];
const oggi0 = () => new Date().setHours(0, 0, 0, 0);
const scade = id => { const x = st.carte[id]; return !x || new Date(x.t).setHours(0, 0, 0, 0) + SCAD[x.b] * GG <= oggi0() + 36e5; };
