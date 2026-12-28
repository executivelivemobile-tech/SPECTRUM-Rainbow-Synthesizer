# Engenharia e escopo · 1.1.1

## Fluxo

A superfície e o teclado chamam o mesmo interpretador musical usado pelos gestos. Entradas disparam eventos em tempos de semínima. O motor converte os tempos usando o relógio de áudio. A camada de desenho recebe um retrato do estado, incluindo o espectro e as vozes. Uma queda de taxa gráfica não altera o BPM especificado. Tarefas longas na interface ainda podem atrasar a próxima janela de agendamento.

| Arquivo em app | Responsabilidade |
| --- | --- |
| index.html, style.css, icons.js, logo.svg | Estrutura acessível, leiaute, ícones Lucide e identidade |
| main.js | Estado da sessão, diálogo, controles, entradas, cenas, histórico, validação e arquivos |
| music.js | Escalas, vozes, progressões, grade rítmica e tabela de timbres |
| clock.js | Relógio de áudio, agenda antecipada de camadas, execução direta e gravação |
| vibe.js, moves-ui.js | Ataques e sustentações, amostras dos dedos, captura, reprodução, conversão em notas e controles |
| midi.js | Canais expressivos, comandos ao vivo e exportação |
| timing.js | Amostras de desempenho da sessão, mediana e P95 |
| travessia.js | Arranjo com trajetória sintética reprocessável |
| audio.js | Rack Web Audio compartilhado pela reprodução e pelo renderizador offline |
| camera.js, vision.js, vision-worker.js | Permissão, quadros, inferência, associação das mãos e gestos |
| surface.js, draw-worker.js | Geometria das regiões, brilhos, esfera, partículas, espectro e desenho com OffscreenCanvas |
| vendor | Dependências locais com respectivas licenças e modelo de detecção |

## Parada e exemplos

Clock mantém a sessão musical separada de song, o arranjo temporário da pasta. No Vibe Moves a fonte demo percorre 256 posições a 32 posições por tempo na velocidade padrão. Os exemplos são de uma passagem. A prévia de gesto deixa as camadas e o metrônomo de fora. Os dois tipos de prévia suprimem notas na saída MIDI. Os botões Editar e Fixar são as transferências explícitas para o projeto. Uma requisição pendente de Horizonte perde a validade ao fechar a janela ou iniciar outra ação.

Parar libera entradas, zera o estado de execução e descarrega o rack com uma rampa de 6 ms. O AudioContext e a resposta de impulso são reaproveitados. O próximo Play cria outra cadeia de efeitos. A preferência layersOn vale para a reprodução local e fica fora do JSON exportado. A migração busca as contagens e os primeiros eventos dos dois arranjos originais no armazenamento antigo. Pode deixar de reconhecer versões editadas. Nenhuma nota é removida pela migração.

## Vibe Moves e latência

O modo inicial usa uma grade de 16 semicolcheias por compasso, independente da quantização livre. Um temporizador de 4 ms consulta o relógio de áudio. Cada ataque usa a última posição disponível até a fronteira. Os contatos mantêm até 24 amostras recentes. Atrasos acima de 45 ms descartam o passo vencido para evitar rajadas. Trata-se de agendamento no processo principal, sujeito a interrupções. A agenda antecipada de 85 ms continua para eventos conhecidos.

Cada ataque cria uma voz com nível inicial pela coordenada vertical e uma nota da escala pela horizontal. Um prolongamento atualiza a curva de afinação, a intensidade e o timbre sem redisparar. A atração em repouso começa após 90 ms e aumenta por 160 ms. A câmera usa as pontas 4, 8, 12, 16 e 20 de cada mão e estima extensão por distâncias relativas. Os dedos 0 a 4 correspondem à direita, 5 a 9 à esquerda. O bloco de configuração 10 é a grade compartilhada. As vozes de dois dedos em uníssono ficam separadas para permitir trajetórias divergentes.

A captura registra 32 instantes por semínima por uma volta. Cada instante traz zero a dez triplas de dedo, posição horizontal e vertical. Uma linha vazia preserva a ausência. A duração do gesto independe de mudanças posteriores no tamanho do loop. É possível percorrê-lo em sentido inverso ou a meia velocidade ou ao dobro. A função freeze executa o motor com tempo simulado para imprimir uma volta no projeto ou na exportação. A reprodução ao vivo e a renderização podem amostrar as curvas em instantes ligeiramente distintos.

