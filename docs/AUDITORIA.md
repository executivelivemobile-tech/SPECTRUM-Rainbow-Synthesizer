# SPECTRUM 1.1.1 · auditoria funcional

**Conclusão.** É possível tocar, gravar, editar e exportar a primeira frase no Chromium testado. A prévia musical termina sozinha e o projeto permanece intacto. A câmera foi exercitada com vídeo de referência e marcos simulados. A execução física em palco e a comparação de qualidade com instrumentos profissionais continuam sem validação.

[Abrir o instrumento](https://executivelivemobile-tech.github.io/SPECTRUM-Rainbow-Synthesizer/app/) · [Reproduzir os testes](https://github.com/executivelivemobile-tech/SPECTRUM-Rainbow-Synthesizer/blob/main/docs/TESTES.md)

## Por que a demonstração continuava tocando

Na versão 1.1.0, ouvir Travessia podia colocar **114 eventos em quatro camadas** na sessão salva. O modo de gesto virtual ainda podia voltar no Play seguinte e a cadeia de eco mantinha sinal depois da parada. O problema era reproduzível mesmo sem câmera ou dedos.

Na versão 1.1.1, **Ouvir** toca uma vez em separado. **Editar** abre a música com o transporte parado. **Parar exemplo**, o quadrado de parada e **Esc** encerram a demonstração e as caudas dos efeitos. Esc também desliga a câmera. Um carregamento cancelado de Horizonte perde a autorização de iniciar o áudio.

A atualização reconhece pelo tamanho e pelo início das camadas os dois arranjos originais na sessão local antiga. Quando encontra uma correspondência, deixa o fundo silenciado e conserva as notas. Essa identificação é aproximada. Se um exemplo já foi modificado, use **Silenciar fundo** e depois Play. Para apagar uma sessão de propósito, baixe o JSON antes de escolher Novo projeto. O metrônomo é independente.

## O que foi verificado

Chromium 156 em Linux, Node 24 e Python 3.12 com Playwright e NumPy. Os testes usam sessões isoladas. As verificações no portátil usam o HTML único servido em localhost. Os resultados descrevem os cenários exercitados.

| Área | Resultado observado | Evidência |
|---|---|---|
| Parada e retorno ao vivo | O analisador ligado à saída detectou sinal antes da parada. Após 200 ms, 11 leituras a intervalos de 50 ms ficaram abaixo de 0,000001. Play sem dedos ficou silencioso com sessão vazia e metrônomo desligado. | stop.py |
| Exemplos, foco e sessão | Parar, Esc, Espaço, fim automático, perda de foco, fechar a pasta, cancelar carregamento, silenciar e recuperar as quatro camadas foram verificados. O JSON musical permaneceu igual ao inicial após apenas ouvir. | stop.py, test.py |
| Blocos e movimentos | Um ataque consulta a posição disponível na fronteira. A mesma trajetória produziu três sequências distintas. Arraste, pausa, dois dedos, intensidade, ataque sem contato, isolamento, inversão, velocidade e fixação passaram. | vibe.mjs, vibe.py |
| Afinação | Com e sem efeitos, a voz fixa ficou em 130,88 Hz. A outra foi de 164,86 a 195,99 Hz. Alvos de Dó3, Mi3 e Sol3 dentro de 1 Hz no trecho medido. | pitch.py, FFT sobre WAV float |
| Síntese | Os 12 timbres geraram áudio. Cada um dos 18 ajustes descritos abaixo alterou o sinal. Com ganho da camada ou da saída em zero, a energia medida foi zero, incluindo envios. | audit.py, test.py |
| Harmonia e relógio | Tônicas, escalas, acordes, progressão, inversões, arpejo pendular, quantização, swing e groove foram exercitados. Duas vozes mantiveram referências próprias para inversões e Glide. | music.mjs, vibe.mjs, test.py, audit.py |
| Interface | Seleção de 5 modos, 9 escalas, 12 tônicas e 7 superfícies. As 70 posições centrais retornaram a tecla esperada. Houve toque simulado e verificação de largura entre 320 e 1.440 px. | audit.py, gestures.py, touch.py, vibe.py, test.py |
| Loop Station | Gravação, sobreposição, bateria, transposição, início, duração, intensidade, timbre, volume, M/S, captura e recuperação de cena, exclusão, desfazer e refazer passaram. | audit.py, test.py |
| Projetos | Testados download, importação, recarga, projeto legado, cena e rejeição de tomada inválida. A exclusão agora atualiza o armazenamento mesmo com o painel aberto. | audit.py, vibe.py, test.py |
| Arquivos | WAV estéreo 44,1 kHz em PCM de 16 e 24 bits e float de 32 bits. Conferidos cabeçalhos, tamanho e amostras. O MIDI foi lido como eventos e comparado com a saída simulada. | test.py, vibe.py, vibe.mjs |
| MIDI ao vivo | Portas simuladas verificaram entrada, saída, nota ligada e desligada, aprendizado de CC, modulação, pressão, pitch bend, retorno ao centro e desconexão. Sem instrumento físico. | audit.py, vibe.mjs |
| Câmera e gestos | O detector real processou um quadro de referência repetido em vídeo, com duas mãos e oito dedos gravados. Testados worker, modo compatível e câmera no portátil. As dez identidades, os dois polegares, a calibração, o congelamento e a evolução foram exercitados com coordenadas sintéticas. | camera.py, gestures.py |
| Falhas de câmera | Testadas janela incorporada sem permissão, negativa do navegador, câmera ocupada ou ausente, cancelamento, liberação tardia e encerramento da faixa de vídeo. | camera_errors.py, touch.py, camera.py |
| Portátil | Repetidos gravação, trajetória, exportação, prévias, parada e detecção pelo HTML único em localhost. Acesso direto por arquivo local depende das permissões do navegador. | vibe.py, stop.py, camera.py |

### Como o som foi comparado

O teste de controles renderizou a mesma frase curta no motor Web Audio, alterando um parâmetro de cada vez em Aurora Keys. Foram testados ataque, decaimento, sustentação, liberação, reverberação, eco, profundidade e frequência do LFO, destino do LFO, destino do gesto, timbre, tempo do eco, ressonância, corte, uníssono, desafinação, Glide e mistura com outro timbre. A menor diferença RMS entre a referência e uma variação foi 0,000995 no canal esquerdo. O teste confirma efeito sobre o áudio. A qualidade artística exige escuta comparativa em volume igual. Os controles de oscilador têm escopo próprio e não se aplicam a todo tipo de fonte.

### Onde ainda pode haver atraso

Na execução de referência com câmera simulada de 25 fps, o tempo do quadro até o resultado teve mediana de **134,8 ms** com duas mãos e **90,7 ms** com uma. Os respectivos percentis 95 foram 219,7 e 150,0 ms. O atraso mediano na solicitação do ataque após a fronteira foi de 3,9 e 6,8 ms. O contador de passos vencidos ficou em zero nessas duas janelas com worker. A medição do impulso encontrou 6 ms de antecipação no compressor e 0 ms nessa etapa do caminho rápido. Os números variam com carga e dispositivo. Não some essas etapas para estimar a latência do gesto ao alto-falante.

No modo compatível, o reconhecimento divide a execução com a interface. Antes do ajuste, um ensaio mostrou oito dedos e gravou zero notas. Depois de dar prioridade à fronteira próxima, três repetições gravaram os oito dedos. Os contadores de passos vencidos registraram 2, 6 e 1 nas três janelas de diagnóstico, incluindo passos de pausa. O modo compatível continua sujeito a falhas de ritmo sob carga. Prefira o modo principal com uma mão, fone com fio e luz uniforme para reduzir o atraso.

## O que falta validar, em ordem de prioridade

1. **Execução física.** Medir o intervalo do gesto ao som no aparelho de destino. Testar uma e duas mãos por pelo menos 60 segundos, polegares, cruzamentos, pouca luz, saída do quadro e reconexão. Comparar quantos ataques faltam e quantos surgem por engano. Se persistirem perdas, separar o agendamento do processamento de vídeo.
2. **Navegadores e estabilidade.** Repetir no Android, iPhone, Safari, Firefox e Edge reais. Verificar sessões longas, aquecimento, troca de câmera, interrupção por chamada e exportação com alta polifonia. O teste de largura usa emulação.
3. **Produção musical.** Conferir os arquivos e uma porta física ou virtual em uma DAW, inclusive faixa de bend de ±48 semitons. Há 14 canais expressivos disponíveis. MPE completo, sincronismo MIDI Clock externo e versões VST3/AU continuam fora desta versão.
4. **Escuta.** Fazer comparação cega, com volume igual, do timbre e da resposta expressiva frente às referências desejadas. O teste de áudio digital não certifica equivalência ao FL Studio ou aos melhores VSTis.

## Exercício de verificação em 20 segundos

Abra a aba externa. Pressione Esc, silencie o fundo se houver camadas e desligue o metrônomo. Em Vibe Moves, escolha C, Maior e oitava 3. Em Ritmo, use Limpar. Ative 1, 5 e 9 e arraste de 13 a 16. Aperte Play. A grade deve avançar em silêncio até você segurar o mouse sobre as cores. Mova para a direita para subir a nota, para cima para aumentar a intensidade e deslize no último bloco. Pressione Espaço para encerrar.
