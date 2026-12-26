// Piccole figure usate nelle lezioni e nelle flashcard.
const V = {
  bits(len, ip) {
    const b = Array.from({ length: 32 }, (_, i) => ip === undefined ? (i < len ? 1 : 0) : Math.floor(ip / 2 ** (31 - i)) % 2);
    return `<div class="bits" role="img" aria-label="32 bit: ${len} di rete e ${32 - len} di host">${[0, 1, 2, 3].map(o => `<span>${b.slice(o * 8, o * 8 + 8).map((x, i) => `<i class="${o * 8 + i < len ? 'r' : 'h'}">${x}</i>`).join('')}</span>`).join('')}</div><p class="cap"><b class="r">${len} bit di rete</b> <b class="h">${32 - len} bit di host</b></p>`;
  },
  seq: l => `<ol class="seq">${l.map(x => `<li>${x}</li>`).join('')}</ol>`,
  campi: l => `<div class="scroll"><div class="campi">${l.map(([n, w, s]) => `<span style="flex:${w || 1} 0 auto" class="${s || ''}">${n}</span>`).join('')}</div></div>`,
  cmd: t => `<pre class="mini">${esc(t)}</pre>`,
  righe: l => `<dl class="righe">${l.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`,
  rete: (nodes, edges, w = 520, h = 130) => disegna({ w, h, nodes, edges }),
  due: (a, b, l, c, o = {}) => disegna({ w: 460, h: 120, nodes: [{ id: 'a', x: 90, y: 60, ...a }, { id: 'b', x: 370, y: 60, ...b }], edges: [{ a: 'a', b: 'b', l, c, ...o }] }),
};