A resposta rápida usa AudioContext interativo, solicita 60 fps e tenta MediaStreamTrackProcessor com fila de um quadro e inferência em worker. Se indisponível, recorre ao quadro do elemento de vídeo. Na alternativa com reconhecimento no processo principal, o relógio é consultado antes de iniciar a inferência. Se a próxima fronteira estiver perto, o reconhecimento é adiado uma vez, por até cerca de 115 ms, para priorizar o ataque. Essa alternativa ainda pode perder passos com carga elevada. Resultados com mais de 330 ms de processamento são descartados. A suavização dos gestos responde à velocidade de cada ponto. O desenho do espectro é simplificado enquanto a câmera está ativa. O áudio usa suavização de 5 ms em lugar de 18 ms e proteção de picos por curva suave sem a antecipação do compressor. A curva é linear até amplitude de 0,7. O modo de uma mão é opcional e local à sessão. A medição do tempo de captura depende dos metadados do navegador, que frequentemente estão ausentes.

## Fases implementadas e fronteiras

**01 · Touchless.** MediaPipe Hand Landmarker em worker clássico, com alternativa no processo principal, CPU/WASM, até duas mãos e 21 marcos por mão. O vídeo é solicitado sem áudio. Um quadro por vez evita uma fila de imagens velhas. O próprio worker fecha o ImageBitmap. A mão é associada pelo pulso anterior e pelo lado estimado. O espelhamento converte a imagem em coordenadas de execução. Medem-se abertura, ângulo, tamanho aparente, velocidade, aceleração e distância entre mãos. A profundidade é relativa. A pinça usa distância em tela normalizada pelo comprimento da palma. A calibração usa 20 quadros. Existe suavização por velocidade, zona morta, confirmação por 48 ms, histerese de abertura e margem de troca entre notas. Ausência de uma mão por mais de 135 ms solicita liberação. Um verificador periódico cobre interrupção dos resultados após 330 ms. O encerramento do vídeo solta as vozes. Ocultar a aba para a câmera e o transporte. Reverb e eco podem decair após soltar a nota.

A mão dominante define a referência da rotação da esfera. As duas mãos tocam independentemente. No modo normal a segunda altera o timbre pela altura. A esfera combina distância, ângulo, filtro e movimento fino. Apertar as pinças por cerca de 850 ms com pouca velocidade congela as vozes. Soltar dentro do quadro executa uma evolução curta. A câmera convencional não recupera articulações ocultas com certeza. O esquema de pinça descrito acima é do modo Livre. Vibe Moves trata até dez dedos de forma independente.

**02 · Intelligence.** Nove escalas, tom, oitava, tônica, terças, tríades, sétimas, nonas, oitavas, três progressões e inversões por menor deslocamento. Grade em 4/4, 40–240 BPM, divisões binárias e tercinas de colcheia e semicolcheia. Swing e groove deslocam a grade. Humanização afeta repetições e reprodução ao vivo. O arpejador percorre acordes ou um desenho de tônica, quinta e oitava. O modo Experimental permite altura contínua. A assistência é determinística e editável.

O agendador consulta AudioContext.currentTime a cada 18 ms e antecipa 85 ms. Não depende de requestAnimationFrame. A correção só na gravação arredonda o início, preservando a duração tocada até o limite do ciclo. A escolha estrita espera a próxima célula. O relógio interno continua disponível para notas mesmo sem transporte. A alteração de BPM reinicia o transporte e conclui a tomada ativa.

**03 · Spectrum.** Rainbow Ribbon, Spectral Ocean e Sound Sculpting usam dez faixas verticais. Quantum Grid, Orbital, Constellation e Dual Universe escolhem o ponto mais próximo. Os pontos e rastros representam coordenadas reconhecidas. As linhas de energia também contêm movimento ambiente. A linha espectral lê o AnalyserNode. Há projeção de malha paramétrica em Canvas 2D com desenho em worker quando suportado. Não há cena volumétrica 3D nativa. O modelo visual é uma interpretação da execução, sem escala metrológica de decibéis.

