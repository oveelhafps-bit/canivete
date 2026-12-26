// O canivete em 3D: cada ferramenta que abre leva pra um site.
import { $, $$, el, ic, poeIcones, anima, calmo, espera, MOLA, PULO, SAI, stagger, toque } from './ui.js';
import { icone } from './desenhos.js';

poeIcones();
const NOMES = ['mic', 'lupa', 'garfo'], FER = { fala: 'mic', golpe: 'lupa', janta: 'garfo' };
const largo = () => innerWidth >= 900;

/* ===================== canivete ===================== */
let faca = null, q = 0, aberta = null, visivel = true;
// Em cada cena: onde fica, tamanho, giro e quais ferramentas estão abertas.
// As contas usam a tela de verdade: título em cima, bolso (ou botões) embaixo.
const GIRO = [null, [.44, .38], [-.44, -.36], [.4, .3]], SO = [{ mic: 1, lupa: 1, garfo: 1 }, { mic: 1, lupa: 0, garfo: 0 }, { mic: 0, lupa: 1, garfo: 0 }, { mic: 0, lupa: 0, garfo: 1 }];
let bocaBolso = 0; // altura em que o bolso começa, no celular
function pose(i) {
  const W = innerWidth, H = $('#palco').clientHeight, U = Math.min(H, W * 1.9) / 13.6, L = largo();
  const monta = (px, cx, topo, rz, ry, meio) => ({ x: cx / W - .5 + Math.sin(rz) * meio * px / W, y: (topo + Math.cos(rz) * 8.85 * px) / H - .5, s: px / U, rx: .06, ry, rz, ...SO[i] });
  if (!i) {
    if (L) { const px = Math.min(H * .82 / 12.8, W * .043); return monta(px, W * .755, (H - 12.8 * px) / 2 + 6, .1, -.32, 0); }
    const topo = $('#marca').offsetTop + $('#marca').offsetHeight - 2, base = QD[0].offsetTop - 10, px = Math.max(16, (base - topo) / 12.75); return monta(px, W / 2 - px * .1, topo, .06, -.3, 0);
  }
  const [rz, ry] = GIRO[i];
  if (L) return monta(Math.min((H - 40) / (Math.cos(rz) * 11.4), W * .052), W * .73, 40, rz, ry, 4.4);
  return monta((bocaBolso - 26) / (Math.cos(rz) * 7.5), W / 2, 26, rz, ry, 5.3);
}
const CORPO = { type: 'spring', stiffness: 90, damping: 17 }, SACA = { type: 'spring', stiffness: 150, damping: 15 }, LAMINA = { type: 'spring', stiffness: 170, damping: 14 };
let giroVez = 0;
async function posa(i, atraso = 0, mergulha = false) {
  if (!faca) return; const v = ++giroVez, { mic, lupa, garfo, ...corpo } = pose(i), alvo = { mic, lupa, garfo };
  if (mergulha && !calmo) { // entra no bolso, troca de ferramenta e sai
    anima(faca.e, { y: faca.e.y + .52 }, { duration: .2, ease: [.5, 0, 1, 1] }); await espera(205); if (v !== giroVez) return;
    NOMES.forEach(n => { anima(faca.e, { [n]: alvo[n] ? .55 : 0 }, { duration: .01 }); }); faca.e.rz = corpo.rz * .2; await espera(20); if (v !== giroVez) return;
    anima(faca.e, corpo, SACA); NOMES.forEach(n => { if (alvo[n]) anima(faca.e, { [n]: 1 }, { ...LAMINA, delay: .1 }); }); return;
  }
  anima(faca.e, corpo, CORPO);
  NOMES.forEach((n, k) => { const x = alvo[n]; if (faca.e[n] !== x) anima(faca.e, { [n]: x }, { ...(x ? LAMINA : { type: 'spring', stiffness: 220, damping: 28 }), delay: x ? atraso + k * .11 : 0 }); });
}
// O bolso tem a altura da maior das três descrições, para não pular entre uma e outra
function medeBolso() { const H = $('#palco').clientHeight; bocaBolso = largo() ? H : Math.max(H * .34, Math.min(...QD.slice(1).map(x => x.offsetTop)) - 46); $('#bolsa').style.top = bocaBolso + 'px'; }
async function ligaFaca() {
  const c = $('#faca'), foto = $('#retrato');
  try {
    if (new URLSearchParams(location.search).has('sem3d')) throw 0;
    const { criaFaca } = await import('./faca.js');
    try { await Promise.race([document.fonts.load('800 122px Archivo', 'canivete'), espera(1500)]); } catch {}
    faca = criaFaca(c);
  } catch { foto.hidden = false; return; }
  medeBolso(); const p = pose(q); Object.assign(faca.e, p, calmo ? {} : { y: p.y + 1.05, rz: p.rz - 2.4, ry: p.ry - 1.2, mic: 0, lupa: 0, garfo: 0 });
  faca.desenha(0); c.classList.add('viva');
  if (!calmo) posa(q, .42);
  let ult = 0, lento = 0, n = 0; const laco = t => {
    requestAnimationFrame(laco); if (!visivel || document.hidden) { ult = 0; return; } if (calmo && t - ult < 200) return;
    if (ult && n++ < 240) { lento += t - ult > 30 ? 1 : 0; if (n === 80 && lento > 45) { faca.qualidade(1.25); n = 81; lento = 0; } if (n === 200 && lento > 80) faca.qualidade(.9); } // celular mais simples: menos pixels, mesmo movimento
    ult = t; faca.desenha(calmo ? 0 : t);
  }; requestAnimationFrame(laco);
  new ResizeObserver(() => { faca.mede(); medeBolso(); posa(q); faca.desenha(0); }).observe(c);
  // girar com o dedo, tocar para abrir
  let p0 = null; const alvoGiro = v => anima(faca.e, v, { type: 'spring', stiffness: 160, damping: 13 });
  c.onpointerdown = e => { p0 = { x: e.clientX, y: e.clientY, m: 0 }; };
  addEventListener('pointermove', e => { if (p0) { const d = e.clientX - p0.x; p0.m = Math.max(p0.m, Math.abs(d), Math.abs(e.clientY - p0.y)); faca.e.px = Math.max(-2.6, Math.min(2.6, d / innerWidth * 4.5)); } else if (e.pointerType === 'mouse' && !aberta && visivel) { faca.e.px += ((e.clientX / innerWidth - .5) * 1.1 - faca.e.px) * .12; faca.e.py += ((e.clientY / innerHeight - .5) * .8 - faca.e.py) * .12; } }, { passive: true });
  const solta = e => { if (!p0) return; const m = p0.m; p0 = null; alvoGiro({ px: 0 }); if (m < 8 && e.type === 'pointerup' && e.target === c) { const r = c.getBoundingClientRect(), f = faca.toque(e.clientX - r.left, e.clientY - r.top); if (f) $(`.chave[data-abre="${Object.keys(FER).find(k => FER[k] === f)}"]`).click(); else if (e.clientY < r.bottom) { NOMES.forEach((n, k) => { if (faca.e[n] > .5) anima(faca.e, { [n]: [faca.e[n], .72, 1] }, { duration: .7, delay: k * .06 }); }); toque(); } } };
  addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
  c.addEventListener('mousemove', e => { const r = c.getBoundingClientRect(); c.style.cursor = faca.toque(e.clientX - r.left, e.clientY - r.top) ? 'pointer' : 'grab'; });
}

