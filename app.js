/* FISGR, interface. Os cálculos de maré, sol, lua e nota estão em nucleo.js. */
{
const N = Nucleo, HORA = N.HORA, pt = N.pt, hm = N.hm, $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap = s => s[0].toUpperCase() + s.slice(1), agora = () => Date.now() / 1000, hoje = () => N.dia(agora());
const SEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const RUMO = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
const rumo = g => g == null ? '' : RUMO[Math.round(N.mod(g, 360) / 22.5) % 16];
const sem = ymd => new Date(ymd + 'T12:00:00Z').getUTCDay(), num = ymd => +ymd.slice(8), mesN = ymd => +ymd.slice(5, 7) - 1;
const titulo = ymd => ymd === hoje() ? 'Hoje' : ymd === N.somaDias(hoje(), 1) ? 'Amanhã' : cap(SEM[sem(ymd)]) + ' ' + num(ymd);
const atraso = ymd => Math.round((Date.parse(ymd) - Date.parse(hoje())) / 864e5);
const quando = (w, d) => d === hoje() && w.a - agora() < 600 ? 'até às ' + hm(w.b) : `das ${hm(w.a)} às ${hm(w.b)}`;
const em = ymd => ymd === hoje() ? 'hoje' : ymd === N.somaDias(hoje(), 1) ? 'amanhã' : (sem(ymd) % 6 === 0 ? 'no ' : 'na ') + SEM[sem(ymd)] + ', ' + num(ymd);

/* ---------- Estado: P fica guardado neste aparelho, E só vive na página ---------- */
const P = { local: 'farol', modos: {}, fav: ['doca', 'farol', 'cabedelo'], lv: { boia: 25, spinning: 30, fundo: 35 }, lm: N.LIMITE_MAR, noite: false, fil: 'epoca', extra: [] };
try { const g = JSON.parse(localStorage.getItem('fisgr') || '{}'); Object.assign(P, g, { lv: { ...P.lv, ...g.lv } }); } catch {}
const grava = () => { try { localStorage.setItem('fisgr', JSON.stringify(P)); } catch {} };
const aCarregar = new Set();
const E = { aba: 'dia', ymd: hoje(), t: null, mes: hoje().slice(0, 7), dados: {}, avisos: [], emitido: 0, avisosEm: 0, edita: null, falhou: false };
const L = id => LOCAIS.find(l => l.id === id) || P.extra.find(l => l.id === id) || LOCAIS[1];
const modoDe = id => P.modos[id] || L(id).modo;

/* ---------- Cálculos guardados ---------- */
const memo = new Map(), usa = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const ctx = (id, ymd) => usa('c' + id + ymd, () => { const l = L(id); return N.contexto(l, ymd, E.dados[l.dados] || null, E.avisos.filter(a => a.area === l.area), { vento: P.lv, mar: P.lm }); });
const horas = (id, m, ymd) => usa('h' + id + m + ymd, () => N.horasDoDia(L(id), m, ctx(id, ymd)));
const janela = (id, m, ymd) => N.melhorJanela(horas(id, m, ymd), ctx(id, ymd), { noite: P.noite, agora: ymd === hoje() ? agora() : 0 });
const util = (id, m, ymd) => horas(id, m, ymd).filter(r => r.completo && (ymd !== hoje() || r.t + HORA > agora()));
const temPrev = (id, m, ymd) => util(id, m, ymd).length > 1;
/* resumo de um dia: { w } janela, { perigo } dia todo perigoso, { nada } sem previsão */
function veredito(id, m, ymd) {
  const u = util(id, m, ymd);
  if (u.length < 2) return { nada: true, p: 0 };
  const w = janela(id, m, ymd);
  if (w) return { w, p: w.p, nome: N.rotulo(w) };
  const c = ctx(id, ymd), dia = u.filter(r => r.t > c.sol.nasce - HORA && r.t < c.sol.poe + HORA), l = (dia.length ? dia : u).filter(r => r.perigo);
  return l.length ? { perigo: l[Math.floor(l.length / 2)].perigo, p: 0, nome: 'Não vás' } : { tarde: true, p: 0, nome: 'Já passou' };
}
const seta = (g, cor = 'currentColor') => g == null ? '' : `<svg class="seta" viewBox="0 0 20 20" aria-hidden="true"><path transform="rotate(${Math.round(g + 180)} 10 10)" d="M10 2l5.5 8.5h-3.5V18h-4v-7.5H4.5z" fill="${cor}"/></svg>`;
const faseSVG = (el, r = 8, cls = 'lua', claro = 'var(--lua)', escuro = 'var(--sombra)', traco = 'var(--tinta)') => {
  const k = Math.cos(el * Math.PI / 180), cresc = el < 180, rx = Math.abs(k) * r;
  const lit = `<path d="M0,${-r}A${r},${r} 0 0 1 0,${r}A${rx},${r} 0 0 ${k > 0 ? 0 : 1} 0,${-r}Z" fill="${claro}" ${cresc ? '' : 'transform="scale(-1,1)"'}/>`;
  return cls ? `<svg class="${cls}" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="${r}" fill="${escuro}" stroke="${traco}" stroke-width="1.5"/>${lit}</svg>` : `<circle r="${r}" fill="${escuro}"/>${lit}`;
};
const celula = (r, x = '') => `<i class="cel ${r.perigo ? 'xx' : r.completo ? '' : 'nd'} ${x}" style="--p:${r.p}"></i>`;
const naJanela = (r, w) => w && r.t + HORA > w.a && r.t < w.b;

/* ---------- Dia ---------- */
function dias() {
  const l = Array.from({ length: 10 }, (_, i) => N.somaDias(hoje(), i)), m = modoDe(P.local);
  if (!l.includes(E.ymd)) E.ymd < l[0] ? l.unshift(E.ymd) : l.push(E.ymd);
  $('fita').innerHTML = l.map(d => {
    const v = veredito(P.local, m, d);
    return `<button data-d="${d}" class="${v.perigo ? 'xx' : ''}" aria-pressed="${d === E.ymd}" aria-label="${esc(cap(SEM[sem(d)]) + ' ' + num(d) + ', ' + (v.nome || 'sem previsão') + (v.w ? ' ' + v.p : ''))}">${d === hoje() ? 'hoje' : SEM[sem(d)].slice(0, 3)}<b>${Math.abs(atraso(d) - 4.5) > 5 ? num(d) + '/' + (mesN(d) + 1) : num(d)}</b><i style="--p:${v.p}"></i></button>`;
  }).join('');
  const s = $('fita').querySelector('[aria-pressed=true]');
  if (s) $('fita').scrollLeft = s.offsetLeft - $('fita').offsetLeft - 80;
}
function proximo(id, m, ymd) { // primeiro dia seguinte que vale a pena neste sítio
  for (let i = 1; i < 10; i++) { const d = N.somaDias(ymd, i), v = veredito(id, m, d); if (v.w && v.p >= 45) return ` A seguir: ${titulo(d).toLowerCase()}, ${quando(v.w, d)} (${v.nome.toLowerCase()}, ${v.p}).`; if (v.nada) break; }
  return '';
}
function achado() {
  const m = modoDe(P.local), v = veredito(P.local, m, E.ymd), h = $('achado'), p = $('achado-p');
  if (v.nada) {
    h.textContent = 'Só maré, sol e lua';
    const semMar = horas(P.local, m, E.ymd).some(r => r.c.vento != null && r.c.onda == null);
    p.textContent = semMar ? 'Há vento, mas falta a previsão do mar, e sem ela não dou nota a um sítio exposto.' : E.emitido ? `Ainda não há previsão de vento e mar para ${num(E.ymd)} de ${MES[mesN(E.ymd)]}. Chega a cerca de nove dias.` : E.falhou ? 'Não consegui chegar à previsão de vento e mar. A maré, o sol e a lua não precisam de rede e estão certos.' : 'A ir buscar a previsão de vento e mar.';
  } else if (v.perigo) { h.textContent = 'Não vás ' + em(E.ymd); p.textContent = v.perigo + '.' + proximo(P.local, m, E.ymd); }
  else if (v.tarde) { h.textContent = 'Por hoje está feito'; p.textContent = 'As horas boas de hoje já passaram.' + proximo(P.local, m, E.ymd); }
  else {
    const z = N.razoes(v.w.topo, m), txt = l => l.map(x => x.txt).join(' e '), hr = quando(v.w, E.ymd);
    if (v.p >= 45) { h.textContent = `${titulo(E.ymd)}, ${hr}`; p.textContent = `${v.nome}, ${v.p} em 100. ${z.bom.length ? cap(txt(z.bom)) + '.' : ''}${z.mau.length ? ' Contra: ' + txt(z.mau) + '.' : ''}`; }
    else { h.textContent = `${titulo(E.ymd)} não compensa`; p.textContent = `O menos mau é ${hr}, com ${v.p} em 100. ${z.mau.length ? cap(txt(z.mau)) + '.' : ''}${proximo(P.local, m, E.ymd)}`; }
  }
}
function avisos() {
  const c = ctx(P.local, E.ymd), l = c.avisos.filter(a => a.fim > Math.max(c.t0, agora()) && a.ini < c.t1 + (E.ymd === hoje() ? 12 * HORA : 0)), tipos = [...new Set(l.map(a => a.tipo))], g = { amarelo: 1, laranja: 2, vermelho: 3 };
  const q = t => hm(t) + (N.dia(t) === E.ymd ? '' : ' de ' + SEM[sem(N.dia(t))]);
  const porConfirmar = !tipos.length && E.avisosEm && atraso(E.ymd) >= 0 && atraso(E.ymd) < 4 && agora() - E.avisosEm > 18 * HORA;
  $('avisos').innerHTML = porConfirmar ? `<div class="aviso" style="display:block;background:var(--campo)">Os avisos do IPMA foram lidos a ${num(N.dia(E.avisosEm))}/${mesN(N.dia(E.avisosEm)) + 1}. <a href="${FONTES.ipma}" target="_blank" rel="noopener">Vê se há novos</a> antes de saíres.</div>` : tipos.map(t => {
    const a = l.filter(x => x.tipo === t).sort((x, y) => g[y.nivel] - g[x.nivel] || x.ini - y.ini), per = x => { const i = q(x.ini), f = q(x.fim); return `das ${N.dia(x.ini) === N.dia(x.fim) ? hm(x.ini) : i} às ${f}`; };
    const velho = E.avisosEm && agora() - E.avisosEm > 12 * HORA;
    return `<div class="aviso"><svg width="26" height="24" viewBox="0 0 26 24" fill="none" stroke="var(--alerta)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 3L2.5 21h21zM13 10v5M13 18.2v.1"/></svg><div><span class="selo ${esc(a[0].nivel)}">${esc(a[0].nivel)}</span> <b>${esc(cap(t.toLowerCase()))}</b> ${per(a[0])}. ${esc(a[0].txt)}${a.length > 1 ? ` Também ${a.slice(1).map(x => `${esc(x.nivel)} ${per(x)}`).join(' e ')}.` : ''} <a href="${FONTES.ipma}" target="_blank" rel="noopener">IPMA</a>${velho ? `, lido a ${num(N.dia(E.avisosEm))}/${mesN(N.dia(E.avisosEm)) + 1} às ${hm(E.avisosEm)}: confirma se mudou` : ''}</div></div>`;
  }).join('');
}

/* O mar: a curva da maré é a superfície, a boia marca a hora escolhida */
const CEU = [[-18, 8, 18, 56], [-10, 20, 32, 92], [-6, 62, 48, 118], [-2, 200, 98, 122], [1, 255, 155, 110], [6, 255, 211, 161], [14, 207, 230, 255], [30, 156, 203, 255], [72, 125, 184, 255]];
function corCeu(a) {
  const i = Math.max(1, CEU.findIndex(c => c[0] >= a)), A = CEU[a > 72 ? 7 : i - 1], B = CEU[a > 72 ? 8 : i], x = N.lim((a - A[0]) / (B[0] - A[0]), 0, 1);
  return `rgb(${[1, 2, 3].map(k => Math.round(A[k] + (B[k] - A[k]) * x)).join()})`;
}
let G = null;
function heroi() {
  const s = $('mar'), W = s.clientWidth || 360, A = s.clientHeight || 270, l = L(P.local), c = ctx(P.local, E.ymd), D = c.t1 - c.t0;
  const x = t => (t - c.t0) / D * W, topo = A * 0.37, base = A - 32, y = h => base - h / 4 * (base - topo), z = N.PORTOS[l.porto].z0;
  const curva = (dy, k, a = 0, b = W) => { let p = ''; for (let X = a; ; X = Math.min(b, X + 5)) { p += (p ? 'L' : 'M') + X.toFixed(1) + ',' + Math.min(y(z + (c.m.h(c.t0 + X / W * D) - z) * k) + dy, A - 12 + (dy ? 0 : 12) - (dy > 50 ? 0 : dy ? 12 : 0)).toFixed(1); if (X >= b) return p; } };
  const fecha = p => p + `L${W},${A}L0,${A}Z`;
  const alts = Array.from({ length: 49 }, (_, i) => N.altSol(c.t0 + D * i / 48, l)), max = Math.max(24, ...alts);
  const ySol = a => topo - 8 - a / max * (topo - 28), v = veredito(P.local, modoDe(P.local), E.ymd);
  let estrelas = '', arco = '';
  for (let i = 0; i < 46; i++) { const X = (i * 0.61803 % 1) * W, Y = 8 + (i * 0.7548 % 1) * (topo - 4); if (N.altSol(c.t0 + X / W * D, l) < -9) estrelas += `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${i % 5 ? 0.8 : 1.4}"/>`; }
  for (let i = 0; i <= 96; i++) { const t = c.t0 + D * i / 96, a = N.altSol(t, l); if (a > 0) arco += (arco ? 'L' : 'M') + x(t).toFixed(1) + ',' + ySol(a).toFixed(1); }
  const rot = c.m.ex.filter(e => e.t >= c.t0 && e.t < c.t1).map(e => {
    const X = N.lim(x(e.t), 28, W - 28), Y = y(e.h), pm = e.tipo === 'PM', claro = pm || N.altSol(e.t, l) < -3;
    return `<g class="rot" data-x="${X.toFixed(0)}" fill="${claro ? '#fff' : '#0a1a3a'}" text-anchor="middle"${pm ? '' : ` paint-order="stroke" stroke="${claro ? '#0a1645' : '#fff'}" stroke-opacity=".5" stroke-width="3" stroke-linejoin="round"`}><text x="${X}" y="${Y + (pm ? 30 : -28)}">${hm(e.t)}</text><text class="p" x="${X}" y="${Y + (pm ? 47 : -12)}">${pt(e.h)} m</text></g>`;
  }).join('');
  s.setAttribute('viewBox', `0 0 ${W} ${A}`);
  s.innerHTML = `<defs><linearGradient id="g-ceu">${alts.map((a, i) => `<stop offset="${(i / 48).toFixed(3)}" stop-color="${corCeu(a)}"/>`).join('')}</linearGradient><linearGradient id="g-luz" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".14"/></linearGradient></defs>
  <rect width="${W}" height="${A}" fill="url(#g-ceu)"/><rect width="${W}" height="${base}" fill="url(#g-luz)"/><rect width="${W}" height="${A}" style="fill:light-dark(#0000,#070e2459)"/>
  <g fill="#fff" opacity=".8">${estrelas}</g>${arco ? `<path d="${arco}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.5"/>` : ''}<g id="astro"></g>
  <path d="${fecha(curva(0, 1))}" fill="var(--mar)"/><g id="boia"></g><path d="${fecha(curva(0, 1))}" fill="var(--mar)" opacity=".5"/>
  <path d="${fecha(curva(34, 0.8))}" style="fill:color-mix(in oklab,var(--mar),var(--fundo))"/><path d="${fecha(curva(70, 0.55))}" fill="var(--fundo)"/>
  <path d="${curva(0, 1)}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="2"/>${v.w ? `<path d="${curva(0, 1, x(v.w.a), x(v.w.b))}" fill="none" stroke="var(--boia)" stroke-width="5" stroke-linecap="round"/>` : ''}
  ${rot}<g id="frente"></g>`;
  G = { W, A, x, y, topo, ySol, c, D };
}
const BOIA = `<path d="M0,-38V-18" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><circle cy="-39" r="3.2" fill="var(--boia)"/><path d="M0,-21C6.5,-17 9,-10 9,-3H-9C-9,-10 -6.5,-17 0,-21Z" fill="var(--boia)"/><path d="M-9,-3H9C9,5 5,12 0,16C-5,12 -9,5 -9,-3Z" fill="#fff"/><path d="M-9,-3H9V0.5H-9Z" fill="#0a1a3a"/><path d="M-5.5,-6C-5,-11 -3,-15 -0.5,-17.5" stroke="#fff" stroke-opacity=".75" stroke-width="2" fill="none" stroke-linecap="round"/>`;
function vivo() {
  if (!G) return;
  const { W, x, y, c, topo, ySol } = G, l = L(P.local), m = modoDe(P.local), t = E.t, r = N.pontuar(l, m, t, c), X = x(t), Y = y(r.h), incl = N.lim(-r.v * 14, -14, 14);
  const lua = N.altLua(t, l), el = N.elongacao(t);
  $('astro').innerHTML = (lua > 0 ? `<g transform="translate(${X.toFixed(1)},${(topo - 8 - lua / 78 * (topo - 28)).toFixed(1)})">${faseSVG(el, 9, '', '#fff', '#ffffff40')}</g>` : '') + (r.alt > -1 ? `<circle cx="${X.toFixed(1)}" cy="${ySol(Math.max(0, r.alt)).toFixed(1)}" r="11" fill="#ffe071" stroke="#fff" stroke-width="2.5"/>` : '');
  $('boia').innerHTML = `<path d="M${X.toFixed(1)},${(Y - 40).toFixed(1)}Q${((X + W) / 2).toFixed(1)},${(Y - 30).toFixed(1)} ${W + 20},-10" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.2"/><g transform="translate(${X.toFixed(1)},${(Y - 1).toFixed(1)}) rotate(${incl.toFixed(1)}) scale(1.15)"><g class="boiar">${BOIA}</g></g>`;
  document.querySelectorAll('#mar .rot').forEach(g => { g.style.opacity = Math.abs(g.dataset.x - X) < 36 ? 0.22 : 1; });
  const ag = agora(), ehoje = ag >= c.t0 && ag < c.t1;
  $('frente').innerHTML = ehoje && Math.abs(ag - t) > 900 ? `<circle cx="${x(ag).toFixed(1)}" cy="${y(c.m.h(ag)).toFixed(1)}" r="5" fill="var(--mar)" stroke="#fff" stroke-width="2.5"/>` : '';
  const s = $('mar'), d = N.local(t);
  s.setAttribute('aria-valuenow', d.getUTCHours() * 60 + d.getUTCMinutes());
  s.setAttribute('aria-valuetext', `${hm(t)}, maré ${pt(r.h)} metros ${r.sobe ? 'a encher' : 'a vazar'}, ${r.completo ? N.rotulo(r) + ' ' + r.p : 'sem previsão'}`);
  $('r-hora').textContent = hm(t);
  $('r-nota').textContent = r.perigo ? 'Não vás' : r.completo ? `${N.rotulo(r)}, ${r.p}` : '';
  $('b-agora').hidden = !ehoje || Math.abs(ag - t) < 900;
  const k = r.c, ceu = k.nuv == null ? '' : k.chuva > 0.2 ? `chuva, ${pt(k.chuva)} mm/h` : k.nuv > 75 ? 'encoberto' : k.nuv > 35 ? 'algumas nuvens' : 'céu limpo';
  const q = (n, v, u, s) => `<div><dt>${n}</dt><dd class="v">${v == null ? '–' : v}${v == null ? '' : u}</dd><dd class="s">${v == null ? 'sem dados' : s}</dd></div>`;
  $('leit').innerHTML = q('Vento', k.vento == null ? null : Math.round(k.vento), `<small>km/h</small>${seta(k.dir)}`, `${rumo(k.dir)}${k.raj != null ? ', rajadas de ' + Math.round(k.raj) : ''}`)
    + q('Mar ao largo', k.onda == null ? null : pt(k.onda), `<small>m</small>${seta(k.ondaDir)}`, `${Math.round(k.per)} s, de ${rumo(k.ondaDir)}`)
    + q('Maré', pt(r.h), '<small>m</small>', `${r.sobe ? 'a encher' : 'a vazar'}, ${pt(Math.abs(r.v))} m/h`)
    + q('Tempo', k.temp == null ? null : Math.round(k.temp), '<small>°C</small>', ceu)
    + q('Água', k.agua == null ? null : pt(k.agua), '<small>°C</small>', 'à superfície')
    + q('Pressão', k.pres == null ? null : Math.round(k.pres), '<small>hPa</small>', k.tend == null ? '' : k.tend < -1 ? 'a descer' : k.tend < 1.5 ? 'estável' : 'a subir');
  const zz = N.razoes(r, m);
  $('razoes').innerHTML = r.perigo ? `<div><b>Perigo</b><span>${esc(r.perigo)}.</span></div>` : !r.completo ? '<p>Para esta hora só há maré, sol e lua.</p>' : (zz.bom.length ? `<div><b>A favor</b><span>${esc(zz.bom.map(x => x.txt).join('; '))}</span></div>` : '') + (zz.mau.length ? `<div><b>Contra</b><span>${esc(zz.mau.map(x => x.txt).join('; '))}</span></div>` : '');
  const i = Math.floor((t - c.t0) / HORA);
  document.querySelectorAll('#tira .cel').forEach((e, j) => e.classList.toggle('sel', i === j));
  document.querySelectorAll('#hh [data-h]').forEach(e => e.classList.toggle('sel', +e.dataset.h === i));
}
function tira() {
  const m = modoDe(P.local), h = horas(P.local, m, E.ymd), w = veredito(P.local, m, E.ymd).w;
  $('tira').style.gridTemplateColumns = `repeat(${h.length},1fr)`;
  $('tira').innerHTML = h.map(r => celula(r, naJanela(r, w) ? 'mj' : '')).join('');
}
const segs = (id, alvo) => { alvo.innerHTML = Object.entries(N.MODOS).map(([k, m]) => `<button role="radio" data-m="${k}" aria-checked="${k === modoDe(id)}">${m.nome}</button>`).join(''); };
function ondeIr() {
  $('ir-h').textContent = 'Onde ir ' + em(E.ymd);
  const l = P.fav.map(id => ({ id, m: modoDe(id), v: veredito(id, modoDe(id), E.ymd) })).sort((a, b) => b.v.p - a.v.p);
  $('ir').innerHTML = l.map(({ id, m, v }) => {
    const o = L(id), z = v.w && N.razoes(v.w.topo, m), txt = v.nada ? 'Sem previsão de vento e mar' : v.perigo ? v.perigo : v.tarde ? 'As horas boas já passaram' : (v.p < 45 ? z.mau : z.bom.concat(z.mau).slice(0, 2)).map(x => x.txt).join('; ');
    return `<li><button data-ir="${esc(id)}"><h3>${esc(o.nome)} <small>${N.MODOS[m].nome.toLowerCase()}</small></h3><span class="num q" style="font-size:24px">${v.w ? `${v.nome}, ${v.p}` : v.nome || '–'}</span><span class="d">${v.w ? `${cap(quando(v.w, E.ymd))}. ` : ''}${esc(cap(txt || ''))}${o.regra && o.regra.nivel === 'proibido' ? ' <span class="tag">Tem zonas interditas.</span>' : ''}</span><span></span><span class="mini">${horas(id, m, E.ymd).map(r => celula(r, naJanela(r, v.w) ? 'mj' : '')).join('')}</span></button></li>`;
  }).join('') || '<li class="suave" style="padding:12px 0">Marca sítios com a estrela, em cima no nome do local, para os comparares aqui.</li>';
}
function astros() {
  const c = ctx(P.local, E.ymd), l = [], f = c.fase, i = c.lua, par = x => `${hm(Math.max(x.a, c.t0))} às ${hm(Math.min(x.b, c.t1 - 60))}`;
  for (const e of c.m.ex.filter(e => e.t >= c.t0 && e.t < c.t1)) l.push(`<tr><th>${e.tipo === 'PM' ? 'Preia-mar' : 'Baixa-mar'}</th><td class="num">${hm(e.t)}</td><td>${pt(e.h)} m${e.tipo === 'PM' ? `, coef. ${N.coeficiente(e.t)}` : ''}</td></tr>`);
  l.push(`<tr><th>Sol</th><td class="num">${hm(c.sol.nasce)}</td><td>põe-se às ${hm(c.sol.poe)}</td></tr>`);
  l.push(`<tr><th>${faseSVG(f.elong)} ${f.nome}</th><td class="num">${Math.round(f.ilum * 100)}%</td><td>${[i.nasce && 'nasce ' + hm(i.nasce), i.poe && 'põe-se ' + hm(i.poe)].filter(Boolean).join('<br>')}</td></tr>`);
  l.push(`<tr><th>Solunar maior</th><td colspan="2" style="text-align:right">${i.maiores.map(par).join('<br>') || '–'}</td></tr><tr><th>Solunar menor</th><td colspan="2" style="text-align:right">${i.menores.map(par).join('<br>') || '–'}</td></tr>`);
  $('astros').innerHTML = `<tbody>${l.join('')}</tbody>`;
}
function tabelaHoras() {
  const m = modoDe(P.local), h = horas(P.local, m, E.ymd), c = ctx(P.local, E.ymd), mx = P.lv[m], v = f => h.some(r => f(r) != null);
  const ln = (n, u, f, k) => `<tr><th class="name" scope="row">${n}<small>${u}</small></th>${h.map((r, i) => { const x = f(r); return `<td data-h="${i}" class="${k && k(r) ? 'ac' : ''}">${x == null ? '–' : x}</td>`; }).join('')}</tr>`;
  $('hh').innerHTML = `<thead><tr><th class="name">Hora</th>${h.map((r, i) => `<th data-h="${i}" scope="col" class="${r.alt < -6 ? 'noite' : ''}"><button data-hora="${i}">${N.local(r.t).getUTCHours()}h</button></th>`).join('')}</tr></thead><tbody>`
    + `<tr class="pt"><th class="name" scope="row">Nota<small>0 a 100</small></th>${h.map((r, i) => `<td data-h="${i}"><span class="${r.perigo ? 'cel xx' : ''}" style="${r.perigo || !r.completo ? '' : `background:color-mix(in oklab,#fff ${r.p}%,var(--mudo));color:${r.p >= 30 ? '#04154a' : '#fff'}`}">${r.perigo ? '' : r.completo ? r.p : '–'}</span></td>`).join('')}</tr>`
    + ln('Vento', 'km/h', r => r.c.vento == null ? null : seta(r.c.dir) + Math.round(r.c.vento), r => r.c.vento > mx) + (v(r => r.c.raj) ? ln('Rajadas', 'km/h', r => r.c.raj == null ? null : Math.round(r.c.raj), r => r.c.raj > mx * 1.4) : '')
    + ln('Mar ao largo', 'm', r => r.c.onda == null ? null : seta(r.c.ondaDir) + pt(r.c.onda), r => r.c.onda != null && N.alturaEq(r.c.onda, r.c.per) >= P.lm) + ln('Período', 's', r => r.c.per == null ? null : Math.round(r.c.per))
    + ln('Maré', 'm', r => pt(r.h)) + ln('Chuva', 'mm/h', r => r.c.chuva == null ? null : r.c.chuva ? pt(r.c.chuva) : '0', r => r.c.chuva > 2) + ln('Temperatura', '°C', r => r.c.temp == null ? null : Math.round(r.c.temp)) + ln('Pressão', 'hPa', r => r.c.pres == null ? null : Math.round(r.c.pres)) + '</tbody>';
  const d = E.dados[L(P.local).dados], fino = d && d.fino && c.t1 > d.fino;
  $('hh-n').innerHTML = `As setas mostram para onde vão o vento e as ondas. A <b style="color:var(--alerta)">vermelho</b>, acima dos teus limites.${fino ? ' Neste dia a previsão de tempo vem de 6 em 6 horas: as horas do meio são uma média entre elas.' : ''}`;
  verHora();
}
function verHora() { const i = Math.floor((E.t - ctx(P.local, E.ymd).t0) / HORA), c = $('hh').querySelector(`th[data-h="${i}"]`); if (c) $('hh-s').scrollLeft = c.offsetLeft - 160; }
function regra() {
  const r = L(P.local).regra || { nivel: '', txt: 'Regra geral: nada de pesca a menos de 100 m de docas, portos de abrigo, estaleiros e esgotos assinalados. Cada capitania pode proibir mais zonas por edital: confirma antes de ir.', url: 'faq' };
  $('regra').innerHTML = `<div class="regra ${r.nivel}"><h3>${r.nivel === 'proibido' ? 'Atenção: há zonas interditas' : 'Onde se pode pescar aqui'}</h3><p>${esc(r.txt)}</p><p><a href="${FONTES[r.url]}" target="_blank" rel="noopener">${r.url === 'viana' ? 'Edital 321/2023, mapa na página 76' : 'Perguntas frequentes da DGRM'}</a>${L(P.local).exp ? `<br><a href="${FONTES.barras}" target="_blank" rel="noopener">Estado das barras, Autoridade Marítima</a>` : ''}</p></div>`;
}
function limites() {
  const m = modoDe(P.local), p = (k, n, v) => `<div class="passo"><span>${n}</span><button data-l="${k}" data-s="-1" aria-label="Baixar: ${n}">−</button><output>${v}</output><button data-l="${k}" data-s="1" aria-label="Subir: ${n}">+</button></div>`;
  $('limites').innerHTML = p('v', `Vento máximo, ${N.MODOS[m].nome.toLowerCase()}`, P.lv[m] + ' km/h') + p('m', 'Mar máximo ao largo', pt(P.lm) + ' m') + `<label class="liga"><input type="checkbox" id="c-noite" ${P.noite ? 'checked' : ''}>Contar também com a noite</label>`;
}
function pe() {
  const d = E.dados[L(P.local).dados] || {};
  $('pe').innerHTML = `<p>${E.emitido ? `Previsão de ${num(N.dia(E.emitido))} de ${MES[mesN(N.dia(E.emitido))]} às ${hm(E.emitido)}. ` : ''}Tempo: ${d.tempo === 'MET Norway' ? '<a href="https://api.met.no/">MET Norway</a>' : '<a href="https://open-meteo.com/">Open-Meteo</a>'}. Mar: <a href="https://open-meteo.com/en/docs/marine-weather-api">Open-Meteo Marine</a> (ambos CC BY 4.0). Avisos: <a href="${FONTES.ipma}">IPMA</a>.</p>
  <p>Marés calculadas nesta página a partir das previsões do <a href="${FONTES.ih}">Instituto Hidrográfico</a> para ${esc(N.PORTOS[L(P.local).porto].nome)}: em 2026 a hora difere em média 1 minuto e a altura 3 cm. Vento e pressão mudam a maré real. Não serve para navegar.</p>`;
}
function fresco() {
  const i = E.emitido ? (agora() - E.emitido) / HORA : null, velha = i != null && i >= 20 && `previsão com ${i < 36 ? '1 dia' : Math.round(i / 24) + ' dias'}`;
  $('fresco').innerHTML = aCarregar.size ? 'a atualizar…' : i == null ? (E.falhou ? '<b class="tag">sem previsão</b><br>tentar outra vez' : '')
    : E.falhou ? `<b class="tag">sem ligação</b><br>${velha || 'previsão das ' + hm(E.emitido)}` : velha ? `<b class="tag">${velha}</b>` : i < 0.1 ? 'atualizado<br>agora' : `atualizado<br>às ${hm(E.emitido)}`;
}
function vDia() {
  const c = ctx(P.local, E.ymd);
  if (E.t == null || E.t < c.t0 || E.t >= c.t1) { const v = veredito(P.local, modoDe(P.local), E.ymd); E.t = E.ymd === hoje() ? Math.round(agora() / 300) * 300 : v.w ? v.w.topo.t : c.t0 + 12 * HORA; }
  dias(); achado(); avisos(); heroi(); tira(); segs(P.local, $('modos')); ondeIr(); astros(); tabelaHoras(); regra(); limites(); pe(); vivo();
}

/* ---------- 10 dias ---------- */
function vDias() {
  const ds = Array.from({ length: 10 }, (_, i) => N.somaDias(hoje(), i)), m = modoDe(P.local);
  const peso = o => o.v.p - 4 * Math.max(0, atraso(o.d) - 3); // a previsão perde certeza com os dias
  const l = ds.map(d => P.fav.map(id => ({ id, d, m: modoDe(id), v: veredito(id, modoDe(id), d) })).sort((a, b) => b.v.p - a.v.p)[0]).filter(Boolean);
  const t = l.filter(o => o.v.w && o.v.p >= 45).sort((a, b) => peso(b) - peso(a))[0];
  $('mlh-h').textContent = t ? `${titulo(t.d)}, ${quando(t.v.w, t.d)}` : E.emitido ? 'Semana fraca' : 'Sem previsão';
  $('mlh-p').textContent = t ? `A melhor saída dos próximos dias: ${L(t.id).nome}, ${N.MODOS[t.m].nome.toLowerCase()}. ${t.v.nome}, ${t.v.p} em 100.${atraso(t.d) > 5 ? ` Faltam ${atraso(t.d)} dias, por isso ainda pode mudar muito.` : ''}` : !P.fav.length ? 'Marca sítios com a estrela, em cima no nome do local.' : E.emitido ? 'Nenhum dos teus sítios passa dos 45 pontos nos próximos dias.' : E.falhou ? 'Não consegui chegar à previsão. Sem rede só há maré, sol e lua.' : 'A ir buscar a previsão.';
  $('mlh').innerHTML = l.map(o => {
    const w = o.v.w, bom = w && o.v.p >= 45, dt = `<span class="dt">${o.d === hoje() ? 'hoje' : SEM[sem(o.d)]}<b>${num(o.d)} ${MES[mesN(o.d)].slice(0, 3)}</b></span>`;
    return `<li class="${o === t ? 'top' : ''} ${bom ? '' : 'nao'}"><button data-vai="${esc(o.id)}" data-d="${o.d}">${dt}<span><span class="hs">${bom ? `${hm(w.a)} às ${hm(w.b)}` : o.v.nada ? 'Sem previsão' : 'Não compensa'}</span><br><span class="on">${o.v.nada ? 'só maré, sol e lua' : esc(L(o.id).nome) + ', ' + N.MODOS[o.m].nome.toLowerCase()}${bom && atraso(o.d) > 5 ? '. Ainda incerto' : ''}${bom && (L(o.id).regra || {}).nivel === 'proibido' ? '. <span class="tag">Tem zonas interditas</span>' : ''}</span></span><span class="pp">${o.v.nada ? '' : `<b class="num">${o.v.p}</b>${o.v.nome}`}</span></button></li>`;
  }).join('');
  $('mapa-h').textContent = `${L(P.local).nome}, hora a hora`;
  segs(P.local, $('modos2'));
  $('mapa').innerHTML = `<div class="ln" aria-hidden="true"><span></span><div class="eixo" style="padding:0"><span>0h</span><span>3h</span><span>6h</span><span>9h</span><span>12h</span><span>15h</span><span>18h</span><span>21h</span></div></div>` + ds.map(d => {
    const h = horas(P.local, m, d), w = veredito(P.local, m, d).w;
    return `<div class="ln" data-d="${d}"><button data-vai="${esc(P.local)}" data-d="${d}" aria-label="${esc(cap(SEM[sem(d)]) + ', ' + num(d) + (w ? ': das ' + hm(w.a) + ' às ' + hm(w.b) + ', ' + w.p : ''))}">${SEM[sem(d)].slice(0, 3)} <b>${num(d)}</b></button><div class="cs" style="grid-template-columns:repeat(${h.length},1fr)">${h.map(r => celula(r, naJanela(r, w) ? 'mj' : '')).join('')}</div></div>`;
  }).join('');
  const mx = P.lv[m];
  $('res').innerHTML = '<thead><tr><th>Dia</th><th>Vento</th><th>Mar ao largo</th><th>Chuva</th><th>Coef.</th></tr></thead><tbody>' + ds.map(d => {
    const c = ctx(P.local, d), h = horas(P.local, m, d).filter(r => r.t >= c.sol.nasce - HORA && r.t <= c.sol.poe), mais = f => h.filter(r => f(r) != null).reduce((a, r) => !a || f(r) > f(a) ? r : a, null);
    const v = mais(r => r.c.vento), o = mais(r => r.c.onda), ch = h.reduce((s, r) => s + (r.c.chuva || 0), 0), pm = c.m.ex.filter(e => e.tipo === 'PM' && e.t >= c.t0 && e.t < c.t1);
    return `<tr><th scope="row">${SEM[sem(d)].slice(0, 3)} <b>${num(d)}</b></th><td class="${v && v.c.vento > mx ? 'ac' : ''}">${v ? Math.round(v.c.vento) + ' km/h' : '–'}<small>${v ? rumo(v.c.dir) : ''}</small></td><td class="${o && N.alturaEq(o.c.onda, o.c.per) >= P.lm ? 'ac' : ''}">${o ? pt(o.c.onda) + ' m' : '–'}<small>${o ? Math.round(o.c.per) + ' s, ' + rumo(o.c.ondaDir) : ''}</small></td><td>${v ? (ch < 0.2 ? 'seco' : pt(ch, ch < 10 ? 1 : 0) + ' mm') : '–'}</td><td>${pm.length ? Math.round(pm.reduce((s, e) => s + N.coeficiente(e.t), 0) / pm.length) : ''} ${c.fase.principal ? faseSVG(c.fase.elong) : ''}</td></tr>`;
  }).join('') + '</tbody>';
}

/* ---------- Marés do mês ---------- */
function vMares() {
  const [a, m] = E.mes.split('-').map(Number), n = new Date(Date.UTC(a, m, 0)).getUTCDate(), l = L(P.local), ds = Array.from({ length: n }, (_, i) => `${E.mes}-${String(i + 1).padStart(2, '0')}`);
  const t0 = N.meiaNoite(ds[0]), t1 = N.meiaNoite(N.somaDias(ds[n - 1], 1)), ex = usa('m' + l.id + E.mes, () => N.mare(l, t0, t1).ex.filter(e => e.t >= t0 && e.t < t1));
  $('mes-h').textContent = `${cap(MES[m - 1])} ${a}`;
  let mai = null;
  const cel = l => l.map(e => `<b>${hm(e.t)}</b> <span>${pt(e.h)}</span>`).join('<br>');
  $('tm').innerHTML = '<thead><tr><th>Dia</th><th>Preia-mar</th><th>Baixa-mar</th><th>Coef.</th></tr></thead><tbody>' + ds.map(d => {
    const i = N.meiaNoite(d), j = N.meiaNoite(N.somaDias(d, 1)), x = ex.filter(e => e.t >= i && e.t < j), pm = x.filter(e => e.tipo === 'PM'), c = pm.length ? Math.round(pm.reduce((s, e) => s + N.coeficiente(e.t), 0) / pm.length) : 0, f = N.fase(i, j);
    if (!mai || c > mai.c) mai = { c, d };
    return `<tr data-d="${d}" class="${d === hoje() ? 'hj' : ''}"><td class="dd"><button aria-label="${esc(cap(SEM[sem(d)]) + ', ' + num(d))}">${SEM[sem(d)].slice(0, 3)}<b>${num(d)} ${f.principal ? faseSVG(f.elong) : ''}</b></button></td><td>${cel(pm)}</td><td>${cel(x.filter(e => e.tipo === 'BM'))}</td><td class="co">${c}<i style="--p:${Math.round((c - 20) / 1)}"></i></td></tr>`;
  }).join('') + '</tbody>';
  $('mes-p').textContent = `${l.nome}. As marés mais vivas são por volta do dia ${num(mai.d)}, com coeficiente ${mai.c}.`;
  $('tm-n').innerHTML = `Horas de Portugal continental, alturas em metros acima do zero hidrográfico. Porto de referência: ${esc(N.PORTOS[l.porto].nome)}${l.conc ? ', com as correções do Instituto Hidrográfico para este sítio' : ''}. O coeficiente vai de 20 (mortas) a 120 (vivas) e é aproximado. Toca num dia para o abrires.`;
}

/* ---------- Peixes ---------- */
const FIL = { todos: 'Todos', epoca: 'Da época', boia: 'Boia', spinning: 'Spinning', fundo: 'Fundo', toneira: 'Toneira' };
const emDefeso = (p, d = hoje()) => { if (!p.defeso) return false; const k = (mesN(d) + 1) * 100 + num(d), { de, a } = p.defeso; return k >= de[0] * 100 + de[1] && k <= a[0] * 100 + a[1]; };
function vPeixes() {
  const m = mesN(hoje()) + 1, l = PEIXES.filter(p => P.fil === 'todos' || (P.fil === 'epoca' ? p.meses.includes(m) : p.tec.includes(P.fil)));
  $('px-h').textContent = P.fil === 'epoca' ? `${l.length} peixes em ${MES[m - 1]}` : 'Peixes e tamanhos';
  $('fil').innerHTML = Object.entries(FIL).map(([k, n]) => `<button data-f="${k}" aria-pressed="${k === P.fil}">${n}</button>`).join('');
  $('px').innerHTML = l.map(p => `<li><div class="mn">${p.min}<small> ${p.uni || 'cm'}</small><em>${p.nota || 'mínimo'}</em></div><div><h3>${p.nome} <small>${p.cient}</small></h3><p>${p.como}</p>${p.registo ? '<p class="tag">Registo obrigatório na aplicação RecFishing.</p>' : ''}${p.defeso ? `<p class="${emDefeso(p) ? 'tag' : 'suave'}">${p.defeso.txt}.</p>` : ''}<div class="ms" role="img" aria-label="Meses fortes: ${p.meses.map(x => MES[x - 1]).join(', ')}">${MES.map((n, i) => `<i class="${p.meses.includes(i + 1) ? 'f' : ''} ${i + 1 === m ? 'h' : ''}">${n[0].toUpperCase()}</i>`).join('')}</div></div></li>`).join('');
  $('rg').innerHTML = REGRAS.map(r => `<div><h3>${r.t}</h3><p>${r.d} <a href="${FONTES[r.f]}" target="_blank" rel="noopener">Fonte</a>${r.f2 ? ` e <a href="${FONTES[r.f2]}" target="_blank" rel="noopener">regulamento do Lima</a>` : ''}</p></div>`).join('') + `<div><h3>Nunca podes levar</h3><p>${PROIBIDAS} <a href="${FONTES.faq}" target="_blank" rel="noopener">Fonte</a></p></div><div><h3>Robalo sem defeso</h3><p>Circula que está fechado de 16 de janeiro a 15 de fevereiro. Isso vinha num projeto de portaria: a tabela de defesos da DGRM de 14/12/2026 não o inclui. <a href="${FONTES.defesos}" target="_blank" rel="noopener">Fonte</a></p></div>`;
}

/* ---------- Diário: fica guardado neste aparelho; o CSV serve de cópia de segurança ---------- */
const D = { itens: [] };
try { D.itens = JSON.parse(localStorage.getItem('fisgr-diario') || '[]'); } catch {}
const gravaDiario = () => { try { localStorage.setItem('fisgr-diario', JSON.stringify(D.itens)); navigator.storage?.persist?.(); return true; } catch { return false; } };
function condicoesEm(id, modo, t) {
  const c = ctx(id, N.dia(t)), r = N.pontuar(L(id), modo, t, c), k = r.c, ex = c.m.ex, i = Math.max(1, ex.findIndex(e => e.t > t)), perto = [ex[i - 1], ex[i]].find(e => Math.abs(e.t - t) < 3000);
  const o = { mare: +r.h.toFixed(2), estado: perto ? (perto.tipo === 'PM' ? 'Preia-mar' : 'Baixa-mar') : r.sobe ? 'A encher' : 'A vazar', coef: N.coeficiente(t), lua: Math.round(c.fase.ilum * 100), sol: +r.alt.toFixed(1) };
  if (r.completo) Object.assign(o, { vento: Math.round(k.vento), ventoDir: rumo(k.dir), nota: r.p });
  if (k.onda != null) Object.assign(o, { onda: red(k.onda, 1), per: Math.round(k.per), agua: red(k.agua, 1) });
  if (k.pres != null) o.pres = Math.round(k.pres);
  return o;
}
const peixe = id => PEIXES.find(p => p.id === id), nomePeixe = i => i.peixe === 'nada' ? 'Sem peixe' : i.peixe === 'outro' ? 'Outro peixe' : (peixe(i.peixe) || { nome: i.peixe }).nome;
const paraCampo = t => { const d = N.local(t).toISOString(); return d.slice(0, 16); };
const numero = s => { const x = parseFloat(String(s).replace(',', '.')); return isFinite(x) ? x : null; };
function dica() {
  const p = peixe($('f-peixe').value), cm = numero($('f-cm').value), d = $('f-dica'), l = [];
  let mau = false;
  if (p && cm != null && p.uni !== 'g' && cm < p.min) { mau = true; l.push(`${pt(cm, cm % 1 ? 1 : 0)} cm está abaixo do mínimo de ${p.min} cm: tem de voltar à água.`); }
  if (p && emDefeso(p, $('f-t').value ? $('f-t').value.slice(0, 10) : hoje())) { mau = true; l.push(p.defeso.txt + '.'); }
  if (p && p.registo) l.push('Robalo: regista também na aplicação RecFishing.');
  d.hidden = !l.length; d.textContent = l.join(' '); d.className = 'dica' + (mau ? ' mau' : '');
}
function prepForm() {
  if ($('f-peixe').options.length) return;
  $('f-peixe').innerHTML = PEIXES.map(p => `<option value="${p.id}">${p.nome}</option>`).join('') + '<option value="outro">Outro peixe</option><option value="nada">Sem peixe (grade)</option>';
  $('f-modo').innerHTML = Object.entries(N.MODOS).map(([k, m]) => `<option value="${k}">${m.nome}</option>`).join('');
  $('f-local').innerHTML = LOCAIS.concat(P.extra).map(l => `<option value="${esc(l.id)}">${esc(l.nome)}</option>`).join('');
}
function vDiario() {
  prepForm();
  if (!E.edita && !E.tocado) { $('f-local').value = P.local; $('f-modo').value = modoDe(P.local); }
  listaDiario(); dica();
}
function listaDiario() {
  const l = [...D.itens].sort((a, b) => b.t - a.t), pe = l.filter(i => i.peixe !== 'nada'), n = pe.reduce((s, i) => s + (i.n || 1), 0), dd = new Set(l.map(i => N.dia(i.t))).size;
  $('di-h').textContent = l.length ? `${n} ${n === 1 ? 'peixe' : 'peixes'} em ${dd} ${dd === 1 ? 'dia' : 'dias'}` : 'Diário de pesca';
  $('di-p').textContent = l.length ? 'Cada registo guarda sozinho a maré, o vento, o mar e a lua dessa hora.' : 'Regista cada peixe, e também os dias sem peixe. A maré, o vento, o mar e a lua dessa hora ficam guardados sozinhos.';
  $('iscos').innerHTML = [...new Set(l.map(i => i.isco).filter(Boolean))].slice(0, 20).map(i => `<option value="${esc(i)}">`).join('');
  $('b-csv').hidden = !l.length;
  const est = ['A encher', 'Preia-mar', 'A vazar', 'Baixa-mar'], ct = est.map(e => pe.filter(i => i.c && i.c.estado === e).reduce((s, i) => s + (i.n || 1), 0)), mx = Math.max(...ct);
  $('di-g').innerHTML = n >= 5 ? `<h2>Em que maré apanhas mais</h2><div class="bars">${est.map((e, i) => `<div><span>${e}</span><i style="--w:${ct[i] / mx * 82}">${ct[i]}</i></div>`).join('')}</div>` : '';
  $('di').innerHTML = l.map(i => {
    const c = i.c || {}, p = peixe(i.peixe), d = N.dia(i.t), cond = [c.estado && `${c.estado.toLowerCase()}, ${pt(c.mare)} m`, c.coef && `coef. ${c.coef}`, c.vento != null && `vento ${c.vento} km/h ${c.ventoDir}`, c.onda != null && `mar ${pt(c.onda)} m, ${c.per} s`, c.agua != null && `água ${pt(c.agua)} °C`].filter(Boolean).join(' · ');
    return `<li><h3>${esc((i.n > 1 ? i.n + ' × ' : '') + nomePeixe(i))}${i.cm ? ` <small style="font:600 17px 'Sofia Sans',sans-serif">${pt(i.cm, i.cm % 1 ? 1 : 0)} cm</small>` : ''}</h3><div class="ac"><button data-ed="${esc(i.id)}">Editar</button><button data-ap="${esc(i.id)}">Apagar</button></div><p style="grid-column:1/-1;color:var(--tinta)">${SEM[sem(d)]}, ${num(d)} ${MES[mesN(d)].slice(0, 3)}, ${hm(i.t)}. ${esc((LOCAIS.concat(P.extra).find(x => x.id === i.local) || { nome: 'Local apagado' }).nome)}, ${esc((N.MODOS[i.modo] || { nome: '' }).nome.toLowerCase())}${i.isco ? '. ' + esc(i.isco) : ''}${i.notas ? '. ' + esc(i.notas) : ''}</p><p style="grid-column:1/-1">${esc(cond)}${p && i.cm && p.uni !== 'g' && i.cm < p.min ? ' · <span class="tag">abaixo do mínimo</span>' : ''}</p></li>`;
  }).join('');
}
function guardaItem(i) {
  D.itens = D.itens.filter(x => x.id !== i.id).concat(i);
  return gravaDiario() ? 'Guardado neste aparelho.' : 'Este navegador não deixa guardar.';
}
function limpaForm() { E.edita = null; E.tocado = false; for (const k of ['f-cm', 'f-n', 'f-t', 'f-notas']) $(k).value = ''; $('f-ok').textContent = 'Guardar'; $('f-x').hidden = true; dica(); }
$('fm').addEventListener('submit', e => {
  e.preventDefault();
  const antes = D.itens.find(i => i.id === E.edita), tx = $('f-t').value, t = tx ? N.meiaNoite(tx.slice(0, 10)) + tx.slice(11, 13) * 3600 + tx.slice(14, 16) * 60 : Math.floor(agora() / 60) * 60;
  const i = { id: E.edita || Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t, local: $('f-local').value, modo: $('f-modo').value, peixe: $('f-peixe').value, n: $('f-peixe').value === 'nada' ? 1 : Math.max(1, Math.round(numero($('f-n').value) || 1)), cm: $('f-peixe').value === 'nada' ? null : numero($('f-cm').value), isco: $('f-isco').value.trim().slice(0, 120), notas: $('f-notas').value.trim().slice(0, 400) };
  const c = condicoesEm(i.local, i.modo, t);
  i.c = antes && antes.t === t && antes.local === i.local && c.vento == null ? antes.c : c;
  limpaForm();
  const m = guardaItem(i); listaDiario(); $('f-msg').textContent = m; setTimeout(() => { if ($('f-msg').textContent === m) $('f-msg').textContent = ''; }, 4000);
});
$('fm').addEventListener('input', e => { E.tocado = true; if (e.target.id === 'f-local') $('f-modo').value = modoDe(e.target.value); dica(); });
$('f-x').onclick = limpaForm;
$('di').addEventListener('click', e => {
  const ed = e.target.closest('[data-ed]'), ap = e.target.closest('[data-ap]');
  if (ed) {
    const i = D.itens.find(x => x.id === ed.dataset.ed); if (!i) return;
    E.edita = i.id; $('f-peixe').value = i.peixe; $('f-cm').value = i.cm ?? ''; $('f-n').value = i.n > 1 ? i.n : ''; $('f-modo').value = i.modo; $('f-local').value = i.local; $('f-t').value = paraCampo(i.t); $('f-isco').value = i.isco || ''; $('f-notas').value = i.notas || '';
    $('f-ok').textContent = 'Guardar alterações'; $('f-x').hidden = false; dica(); $('fm').scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  if (ap) {
    if (!ap.dataset.sim) { ap.dataset.sim = 1; ap.textContent = 'Apagar mesmo?'; setTimeout(() => { if (ap.isConnected) { delete ap.dataset.sim; ap.textContent = 'Apagar'; } }, 3500); return; }
    const id = ap.dataset.ap; D.itens = D.itens.filter(i => i.id !== id); gravaDiario(); if (E.edita === id) limpaForm(); listaDiario();
  }
});
const CAB = ['data', 'hora', 'local', 'tecnica', 'peixe', 'quantidade', 'cm', 'isco', 'notas'], COND = ['mare', 'estado', 'coef', 'lua', 'sol', 'vento', 'ventoDir', 'onda', 'per', 'agua', 'pres', 'nota'];
$('b-csv').onclick = () => {
  const q = v => v == null ? '' : typeof v === 'number' ? String(v).replace('.', ',') : /[";\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; // ponto e vírgula e vírgula decimal, como o Excel português
  const txt = [CAB.concat(COND).join(';')].concat([...D.itens].sort((a, b) => a.t - b.t).map(i => [N.dia(i.t), hm(i.t), i.local, i.modo, i.peixe, i.peixe === 'nada' ? 0 : i.n, i.cm, i.isco, i.notas].concat(COND.map(x => (i.c || {})[x])).map(q).join(';'))).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + txt], { type: 'text/csv' })); a.download = `fisgr-diario-${hoje()}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
function lerCSV(txt) { // aceita ; ou , como separador, e separadores, aspas e mudanças de linha dentro de aspas
  const sep = txt.split('\n')[0].includes(';') ? ';' : ',', ls = [[]]; let c = '', dentro = false;
  for (let i = 0; i < txt.length; i++) {
    const x = txt[i];
    if (dentro) { if (x === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else dentro = false; } else c += x; }
    else if (x === '"') dentro = true;
    else if (x === sep) { ls[ls.length - 1].push(c); c = ''; }
    else if (x === '\n') { ls[ls.length - 1].push(c); c = ''; ls.push([]); }
    else if (x !== '\r' && x !== '\ufeff') c += x;
  }
  ls[ls.length - 1].push(c);
  return ls.filter(l => l.length > 1);
}
$('f-csv').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const b = await f.arrayBuffer(); let txt;
  try { txt = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { txt = new TextDecoder('windows-1252').decode(b); } // o Excel às vezes não grava em UTF-8
  const [cab, ...ls] = lerCSV(txt), chave = i => [i.t, i.local, i.peixe, i.cm, i.n].join('|'), la = new Set(D.itens.map(chave));
  if (!cab || CAB.some(k => !cab.includes(k))) { $('csv-m').textContent = 'Este ficheiro não é um diário do FISGR.'; return; }
  let n = 0;
  for (const l of ls) {
    const v = Object.fromEntries(cab.map((k, i) => [k, l[i]])), [h, m] = (v.hora || '').split(':').map(Number);
    const x = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(v.data), d = x ? `${x[3]}-${x[2].padStart(2, 0)}-${x[1].padStart(2, 0)}` : v.data; // 04/07/2026, se passou pelo Excel
    if (!/^\d{4}-\d\d-\d\d$/.test(d) || !isFinite(h) || !isFinite(m)) continue;
    const c = {}; for (const k of COND) if (v[k]) c[k] = /^-?\d+([.,]\d+)?$/.test(v[k]) ? numero(v[k]) : v[k];
    const i = { id: Date.now().toString(36) + n.toString(36) + Math.random().toString(36).slice(2, 5), t: N.meiaNoite(d) + h * 3600 + m * 60, local: v.local, modo: v.tecnica, peixe: v.peixe, n: Math.max(1, +v.quantidade || 1), cm: numero(v.cm), isco: v.isco || '', notas: v.notas || '', c };
    if (!la.has(chave(i))) { la.add(chave(i)); D.itens.push(i); n++; }
  }
  gravaDiario(); listaDiario(); $('csv-m').textContent = n ? `${n} ${n === 1 ? 'registo recuperado' : 'registos recuperados'}.` : 'Não havia nada de novo no ficheiro.';
};

/* ---------- Escolha do local ---------- */
const ESTRELA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.9 6.7 19.9l1.2-6L3.4 9.8l6-.7z"/></svg>';
function listaLocais() {
  const z = [...new Set(LOCAIS.map(l => l.zona))], ln = l => `<div class="l"><button data-lo="${esc(l.id)}" ${l.id === P.local ? 'aria-current="true"' : ''}>${esc(l.nome)}</button><button data-es="${esc(l.id)}" aria-pressed="${P.fav.includes(l.id)}" aria-label="Comparar ${esc(l.nome)}">${ESTRELA}</button></div>`;
  $('dlg-l').innerHTML = z.map(n => `<h3>${n}</h3>${LOCAIS.filter(l => l.zona === n).map(ln).join('')}`).join('') + (P.extra.length ? `<h3>Os meus</h3>${P.extra.map(ln).join('')}` : '');
  $('dlg-g').hidden = !navigator.geolocation;
}
$('b-local').onclick = () => { listaLocais(); $('dlg').showModal(); $('dlg-h').focus(); $('dlg').scrollTop = 0; };
$('dlg-x').onclick = () => $('dlg').close();
$('dlg').addEventListener('click', e => {
  if (e.target === $('dlg')) return $('dlg').close();
  const lo = e.target.closest('[data-lo]'), es = e.target.closest('[data-es]');
  if (lo) { P.local = lo.dataset.lo; grava(); $('dlg').close(); carrega(); desenha(); }
  if (es) { const id = es.dataset.es; P.fav = P.fav.includes(id) ? P.fav.filter(x => x !== id) : P.fav.concat(id); grava(); es.setAttribute('aria-pressed', P.fav.includes(id)); carrega(); desenha(); }
});
$('b-gps').onclick = () => {
  $('gps-m').textContent = 'A procurar…';
  navigator.geolocation.getCurrentPosition(p => {
    const lat = +p.coords.latitude.toFixed(3), lon = +p.coords.longitude.toFixed(3), d = l => Math.hypot(l.lat - lat, (l.lon - lon) * Math.cos(lat * Math.PI / 180)), v = [...LOCAIS].sort((a, b) => d(a) - d(b))[0];
    const id = 'gps' + Math.round(lat * 100) + Math.round(-lon * 100);
    P.extra = P.extra.filter(x => x.id !== id).concat({ id, nome: `Perto de ${v.nome}`, zona: 'Os meus', lat, lon, mar: v.mar, porto: v.porto, exp: Math.max(1, v.exp), modo: v.modo, area: v.area, dados: id });
    P.local = id; grava(); $('gps-m').textContent = ''; $('dlg').close(); carrega(); desenha();
  }, () => { $('gps-m').textContent = 'O telemóvel não deu a localização.'; }, { enableHighAccuracy: true, timeout: 12000 });
};

/* ---------- Previsão em direto: Open-Meteo (reserva: MET Norway) e avisos do IPMA ---------- */
const pedido = async (u, repete) => { // desiste ao fim de 12 s, porque no pesqueiro a rede às vezes fica presa
  try { const r = await fetch(u, { signal: AbortSignal.timeout?.(12000) }); if (!r.ok) throw new Error(r.status); return await r.json(); }
  catch (e) { if (!repete || navigator.onLine === false) throw e; await new Promise(ok => setTimeout(ok, 1500)); return pedido(u); }
};
const red = (v, c = 0) => v == null ? null : +v.toFixed(c);
async function aoVivo(l) {
  const q = 'past_days=1&forecast_days=11&timezone=GMT&timeformat=unixtime', o = { id: l.dados };
  const mar = pedido(`https://marine-api.open-meteo.com/v1/marine?latitude=${l.mar[0]}&longitude=${l.mar[1]}&hourly=wave_height,wave_period,wave_direction,sea_surface_temperature&cell_selection=sea&${q}`, true).catch(() => null);
  try {
    const h = (await pedido(`https://api.open-meteo.com/v1/forecast?latitude=${l.lat}&longitude=${l.lon}&hourly=temperature_2m,precipitation,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m&cell_selection=${l.exp ? 'sea' : 'land'}&${q}`)).hourly;
    Object.assign(o, { t0: h.time[0], tempo: 'Open-Meteo', vento: h.wind_speed_10m, raj: h.wind_gusts_10m, dir: h.wind_direction_10m, chuva: h.precipitation, temp: h.temperature_2m, nuv: h.cloud_cover, pres: h.pressure_msl });
  } catch { // reserva: MET Norway, sem rajadas
    const s = (await pedido(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${l.lat.toFixed(3)}&lon=${l.lon.toFixed(3)}`)).properties.timeseries.map(x => { const d = x.data, i = d.instant.details, c = d.next_1_hours ? d.next_1_hours.details.precipitation_amount : d.next_6_hours ? d.next_6_hours.details.precipitation_amount / 6 : null; return { t: Date.parse(x.time) / 1000, v: i.wind_speed * 3.6, g: i.wind_from_direction, T: i.air_temperature, n: i.cloud_area_fraction, p: i.air_pressure_at_sea_level, c }; });
    Object.assign(o, { t0: s[0].t, tempo: 'MET Norway', vento: [], dir: [], chuva: [], temp: [], nuv: [], pres: [], raj: null, fino: (s.find((a, i) => s[i + 1] && s[i + 1].t - a.t > 3700) || {}).t });
    for (let t = s[0].t, j = 0; t < s[s.length - 1].t; t += HORA) {
      while (s[j + 1].t <= t) j++;
      const a = s[j], b = s[j + 1], x = (t - a.t) / (b.t - a.t), k = f => a[f] + (b[f] - a[f]) * x, g = N.mod(b.g - a.g + 180, 360) - 180;
      o.vento.push(k('v')); o.dir.push(N.mod(a.g + g * x, 360)); o.chuva.push(a.c); o.temp.push(k('T')); o.nuv.push(k('n')); o.pres.push(k('p'));
    }
  }
  const r = await mar;
  if (!r) return Object.assign(o, { onda: [], per: [], ondaDir: [], agua: [], semMar: true });
  const m = r.hourly, i0 = Math.round((o.t0 - m.time[0]) / HORA), sr = (s, c) => o.vento.map((_, i) => red(s[i + i0], c));
  return Object.assign(o, { onda: sr(m.wave_height, 1), per: sr(m.wave_period, 1), ondaDir: sr(m.wave_direction), agua: sr(m.sea_surface_temperature, 1) });
}
async function avisosVivo() {
  const cor = { yellow: 'amarelo', orange: 'laranja', red: 'vermelho' }, s = x => { const [d, h] = x.split('T'); return N.meiaNoite(d) + h.slice(0, 2) * 3600 + h.slice(3, 5) * 60; };
  return (await pedido('https://api.ipma.pt/open-data/forecast/warnings/warnings_www.json')).filter(a => cor[a.awarenessLevelID]).map(a => ({ area: a.idAreaAviso, tipo: a.awarenessTypeName, nivel: cor[a.awarenessLevelID], ini: s(a.startTime), fim: s(a.endTime), txt: a.text.split('Impactos')[0].trim() }));
}
const VALIDADE = HORA; // de quanto em quanto tempo volta a pedir a previsão
async function carrega(forca) {
  const velho = z => forca || !E.dados[z] || agora() - E.dados[z].em > (E.dados[z].semMar ? 60 : VALIDADE);
  const pede = [P.local, ...P.fav].map(L).filter((l, i, a) => a.findIndex(x => x.dados === l.dados) === i && velho(l.dados) && !aCarregar.has(l.dados));
  if (forca || agora() - E.avisosEm > 1800) avisosVivo().then(a => { E.avisos = a; E.avisosEm = agora(); memo.clear(); desenha(); }).catch(() => {});
  if (!pede.length) return;
  let bem = 0;
  pede.forEach(l => aCarregar.add(l.dados)); fresco();
  await Promise.all(pede.map(async l => { 
    try {
      const n = await aoVivo(l), v = E.dados[l.dados];
      if (n.semMar && v && !v.semMar && agora() - v.em < 24 * HORA) throw 0; // sem mar, vale mais a previsão completa anterior
      E.dados[l.dados] = { ...n, em: agora() }; bem++;
    } catch {}
    aCarregar.delete(l.dados);
  }));
  E.falhou = !bem;
  if (bem) E.emitido = agora();
  memo.clear(); desenha(); guardaPrev();
}
/* Guarda a última previsão, para abrir sem rede no pesqueiro */
const guardaPrev = () => { try { localStorage.setItem('fisgr-previsao', JSON.stringify({ e: E.emitido, d: E.dados, a: E.avisos, ae: E.avisosEm })); } catch {} };
try { const g = JSON.parse(localStorage.getItem('fisgr-previsao')); if (g) { E.dados = g.d; E.avisos = g.a; E.emitido = g.e; E.avisosEm = g.ae; } } catch {}

/* ---------- Navegação ---------- */
const VISTAS = { dia: vDia, dias: vDias, mares: vMares, peixes: vPeixes, diario: vDiario };
function desenha() {
  $('n-local').textContent = L(P.local).nome;
  fresco(); VISTAS[E.aba]();
}
function mostra(a) {
  E.aba = VISTAS[a] ? a : 'dia';
  for (const v in VISTAS) $('v-' + v).hidden = v !== E.aba;
  document.querySelectorAll('#abas a').forEach(x => x.hash === '#' + E.aba ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  desenha(); scrollTo(0, 0);
  if (E.aba === 'mares') { const h = $('tm').querySelector('.hj'); if (h && num(hoje()) > 5) scrollTo(0, h.getBoundingClientRect().top + scrollY - 200); }
}
const rota = () => { const a = location.hash.slice(1); if ((VISTAS[a] ? a : 'dia') !== E.aba) mostra(a); };
/* Muda já de secção e só depois acerta o endereço, para não depender de como a página está embutida */
const abre = a => { mostra(a); if (location.hash !== '#' + a) location.hash = a; };
$('abas').addEventListener('click', e => { const a = e.target.closest('a'); if (a) { e.preventDefault(); abre(a.hash.slice(1)); } });
const vai = (id, d, t) => { P.local = id; E.ymd = d; E.t = t ?? null; grava(); if (E.aba === 'dia') { desenha(); scrollTo({ top: 0, behavior: 'smooth' }); } else abre('dia'); };
$('fita').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) { E.ymd = b.dataset.d; E.t = null; desenha(); } });
const poeModo = e => { const b = e.target.closest('[data-m]'); if (b) { P.modos[P.local] = b.dataset.m; grava(); desenha(); } };
$('modos').addEventListener('click', poeModo); $('modos2').addEventListener('click', poeModo);
$('b-agora').onclick = () => { E.t = Math.round(agora() / 300) * 300; vivo(); verHora(); };
$('tira').addEventListener('click', e => { const i = [...$('tira').children].indexOf(e.target.closest('.cel')); if (i >= 0) { E.t = G.c.t0 + (i + 0.5) * HORA; vivo(); verHora(); } });
$('hh').addEventListener('click', e => { const b = e.target.closest('[data-hora]'); if (b) { E.t = G.c.t0 + (+b.dataset.hora + 0.5) * HORA; vivo(); } });
$('ir').addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) vai(b.dataset.ir, E.ymd); });
$('mlh').addEventListener('click', e => { const b = e.target.closest('[data-vai]'); if (b) vai(b.dataset.vai, b.dataset.d); });
$('mapa').addEventListener('click', e => { const l = e.target.closest('.ln[data-d]'), c = e.target.closest('.cel'); if (l) vai(P.local, l.dataset.d, c ? N.meiaNoite(l.dataset.d) + ([...c.parentNode.children].indexOf(c) + 0.5) * HORA : null); });
$('tm').addEventListener('click', e => { const l = e.target.closest('tr[data-d]'); if (l) vai(P.local, l.dataset.d); });
const mudaMes = n => { const [a, m] = E.mes.split('-').map(Number); E.mes = new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7); vMares(); };
$('mes-a').onclick = () => mudaMes(-1); $('mes-s').onclick = () => mudaMes(1);
$('fil').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { P.fil = b.dataset.f; grava(); vPeixes(); } });
$('limites').addEventListener('click', e => {
  const b = e.target.closest('[data-l]'); if (!b) return;
  const m = modoDe(P.local), s = +b.dataset.s;
  if (b.dataset.l === 'v') P.lv[m] = N.lim(P.lv[m] + 5 * s, 10, 60); else P.lm = +N.lim(P.lm + 0.5 * s, 1, 4).toFixed(1);
  grava(); memo.clear(); desenha(); $('limites').querySelector(`[data-l="${b.dataset.l}"][data-s="${s}"]`).focus({ preventScroll: true });
});
$('limites').addEventListener('change', e => { if (e.target.id === 'c-noite') { P.noite = e.target.checked; grava(); desenha(); $('c-noite').focus({ preventScroll: true }); } });
/* Arrastar a boia */
{
  const s = $('mar'); let arr = false;
  const poe = e => { const r = s.getBoundingClientRect(); E.t = N.lim(Math.round((G.c.t0 + (e.clientX - r.left) / r.width * G.D) / 300) * 300, G.c.t0, G.c.t1 - 300); vivo(); };
  s.addEventListener('pointerdown', e => { arr = true; try { s.setPointerCapture(e.pointerId); } catch {} poe(e); });
  s.addEventListener('pointermove', e => { if (arr) poe(e); });
  for (const k of ['pointerup', 'pointercancel']) s.addEventListener(k, () => { if (arr) { arr = false; verHora(); } });
  s.addEventListener('keydown', e => { const p = { ArrowRight: 900, ArrowUp: 900, ArrowLeft: -900, ArrowDown: -900, PageUp: 10800, PageDown: -10800 }[e.key]; if (p) { e.preventDefault(); E.t = N.lim(E.t + p, G.c.t0, G.c.t1 - 300); vivo(); verHora(); } });
  let larg = 0;
  const ro = new ResizeObserver(() => { const w = s.clientWidth; if (w && w !== larg && E.aba === 'dia') { larg = w; heroi(); vivo(); } });
  ro.observe(s);
}
addEventListener('hashchange', rota);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { carrega(); if (E.aba === 'dia') desenha(); } });
addEventListener('online', () => carrega());
$('fresco').onclick = () => carrega(true);
/* Partilhar, instalar e funcionar sem rede */
$('b-part').onclick = async () => {
  const d = { title: 'FISGR', text: 'Vou à pesca? Marés, mar, vento e melhores horas.', url: location.href.split('#')[0] };
  try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.url); $('b-part').textContent = 'Ligação copiada'; } } catch {}
};
let convite = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; $('b-inst').hidden = false; });
$('b-inst').onclick = async () => { if (convite) { convite.prompt(); await convite.userChoice; convite = null; $('b-inst').hidden = true; } };
const iOS = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
document.querySelectorAll('.ios').forEach(p => { p.hidden = !iOS || !!navigator.standalone; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => r.active.postMessage('atualiza')).catch(() => {});

mostra(location.hash.slice(1));
carrega();
}