**04 · Sound.** Doze timbres originais incluindo um kit de cinco peças. Síntese aditiva e tabela de ondas com PeriodicWave, mistura de dois espectros, subtrativa, FM, híbrida, corda por realimentação discreta, banco de amostras sintéticas por região e textura granular pré-calculada. Cada voz usa envelope ADSR, filtro e ganho. As fontes por oscilador podem usar uníssono, desafinação e glide. Modulação por LFO e gesto com destino selecionável. A mistura opcional entre timbres roda duas vozes com ganhos de potência constante. Sem importação de bancos de terceiros ou edição livre de tabelas nesta versão. Teto de 48 grupos de vozes em tempo real, com remoção dos mais antigos. Barramentos de efeitos globais com reverberação por convolução de impulso sintetizado, eco no andamento e compressor ou curva de proteção na soma. O fader da camada controla também os envios. O tempo do eco é global.

**05 · Studio.** Quatro camadas, até 8 compassos, 3 cenas, 24 estados de histórico em memória para operações de gravação e edição. Mudo, solo, volume, overdub, edição de eventos e sequenciador de bateria. A automação de intensidade, timbre, filtro e afinação acompanha notas sustentadas. O disparo repetido registra cada ataque. O histórico não cobre cada controle e não persiste após recarga. Cenas carregam com parada do transporte. A gravação é de eventos internos, sem captura de microfone.

WAV usa OfflineAudioContext por dois ciclos e conserva o segundo para incluir caudas. Formatos estéreo PCM16, PCM24 e float32 de 44.100 Hz, sem metrônomo. O PCM reduz picos acima de 0,98 com um fator de ganho único. O custo cresce com polifonia, número de eventos e duração. MIDI tipo 0 em 480 PPQ, canais por camada, canal 10 para bateria, notas arredondadas, CC11 e CC74. Quando existem gestos expressivos, os eventos melódicos usam até 14 canais independentes, com RPN 0 em ±48 semitons, pitch bend, pressão, CC11 e CC74. As notas de um mesmo acorde compartilham o canal do gesto. O arquivo MIDI recusa excesso de polifonia, a saída ao vivo omite gestos excedentes. Não transporta áudio nem efeitos. Os parâmetros internos permanecem no JSON.

Web MIDI aceita portas existentes, CC Learn de timbre e saída de notas. A expressão por canal envia pressão e CC74 por gesto. Há limitações de alocação de canais em acordes e sobreposição. A configuração MPE integral, MIDI Clock externo, drivers de portas virtuais próprios, plugins VST3/AU e ensaio de compatibilidade com hosts permanecem no plano. A integração atual com DAWs usa arquivo MIDI ou uma porta exposta pelo sistema.

## Contrato de dados

O arquivo versionado contém `version: 1`, `project`, `scenes` e, se aprendido, `mapping`. O objeto do projeto segue `initial()` de music.js. Uma camada contém nome, ganho, solo, mudo e eventos. Cada evento guarda `notes` em números MIDI, `start` e `dur` em tempos, cópia de `patch`, `x` de intensidade, `m` de mistura, `b` em cents, `filter` relativo e `auto` com deslocamentos `dt`. O campo vibe contém modo, grades, seleção, perfil de resposta, magnetismo, velocidade, direção e tomada. Eventos novos podem ter finger e from. O segundo campo guarda a altura inicial em números MIDI para o Glide dos osciladores. A inversão usa o acorde anterior do mesmo dedo. Um projeto ou cena da versão 1 sem vibe recebe configuração Livre na importação. Uma cena contém um projeto sem cenas internas. A chave de armazenamento é `spectrum.v1`. Para evoluir o contrato, crie migração explícita e mantenha Horizonte.json como teste de compatibilidade.

## Dependências

MediaPipe Tasks Vision 0.10.22-rc.20250304 e modelo oficial [Hand Landmarker float16 v1](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) do Google. Consulte a [documentação e a ficha do modelo](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker). Código MediaPipe sob Apache 2.0. Ícones selecionados de Lucide 1.96.0, fontes Manrope e Space Grotesk via Fontsource. Os textos de licenças acompanham os arquivos em vendor. Todos os sons são gerados em código nesta entrega.
