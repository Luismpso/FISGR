# FISGR

**Vou à pesca?** Abre [luismpso.github.io/FISGR](https://luismpso.github.io/FISGR/) e vê as marés, o mar, o vento e as melhores horas para pescar na costa portuguesa, hoje e nos próximos dez dias.

<p>
  <img src="docs/dia.webp" width="31%" alt="O dia: aviso do IPMA, curva da maré e melhor hora">
  <img src="docs/dias.webp" width="31%" alt="Os próximos dez dias, com o melhor sítio e a melhor hora de cada um">
  <img src="docs/mares.webp" width="31%" alt="Tabela de marés do mês">
</p>

## O que tem

- **Dia.** Arrasta-se uma boia sobre a curva da maré e vê-se o vento, as ondas, a água, a pressão, o sol e a lua dessa hora. Cada hora leva uma nota de 0 a 100, com as razões a favor e contra.
- **10 dias.** O melhor sítio e a melhor hora de cada dia, entre os que marcares com a estrela.
- **Marés.** Tabela de qualquer mês, com coeficiente e fases da lua.
- **Peixes.** Tamanhos mínimos, defesos, meses fortes e as regras de Viana do Castelo.
- **Diário.** Cada captura guarda sozinha a maré, o vento, o mar e a lua dessa hora.

Traz 22 sítios, de Caminha ao Algarve, para boia, spinning e fundo. Também dá para usar a localização do telemóvel.

## Pôr no telemóvel

- **Android:** abre no Chrome e toca em *Instalar no telemóvel*, no fim da página do dia, ou em *Adicionar ao ecrã principal*, no menu.
- **iPhone:** abre no Safari, toca em *Partilhar* e depois em *Adicionar ao ecrã principal*. Faz isto antes de começares o diário, porque o ícone e o Safari guardam os dados em sítios separados.

Depois de aberto uma vez, funciona sem rede: a maré, o sol e a lua são calculados no telemóvel, e o resto é a última previsão recebida.

## De onde vêm os dados

| O quê | Fonte |
| --- | --- |
| Vento, rajadas, chuva, temperatura, pressão | [Open-Meteo](https://open-meteo.com/) (CC BY 4.0), lidos sobre o mar nos sítios expostos, porque o ponto em terra dá vento a menos. Se falhar, [MET Norway](https://api.met.no/) (CC BY 4.0), sem rajadas |
| Ondas e temperatura da água | [Open-Meteo Marine](https://open-meteo.com/en/docs/marine-weather-api) (CC BY 4.0), lidas ao largo, a cerca de 25 km da costa |
| Avisos meteorológicos | [IPMA](https://api.ipma.pt/) |
| Marés | Calculadas aqui, com constantes ajustadas à tabela de 2026 do [Instituto Hidrográfico](https://www.hidrografico.pt/) |
| Sol e lua | Calculados aqui, com as séries de Meeus |
| Regras e tamanhos | Documentos da DGRM e da Capitania de Viana do Castelo, lidos a 30/12/2026, com ligação em cada regra |

Não há servidor, contas nem chaves: o navegador fala diretamente com as APIs, que só recebem as coordenadas do sítio escolhido. O diário e as preferências ficam no aparelho. Exporta o diário em CSV de vez em quando, para teres uma cópia.

## Até que ponto acreditar

- **Marés.** Ajustadas só com os meses de janeiro a setembro de 2026 e comparadas com a tabela oficial de outubro a dezembro, erram em média 1,3 minutos e 3 cm em Viana (máximo de 7 minutos). Nos outros 12 portos o erro médio fica entre 1,2 e 1,9 minutos, e o pior caso é de 18 minutos, em Vila Real de Santo António. O vento e a pressão mudam a maré real.
- **Nota de 0 a 100.** É uma regra prática, ainda não testada com capturas. Serve para comparar horas e dias. Os pesos estão em `MODOS`, no `nucleo.js`.
- **Regras.** Podem mudar. Na dúvida, vale o que disser a Capitania.

Não serve para navegar. E se a página disser "Não vás", é mesmo para não ir.

## Mexer no código

Não há nada para instalar nem compilar.

```sh
python3 -m http.server 8000    # abre http://localhost:8000
node --test                    # testa as marés, o sol, a lua e a nota
```

| Ficheiro | O que é |
| --- | --- |
| `index.html` | Página e estilos |
| `app.js` | Interface, pedidos às APIs e diário |
| `nucleo.js` | Contas da maré, do sol, da lua e da nota |
| `locais.js` | Sítios: para juntar um, copia uma linha e muda as coordenadas |
| `peixes.js` | Peixes, tamanhos, regras e ligações às fontes |
| `sw.js` | Faz a página abrir sem rede |
| `ferramentas/ajusta-mares.py` | Recalcula as constantes de maré a partir do PDF do Instituto Hidrográfico |

A página abre com os ficheiros guardados no telemóvel e vai buscar os novos por trás. Por isso, uma alteração só aparece à segunda vez que a abres.

O tipo de letra é [Sofia Sans](https://github.com/lettersoup/Sofia-Sans), com licença [OFL](tipos/OFL.txt).
