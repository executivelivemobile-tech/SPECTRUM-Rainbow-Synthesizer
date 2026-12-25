# Engenharia e escopo · 1.0.1

## Fluxo

A superfície e o teclado chamam o mesmo interpretador musical usado pelos gestos. Entradas disparam eventos em tempos de semínima. O motor converte os tempos usando o relógio de áudio. A camada de desenho recebe um retrato do estado, incluindo o espectro e as vozes. Uma queda de taxa gráfica não altera o BPM especificado. Tarefas longas na interface ainda podem atrasar a próxima janela de agendamento.

| Arquivo em app | Responsabilidade |
| --- | --- |
| index.html, style.css, icons.js, logo.svg | Estrutura acessível, leiaute, ícones Lucide e identidade |
| main.js | Estado da sessão, diálogo, controles, entradas, cenas, histórico, validação e arquivos |
| music.js | Escalas, vozes, progressões, grade rítmica e tabela de timbres |
| clock.js | Agenda antecipada, voz por entrada, gravação, reprodução, saída e exportação MIDI |
| audio.js | Rack Web Audio compartilhado pela reprodução e pelo renderizador offline |
| camera.js, vision.js, vision-worker.js | Permissão, quadros, inferência, associação das mãos e gestos |
| surface.js, draw-worker.js | Geometria das regiões, brilhos, esfera, partículas, espectro e desenho com OffscreenCanvas |
| vendor | Dependências locais com respectivas licenças e modelo de detecção |

## Fases implementadas e fronteiras

**01 · Touchless.** MediaPipe Hand Landmarker em worker clássico, com alternativa no processo principal, CPU/WASM, até duas mãos e 21 marcos por mão. O vídeo é solicitado sem áudio. Um quadro por vez evita uma fila de imagens velhas. O próprio worker fecha o ImageBitmap. A mão é associada pelo pulso anterior e pelo lado estimado. O espelhamento converte a imagem em coordenadas de execução. Medem-se abertura, ângulo, tamanho aparente, velocidade, aceleração e distância entre mãos. A profundidade é relativa. A pinça usa distância em tela normalizada pelo comprimento da palma. A calibração usa 20 quadros. Existe suavização por velocidade, zona morta, confirmação por 48 ms, histerese de abertura e margem de troca entre notas. Ausência de uma mão por mais de 135 ms solicita liberação. Um verificador periódico cobre interrupção dos resultados após 330 ms. O encerramento do vídeo solta as vozes. Ocultar a aba para a câmera e o transporte. Reverb e eco podem decair após soltar a nota.

A mão dominante define a referência da rotação da esfera. As duas mãos tocam independentemente. No modo normal a segunda altera o timbre pela altura. A esfera combina distância, ângulo, filtro e movimento fino. Apertar as pinças por cerca de 850 ms com pouca velocidade congela as vozes. Soltar dentro do quadro executa uma evolução curta. A câmera convencional não recupera articulações ocultas com certeza. Dedos são rastreados, mas ainda não há dez vozes independentes, uma por dedo.

**02 · Intelligence.** Dez escalas, tom, oitava, tônica, terças, tríades, sétimas, nonas, oitavas, três progressões e inversões por menor deslocamento. Grade em 4/4, 40–240 BPM, divisões binárias e tercinas de colcheia e semicolcheia. Swing e groove deslocam a grade. Humanização afeta repetições e reprodução ao vivo. O arpejador percorre acordes ou um desenho de tônica, quinta e oitava. O modo Experimental permite altura contínua. A assistência é determinística e editável.

O agendador consulta AudioContext.currentTime a cada 18 ms e antecipa 85 ms. Não depende de requestAnimationFrame. A correção só na gravação arredonda o início, preservando a duração tocada até o limite do ciclo. A escolha estrita espera a próxima célula. O relógio interno continua disponível para notas mesmo sem transporte. A alteração de BPM reinicia o transporte e conclui a tomada ativa.

