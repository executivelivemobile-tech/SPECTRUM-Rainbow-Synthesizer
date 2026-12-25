# Verificação da entrega 1.0.0

## Resultado observado

Execução no Linux com Chromium 156.0.8078.79 em modo headless, Playwright Python 1.62.0 e Node 24.22.3. O código da aplicação e os recursos foram extraídos de uma cópia ZIP e servidos em porta local separada. Os testes abaixo passaram. O teste de toque também foi executado na porta 3000.

| Verificação | Evidência |
| --- | --- |
| Teoria musical e tempo | Testes numéricos da ordenação da grade, arredondamento, acordes, inversões, mudo e solo. Em 120 BPM, próxima semicolcheia em 0,125 s no cenário de teste |
| Superfícies e timbres | Sete ambientes receberam cliques e todos os 11 timbres produziram sinal PCM com energia mensurável. O teste mede sinal e não avalia preferência sonora |
| Gravação | Uma tríade de Ré na escala de Dó maior produziu as notas MIDI 50, 53 e 57. Movimento de ponteiro gerou automação. O arpejo pendular estrito gravou múltiplos ataques com mistura de dois timbres |
| Estúdio | A bateria base gerou 26 eventos em 2 compassos. Desfazer, refazer, mudo, solo, cena, transposição, projeto novo, importação e recarga passaram. Projeto comparado integralmente. O exemplo pode ser desfeito |
| Exportação | WAV de teste com 176.400 quadros, dois canais e 44.100 Hz, sinal presente e sem saturação no caso testado. MIDI com cabeçalho, tamanho de trilha e marcador final verificados |
| Exemplo Horizonte | Arquivo de quatro compassos em 102 BPM, 92 eventos e aproximadamente 9,41 s. Exportado pelo próprio instrumento. Medição FFmpeg de pico em −12,2 dBFS e volume médio em −27,4 dBFS. MIDI formato 0 com 480 pulsos por semínima |
| Reconhecimento | Chromium com entrada de câmera simulada em Y4M. O modelo real executou em worker com WASM, detectou duas mãos na imagem de referência e desligou a câmera. O runtime emitiu avisos sobre projeção de região e tensores de feedback, sem erro impeditivo |
| Segurança gestual | Coordenadas sintéticas testaram confirmação da pinça, histerese, ausência, recuperação e interrupção. Não foi medida latência de uma câmera física |
| Acesso alternativo | Sem dispositivo de câmera, o controle retornou ao estado inicial. Toque e gravação funcionaram no Chromium com viewport móvel emulado de 390 × 844 |
| Leiaute | Sem excesso horizontal do documento nos tamanhos testados, entre 320 e 1.440 pixels de largura. Inspeção visual de telas do instrumento |

## Como repetir

Use o servidor do README em outro terminal, a partir da raiz extraída. A execução do app não requer os pacotes de teste. Para a suíte, instale Playwright Python, Node moderno e Chromium. Os scripts aceitam as variáveis opcionais `CHROME` para o caminho do executável e `URL` para outro servidor local. Os valores padrão são `/usr/bin/chromium` e `http://127.0.0.1:3000/`. Use os scripts apenas contra a sua cópia local.

```sh
node tests/music.mjs
python3 tests/test.py
python3 tests/touch.py
```

Para reproduzir a verificação independente do modelo, salve a imagem pública de exemplo do MediaPipe fora da pasta do app. A foto e o vídeo de teste não integram a entrega. Esse teste opcional exige FFmpeg.

```sh
curl -fsSL https://storage.googleapis.com/mediapipe-tasks/hand_landmarker/woman_hands.jpg -o hands.jpg
ffmpeg -i hands.jpg -vf "scale=426:640,pad=800:640:(ow-iw)/2:0,format=yuv420p" -frames:v 1 hands.y4m
python3 tests/camera.py hands.y4m
```

O gerador `node tests/demo.mjs` recria os dois arquivos Horizonte.json do pacote. Execute-o em uma cópia de trabalho se eles tiverem sido editados. Para gerar WAV e MIDI abra o exemplo e use o menu de projetos.

## Validação ainda necessária

Use fones em volume baixo. Teste a aproximação da pinça e a troca de nota primeiro sem DAW. Varie distância, luz, fundo e mão dominante. Verifique se não há notas presas ao interromper a câmera, ocultar a aba ou cruzar as mãos. Registre os tempos expostos em Configurações → Latência e use captura externa para medir a distância temporal entre gesto e som acústico. Teste controladores MIDI reais, MPE, monitores Bluetooth e sistemas operacionais alvo. A validação automática não comprova qualidade de palco, suporte universal ou ausência de defeitos.

## Atualização 1.0.1

A suíte de regressão passou após as mudanças na câmera. Use também `python3 tests/camera_errors.py` para simular bloqueio por política de iframe, permissão negada, câmera ocupada e cancelamento antes da resposta. O teste com Y4M passou no app modular e no HTML portátil servido em localhost. Verifica também dimensões do vídeo visível e encerramento da captura. Com `FALLBACK=1 python3 tests/camera.py hands.y4m` foi verificado o modo de compatibilidade no app modular. A abertura direta por file:// não pôde ser validada pela política do navegador gerenciado. Não há confirmação de funcionamento na câmera física do usuário nem na janela incorporada de cada plataforma.
