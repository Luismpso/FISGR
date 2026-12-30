/* FISGR, núcleo de cálculo, sem dependências e sem DOM.
   Marés: soma harmónica ajustada às preia-mares e baixa-mares de 2026 publicadas pelo Instituto Hidrográfico
          (horas em tempo universal, alturas acima do zero hidrográfico). As constantes saem de ferramentas/ajusta-mares.py.
   Sol e Lua: séries truncadas de Meeus. Todos os tempos são segundos Unix. */
const Nucleo = (() => {
const R = Math.PI / 180, sen = g => Math.sin(g * R), cos = g => Math.cos(g * R);
const HORA = 3600, DIA = 86400, FUSO = 'Europe/Lisbon';
const mod = (a, n) => ((a % n) + n) % n, lim = (x, a, b) => Math.min(b, Math.max(a, x));

/* ---------- Constituintes: nome, T, s, h, p, p1, fase, tipo de correção nodal ---------- */
const CONST = [
  ['SA',0,0,1,0,0,0,'1'], ['SSA',0,0,2,0,0,0,'1'], ['MM',0,1,0,-1,0,0,'MM'], ['MF',0,2,0,0,0,0,'MF'],
  ['MSF',0,2,-2,0,0,0,'M2'], ['2Q1',1,-4,1,2,0,-90,'O1'], ['SIG1',1,-4,3,0,0,-90,'O1'], ['Q1',1,-3,1,1,0,-90,'O1'],
  ['RHO1',1,-3,3,-1,0,-90,'O1'], ['O1',1,-2,1,0,0,-90,'O1'], ['M1',1,-1,1,1,0,90,'M1'], ['PI1',1,0,-2,0,1,-90,'1'],
  ['P1',1,0,-1,0,0,-90,'1'], ['S1',1,0,0,0,0,180,'1'], ['K1',1,0,1,0,0,90,'K1'], ['PSI1',1,0,2,0,-1,90,'1'],
  ['PHI1',1,0,3,0,0,90,'1'], ['J1',1,1,1,-1,0,90,'J1'], ['OO1',1,2,1,0,0,90,'OO1'], ['EPS2',2,-5,4,1,0,0,'M2'],
  ['2N2',2,-4,2,2,0,0,'M2'], ['MU2',2,-4,4,0,0,0,'M2'], ['N2',2,-3,2,1,0,0,'M2'], ['NU2',2,-3,4,-1,0,0,'M2'],
  ['M2',2,-2,2,0,0,0,'M2'], ['LAM2',2,-1,0,1,0,180,'M2'], ['L2',2,-1,2,-1,0,180,'L2'], ['T2',2,0,-1,0,1,0,'1'],
  ['S2',2,0,0,0,0,0,'1'], ['R2',2,0,1,0,-1,180,'1'], ['K2',2,0,2,0,0,0,'K2'], ['ETA2',2,1,2,-1,0,0,'K2'],
  ['MSN2',2,1,0,-1,0,0,'M4'], ['2SM2',2,2,-2,0,0,0,'M2'], ['MO3',3,-4,3,0,0,-90,'MO3'], ['M3',3,-3,3,0,0,0,'M3'],
  ['MK3',3,-2,3,0,0,90,'MK3'], ['SK3',3,0,1,0,0,90,'K1'], ['MN4',4,-5,4,1,0,0,'M4'], ['M4',4,-4,4,0,0,0,'M4'],
  ['SN4',4,-3,2,1,0,0,'M2'], ['MS4',4,-2,2,0,0,0,'M2'], ['MK4',4,-2,4,0,0,0,'MK4'], ['S4',4,0,0,0,0,0,'1'],
  ['2MN6',6,-7,6,1,0,0,'M6'], ['M6',6,-6,6,0,0,0,'M6'], ['2MS6',6,-4,4,0,0,0,'M4'], ['2SM6',6,-2,2,0,0,0,'M2']
];
const PORTOS = {
  viana: { nome: 'Viana do Castelo', z0: 2.000,
    H: [8,17,4,10,11,71,29,196,29,611,5,17,192,64,683,23,6,9,5,83,283,466,2157,388,10583,36,154,216,3616,74,998,85,16,5,6,56,10,25,21,40,0,2,1,28,12,92,34,11],
    G: [981,609,1180,2498,316,1888,2002,2558,2561,3175,262,131,545,687,627,819,2579,1794,143,31,418,314,580,634,756,726,1060,955,1030,1819,1051,1295,1198,136,956,1137,1861,116,1262,1844,2163,1832,2028,774,496,387,484,594] },
  leixoes: { nome: 'Leixões', z0: 2.002,
    H: [3,14,6,4,14,31,44,185,45,637,4,7,223,49,672,7,24,6,1,23,300,486,2196,416,10565,16,197,198,3623,27,1021,37,4,15,19,54,4,17,26,65,11,40,20,1,22,89,14,17],
    G: [181,467,2956,2235,2879,2228,2545,2780,2645,3168,1258,2021,555,306,638,507,832,3304,2825,3138,402,321,575,617,758,248,1106,980,1039,2353,1046,1216,2970,3066,29,1147,2131,3585,1737,2319,48,3261,3208,1740,20,379,3560,3450] },
  aveiro: { nome: 'Aveiro', z0: 1.999,
    H: [9,13,32,14,70,15,11,161,26,520,10,18,188,45,595,4,7,14,4,55,243,391,1982,385,9832,37,201,162,3225,17,862,22,29,46,18,40,33,33,121,388,45,213,59,36,43,133,22,13],
    G: [3213,1131,1944,2139,2305,94,1308,2669,2938,3197,1891,435,620,81,681,787,1398,2978,2027,323,403,479,622,675,799,843,1055,974,1098,2220,1084,832,2031,2993,1045,1294,2689,3513,2203,2533,3059,2851,2835,3433,80,406,1049,2784] },
  figueira: { nome: 'Figueira da Foz', z0: 2.001,
    H: [2,2,38,14,27,6,22,153,26,604,6,3,186,37,647,10,6,32,5,119,276,470,2206,387,10435,72,190,195,3505,15,981,62,55,30,13,58,8,1,51,142,16,92,31,22,43,99,27,11],
    G: [2118,1571,693,2858,227,2046,2698,2759,2501,3184,2230,2548,490,205,665,529,2379,1049,3517,203,437,335,577,620,744,722,1019,1052,1025,1637,1016,1210,2763,2696,129,1054,1970,57,1993,2129,2833,2937,2900,20,352,238,2694,3068] },
  peniche: { nome: 'Peniche', z0: 2.002,
    H: [4,11,19,12,11,4,39,196,24,611,1,3,224,43,727,5,6,5,3,96,301,473,2101,391,10424,40,182,193,3557,30,979,63,28,11,8,49,6,18,34,70,1,38,11,1,9,121,29,3],
    G: [1291,684,1041,3146,50,2293,1945,2705,2629,3145,3413,1825,438,113,578,740,1418,1339,212,3522,310,266,514,542,697,736,982,899,966,2258,962,1153,1190,3122,587,1016,2327,3548,1343,1863,3458,2884,2977,324,3510,236,403,422] },
  cascais: { nome: 'Cascais', z0: 2.080,
    H: [12,12,3,19,16,49,36,207,27,600,2,17,207,31,687,8,8,2,10,88,259,448,2089,375,9950,50,149,171,3488,36,961,59,30,3,6,40,9,16,37,93,1,57,20,9,16,81,31,4],
    G: [513,1910,881,1000,939,2042,2309,2614,2701,3129,1815,31,432,3427,560,96,2408,420,1611,3474,357,235,469,523,643,643,989,865,904,1317,904,1118,1678,2817,386,873,2389,3335,1289,1851,3386,2736,2727,3392,3363,88,404,868] },
  lisboa: { nome: 'Lisboa', z0: 2.194,
    H: [278,672,43,46,42,36,30,134,33,575,7,7,228,64,661,8,5,23,7,127,271,395,2345,416,11235,183,284,180,3717,43,1056,53,110,102,6,28,13,30,126,389,15,198,56,11,72,84,74,44],
    G: [1794,285,2075,2534,2338,2380,2050,2697,2705,3196,2712,981,523,288,624,82,514,2585,2881,629,414,602,650,625,793,432,822,1082,1078,1638,1127,1611,2882,2908,2410,949,1850,3565,2031,2431,244,2815,2711,294,455,313,3308,3461] },
  sesimbra: { nome: 'Sesimbra', z0: 1.992,
    H: [219,62,165,168,56,31,23,155,17,593,46,7,203,44,699,22,34,26,12,164,324,495,2115,385,9853,47,156,190,3363,40,940,29,55,41,17,39,23,24,82,161,14,47,16,3,58,65,44,28],
    G: [1888,2901,1746,2643,1585,2275,2100,2527,2844,3144,767,446,457,241,598,831,776,110,2112,3592,306,285,464,460,640,1371,900,887,905,1422,903,1063,2768,2035,3475,584,2178,3374,1149,1530,1267,2025,1829,3406,3300,3448,1998,2052] },
  setubal: { nome: 'Setúbal (Tróia)', z0: 1.999,
    H: [6,4,13,9,32,36,21,152,33,555,30,3,184,61,620,15,12,22,5,96,138,505,2042,350,10713,126,202,144,3544,30,882,43,34,71,26,36,24,7,52,112,22,47,13,16,119,226,131,40],
    G: [2349,1920,1773,2503,2433,2402,1949,2567,2691,3184,1173,2018,464,422,588,325,726,2171,44,721,329,460,621,518,740,323,297,1064,1027,2397,1071,1779,1617,2624,1385,956,2241,3308,1683,2201,257,3076,2857,897,602,253,181,243] },
  sines: { nome: 'Sines', z0: 2.000,
    H: [19,8,12,6,9,32,40,184,39,608,55,7,215,54,703,25,5,3,14,94,303,445,2102,375,9955,69,128,181,3489,27,929,40,20,11,5,48,11,15,49,104,0,48,20,10,26,79,41,23],
    G: [3156,883,1476,174,3435,2233,2093,2520,2619,3123,1040,1310,443,324,555,59,1646,1676,1602,7,279,212,464,480,635,543,758,882,891,2233,901,1186,765,2392,730,866,2360,5,1229,1689,1328,2605,2541,59,288,166,3481,3406] },
  lagos: { nome: 'Lagos', z0: 2.001,
    H: [30,20,20,5,3,39,7,159,32,610,47,2,219,48,696,7,5,39,2,8,299,439,2164,400,10198,39,186,212,3601,23,1018,1,7,14,3,40,5,4,67,155,0,69,0,19,17,48,9,10],
    G: [1119,1363,1267,2246,3559,2108,2401,2551,2699,3085,715,1044,363,143,510,544,50,628,2480,3229,238,179,415,483,588,597,766,790,847,1121,853,1787,2862,2874,2999,676,1058,2508,1149,1648,3200,2572,1272,3291,2998,3362,2806,2280] },
  faro: { nome: 'Faro-Olhão', z0: 1.986,
    H: [7,26,43,41,68,54,6,173,9,547,9,17,178,29,592,2,5,31,4,125,153,489,2040,321,10216,56,76,159,3426,28,906,52,32,87,38,25,54,21,61,292,28,203,59,38,67,195,28,12],
    G: [2070,2346,1705,2107,2139,2170,1374,2530,2247,3167,208,3382,515,2,597,890,659,2335,3261,225,348,365,495,492,635,193,916,887,903,2368,917,1370,2292,2418,1296,140,2453,3032,2062,2139,2983,2875,2873,3545,101,62,180,2585] },
  vrsa: { nome: 'Vila Real de Santo António', z0: 2.007,
    H: [778,770,387,206,124,48,8,167,25,564,19,4,209,93,652,19,23,21,6,59,119,474,1858,299,10108,118,134,156,3333,38,866,38,58,96,21,29,12,29,49,86,36,39,13,31,28,256,77,15],
    G: [1782,799,3272,3232,782,2541,1849,2688,3271,3143,2512,2217,445,586,561,91,553,2217,684,804,372,404,515,468,651,290,737,901,937,1634,953,1620,1619,2644,793,628,2159,6,920,1749,527,3555,3319,927,459,165,431,3394] }
};

/* ---------- Astronomia das marés ---------- */
function argumentos(t) {
  const T = (t / DIA + 2440587.5 - 2451545) / 36525;
  return {
    s: 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T,
    h: 280.46646 + 36000.76983 * T + 0.0003032 * T * T,
    p: 83.3532465 + 4069.0137287 * T - 0.01032 * T * T,
    N: 125.04452 - 1934.136261 * T + 0.0020708 * T * T,
    p1: 282.93735 + 1.71946 * T
  };
}
const POR_HORA = { s: 481267.88123421 / 876600, h: 36000.76983 / 876600, p: 4069.0137287 / 876600, p1: 1.71946 / 876600 };
function nodal(tipo, p, N) {
  const vec = (x, y) => [Math.hypot(x, y), Math.atan2(y, x) / R];
  switch (tipo) {
    case '1': return [1, 0];
    case 'M2': return [1.0004 - 0.0373 * cos(N) + 0.0002 * cos(2 * N), -2.14 * sen(N)];
    case 'K2': return [1.0241 + 0.2863 * cos(N) + 0.0083 * cos(2 * N) - 0.0015 * cos(3 * N), -17.74 * sen(N) + 0.68 * sen(2 * N) - 0.04 * sen(3 * N)];
    case 'O1': return [1.0089 + 0.1871 * cos(N) - 0.0147 * cos(2 * N) + 0.0014 * cos(3 * N), 10.8 * sen(N) - 1.34 * sen(2 * N) + 0.19 * sen(3 * N)];
    case 'K1': return [1.006 + 0.115 * cos(N) - 0.0088 * cos(2 * N) + 0.0006 * cos(3 * N), -8.86 * sen(N) + 0.68 * sen(2 * N) - 0.07 * sen(3 * N)];
    case 'J1': return [1.0129 + 0.1676 * cos(N) - 0.017 * cos(2 * N) + 0.0016 * cos(3 * N), -12.94 * sen(N) + 1.34 * sen(2 * N) - 0.19 * sen(3 * N)];
    case 'OO1': return [1.1027 + 0.6504 * cos(N) + 0.0317 * cos(2 * N) - 0.0014 * cos(3 * N), -36.68 * sen(N) + 4.02 * sen(2 * N) - 0.57 * sen(3 * N)];
    case 'MM': return [1 - 0.13 * cos(N) + 0.0013 * cos(2 * N), 0];
    case 'MF': return [1.0429 + 0.4135 * cos(N) - 0.004 * cos(2 * N), -23.74 * sen(N) + 2.68 * sen(2 * N) - 0.38 * sen(3 * N)];
    case 'L2': return vec(1 - 0.2505 * cos(2 * p) - 0.1102 * cos(2 * p - N) - 0.0156 * cos(2 * p - 2 * N) - 0.037 * cos(N),
      -0.2505 * sen(2 * p) - 0.1102 * sen(2 * p - N) - 0.0156 * sen(2 * p - 2 * N) - 0.037 * sen(N));
    case 'M1': return vec(2 * cos(p) + 0.4 * cos(p - N), sen(p) + 0.2 * sen(p - N));
  }
  const [f, u] = nodal('M2', p, N);
  if (tipo === 'M4') return [f * f, 2 * u];
  if (tipo === 'M6') return [f ** 3, 3 * u];
  if (tipo === 'M3') return [f ** 1.5, 1.5 * u];
  const [g, v] = nodal({ MK3: 'K1', MO3: 'O1', MK4: 'K2' }[tipo], p, N);
  return [f * g, u + v];
}

/* Para cada porto e dia: lista de [amplitude (m), velocidade (rad/h), fase em t0 (rad), espécie] */
const guardados = new Map();
function modelo(porto, t) {
  const d = Math.floor(t / DIA), chave = porto + d;
  let m = guardados.get(chave);
  if (m) return m;
  const t0 = d * DIA + DIA / 2, a = argumentos(t0), P = PORTOS[porto];
  m = { t0, z0: P.z0, c: CONST.map(([, T, s, h, p, p1, fase, tipo], i) => {
    const [f, u] = nodal(tipo, a.p, a.N);
    const V = T * 180 + s * a.s + h * a.h + p * a.p + p1 * a.p1 + fase + u - P.G[i] / 10;
    const w = T * 15 + s * POR_HORA.s + h * POR_HORA.h + p * POR_HORA.p + p1 * POR_HORA.p1;
    return [P.H[i] / 1e4 * f, w * R, mod(V, 360) * R, T];
  }) };
  if (guardados.size > 900) guardados.clear();
  guardados.set(chave, m);
  return m;
}
function altura(porto, t) {
  const m = modelo(porto, t), x = (t - m.t0) / HORA;
  let y = m.z0;
  for (const c of m.c) y += c[0] * Math.cos(c[1] * x + c[2]);
  return y;
}
function declive(porto, t) { // m por hora
  const m = modelo(porto, t), x = (t - m.t0) / HORA;
  let y = 0;
  for (const c of m.c) y -= c[0] * c[1] * Math.sin(c[1] * x + c[2]);
  return y;
}
function extremos(porto, t0, t1) {
  const out = [], passo = 900;
  let a = t0, da = declive(porto, a);
  for (let b = t0 + passo; b <= t1; b += passo) {
    const db = declive(porto, b);
    if (da * db < 0) {
      let x = a, y = b;
      for (let i = 0; i < 16; i++) { const m = (x + y) / 2; if (declive(porto, m) * da > 0) x = m; else y = m; }
      const t = (x + y) / 2;
      out.push({ t, h: altura(porto, t), tipo: da > 0 ? 'PM' : 'BM' });
    }
    a = b; da = db;
  }
  return out;
}

/* Maré num local. "conc" são as concordâncias do IH para locais secundários:
   correções [águas mortas, águas vivas] em minutos e metros, ou uma relação de amplitude r. */
function mare(local, t0, t1) {
  let ex = extremos(local.porto, t0 - DIA, t1 + DIA);
  const c = local.conc;
  if (!c) return { ex, h: t => altura(local.porto, t), v: t => declive(local.porto, t) };
  const z0 = PORTOS[local.porto].z0;
  ex = ex.map((e, i) => {
    const viz = [ex[i - 1], ex[i + 1]].filter(Boolean), amp = viz.reduce((s, v) => s + Math.abs(v.h - e.h), 0) / viz.length;
    const x = lim((amp - 1.36) / 1.46, 0, 1), k = par => par ? par[0] + (par[1] - par[0]) * x : 0;
    const pm = e.tipo === 'PM';
    return { tipo: e.tipo, t: e.t + 60 * k(pm ? c.pm : c.bm), h: z0 + (e.h - z0) * (c.r || 1) + k(pm ? c.hpm : c.hbm) };
  });
  const h = t => {
    let i = 1;
    while (i < ex.length - 1 && ex[i].t < t) i++;
    const a = ex[i - 1], b = ex[i], x = lim((t - a.t) / (b.t - a.t), 0, 1);
    return a.h + (b.h - a.h) * (1 - Math.cos(Math.PI * x)) / 2;
  };
  return { ex, h, v: t => (h(t + 300) - h(t - 300)) * 6 };
}
/* Coeficiente de maré (escala 20 a 120, referida a Brest): envolvente semidiurna de Viana x 63,67.
   Calibrado com os coeficientes publicados para janeiro de 2027: erro típico de 2 pontos. */
function coeficiente(t) {
  const m = modelo('viana', t), x = (t - m.t0) / HORA;
  let a = 0, b = 0;
  for (const c of m.c) if (c[3] === 2) { a += c[0] * Math.cos(c[1] * x + c[2]); b += c[0] * Math.sin(c[1] * x + c[2]); }
  return Math.round(lim(63.67 * Math.hypot(a, b), 20, 120));
}

/* ---------- Sol e Lua ---------- */
const dJ = t => t / DIA + 2440587.5 - 2451545;
const equatorial = (lon, lat, d) => {
  const e = 23.439 - 3.6e-7 * d;
  return { ra: Math.atan2(sen(lon) * cos(e) - Math.tan(lat * R) * sen(e), cos(lon)) / R,
    dec: Math.asin(lim(sen(lat) * cos(e) + cos(lat) * sen(e) * sen(lon), -1, 1)) / R };
};
function posSol(t) {
  const d = dJ(t), g = 357.529 + 0.98560028 * d, lon = 280.459 + 0.98564736 * d + 1.915 * sen(g) + 0.02 * sen(2 * g);
  return { lon: mod(lon, 360), ...equatorial(lon, 0, d) };
}
const LON = [[0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],[0,1,0,0,-185116],[0,0,0,2,-114332],[2,0,-2,0,58793],[2,-1,-1,0,57066],[2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],[0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],[0,0,1,-2,10980],[4,0,-1,0,10675],[0,0,3,0,10034],[4,0,-2,0,8548],[2,1,-1,0,-7888],[2,1,0,0,-6766]];
const LAT = [[0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],[2,0,-1,1,55413],[2,0,-1,-1,46271],[2,0,0,1,32573],[0,0,2,1,17198],[2,0,1,-1,9266],[0,0,2,-1,8822]];
const DIST = [[0,0,1,0,-20905],[2,0,-1,0,-3699],[2,0,0,0,-2956],[0,0,2,0,-570],[2,0,-2,0,246],[2,-1,0,0,-205],[2,0,1,0,-171],[2,-1,-1,0,-152],[0,1,-1,0,-130],[1,0,0,0,109],[0,1,1,0,105]];
function posLua(t) {
  const d = dJ(t), T = d / 36525, E = 1 - 0.002516 * T;
  const L = 218.3164477 + 481267.88123421 * T, D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T,
    A = 134.9633964 + 477198.8675055 * T, F = 93.272095 + 483202.0175233 * T;
  const soma = (tab, f) => tab.reduce((s, [a, b, c, e, k]) => s + k * (b ? E : 1) * f(a * D + b * M + c * A + e * F), 0);
  const lon = L + soma(LON, sen) / 1e6, lat = soma(LAT, sen) / 1e6, dist = 385000.56 + soma(DIST, cos);
  return { lon: mod(lon, 360), lat, dist, ...equatorial(lon, lat, d) };
}
const horario = (t, o, lon) => mod(280.46061837 + 360.98564736629 * dJ(t) + lon - o.ra + 180, 360) - 180;
function altAz(t, o, lat, lon) {
  const H = horario(t, o, lon);
  return { alt: Math.asin(lim(sen(lat) * sen(o.dec) + cos(lat) * cos(o.dec) * cos(H), -1, 1)) / R, H };
}
const altSol = (t, L) => altAz(t, posSol(t), L.lat, L.lon).alt;
const altLua = (t, L) => altAz(t, posLua(t), L.lat, L.lon).alt;
function passagens(f, t0, t1, passo = 600) { // zeros de f, com sentido
  const out = [];
  let a = t0, fa = f(a);
  for (let b = t0 + passo; b <= t1; b += passo) {
    const fb = f(b);
    if (fa * fb < 0 && Math.abs(fa - fb) < 180) {
      let x = a, y = b;
      for (let i = 0; i < 14; i++) { const m = (x + y) / 2; if (f(m) * fa > 0) x = m; else y = m; }
      out.push({ t: (x + y) / 2, sobe: fb > fa });
    }
    a = b; fa = fb;
  }
  return out;
}
function dadosSol(L, t0, t1) {
  const em = h0 => passagens(t => altSol(t, L) - h0, t0, t1), pega = (z, s) => (z.find(p => p.sobe === s) || {}).t;
  const n = em(-0.833), c = em(-6), q = em(-12);
  return { nasce: pega(n, true), poe: pega(n, false), aurora: pega(c, true), crepusculo: pega(c, false), nautA: pega(q, true), nautC: pega(q, false) };
}
function dadosLua(L, t0, t1) {
  const f = t => { const o = posLua(t), px = Math.asin(6378.14 / o.dist) / R; return altAz(t, o, L.lat, L.lon).alt - (0.7275 * px - 0.5667); };
  const n = passagens(f, t0 - HORA, t1 + HORA);
  const tr = passagens(t => horario(t, posLua(t), L.lon), t0 - HORA, t1 + HORA);
  const an = passagens(t => mod(horario(t, posLua(t), L.lon), 360) - 180, t0 - HORA, t1 + HORA);
  const maiores = [...tr.map(x => ({ t: x.t, tipo: 'lua no alto' })), ...an.map(x => ({ t: x.t, tipo: 'lua em baixo' }))].sort((a, b) => a.t - b.t);
  const dentro = x => x.t >= t0 && x.t < t1;
  return { nasce: (n.find(x => x.sobe && dentro(x)) || {}).t, poe: (n.find(x => !x.sobe && dentro(x)) || {}).t,
    maiores: maiores.map(x => ({ ...x, a: x.t - HORA, b: x.t + HORA })).filter(x => x.b > t0 && x.a < t1),
    menores: n.map(x => ({ t: x.t, tipo: x.sobe ? 'nascer da lua' : 'pôr da lua', a: x.t - HORA / 2, b: x.t + HORA / 2 })).filter(x => x.b > t0 && x.a < t1) };
}
const elongacao = t => mod(posLua(t).lon - posSol(t).lon, 360);
function fase(t0, t1) {
  const a = elongacao(t0), b = elongacao(t1), meio = elongacao((t0 + t1) / 2);
  const cruza = g => mod(g - a, 360) < mod(b - a, 360) || g === a;
  const nome = cruza(0) || cruza(360) ? 'Lua nova' : cruza(90) ? 'Quarto crescente' : cruza(180) ? 'Lua cheia' : cruza(270) ? 'Quarto minguante' : meio < 180 ? 'Lua a crescer' : 'Lua a minguar';
  return { nome, elong: meio, ilum: (1 - cos(meio)) / 2, principal: /nova|cheia|Quarto/.test(nome) };
}

/* ---------- Hora de Portugal continental ---------- */
const fmtP = new Intl.DateTimeFormat('en-GB', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const desvios = new Map();
function desvio(t) { // segundos a somar a UTC
  const k = Math.floor(t / HORA);
  if (!desvios.has(k)) {
    const o = {};
    for (const p of fmtP.formatToParts(new Date(k * HORA * 1000))) o[p.type] = +p.value;
    desvios.set(k, Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute) / 1000 - k * HORA);
  }
  return desvios.get(k);
}
const local = t => new Date((t + desvio(t)) * 1000); // ler com getUTC*
const doisD = n => String(n).padStart(2, '0');
const hm = t => { const d = local(Math.round(t / 60) * 60); return doisD(d.getUTCHours()) + ':' + doisD(d.getUTCMinutes()); };
const dia = t => local(t).toISOString().slice(0, 10);
const meiaNoite = ymd => { const t = Date.parse(ymd + 'T00:00:00Z') / 1000; return t - desvio(t); };
const somaDias = (ymd, n) => new Date(Date.parse(ymd + 'T00:00:00Z') + n * DIA * 1000).toISOString().slice(0, 10);

/* ---------- Pontuação ---------- */
const MODOS = {
  boia: { nome: 'Boia', vento: 25, pesos: { mare: 32, vento: 26, mar: 16, luz: 12, pressao: 6, lua: 8 }, mar: [0.5, 1.5], calmo: 0.75 },
  spinning: { nome: 'Spinning', vento: 30, pesos: { mare: 26, vento: 24, mar: 20, luz: 18, pressao: 5, lua: 7 }, mar: [0.9, 1.8], calmo: 0.5 },
  fundo: { nome: 'Fundo e jig', vento: 35, pesos: { mare: 32, vento: 20, mar: 20, luz: 13, pressao: 7, lua: 8 }, mar: [0.4, 1.4], calmo: 0.7 }
};
const LIMITE_MAR = 2.5;
const rampa = (x, a, b) => lim((x - a) / (b - a), 0, 1);
/* Altura equivalente a um período de 10 s, com a mesma energia por metro de costa (energia ~ H² x T). */
const alturaEq = (h, T) => h * Math.sqrt(lim(T || 10, 5, 20) / 10);
function valor(serie, prev, t) {
  if (!prev || !prev[serie]) return null;
  const x = (t - prev.t0) / HORA, i = Math.floor(x), a = prev[serie][i], b = prev[serie][i + 1];
  if (a == null) return null;
  return b == null || x === i || /dir/i.test(serie) ? a : a + (b - a) * (x - i);
}
function condicoes(prev, t) {
  const v = s => valor(s, prev, t), o = {};
  for (const s of ['vento', 'raj', 'dir', 'chuva', 'temp', 'nuv', 'pres', 'onda', 'per', 'ondaDir', 'agua']) o[s] = v(s);
  const antes = valor('pres', prev, t - 6 * HORA), depois = valor('pres', prev, t + 3 * HORA);
  o.tend = o.pres != null && antes != null ? o.pres - antes : o.pres != null && depois != null ? (depois - o.pres) * 2 : null;
  return o;
}
const pt = (n, c = 1) => n.toFixed(c).replace('.', ',');
/* ctx: { m: maré, sol, lua, prev, avisos, limites } */
function pontuar(L, modo, t, ctx) {
  const M = MODOS[modo], c = condicoes(ctx.prev, t), P = {}, põe = (k, w, txt) => { P[k] = { w: lim(w, 0, 1), txt }; };
  /* Maré */
  const ex = ctx.m.ex, i = Math.max(1, ex.findIndex(e => e.t > t)), a = ex[i - 1], b = ex[i];
  const pm = a.tipo === 'PM' ? a : b, pmProx = Math.abs(t - pm.t) / HORA, sobe = b.tipo === 'PM', v = Math.abs(ctx.m.v(t)), q = v / 0.75;
  if (modo === 'boia') {
    const x = (t - pm.t) / HORA + 0.75;
    põe('mare', 0.12 + 0.88 * Math.exp(-((x / 2) ** 2)), pmProx < 0.6 ? 'preia-mar às ' + hm(pm.t) : sobe ? 'maré a encher até às ' + hm(b.t) : pmProx < 2 ? 'início da vazante' : 'pouca água, maré a vazar');
  } else if (modo === 'spinning') {
    põe('mare', (q < 0.55 ? 0.2 + 0.72 * q / 0.55 : 0.92 - 0.2 * rampa(q, 0.8, 1.3)) + (pmProx < 3 ? 0.08 : -0.06), q < 0.3 ? 'água quase parada' : sobe ? 'água a correr, a encher' : 'água a correr, a vazar');
  } else {
    põe('mare', 1 - 0.8 * rampa(q, 0.35, 1.05) + (pmProx < 2 ? 0.05 : 0), q < 0.45 ? 'corrente fraca, segura-se no fundo' : q < 0.8 ? 'corrente média' : 'corrente forte, custa segurar no fundo');
  }
  /* Luz */
  const alt = altSol(t, L), nublado = c.nuv != null && c.nuv > 70, manha = local(t).getUTCHours() < 12;
  if (alt > -10 && alt < 9) põe('luz', 1, manha ? 'luz do amanhecer' : 'luz do fim do dia');
  else if (alt <= -10) põe('luz', { boia: 0.4, spinning: 0.55, fundo: 0.7 }[modo], 'noite');
  else põe('luz', { boia: 0.7, spinning: 0.45, fundo: 0.6 }[modo] + (nublado ? 0.15 : 0), nublado ? 'dia encoberto' : 'sol alto');
  /* Vento */
  const maxV = ctx.limites.vento[modo];
  if (c.vento != null) {
    const ve = Math.max(c.vento, c.raj != null ? 0.72 * c.raj : 0), w = 1 - rampa(ve, 0.4 * maxV, 1.2 * maxV);
    põe('vento', w, ve > maxV ? 'vento acima do teu limite de ' + maxV + ' km/h' : ve > 0.7 * maxV ? 'vento a incomodar, ' + Math.round(c.vento) + ' km/h' : ve < 0.4 * maxV ? 'vento fraco' : 'vento aceitável, ' + Math.round(c.vento) + ' km/h');
  }
  /* Mar */
  let perigo = null;
  const exposto = L.exp > 0;
  if (exposto && c.onda != null) {
    const he = alturaEq(c.onda, c.per), [ia, ib] = M.mar, L0 = ctx.limites.mar;
    const w = he < ia ? M.calmo + (1 - M.calmo) * he / ia : he <= Math.min(ib, L0 * 0.8) ? 1 : 1 - rampa(he, Math.min(ib, L0 * 0.8), L0);
    põe('mar', w, he >= L0 ? 'mar de ' + pt(c.onda) + ' m, perigoso' : w < 0.5 ? 'mar já grande, ' + pt(c.onda) + ' m' : he < ia ? 'mar chão, ' + pt(c.onda) + ' m' : 'mar com espuma, ' + pt(c.onda) + ' m');
    if (he >= L0) perigo = 'Mar de ' + pt(c.onda) + ' m com ' + Math.round(c.per) + ' s, acima do limite';
  }
  /* Pressão e lua */
  if (c.tend != null) põe('pressao', c.tend < -6 ? 0.5 : c.tend < -1 ? 1 : c.tend < 1.5 ? 0.75 : c.tend < 5 ? 0.5 : 0.3, c.tend < -1 ? 'pressão a descer' : c.tend < 1.5 ? 'pressão estável' : 'pressão a subir');
  const maior = ctx.lua.maiores.some(x => t + 1800 >= x.a && t + 1800 <= x.b), menor = ctx.lua.menores.some(x => t + 3000 >= x.a && t <= x.b);
  põe('lua', maior ? 1 : menor ? 0.8 : 0.4, maior ? 'período solunar maior' : menor ? 'período solunar menor' : 'sem período solunar');
  /* Soma pesada */
  let s = 0, tot = 0;
  for (const k in P) { s += P[k].w * M.pesos[k]; tot += M.pesos[k]; }
  let p = 100 * rampa(s / tot, 0.35, 1); // abre a escala: uma hora mediana não passa de 30
  if (c.chuva != null) p *= 1 - 0.45 * rampa(c.chuva, 0.3, 4);
  if (c.vento != null) p *= 1 - 0.7 * rampa(Math.max(c.vento, 0.72 * (c.raj || 0)), maxV, 1.4 * maxV);
  for (const av of ctx.avisos || []) if (t + 1800 >= av.ini && t < av.fim) {
    if (av.tipo === 'Agitação Marítima' && exposto) perigo = 'Aviso ' + av.nivel + ' do IPMA: agitação marítima';
    if (av.tipo === 'Trovoada') perigo = 'Aviso ' + av.nivel + ' do IPMA: trovoada (as canas de carbono conduzem eletricidade)';
    if (av.tipo === 'Vento' && av.nivel !== 'amarelo') perigo = 'Aviso ' + av.nivel + ' do IPMA: vento';
  }
  return { t, p: Math.round(p), perigo, partes: P, c, alt, h: ctx.m.h(t), v: ctx.m.v(t), sobe, completo: c.vento != null && (!exposto || c.onda != null) };
}
const rotulo = r => r.perigo ? 'Não vás' : r.p >= 75 ? 'Muito bom' : r.p >= 60 ? 'Bom' : r.p >= 45 ? 'Razoável' : r.p >= 30 ? 'Fraco' : 'Mau';
/* Razões: o que mais ajuda e o que mais estraga */
function razoes(r, modo) {
  const l = Object.entries(r.partes).map(([k, v]) => ({ k, txt: v.txt, d: (v.w - 0.55) * MODOS[modo].pesos[k] })).sort((a, b) => b.d - a.d);
  if (r.c.chuva > 0.4) l.push({ k: 'chuva', txt: 'chuva, ' + pt(r.c.chuva) + ' mm/h', d: -25 * rampa(r.c.chuva, 0.2, 3) - 2 });
  l.sort((a, b) => b.d - a.d);
  return { bom: l.filter(x => x.d > 2).slice(0, 2), mau: l.filter(x => x.d < -2).reverse().slice(0, 2) };
}
/* Contexto de um dia num local */
function contexto(L, ymd, prev, avisos, limites) {
  const t0 = meiaNoite(ymd), t1 = meiaNoite(somaDias(ymd, 1));
  return { ymd, t0, t1, m: mare(L, t0, t1), sol: dadosSol(L, t0, t1), lua: dadosLua(L, t0, t1), fase: fase(t0, t1), prev, avisos, limites };
}
function horasDoDia(L, modo, ctx) {
  const out = [];
  for (let t = ctx.t0; t < ctx.t1; t += HORA) out.push(pontuar(L, modo, t, ctx));
  return out;
}
/* Melhor janela: 3 horas seguidas com melhor média, alargada enquanto não cair muito */
function melhorJanela(horas, ctx, { noite = false, agora = 0 } = {}) {
  const util = horas.map(r => r.completo && !r.perigo && r.t + HORA > agora && (noite || (r.t + HORA > (ctx.sol.nasce || ctx.t0) - 1.2 * HORA && r.t < (ctx.sol.poe || ctx.t1) + 1.5 * HORA)));
  let melhor = null;
  for (let i = 0; i + 1 < horas.length; i++) {
    const n = util[i] && util[i + 1] && util[i + 2] ? 3 : util[i] && util[i + 1] ? 2 : 0;
    if (!n) continue;
    const m = horas.slice(i, i + n).reduce((s, r) => s + r.p, 0) / n - (n === 2 ? 3 : 0);
    if (!melhor || m > melhor.m) melhor = { i, n, m };
  }
  if (!melhor) return null;
  let { i, n, m } = melhor, f = i + n;
  while (f < horas.length && util[f] && horas[f].p > m - 6 && f - i < 6) f++;
  while (i > 0 && util[i - 1] && horas[i - 1].p > m - 6 && f - i < 6) i--;
  const parte = horas.slice(i, f), p = Math.round(parte.reduce((s, r) => s + r.p, 0) / parte.length);
  const topo = parte.reduce((a, b) => b.p > a.p ? b : a);
  return { a: Math.max(horas[i].t, agora), b: horas[f - 1].t + HORA, p, topo };
}
return { CONST, PORTOS, MODOS, LIMITE_MAR, HORA, DIA, altura, declive, extremos, mare, coeficiente, posSol, posLua, altSol, altLua, dadosSol, dadosLua, fase, elongacao,
  desvio, local, hm, dia, meiaNoite, somaDias, valor, condicoes, pontuar, rotulo, razoes, contexto, horasDoDia, melhorJanela, alturaEq, lim, mod, pt };
})();
if (typeof module !== 'undefined') module.exports = Nucleo;
