# SPECTRUM · critérios de qualidade sonora

**Meta de produto confirmada.** O músico deve poder escolher o SPECTRUM pela qualidade do som e pela expressividade do gesto em uma produção no FL Studio. A referência inclui os instrumentos nativos dessa estação e VSTis de alto nível. A comparação auditiva continua pendente. Este documento define um plano de avaliação para a próxima versão.

## Evidências da versão 1.1.0

O timbre solista Luz de Seda combina dois espectros de cordas, ataque dinâmico, ressonância de corpo e uníssono estéreo. No primeiro teste em mono, dois osciladores simétricos enfraqueceram o fundamental no final do Sol. A revisão deu 66% do peso ao oscilador central e 17% a cada lateral. O teste de regressão exige presença do fundamental e erro inferior a 1 Hz nas janelas analisadas.

Em Chromium, tests/pitch.py encontrou 130,88 e 164,86 Hz no início e 130,88 e 195,99 Hz no final do trecho, com e sem os efeitos. O Dó se manteve e o Mi chegou ao Sol. A curva de bend passou de zero para 300 cents no segundo gesto. Isso verifica os pontos de chegada deste ensaio e a independência da primeira voz.

O exemplo **Travessia**, produzido em app/travessia.js, traz quatro compassos a 96 BPM. A primeira camada veio de uma trajetória sintética de 512 instantes. As outras contêm acordes e teclas, baixo e bateria. O WAV PCM24 de 10 segundos exportado com resposta rápida mediu −24,3 LUFS integrados e −11,1 dBTP em FFmpeg com EBU R128. O nível deixa margem para mixagem. O instrumento também entrega PCM16 e float32.

A transmissão e o arquivo MIDI incluem a curva de pitch bend por gesto, pressão, CC11 e CC74. A validação usou porta simulada e leitura de arquivo. Restam o teste com DAW, a comparação cega em volume equivalente e as medições acústicas. A qualidade relativa a plugins comerciais permanece sem avaliação.

## Primeiro teste de escuta

Imagine dois dedos sustentando Dó e Mi. Um deles desliza de Mi até Sol, cresce em intensidade e faz um vibrato curto. O outro mantém o Dó estável. Ao soltar o dedo que fez o vibrato, o Dó continua. A frase termina com dois ataques curtos nos blocos marcados.

Verificar se é possível ouvir cada voz, se o Sol chega sem degraus ou ataques extras e se a afinação do Dó permanece imóvel. Repetir com o som seco, com os efeitos do timbre, depois de reabrir o projeto e por fim em um instrumento externo compatível. Esse teste reúne a principal diferença entre o SPECTRUM e um teclado convencional.

## Duas capacidades complementares

1. **Timbres próprios.** O instrumento deve soar bem sozinho. Começar com poucas vozes cuidadosamente desenhadas, com identidade própria, resposta expressiva e equilíbrio de volume. A versão no navegador deve funcionar sem uma DAW.
2. **Interpretação em instrumentos externos.** Permitir que o músico use os VSTis que já possui dentro do FL Studio ou de outra DAW. Avaliar o caminho completo da câmera até o áudio, incluindo roteamento, pitch bend independente por voz, faixa de bend compatível, expressão, pressão e finalização das notas. Registrar limitações de cada plugin e host. Uma saída MIDI convencional com canal compartilhado não garante afinação independente.

## Referências sugeridas para a comparação

| Família | Possíveis referências | O que ouvir |
|---|---|---|
| Solista expressivo | Sytrus, Serum ou Vital | Deslizamento lento e rápido, vibrato delicado, transição entre registros, aspereza nos agudos |
| Baixo | 3x Osc, Serum ou Vital | Ataque, definição das notas curtas, peso do grave, estabilidade em mono e espaço para o bumbo |
| Teclas | FLEX ou Pigments | Diferença entre toque suave e forte, articulação dos acordes e naturalidade do decaimento |
| Textura e acordes | Harmor, Pigments ou Omnisphere | Evolução, separação das vozes, largura estéreo e compatibilidade mono |

Os nomes são exemplos de instrumentos para avaliar a mesma função musical. Definir timbres comparáveis e registrar as versões usadas. O artista pode preferir referências diferentes por estilo.

## Protocolo proposto

1. **Fixar a interpretação.** Usar a mesma frase, andamento, intensidades e curvas de gesto. Até a captura de trajetórias estar pronta, usar notas e curvas controladas. Guardar a interpretação para retestes. Usar Horizonte como segundo cenário, em contexto de arranjo.
2. **Separar timbre de efeitos.** Fazer uma rodada seca e outra com o som completo. Usar o mesmo formato de áudio, sem processamento extra no master. Igualar o volume percebido por ganho constante, mirando diferença de até 0,5 LU em frases de duração adequada. Conferir de ouvido os ataques curtos e evitar saturação. Aumentar o volume não conta como melhoria.
3. **Ouvir às cegas.** Alternar a ordem de A e B sem revelar a fonte. Avaliar definição, dinâmica, naturalidade do movimento, presença na mixagem e preferência. Incluir a opção de empate. Ouvir em fones e monitores, em estéreo e mono. Guardar avaliações antes de revelar as fontes.
4. **Testar em carga.** Repetir os gestos em registros graves e agudos, com acordes densos, trocas rápidas, câmera ativa e loops. Verificar estalos, notas presas, cortes de cauda, ruídos de modulação, aliasing e variações de atraso. Medir separadamente câmera, reconhecimento, agendamento e saída. Comparar reprodução ao vivo com o WAV exportado.
5. **Decidir por família.** Para cada timbre, registrar o par de referência, o material ouvido, o ambiente, o número de ouvintes e repetições, as preferências e os defeitos reproduzíveis. Corrigir falhas audíveis e repetir comparações desfavoráveis. Uma preferência por um timbre específico não demonstra superioridade universal.

## O que sabemos sobre a versão 1.0.1

- A revisão de `app/audio.js` identificou síntese Web Audio, efeitos e compressor na soma. O exportador grava WAV PCM estéreo em 44,1 kHz e 16 bits. Avaliar também saída de 24 bits ou ponto flutuante para mixagem futura. A profundidade de bits, sozinha, não determina a qualidade de um timbre.
- Em `app/clock.js`, o MIDI exportado usa notas arredondadas e CC11 e CC74. A saída expressiva ao vivo envia pressão de canal e CC74. Nenhum dos dois caminhos transmite hoje a curva de pitch bend do gesto. O formato de projeto conserva os pontos de afinação capturados pelo motor interno. A primeira prioridade técnica proposta é preservar o movimento por voz na ida para a DAW.
- Medição por FFmpeg com EBU R128 e pico verdadeiro do [exemplo Horizonte](../Horizonte.wav) de 9,41 s, em estéreo, 44,1 kHz e 16 bits. Volume integrado de −25,5 LUFS e pico verdadeiro de −12,2 dBTP. O trecho tem margem de nível. Essa medição não avalia naturalidade nem comprova equivalência com VSTis.
- Não há resultado de escuta cega ou ensaio com FL Studio e plugins externos nesta revisão. Esse registro anterior explica a prioridade dada à voz solista em 1.1.0.
