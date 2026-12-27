# Vibe Moves · plano musical

**Implementado na versão 1.1.0.** O plano original permanece abaixo para comparação. As referências confirmadas são o deslocamento lateral da gaita e os dedos deslizando pela corda do violino. Veja também [as alternativas de pitch](PITCH.md) e o [estado de implementação](../CONTINUIDADE.md).

## Decisões do protótipo

O músico escolhe a nota inicial, a escala e a oitava. O ataque é afinado. A duração vem dos blocos ligados e do gate. A mão pode se mover livremente durante a sustentação e repousar com atração ajustável. A captura preserva até dez posições por amostra, inclusive em passos sem ataque. As vozes continuam independentes mesmo em uníssono, para permitir separar os dedos durante o deslizamento. A câmera estima extensão por geometria e pode errar quando os dedos ficam ocultos.

Veja [como tocar](../README.md) e [os testes da experiência](TESTES.md). As perguntas e propostas abaixo registram a origem das decisões, sem substituir o estado atual em CONTINUIDADE.md.

## Ideia central

A pessoa desenha um ritmo e improvisa dentro dele. Escolhe o pitch, acende blocos e move os dedos no espectro. O bloco define o instante do ataque. A posição dos dedos nesse instante determina a nota e a intensidade. A mesma sequência pode gerar uma melodia diferente a cada volta.

A direção criativa inclui um espectro compartilhado, com vozes independentes por dedo. Guardar a trajetória musical de cada dedo permitiria reaproveitar uma interpretação com outro timbre, escala ou ritmo, inverter o percurso, alterar sua velocidade ou isolar um dedo. Para mudar os blocos depois de tocar, será preciso conservar também o movimento entre os ataques, separado das notas já gravadas. Os dados de gesto devem permanecer locais, sem armazenar vídeo. O [plano de qualidade sonora](QUALIDADE-SONORA.md) propõe como avaliar essa interpretação.

Na versão 1.0.1, clicar num bloco cria um evento com a tônica. A câmera usa pinça. Esse comportamento segue útil no modo livre, mas não corresponde à interação proposta para Vibe Moves.

## Gaita e violino no mesmo gesto

**Confirmado pelo autor.** A gaita inspira o movimento lateral. Assim como o músico desloca a gaita para alinhar a boca com diferentes furos, o dedo percorre uma sequência de notas no espectro. A hipótese anterior de soprar e aspirar foi descartada. O sentido da passada não troca a fileira de notas.

**Experimento proposto.** Trace um único movimento da esquerda para a direita e de volta, passando por Dó, Ré, Mi, Fá, Sol, Fá, Mi, Ré e Dó em nove instantes igualmente espaçados. Com os nove blocos ligados, ouve-se a sequência inteira. Ligando apenas os blocos ímpares, ouve-se Dó, Mi, Sol, Mi, Dó. Com os blocos 1, 5 e 9, ouve-se Dó, Sol, Dó. A mão desenhou o mesmo percurso nas três vezes. O ritmo selecionou diferentes melodias.

**Referência confirmada do violino.** O dedo desliza ao longo da corda e muda continuamente a altura do som. A referência é o contato do dedo com a corda. O controle do arco fica fora desta proposta.

**Proposta de escuta.** Imagine o espectro como uma corda horizontal colorida. O início do bloco captura a nota e a intensidade. Um bloco curto dá um toque pontual. Esticar o bloco mantém o som ligado ao dedo. Deslizar de Dó a Sol durante esse intervalo produz uma única nota cuja altura percorre o caminho. Oscilar levemente perto do Sol pode produzir vibrato. Ao fim do bloco, o dedo volta a se mover em silêncio, salvo a cauda natural do som.

**Questão aberta.** Quando o dedo para entre duas cores, o som deve conservar a afinação exata dessa posição ou se aproximar suavemente da nota da escala mais próxima? Uma opção intermediária é manter o percurso livre e ajudar a afinar apenas no repouso, preservando o vibrato intencional.

## Uma frase para testar com a mão

Proposta inicial com Dó maior a partir de C3, 120 BPM, 4/4 e 16 passos. Com essa divisão cada bloco ocupa 125 ms. A intensidade varia de acordo com a altura da ponta do dedo na tela.

| Passo | Tempo a partir do início | Posição observada | Ataque esperado |
|---|---:|---|---|
| 1, ligado | 0 ms | Indicador sobre C3, baixo | C3 suave |
| 2 a 4, desligados | 125 a 375 ms | O indicador atravessa D3 e E3 | Nenhum |
| 5, ligado | 500 ms | Indicador sobre F3, alto | F3 forte |
| 9, ligado | 1.000 ms | Indicador em F3, médio em A3 | As duas notas juntas, com intensidades próprias |
| 13, ligado | 1.500 ms | Mão fora do espectro | Nenhum |
| 1 da próxima volta | 2.000 ms | Um dedo em G3 | G3, sem alterar o padrão |

