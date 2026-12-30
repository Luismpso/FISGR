#!/usr/bin/env python3
"""Recalcula as constantes de maré (PORTOS, em nucleo.js) a partir da Tabela de Marés do Instituto Hidrográfico.

    python3 ferramentas/ajusta-mares.py tabela-2026.pdf 2026            mostra as linhas para colar em nucleo.js
    python3 ferramentas/ajusta-mares.py tabela-2026.pdf 2026 --testa    ajusta até setembro e mede o erro de outubro a dezembro

Precisa de numpy e do pdftotext (poppler). O PDF não está no repositório: descarrega-se no site do IH.

A tabela só traz as horas e as alturas das preia-mares e baixa-mares. Cada uma dá duas equações: a altura
é h e a derivada é zero. Resolvem-se todas por mínimos quadrados, com uma amplitude e uma fase por constituinte.
As alturas vêm truncadas às décimas, e por isso somam-se 0,045 m."""
import html, json, re, subprocess, sys
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
import numpy as np

# Primeira de quatro páginas de cada porto no PDF de 2026. Noutro ano, confirma estes números.
PAGINAS = {'viana': 29, 'leixoes': 35, 'aveiro': 53, 'figueira': 59, 'peniche': 65, 'cascais': 71, 'lisboa': 77,
           'sesimbra': 95, 'setubal': 101, 'sines': 119, 'lagos': 137, 'faro': 143, 'vrsa': 149}
NUCLEO = (Path(__file__).parent.parent / 'nucleo.js').read_text(encoding='utf-8')
CONST = json.loads('[' + re.search(r'const CONST = \[(.*?)\n\];', NUCLEO, re.S)[1].replace("'", '"') + ']')
GR = np.pi / 180
sen, cos = lambda g: np.sin(g * GR), lambda g: np.cos(g * GR)


