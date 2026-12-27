# Como o SPECTRUM deve soar quando a mão se move?

**Estudo de experiência.** A regra central já está clara. O músico escolhe o ritmo antes de tocar. A mão escolhe a música durante a execução. Estudo anterior à implementação. A versão 1.1.0 usa a primeira nota e a oitava como referência. O ataque começa na escala, o bloco longo permite deslizar e a intensidade da atração em repouso é ajustável.

## Movimento lateral da gaita

O músico percorre notas vizinhas movendo a mão para os lados. Ele pode inverter o sentido e reencontrar as mesmas notas. Os blocos escolhem em quais instantes ouvir a posição do dedo. Veja o [experimento com três ritmos](VIBE-MOVES.md#gaita-e-violino-no-mesmo-gesto).

<details>
<summary>Hipótese descartada pelo autor · sopro e aspiração. Registro histórico apenas.</summary>

Na gaita, escolhemos o tom do instrumento. A boca encontra um furo ou abrange vários. Soprar e aspirar oferecem notas diferentes na mesma posição. A força do ar muda a intensidade. Uma disposição inspirada nos furos 4 a 7 de uma gaita diatônica em Dó com afinação Richter seria assim.

| Região do espectro | 4 | 5 | 6 | 7 |
|---|---|---|---|---|
| Acima do centro · soprar | Dó 4 | Mi 4 | Sol 4 | Dó 5 |
| Linha central · repouso | — | — | — | — |
| Abaixo do centro · aspirar | Ré 4 | Fá 4 | Lá 4 | Si 4 |

O eixo horizontal escolhe a coluna. O lado da linha central escolhe entre soprar e aspirar. A distância até a linha, nos dois lados, determina a força. Uma faixa neutra permite respirar, mudar de posição e deixar um bloco passar em silêncio. O centro e a força máxima devem ser fáceis de alcançar. A pessoa não precisa soprar de verdade.

**Experimento.** Mantenha três dedos alinhados nas colunas 4, 5 e 6. No primeiro pulso, os dedos estão acima da linha e tocam Dó, Mi e Sol. No segundo, estão abaixo e tocam Ré, Fá e Lá. No terceiro, repousam no centro. No quarto, voltam acima, perto da linha, e o primeiro acorde retorna suave. O ritmo fica intacto. A mão mudou a harmonia e a dinâmica sem mudar de colunas.

**Duas leituras possíveis.** Em uma gaita real, os furos abertos compartilham a mesma direção de ar. O instrumento digital pode manter esse princípio usando a posição da mão inteira para o sopro, ou deixar cada dedo escolher seu lado da linha para misturar as duas fileiras. Outra opção é programar o sopro ou a aspiração em cada bloco, liberando a mão para escolher somente posição e intensidade.

Se a intenção for tocar como na gaita, o controle inicial pode se chamar **Tom da gaita**. Ao passar de Dó para Ré, a mesma coreografia sobe um tom. Isso ainda deixa livres o timbre e a oitava. A distribuição tradicional das notas inverte o sentido em alguns furos. Convém experimentar primeiro o trecho central e ouvir se essa inversão ajuda a tocar.

</details>

## Experimento de dois segundos

Imagine quatro blocos acesos, igualmente espaçados, a 120 BPM. Você aponta para a esquerda, sobe na diagonal até o centro, continua para a direita e retira a mão. Nos quatro instantes, o instrumento encontra o dedo embaixo à esquerda, no centro mais alto, à direita no alto e, por último, fora da área.

| Possibilidade | O que você escolhe antes | O que poderia ouvir com esse gesto | Principal compromisso |
|---|---|---|---|
| Notas da escala | Dó maior pentatônica a partir de Dó 3 | Dó 3 suave, Mi 3 médio, Lá 3 forte, pausa | Frases afinadas com facilidade. A distância entre notas segue a escala. |
| Nota de referência por dedo | Indicador em Mi 3, com variação de dois semitons para cada lado | Ré 3 suave, Mi 3 médio, Fá sustenido 3 forte, pausa | Identidade constante por dedo. A mesma mão cobre uma extensão menor. |
| Altura contínua | Limites grave e agudo do espaço | Três alturas livres, possivelmente entre as teclas de um piano, seguidas de pausa | Permite afinação expressiva. Pequenos tremores podem soar desafinados. |

Os exemplos são ilustrativos. A quantidade de regiões e os limites exatos do espectro continuam em aberto.

## Quatro escolhas diferentes

- **Timbre** é a voz do instrumento. Uma tecla aveludada e uma corda metálica podem tocar a mesma nota.
- **Tonalidade e escala** definem quais notas entram na paleta. Dó maior pentatônica oferece Dó, Ré, Mi, Sol e Lá, que se repetem em outras oitavas.
- **Registro** é a região grave ou aguda dessa paleta. Uma oitava acima, a mesma coreografia mantém a melodia e soa mais aguda.
- **Pitch** é a altura que se ouve em cada instante. Um controle global de pitch pode transpor a frase inteira. A posição horizontal pode escolher a nota dentro da paleta.

## O que acontece entre os blocos?

Este ponto é independente da afinação. Uma nota pode começar afinada na escala e depois deslizar. Uma nota de altura contínua pode ficar imóvel até terminar.

Imagine dois blocos ativos separados por meio segundo. No primeiro, o dedo está em Dó. No segundo, está em Sol.

| Articulação sugerida | O que se escuta |
|---|---|
| **Pulso** | Um Dó curto, depois um Sol curto. O caminho entre eles não soa. |
| **Sustentação** | O Dó permanece estável até o Sol começar. O movimento prepara a próxima nota. |
| **Deslizamento** | O Dó acompanha o caminho da mão em direção ao Sol. O segundo bloco dá um novo ataque. |

Em todos os casos, o movimento entre blocos não cria ataques extras. A ideia de uma nota já iniciada acompanhar o dedo é opcional. Ao retirar a mão, os próximos blocos passam sem ataques. Um efeito de eco pode continuar decaindo.

## Sugestão para a primeira experiência

Começar com o indicador, uma grade compartilhada, Dó maior pentatônica e Pulso. Primeiro descobrir a sensação de controlar uma melodia. Depois habilitar outro dedo para criar intervalos. A sequência individual de cada dedo só entra em cena quando o músico desejar ritmos independentes.

O primeiro teste pode ser feito mentalmente. Com o dedo parado, os blocos repetem a mesma nota. Movendo só para cima, a nota ganha força. Movendo só para o lado, a melodia muda. Retirando a mão, os blocos passam em silêncio. Ao repetir o mesmo gesto numa oitava diferente, a frase deve continuar reconhecível.

## Para a próxima conversa

1. Ao mover a mão de Dó até Sol, o que você quer ouvir no intervalo entre os dois ataques?
2. Se você abrir a mão inteira sem querer, devem entrar todas as notas ou só os dedos escolhidos?
3. Ao mudar o pitch antes de tocar, você imagina mudar a região inteira do instrumento ou escolher a nota inicial de cada dedo?

No protótipo, blocos curtos conservam a nota inicial, todos os dedos estendidos participam por padrão e a oitava pode ser individualizada. Validar essas escolhas tocando. As alternativas continuam registradas para comparação.
