/* Corre com: node --test */
const { test } = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const le = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const N = vm.runInNewContext(le('nucleo.js') + ';Nucleo'), LOCAIS = vm.runInNewContext(le('locais.js') + ';LOCAIS'), PEIXES = vm.runInNewContext(le('peixes.js') + ';PEIXES');
const s = iso => Date.parse(iso) / 1000, min = (a, b) => Math.abs(a - b) / 60;
const perto = (porto, t) => N.mare({ porto }, t - 6 * 3600, t + 6 * 3600).ex.reduce((a, b) => Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a);

test('marés: valores da tabela do Instituto Hidrográfico para 2026', () => {
  for (const [porto, t, h] of [
    ['viana', '2026-01-02T20:03Z', 0.6], ['viana', '2026-02-02T09:20Z', 0.3], ['viana', '2026-02-03T03:40Z', 3.7], ['viana', '2026-10-12T15:39Z', 3.4],
    ['leixoes', '2026-04-14T12:56Z', 3.0], ['cascais', '2026-03-20T09:14Z', 0.4], ['cascais', '2026-10-12T15:17Z', 3.3], ['faro', '2026-02-03T03:27Z', 3.6]]) {
    const e = perto(porto, s(t));
    assert.ok(min(e.t, s(t)) <= 5, `${porto} ${t}: ${min(e.t, s(t)).toFixed(1)} min`);
    assert.ok(Math.abs(e.h - h - 0.045) <= 0.1, `${porto} ${t}: ${e.h.toFixed(2)} m em vez de ${h}`);
  }
});

test('marés: todos os sítios, dez anos, preia-mar e baixa-mar alternadas', () => {
  for (const l of LOCAIS) for (const ano of [2026, 2031, 2036]) {
    const a = s(`${ano}-03-01T00:00Z`), b = s(`${ano}-03-16T00:00Z`), ex = N.mare(l, a, b).ex.filter(e => e.t >= a && e.t < b);
    assert.ok(ex.length >= 56 && ex.length <= 60, `${l.id} ${ano}: ${ex.length}`);
    ex.slice(1).forEach((e, i) => assert.notStrictEqual(e.tipo, ex[i].tipo, `${l.id} ${ano}`));
    ex.forEach(e => assert.ok(e.h > -0.3 && e.h < 4.6, `${l.id} ${ano}: ${e.h}`));
  }
});

test('sol em Viana nos solstícios (referência: PyEphem, centro do Sol a -0,833°)', () => {
  const v = LOCAIS.find(l => l.id === 'farol');
  for (const [d, nasce, poe] of [['2026-06-21', '05:01:00', '20:13:20'], ['2026-12-21', '07:58:54', '17:07:56']]) {
    const o = N.dadosSol(v, N.meiaNoite(d), N.meiaNoite(N.somaDias(d, 1)));
    assert.ok(min(o.nasce, s(`${d}T${nasce}Z`)) < 1 && min(o.poe, s(`${d}T${poe}Z`)) < 1, `${d}: ${N.hm(o.nasce)} e ${N.hm(o.poe)}`);
  }
});

test('fases da lua', () => {
  for (const [d, nome] of [['2026-08-12', 'Lua nova'], ['2026-08-28', 'Lua cheia']]) assert.strictEqual(N.fase(N.meiaNoite(d), N.meiaNoite(N.somaDias(d, 1))).nome, nome, d);
});

test('mudança da hora: os dias de março e outubro têm 23 e 25 horas', () => {
  const h = d => (N.meiaNoite(N.somaDias(d, 1)) - N.meiaNoite(d)) / 3600;
  assert.deepStrictEqual([h('2027-03-28'), h('2027-07-10'), h('2026-10-25')], [23, 24, 25]);
});

test('nota entre 0 e 100, e perigo com mar acima do limite', () => {
  const l = LOCAIS.find(x => x.id === 'farol'), d = '2026-12-30', t0 = N.meiaNoite(d) - 86400, serie = v => Array(72).fill(v);
  const prev = onda => ({ t0, vento: serie(10), raj: serie(15), dir: serie(320), chuva: serie(0), temp: serie(14), nuv: serie(50), pres: serie(1018), onda: serie(onda), per: serie(10), ondaDir: serie(300), agua: serie(15) });
  for (const m in N.MODOS) for (const onda of [0.3, 1.2, 4]) {
    const c = N.contexto(l, d, prev(onda), [], { vento: { boia: 25, spinning: 30, fundo: 35 }, mar: 2.5 });
    for (const r of N.horasDoDia(l, m, c)) {
      assert.ok(r.p >= 0 && r.p <= 100 && r.completo);
      assert.strictEqual(!!r.perigo, onda > 2.5);
    }
  }
});

test('fichas: portos, regras e tamanhos existem', () => {
  assert.strictEqual(new Set(LOCAIS.map(l => l.id)).size, LOCAIS.length);
  for (const l of LOCAIS) { assert.ok(N.PORTOS[l.porto], l.id); assert.ok(N.MODOS[l.modo], l.id); assert.ok(l.lat > 36.8 && l.lat < 42.2 && l.lon < -7 && l.lon > -9.6, l.id); }
  for (const p of PEIXES) assert.ok(p.min > 0 && p.meses.every(m => m >= 1 && m <= 12), p.id);
});