**03 · Spectrum.** Rainbow Ribbon, Spectral Ocean e Sound Sculpting usam dez faixas verticais. Quantum Grid, Orbital, Constellation e Dual Universe escolhem o ponto mais próximo. Os pontos e rastros representam coordenadas reconhecidas. As linhas de energia também contêm movimento ambiente. A linha espectral lê o AnalyserNode. Há projeção de malha paramétrica em Canvas 2D com desenho em worker quando suportado. Não há cena volumétrica 3D nativa. O modelo visual é uma interpretação da execução, sem escala metrológica de decibéis.

**04 · Sound.** Onze timbres originais incluindo um kit de cinco peças. Síntese aditiva e tabela de ondas com PeriodicWave, mistura de dois espectros, subtrativa, FM, híbrida, corda por realimentação discreta, banco de amostras sintéticas por região e textura granular pré-calculada. Cada voz usa envelope ADSR, filtro e ganho. As fontes por oscilador podem usar uníssono, desafinação e glide. Modulação por LFO e gesto com destino selecionável. A mistura opcional entre timbres roda duas vozes com ganhos de potência constante. Sem importação de bancos de terceiros ou edição livre de tabelas nesta versão. Teto de 48 grupos de vozes em tempo real, com remoção dos mais antigos. Barramentos de efeitos globais com reverberação por convolução de impulso sintetizado, eco no andamento e compressor na soma. O tempo do eco é global.

**05 · Studio.** Quatro camadas, até 8 compassos, 3 cenas, 24 estados de histórico em memória para operações de gravação e edição. Mudo, solo, volume, overdub, edição de eventos e sequenciador de bateria. A automação de intensidade, timbre, filtro e afinação acompanha notas sustentadas. O disparo repetido registra cada ataque. O histórico não cobre cada controle e não persiste após recarga. Cenas carregam com parada do transporte. A gravação é de eventos internos, sem captura de microfone.

WAV usa OfflineAudioContext por dois ciclos e conserva o segundo para incluir caudas. Formato PCM16 estéreo, 44.100 Hz, sem metrônomo. O custo cresce com polifonia, número de eventos e duração. MIDI tipo 0 em 480 PPQ, canais por camada, canal 10 para bateria, notas arredondadas, CC11 e CC74. O arquivo não transporta síntese, efeitos ou toda a expressão de afinação. Os parâmetros internos permanecem no JSON.

Web MIDI aceita portas existentes, CC Learn de timbre e saída de notas. A expressão por canal envia pressão e CC74 por gesto. Há limitações de alocação de canais em acordes e sobreposição. A configuração MPE integral, MIDI Clock externo, drivers de portas virtuais próprios, plugins VST3/AU e ensaio de compatibilidade com hosts permanecem no plano. A integração atual com DAWs usa arquivo MIDI ou uma porta exposta pelo sistema.

## Contrato de dados

O arquivo versionado contém `version: 1`, `project`, `scenes` e, se aprendido, `mapping`. O objeto do projeto segue `initial()` de music.js. Uma camada contém nome, ganho, solo, mudo e eventos. Cada evento guarda `notes` em números MIDI, `start` e `dur` em tempos, cópia de `patch`, `x` de intensidade, `m` de mistura, `b` em cents, `filter` relativo e `auto` com deslocamentos `dt`. Uma cena contém um projeto sem cenas internas. A chave de armazenamento é `spectrum.v1`. Para evoluir o contrato, crie migração explícita e mantenha Horizonte.json como teste de compatibilidade.

## Dependências

MediaPipe Tasks Vision 0.10.22-rc.20250304 e modelo oficial [Hand Landmarker float16 v1](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) do Google. Consulte a [documentação e a ficha do modelo](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker). Código MediaPipe sob Apache 2.0. Ícones selecionados de Lucide 1.96.0, fontes Manrope e Space Grotesk via Fontsource. Os textos de licenças acompanham os arquivos em vendor. Todos os sons são gerados em código nesta entrega.