/* ===================== cenas ===================== */
const QD = $$('.quadro'), RG = $$('#regua button');
function cena(i, ja) {
  if (i === q && !ja) return; const sai = QD[q], entra = QD[i], cresce = i > q ? 1 : -1; q = i;
  RG.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  QD.forEach((x, k) => { x.inert = k !== i; });
  const bolsoAntes = !!sai && sai !== QD[0], bolsoDepois = i > 0; posa(i, .12, !ja && bolsoAntes && bolsoDepois && !largo());
  if (!largo()) anima($('#bolsa'), { y: bolsoDepois ? '0%' : '104%' }, bolsoDepois ? { type: 'spring', stiffness: 210, damping: 25 } : { duration: .3, ease: [.5, 0, .8, 1] });
  anima($('#marca'), { opacity: i ? 0 : 1, y: i ? -30 : 0 }, i ? SAI : { ...MOLA, delay: .1 });
  if (sai !== entra) { const a = anima(sai, { opacity: 0, y: -26 * cresce }, SAI); (a.finished || a).then(() => { if (QD[q] !== sai) sai.style.visibility = 'hidden'; }); }
  entra.style.visibility = 'visible'; anima(entra, { opacity: 1, y: 0 }, { duration: .01, delay: .12 });
  const t = $('h2', entra); if (t && !ja) anima(t, { fontStretch: ['62%', '125%'], opacity: [0, 1] }, { type: 'spring', stiffness: 150, damping: 17, delay: .16 });
  if (!ja) anima([...entra.children].filter(x => x !== t), { opacity: [0, 1], y: [34, 0] }, { ...MOLA, delay: stagger(.06, { startDelay: .2 }) });
  DEMO[i]?.();
}
const rolagem = () => { const c = $('#cena'), h = c.offsetHeight - innerHeight, p = Math.max(0, Math.min(1, scrollY / h)); visivel = scrollY < c.offsetHeight; const i = Math.min(3, Math.round(p * 3)); if (i !== q) cena(i); };
addEventListener('scroll', rolagem, { passive: true });
RG.forEach(b => b.onclick = () => { const c = $('#cena'); scrollTo({ top: (c.offsetHeight - innerHeight) * b.dataset.vai / 3, behavior: calmo ? 'auto' : 'smooth' }); });

