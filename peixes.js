/* Espécies que se apanham a partir de terra no Norte.
   min: tamanho mínimo da tabela da DGRM de 26/02/2026 (cm, salvo indicação). meses: meses fortes, indicativos.
   tec: boia, spinning, fundo ou toneira. defeso: [mês, dia] a [mês, dia]. */
const PEIXES = [
  { id: 'robalo', nome: 'Robalo', cient: 'Dicentrarchus labrax', min: 36, tec: ['spinning', 'boia', 'fundo'], meses: [10, 11, 12, 1, 2, 3, 4],
    como: 'Amostras tipo minnow, vinis em cabeçote ou amostras de superfície, com espuma e pouca luz. À boia, camarão vivo.', registo: true },
  { id: 'sargo', nome: 'Sargo-legítimo', cient: 'Diplodus sargus', min: 17, tec: ['boia', 'fundo'], meses: [10, 11, 12, 1, 2, 3, 4],
    como: 'Encostado à pedra, na espuma. Camarão, mexilhão, caranguejo ou casulo.' },
  { id: 'safia', nome: 'Safia', cient: 'Diplodus vulgaris', min: 17, tec: ['boia', 'fundo'], meses: [6, 7, 8, 9, 10],
    como: 'Junto à pedra, com água mais limpa. Camarão ou casulo em anzol pequeno.' },
  { id: 'dourada', nome: 'Dourada', cient: 'Sparus aurata', min: 19, tec: ['fundo'], meses: [5, 6, 7, 8, 9, 10],
    como: 'Fundo com chumbada corrida em areia e estuário. Caranguejo, mexilhão ou lingueirão.' },
  { id: 'tainha', nome: 'Tainha', cient: 'Mugil spp.', min: 20, tec: ['boia'], meses: [3, 4, 5, 6, 7, 8, 9, 10, 11],
    como: 'Boia fina em água calma, com engodo de pão e sardinha. Isco de pão ou tira de sardinha.' },
  { id: 'faneca', nome: 'Faneca', cient: 'Trisopterus luscus', min: 17, tec: ['fundo'], meses: [10, 11, 12, 1, 2, 3, 4],
    como: 'Fundo de areia junto a pedra, melhor ao fim do dia e à noite. Casulo, camarão ou sardinha.' },
  { id: 'solha', nome: 'Solha-da-pedra', cient: 'Platichthys flesus', min: 22, tec: ['fundo'], meses: [11, 12, 1, 2, 3, 4],
    como: 'Fundo de lodo e areia no estuário, com a água a correr. Minhoca ou casulo.' },
  { id: 'linguado', nome: 'Linguado', cient: 'Solea spp.', min: 24, tec: ['fundo'], meses: [3, 4, 5, 6, 7, 8, 9, 10],
    como: 'Fundo de areia, sobretudo à noite. Minhoca ou ganso.' },
  { id: 'choupa', nome: 'Choupa', cient: 'Spondyliosoma cantharus', min: 23, tec: ['fundo', 'boia'], meses: [5, 6, 7, 8, 9, 10],
    como: 'Pedra e molhes com alguma profundidade. Camarão, lula ou casulo.' },
  { id: 'carapau', nome: 'Carapau', cient: 'Trachurus spp.', min: 15, tec: ['boia', 'spinning'], meses: [5, 6, 7, 8, 9, 10, 11],
    como: 'Molhes ao fim do dia e à noite. Sabiki, tira de sardinha ou jig pequeno.' },
  { id: 'cavala', nome: 'Cavala e sarda', cient: 'Scomber spp.', min: 20, tec: ['spinning', 'boia'], meses: [5, 6, 7, 8, 9, 10],
    como: 'Cardumes perto dos molhes. Jigs de 7 a 20 g, sabiki ou tira de peixe.' },
  { id: 'corvina', nome: 'Corvina', cient: 'Argyrosomus regius', min: 42, tec: ['fundo', 'spinning'], meses: [4, 5, 7, 8, 9],
    como: 'Barras e estuários, em marés vivas. Vinis grandes junto ao fundo, choco ou lula.', defeso: { de: [6, 1], a: [6, 30], txt: 'Defeso de 1 a 30 de junho' } },
  { id: 'juliana', nome: 'Juliana', cient: 'Pollachius pollachius', min: 42, tec: ['spinning'], meses: [11, 12],
    como: 'Pedra funda e com corrente. Vinis e jigs perto do fundo.', defeso: { de: [1, 1], a: [4, 30], txt: 'De 1 de janeiro a 30 de abril só pesca e solta; no resto do ano, 2 por dia' } },
  { id: 'congro', nome: 'Congro e safio', cient: 'Conger conger', min: 58, tec: ['fundo'], meses: [9, 10, 11, 12, 1, 2, 3],
    como: 'Noite, em buracos de pedra e molhes. Sardinha, cavala ou lula, com baixada grossa.' },
  { id: 'choco', nome: 'Choco', cient: 'Sepia officinalis', min: 10, nota: 'no manto', tec: ['toneira'], meses: [2, 3, 4, 5, 6],
    como: 'Toneira devagar, rente ao fundo, em água limpa e com pouca corrente.' },
  { id: 'lula', nome: 'Lula', cient: 'Loligo vulgaris', min: 10, nota: 'no manto', tec: ['toneira'], meses: [10, 11, 12, 1, 2],
    como: 'Toneira à noite, junto a zonas iluminadas, com mar calmo.' },
  { id: 'polvo', nome: 'Polvo', cient: 'Octopus vulgaris', min: 750, uni: 'g', tec: ['toneira', 'fundo'], meses: [9, 10, 11, 12, 1, 2, 3, 4],
    como: 'Pedra e molhes, com amostra de polvo ou caranguejo.' }
];
const PROIBIDAS = 'Enguia, lampreia, sável, savelha, salmão, meros, raia-curva, lagosta, lavagante, cavalos-marinhos e vários tubarões. A lista completa está nas perguntas frequentes da DGRM.';
const FONTES = {
  faq: 'https://www.dgrm.pt/documents/20143/121104/FAQ-Pesca+Ludica+2026_12.pdf/c6ad8f35-3377-5c79-260d-c7e28f78bba5',
  tamanhos: 'https://www.dgrm.pt/documents/20143/121101/Tabela+de+Tamanhos+M%C3%ADnimos+de+Captura+26-02-26.pdf/df575e44-0111-1bbe-99aa-f11895a6cb33',
  defesos: 'https://www.dgrm.pt/documents/20143/121101/TABELA_DEFESOS_DGRM_2026-12-14.pdf/0e28516f-9e28-f511-6348-43e8692cf841',
  dgrm: 'https://www.dgrm.pt/coluna-3',
  viana: 'https://www.amn.pt/DGAM/Capitanias/VianaCastelo/Lists/Documentos_AMN/Edital%20321_2023%20(Navega%C3%A7%C3%A3o%20na%20%C3%A1rea%20jurisdi%C3%A7%C3%A3o%20Porto%20de%20Viana%20do%20Castelo).pdf',
  lima: 'https://files.diariodarepublica.pt/1s/2024/12/25300/0014000146.pdf',
  barras: 'https://www.amn.pt/Paginas/Homepage.aspx',
  ipma: 'https://www.ipma.pt/pt/otempo/prev-sam/',
  ih: 'https://www.hidrografico.pt/'
};
/* Regras. onde: 'todos' ou lista de zonas/locais */
const REGRAS = [
  { t: 'Licença', d: 'É obrigatória para pescar à cana a partir de terra. A apeada custa 2 € por dia, 4 € por mês ou 8 € por ano e tira-se no Multibanco. Sem ela, a coima vai de 200 a 2000 €.', f: 'faq' },
  { t: 'Quanto podes levar', d: '10 kg de peixe e cefalópodes por dia, sem contar o exemplar maior. Abaixo do tamanho mínimo, volta sempre à água, mesmo morto.', f: 'faq' },
  { t: 'Robalo: registo obrigatório', d: 'Desde janeiro de 2026, cada robalo capturado tem de ser comunicado na aplicação RecFishing, da Comissão Europeia.', f: 'faq' },
  { t: 'Canas e distância', d: 'Regra geral, até 3 canas e 9 anzóis, a 5 m do pescador do lado. No rio Lima (de Lanheses à foz) e no Cávado o máximo é 2 canas.', f: 'faq' },
  { t: 'Porto de Viana e rio Lima', d: 'Interditos: docas, marinas, canal do porto, pontes, pontões e cais, e tudo a menos de 100 m das entradas das docas ou de esgotos. No Lima, o regulamento de pesca proíbe ainda pescar entre a boia 11 (bacia do porto comercial) e a foz. O mapa está na página 76 do edital 321/2023.', f: 'viana', f2: 'lima' },
  { t: 'Molhes com mau tempo', d: 'Em Viana é proibido circular a pé nos molhes exteriores com a barra condicionada ou fechada, ou com aviso de temporal.', f: 'viana' },
  { t: 'Praias', d: 'Na época balnear não se pode pescar a menos de 300 m da costa nas praias concessionadas, esporões incluídos.', f: 'viana' },
  { t: 'Luzes', d: 'Não podes usar luz para atrair peixe, exceto com toneira. O sinalizador na boia é permitido.', f: 'faq' }
];
if (typeof module !== 'undefined') module.exports = { PEIXES, REGRAS, FONTES, PROIBIDAS };