def le_porto(pdf, ano, pagina):
    """Lista de (segundos Unix, altura) de um porto. Cada página tem três meses, em seis colunas."""
    grupos = defaultdict(list)
    for q in range(4):
        txt = subprocess.run(['pdftotext', '-bbox', '-f', str(pagina + q), '-l', str(pagina + q), pdf, '-'], capture_output=True, text=True, check=True).stdout
        pal = [(*map(float, m[:4]), html.unescape(m[4])) for m in re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>', txt)]
        horas = [w for w in pal if re.fullmatch(r'\d\d:\d\d', w[4])]
        alturas = [w for w in pal if re.fullmatch(r'-?\d\.\d', w[4])]
        dias = [w for w in pal if re.fullmatch(r'\d\d', w[4]) and 1 <= int(w[4]) <= 31]
        colunas = []
        for x in sorted({round(w[0]) for w in horas}):
            if colunas and x - colunas[-1][-1] <= 20: colunas[-1].append(x)
            else: colunas.append([x])
        if len(colunas) != 6: sys.exit(f'A página {pagina + q} não tem seis colunas de horas: confirma PAGINAS.')
        centro = [sum(c) / len(c) for c in colunas]
        for x, y, x2, _, hora in horas:
            k = min(range(6), key=lambda i: abs(centro[i] - x))
            alt = min((w for w in alturas if abs(w[1] - y) < 3 and 0 < w[0] - x < 60), key=lambda w: w[0] - x)
            perto = [(w[1], int(w[4])) for w in dias if 0 < centro[k] - w[0] < 60 and w[2] < x + 2 and abs(w[1] - y) < 45]
            grupos[q * 3 + k // 2 + 1, k].append((y, hora, float(alt[4]), perto))
    ev = []
    for (mes, _), linhas in grupos.items():
        rotulos = {r for l in linhas for r in l[3]}
        for y, hora, h, _ in linhas:
            dia = min(rotulos, key=lambda r: abs(r[0] + 5 - y))[1]  # o número do dia está na segunda linha do bloco
            ev.append((datetime(ano, mes, dia, int(hora[:2]), int(hora[3:]), tzinfo=timezone.utc).timestamp(), h + 0.045))
    ev.sort()
    if any(not 4 * 3600 < b[0] - a[0] < 9 * 3600 for a, b in zip(ev, ev[1:])): sys.exit('Há marés em falta ou trocadas: a leitura do PDF falhou.')
    return np.array(ev)


def astros(t):
    T = (t / 86400 + 2440587.5 - 2451545) / 36525
    return (218.3164477 + 481267.88123421 * T - 0.0015786 * T**2, 280.46646 + 36000.76983 * T + 0.0003032 * T**2,
            83.3532465 + 4069.0137287 * T - 0.01032 * T**2, 125.04452 - 1934.136261 * T + 0.0020708 * T**2, 282.93735 + 1.71946 * T)


def nodal(tipo, p, N):
    """Correções de 18,6 anos, as mesmas de nodal() em nucleo.js."""
    vec = lambda x, y: (np.hypot(x, y), np.arctan2(y, x) / GR)
    if tipo == '1': return np.ones_like(N), np.zeros_like(N)
    if tipo == 'M2': return 1.0004 - .0373 * cos(N) + .0002 * cos(2 * N), -2.14 * sen(N)
    if tipo == 'K2': return 1.0241 + .2863 * cos(N) + .0083 * cos(2 * N) - .0015 * cos(3 * N), -17.74 * sen(N) + .68 * sen(2 * N) - .04 * sen(3 * N)
    if tipo == 'O1': return 1.0089 + .1871 * cos(N) - .0147 * cos(2 * N) + .0014 * cos(3 * N), 10.8 * sen(N) - 1.34 * sen(2 * N) + .19 * sen(3 * N)
    if tipo == 'K1': return 1.006 + .115 * cos(N) - .0088 * cos(2 * N) + .0006 * cos(3 * N), -8.86 * sen(N) + .68 * sen(2 * N) - .07 * sen(3 * N)
    if tipo == 'J1': return 1.0129 + .1676 * cos(N) - .017 * cos(2 * N) + .0016 * cos(3 * N), -12.94 * sen(N) + 1.34 * sen(2 * N) - .19 * sen(3 * N)
    if tipo == 'OO1': return 1.1027 + .6504 * cos(N) + .0317 * cos(2 * N) - .0014 * cos(3 * N), -36.68 * sen(N) + 4.02 * sen(2 * N) - .57 * sen(3 * N)
    if tipo == 'MM': return 1 - .13 * cos(N) + .0013 * cos(2 * N), np.zeros_like(N)
    if tipo == 'MF': return 1.0429 + .4135 * cos(N) - .004 * cos(2 * N), -23.74 * sen(N) + 2.68 * sen(2 * N) - .38 * sen(3 * N)
    if tipo == 'L2': return vec(1 - .2505 * cos(2 * p) - .1102 * cos(2 * p - N) - .0156 * cos(2 * p - 2 * N) - .037 * cos(N),
                                -.2505 * sen(2 * p) - .1102 * sen(2 * p - N) - .0156 * sen(2 * p - 2 * N) - .037 * sen(N))
    if tipo == 'M1': return vec(2 * cos(p) + .4 * cos(p - N), sen(p) + .2 * sen(p - N))
    f, u = nodal('M2', p, N)
    if tipo in ('M3', 'M4', 'M6'): return f ** (int(tipo[1]) / 2), int(tipo[1]) / 2 * u
    g, v = nodal({'MK3': 'K1', 'MO3': 'O1', 'MK4': 'K2'}[tipo], p, N)
    return f * g, u + v


def matriz(t):
    """Colunas da altura e da sua derivada (por hora): constante e, por constituinte, cosseno e seno."""
    s, h, p, N, p1 = astros(t)
    X, dX = [np.ones_like(t)], [np.zeros_like(t)]
    for _, T, a, b, c, d, fase, tipo in CONST:
        f, u = nodal(tipo, p, N)
        V = T * 15 * (t % 86400) / 3600 + a * s + b * h + c * p + d * p1 + fase + u
        w = (T * 15 + (a * 481267.88123421 + b * 36000.76983 + c * 4069.0137287 + d * 1.71946) / 876600) * GR
        X += [f * cos(V), f * sen(V)]; dX += [-w * f * sen(V), w * f * cos(V)]
    return np.stack(X, 1), np.stack(dX, 1)


def ajusta(ev):
    X, dX = matriz(ev[:, 0])
    freio = np.eye(X.shape[1]) * .5; freio[0, 0] = 0  # muito leve, para os constituintes que um ano separa mal
    A = np.vstack([X / .03, dX / .004, freio])
    return np.linalg.lstsq(A, np.concatenate([ev[:, 1] / .03, np.zeros(len(ev) + X.shape[1])]), rcond=None)[0]


def erros(c, ev):
    """Diferenças de hora (min) e altura (m) entre a tabela e as marés calculadas."""
    t = np.arange(ev[0, 0] - 7200, ev[-1, 0] + 7200, 900.); d = matriz(t)[1] @ c
    i = np.where(np.sign(d[:-1]) * np.sign(d[1:]) < 0)[0]; a, b, sinal = t[i], t[i + 1], np.sign(d[i])
    for _ in range(18):
        m = (a + b) / 2; antes = np.sign(matriz(m)[1] @ c) == sinal; a, b = np.where(antes, m, a), np.where(antes, b, m)
    h = matriz(a)[0] @ c; j = [np.argmin(abs(a - x)) for x in ev[:, 0]]
    return abs(a[j] - ev[:, 0]) / 60, h[j] - ev[:, 1]


if __name__ == '__main__':
    if len(sys.argv) < 3: sys.exit(__doc__)
    pdf, ano, testa = sys.argv[1], int(sys.argv[2]), '--testa' in sys.argv
    for porto, pagina in PAGINAS.items():
        ev = le_porto(pdf, ano, pagina)
        corte = datetime(ano, 10, 1, tzinfo=timezone.utc).timestamp()
        c = ajusta(ev[ev[:, 0] < corte] if testa else ev)
        dt, dh = erros(c, ev[ev[:, 0] >= corte] if testa else ev)
        print(f'// {porto}: {len(ev)} marés, erro médio {dt.mean():.1f} min (máximo {dt.max():.0f}) e {np.sqrt((dh**2).mean()) * 100:.1f} cm', file=sys.stderr)
        if not testa:
            H = [round(round(float(np.hypot(*c[i:i + 2])) * 1e4)) for i in range(1, len(c), 2)]
            G = [round(float(np.degrees(np.arctan2(c[i + 1], c[i])) % 360) * 10) for i in range(1, len(c), 2)]
            print(f"  {porto}: {{ z0: {c[0]:.3f},\n    H: {json.dumps(H, separators=(',', ':'))},\n    G: {json.dumps(G, separators=(',', ':'))} }},")