/* ===================== demonstrações ===================== */
const vez = {}; const roda = (id, fn) => async () => { const v = vez[id] = (vez[id] || 0) + 1; const vivo = () => vez[id] === v && !aberta; const m = $('#m-' + id); m.replaceChildren(); await espera(620); if (vivo()) fn(m, vivo); };
const DEMO = [null,
  roda('fala', async (m, vivo) => {
    const txt = 'avisar o Carlos que vou atrasar, comprar ração e boleto vence sexta';
    const p = el('p.fala'), W = txt.split(' ').map((w, i, a) => el('span', {}, w + (i < a.length - 1 ? ' ' : ''))); p.append('“', ...W, '”'); m.append(p); anima(p, { opacity: [0, 1] }, { duration: .3 });
    for (const w of W) { if (!vivo()) return; w.className = 'd'; anima(w, { y: [6, 0] }, PULO); await espera(105); }
    await espera(250); if (!vivo()) return;
    const f = el('div.fichas', {}, [['zap', 'Mensagem pro Carlos'], ['sacola', 'Ração na lista'], ['boleto', 'Boleto na sexta']].map(([i, t]) => el('div.ficha', {}, ic(i), t))); m.append(f);
    anima([...f.children], { opacity: [0, 1], y: [-46, 0], scale: [.7, 1] }, { ...PULO, delay: stagger(.12) });
  }),
  roda('golpe', async (m, vivo) => {
    const b = el('div.balao', {}, 'CORREIOS: sua encomenda foi ', el('mark', { style: { '--m': '0%' } }, 'taxada'), '. ', el('mark', { style: { '--m': '0%' } }, 'Pague R$ 47,90 em 24h'), ' para liberar: ', el('mark', { style: { '--m': '0%' } }, 'correios-taxas.top')); m.append(b);
    anima(b, { opacity: [0, 1], x: [-30, 0] }, MOLA); await espera(500);
    for (const k of b.querySelectorAll('mark')) { if (!vivo()) return; anima(k, { '--m': ['0%', '100%'] }, { duration: .35 }); await espera(300); }
    await espera(200); if (!vivo()) return;
    const f = el('div.fita', { style: { bottom: '2px', rotate: '-5deg' } }, el('b', {}, 'Tem tudo de golpe')); m.append(f); anima(f, { x: ['-110%', '0%'] }, { type: 'spring', stiffness: 210, damping: 22 }); toque(10);
  }),
  roda('janta', async (m, vivo) => {
    const l = el('div.linha-janta', { html: ['ovo', 'arrozp', 'tomate', 'queijo'].map(icone).join('') }); m.append(l); anima([...l.children], { opacity: [0, 1], y: [-60, 0], rotate: [-25, 0] }, { ...PULO, delay: stagger(.11) });
    await espera(900); if (!vivo()) return;
    const t = el('div.trio', {}, [['Ovos no molho', '20 min'], ['Arroz a cavalo', '12 min'], ['Omelete', '10 min']].map(([a, b]) => el('div', {}, a, el('small', {}, b)))); m.append(t);
    anima([...t.children], { opacity: [0, 1], y: [30, 0] }, { ...PULO, delay: stagger(.09) });
  }),
];

/* ===================== ir pro site ===================== */
// a ferramenta escolhida fica aberta, as outras se fecham, e aí a página muda
document.addEventListener('click', e => {
  const a = e.target.closest('[data-abre]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; if (calmo || !faca || !visivel) return; e.preventDefault(); toque(); aberta = a.dataset.abre;
  NOMES.forEach(n => anima(faca.e, { [n]: n === FER[aberta] ? 1 : 0 }, { type: 'spring', stiffness: 260, damping: 20 })); anima(a, { scale: [1, .97, 1] }, { duration: .25 }); setTimeout(() => { location.href = a.href; }, 300);
});
addEventListener('pageshow', e => { if (e.persisted && aberta) { aberta = null; posa(q, .1); } });

/* ===================== começo ===================== */
medeBolso(); cena(0, true); rolagem(); ligaFaca(); document.fonts?.ready.then(() => { medeBolso(); if (faca) posa(q); });
if (!calmo) { anima($('#marca'), { fontStretch: ['62%', '125%'], opacity: [0, 1] }, { type: 'spring', stiffness: 80, damping: 13, delay: .15 }); anima($$('.chave'), { opacity: [0, 1], y: [50, 0] }, { ...MOLA, delay: stagger(.08, { startDelay: .45 }) }); anima($('.lema'), { opacity: [0, 1] }, { duration: .4, delay: .4 }); }