Uma nota já iniciada pode decair durante um bloco desligado. O silêncio da grade significa ausência de novos ataques. A duração depende do gate e do envelope. Manter o dedo imóvel deve repetir a nota em todos os blocos ativos.

## Experiência proposta

1. **Preparar.** Escolher o timbre, o pitch de referência, a escala e o andamento. A interpretação inicial do pitch como nota de partida e oitava ainda precisa de confirmação.
2. **Marcar.** Acender ou apagar blocos por clique, toque ou arraste. Agrupar os passos por tempo. Permitir começar com uma pulsação simples ou limpar a grade. Marcar o passo atual de forma distinta dos passos ativados.
3. **Posicionar.** Exibir a nota e a intensidade previstas perto das pontas válidas. Antes de dar play, poder experimentar posições em silêncio. A câmera deve funcionar sem pinça. Permitir simular um dedo pelo mouse e vários pelo toque ou teclado.
4. **Tocar.** O cursor percorre a grade. Cada passo ativo consulta os dedos válidos naquele momento. Mudar de cor entre passos não dispara notas. A posição horizontal escolhe a nota e a vertical controla a intensidade. Remover a mão interrompe novos ataques.
5. **Gravar.** A Loop Station captura as notas realmente emitidas. A gravação pode ser reproduzida sem câmera, editada ou exportada. As notas gravadas permanecem independentes de mudanças futuras na grade.

## Modos e prioridades

| Modo | Quem usa | Comportamento |
|---|---|---|
| Grade compartilhada | Primeira experiência | Todos os dedos habilitados seguem o mesmo padrão. Vários dedos podem formar um acorde. |
| Por dedo | Performance avançada | Cada dedo tem sua sequência, timbre e registro. As duas mãos têm identidades distintas. |
| Livre | Execução direta | Preservar pinça, teclado, superfície livre e Sound Sculpting. |

Atribuir baixo ao polegar, melodia ao indicador ou textura ao anelar é uma possibilidade de configuração. Nenhuma função musical fica presa a um dedo. Recomenda-se poder testar um dedo isolado antes de ativar a mão inteira. Abertura, profundidade e velocidade como modulações opcionais ficam para depois da validação de nota e intensidade.

## Decisões técnicas propostas

- **Tempo.** Usar o relógio de áudio como referência. Os loops gravados podem continuar sendo agendados com antecedência. A leitura ao vivo deve ocorrer o mais perto possível do bloco, pois a janela atual de 85 ms pode capturar a posição anterior. Medir idade do quadro, atraso de inferência, desvio do ataque e saída separadamente. Usar a posição mais recente disponível até o passo. Nunca prometer sincronismo físico perfeito com uma webcam.
- **Mãos.** Identificar mão e ponta pelos marcos 4, 8, 12, 16 e 20 do MediaPipe. Distinguir dedos válidos, dobrados, ocultos e fora do quadro. Rejeitar amostras antigas, limpar na perda de sinal, calibrar tremor e evitar oscilações na fronteira entre duas notas. Se duas pontas coincidirem na mesma nota e timbre, propor uma única voz com a maior intensidade para evitar duplicação.
- **Caminho do som.** Calcular os ataques ao vivo uma vez por passo. Compartilhar o resultado entre áudio, MIDI, luzes e gravação. Não disparar o arpejador nem aplicar uma segunda quantização sobre um evento já marcado. Evitar que o loop reproduza o evento recém-gravado na mesma passagem.
- **Dados.** Separar a configuração dos blocos, o estado transitório das pontas e os eventos gravados. Preservar projetos antigos e cenas. Um projeto novo pode iniciar em Vibe Moves. Importar um projeto anterior deve preservar sua música. Nunca salvar imagens de câmera no projeto.
- **Limites.** Testar carga antes de multiplicar dez dedos por acordes, uníssono e camadas. A página deve permanecer utilizável sem câmera. Ignorar passos expirados após uma pausa longa, sem rajada de notas atrasadas.

## Entrega por etapas

| Etapa | Escopo | Critério de passagem |
|---|---|---|
| 1. Ritmo e posição | Grade comum, pitch, mouse e relógio | Reproduzir a frase acima com posições de teste. Não criar notas ao editar a grade. |
| 2. Mãos | Pontas das duas mãos, retorno visual e desligamento | Repetir notas com a mão parada, formar acordes, retirar a mão e recuperar o sinal sem notas presas. |
| 3. Independência | Padrões por dedo, timbre, registro e seleção | Mesma posição em dois dedos, ritmos diferentes, ataques corretos em cada linha. |
| 4. Continuidade musical | Gravação, cenas, salvar e abrir, WAV e MIDI | Reabrir a tomada sem câmera. Conferir tempo, intensidade e notas exportadas. Manter Horizonte.json funcional. |
| 5. Validação | Navegadores, câmera física, carga e documentação | Registrar evidências e limites por ambiente. Verificar regressão do modo livre. |

**Validação restante.** Tocar com câmera física e medir o atraso real, avaliar a afinação em repouso com músicos e testar a saída em plugins externos.
