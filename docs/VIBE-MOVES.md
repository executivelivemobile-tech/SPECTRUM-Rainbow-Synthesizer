# Vibe Moves · plano musical

**Em refinamento, antes da programação.** A hipótese atual conecta o sopro da gaita ao arco do violino. Veja também [as alternativas de pitch](PITCH.md) e o [estado de implementação](../CONTINUIDADE.md).

## Ideia central

A pessoa desenha um ritmo e improvisa dentro dele. Escolhe o pitch, acende blocos e move os dedos no espectro. O bloco define o instante do ataque. A posição dos dedos nesse instante determina a nota e a intensidade. A mesma sequência pode gerar uma melodia diferente a cada volta.

Na versão 1.0.1, clicar num bloco cria um evento com a tônica. A câmera usa pinça. Esse comportamento segue útil no modo livre, mas não corresponde à interação proposta para Vibe Moves.

## Gaita e violino no mesmo gesto

Uma nota de gaita pode crescer e diminuir com o ar. No violino, uma arcada pode atravessar várias notas enquanto os dedos mudam de posição. A proposta é deixar o músico desenhar na grade quanto tempo dura cada sopro ou arcada. Durante esse intervalo, a mão dá forma ao som.

Imagine a intenção musical “duas notas curtas e uma longa que sobe, ganha força e termina vibrando”. O músico marca dois blocos curtos e estica o terceiro. Pode repetir o desenho com melodias diferentes ou transportar o conjunto para outro tom. Essa é a aproximação com o vibe coding. A pessoa expressa a intenção, a grade organiza o tempo e a execução completa a frase.

| Elemento | Experiência proposta |
|---|---|
| Gaita | Escolher o tom do instrumento. A mesma coluna oferece duas notas, uma para soprar e outra para aspirar. |
| Grade | Marcar o início de cada som. Arrastar a borda prolonga a mesma arcada. Dois blocos vizinhos independentes continuam dando dois ataques. |
| Violino | No bloco longo, deslizar de uma cor para outra muda a altura sem reiniciar o som. Uma oscilação lateral pequena e intencional produz vibrato. |
| Espectro | A posição horizontal escolhe a nota de partida. Subir aumenta a intensidade, descer suaviza. Durante uma pausa, a mão pode se reposicionar em silêncio. |

### Um teste de quatro tempos

Em uma gaita em Dó, deixe o indicador sobre a coluna 4. No primeiro tempo, o bloco de sopro dá um Dó curto. No segundo, o bloco de aspiração dá um Ré curto sem mover o dedo. No terceiro, começa um sopro de dois tempos. Agora o dedo parte do Dó, desliza até o Sol da coluna 6, sobe para aumentar a intensidade e termina com um leve vibrato. São três ataques em quatro tempos. A passagem pela coluna 5 não produz uma quarta batida.

Nesta hipótese, a direção do ar fica no bloco para liberar o eixo vertical para a dinâmica. A [linha de respiração](PITCH.md) é uma alternativa se o músico preferir controlar a direção com o gesto. Inverter o arco de um violino real não altera a nota por si só. A associação entre direção e nota vem da gaita.

**Decisão de escuta em aberto.** Ao deslizar de Dó até Sol em uma arcada, experimentar primeiro duas leituras. Na contínua, ouve-se todo o percurso. Na guiada, a altura se aproxima das notas da paleta e liga Dó, Mi e Sol suavemente, sem novos ataques. Comparar as sensações antes de decidir o padrão. Começar com um dedo permite avaliar a diferença sem confundir o resultado com acordes.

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

**Ponto de decisão.** A implementação está em pausa por escolha do autor. Primeiro discutir a sensação desejada, registrar as escolhas musicais e apresentar o conceito refinado. Aguardar autorização explícita para implementar. A versão funcional de referência é o commit `829bd4f`.
