# SPECTRUM — Rainbow Synthesizer

Instrumento musical de navegador em português. Para retomar o desenvolvimento com outra IA, comece por [CONTINUIDADE.md](CONTINUIDADE.md).

[Abrir o instrumento no navegador](https://executivelivemobile-tech.github.io/SPECTRUM-Rainbow-Synthesizer/app/) · [Vibe Moves](docs/VIBE-MOVES.md) · [Auditoria funcional](docs/AUDITORIA.md) · [Testes](docs/TESTES.md)

## Vibe Moves · 1.1.1

**Para começar em silêncio**, abra o instrumento em uma aba externa. Pressione **Esc** para parar o transporte, cortar os efeitos e desligar a câmera. Se já houver notas, **Silenciar fundo** mantém as camadas salvas e suspende o acompanhamento. Dê play novamente para improvisar. **Ouvir fundo** reativa as camadas. O metrônomo tem um botão próprio ao lado da gravação.

**Primeira frase em Dó maior.** Em Vibe Moves, escolha Pitch C, escala Maior, oitava 3 e ritmo Limpar. Marque 1, 5 e 9. Arraste de 13 até 16. Aperte Play e mantenha o mouse pressionado sobre Dó, Mi e Sol nos três primeiros ataques. No bloco comprido, deslize de Sol até Dó. A 120 BPM, você tem meio segundo entre ataques. O círculo vermelho inicia ou encerra uma tomada. Solte o mouse para ouvir a repetição e aperte Espaço para parar.

**Ouvir exemplo** move dedos virtuais por oito tempos na velocidade normal. Mude o ritmo para experimentar. **Parar exemplo** interrompe a prévia. Ao terminar, o próximo Play já usa seus dedos. A prévia também termina se você tirar o foco da aba.

1. Escolha o timbre, **Pitch** (primeira nota), **Oitava** e **Escala**. A esquerda é grave, a direita é aguda. Quanto mais alto estiver o dedo, mais forte soa a nota.
2. Clique nos blocos para acender ou apagar. Arraste do primeiro até o último para sustentar. Roxo claro inicia a nota, o traço prolonga o mesmo ataque. O contorno branco mostra onde o relógio está. O padrão de 16 blocos se repete a cada compasso.
3. Aperte **Play** ou Espaço. Pressione o mouse sobre uma cor, toque na tela, mantenha teclas de A até Ç pressionadas ou estenda os dedos com a câmera ligada. Não precisa de pinça. Sem dedo num ataque não nasce uma nota. Deslize durante um bloco longo e oscile de leve para fazer vibrato. Regule a afinação de repouso em **Trajetória**.
4. Em **Por dedo**, escolha o dedo a editar, marque o ritmo e abra **Trajetória** para atribuir timbre e oitava. D e E representam as mãos direita e esquerda. A grade compartilhada tem seu próprio padrão. Ambas respeitam os dedos ativos e o isolamento.
5. **Trajetória → Capturar** guarda uma volta com as posições até nos intervalos. Ao terminar, altere a escala, a direção, a velocidade ou a grade. **Fixar na camada** transforma o resultado em eventos da Loop Station. O botão vermelho grava diretamente o que tocar ao vivo. Eventos fixados permanecem iguais mesmo se o padrão mudar.
6. Guarde o JSON para continuar em qualquer navegador. Uma sessão carrega em controle ao vivo. Recupere o movimento em **Trajetória → Ouvir minha trajetória**. Antes de recombinar uma interpretação já fixada, silencie sua camada e selecione outra para evitar duplicação. No menu da pasta, WAV e MIDI incluem também a trajetória em reprodução na camada selecionada.

## Resposta no navegador

Em **Configurações → Latência**, a resposta rápida vem ligada em projetos novos. Use fone com fio ou a saída do computador, luz forte e uniforme, aba externa em primeiro plano e **Rastrear · uma mão** se for o suficiente. A opção de uma mão vale para a sessão e reinicia a câmera. A taxa máxima depende do dispositivo. Zere as medições e toque alguns compassos para comparar as medianas e o P95 no mesmo dispositivo.

O relógio de áudio marca os blocos. Aos 120 BPM cada passo reto dura 125 ms. Entrar depois do começo de um bloco exige esperar o próximo ataque aceso. Para escutar assim que tocar uma tecla ou a superfície, selecione **Livre**, sem quantização estrita nem arpejo. Para ouvir um início mais incisivo, experimente Solar Pluck ou reduza o ataque no sintetizador. Consulte [como interpretar os tempos](docs/TESTES.md).

## Câmera e versão portátil

Use o navegador do dispositivo que tem a câmera. Uma janela incorporada ou um computador remoto pode não ter acesso ao vídeo do dispositivo. Abra em uma aba externa, clique em **Ativar câmera** e conceda permissão. Verifique a imagem no canto superior direito. O acesso ao microfone não é solicitado. Se o navegador detectar mais de uma câmera, escolha a entrada em Configurações depois de conceder acesso.

O arquivo único `SPECTRUM.html` pode ser gerado com `python3 portatil.py`. Ele contém o instrumento, o modelo e o exemplo. Use um navegador moderno com suporte a DecompressionStream. Se o navegador limitar páginas locais, execute o servidor descrito abaixo. O HTML modular em `app/index.html` requer servidor.

## Abrir no computador

Extraia a pasta inteira. Com Python 3 instalado, execute na pasta que contém este arquivo.

```sh
python3 -m http.server 3000 --bind 127.0.0.1 --directory app
```

No Windows, também é possível usar `py -3` em lugar de `python3`. Abra [localhost:3000](http://localhost:3000) no Chrome ou Edge atualizado. Mantenha o terminal aberto enquanto toca. Use Ctrl+C para parar o servidor. O instrumento é estático e inclui modelo, código de visão, fontes e ícones. Não há etapa de compilação, cadastro ou chave de API. Abrir o HTML com duplo clique bloqueia os módulos em muitos navegadores.

## Ouvir um exemplo

Na pasta, **Ouvir Travessia** e **Ouvir Horizonte** tocam o arranjo uma vez, em separado. Clique em **Parar** ou feche a janela para encerrar. Ouvir preserva o projeto aberto. **Editar** abre as quatro camadas com a reprodução parada. Para restaurar a sessão imediatamente anterior, use **Loop Station → Desfazer**. Baixe uma cópia do seu JSON antes de trocar de projeto.

Se a versão anterior guardou uma das demonstrações intactas no navegador, a atualização tenta reconhecê-la e silencia o acompanhamento sem apagar as notas. Se você já alterou o arranjo, use **Silenciar fundo**. Para começar vazio, salve seu JSON e use **Pasta → Novo projeto → Começar do zero**.

**Silenciar fundo** é uma preferência local de execução. Para excluir camadas de um WAV ou MIDI, use M ou S na Loop Station. Se quiser só um gesto gravado, use **Trajetória → Ouvir minha trajetória** e deixe as demais camadas em M. A camada selecionada precisa estar audível.

## Modo Livre e estúdio

Clique em **Livre** para usar a experiência da versão anterior. O modo continua disponível nos projetos antigos e nas superfícies com geometria especial.

1. Comece com volume baixo. Pressione **A S D F G H J K L Ç**. A última posição corresponde à tecla imediatamente à direita de L. Também é possível pressionar e arrastar a superfície. Subir aumenta a intensidade. Há suporte a múltiplos toques.
2. Mude o timbre, a escala e a oitava na faixa superior. Em **Sintetizador**, os ajustes valem para as próximas notas. Use **Ouvir timbre** para conferir. No rodapé escolha o modo de experiência. O modo muda escala, assistência, ambiente e articulação, mantendo a gravação.
3. Use **Ativar câmera** em localhost ou HTTPS e permita apenas vídeo. Faça uma pinça entre indicador e polegar. A posição do indicador escolhe a nota. Solte para silenciar. Use a outra mão aberta para variar o timbre e a segunda pinça para outra voz. Em **Configurações → Câmera**, selecione a mão dominante, calibre a pinça e ajuste a sensibilidade. Use luz uniforme e deixe a palma visível.
4. Escolha **Sound Sculpting** no menu Rainbow Ribbon. Estique, comprima e gire as mãos. As duas pinças paradas por cerca de um segundo congelam a textura. Abra as duas, mantendo as mãos no quadro, para ouvir a evolução. A perda do rastreamento tem prioridade sobre o congelamento.
5. Use **Assistência musical → Ritmo** para escolher resposta livre, quantização só na gravação ou estrita. Em 120 BPM uma semicolcheia dura 125 ms. Uma nota estrita pode esperar quase esse intervalo. Em **Harmonia**, escolha acordes, inversões e progressões.
6. Pressione o círculo vermelho, toque e pressione de novo para fechar a gravação. Espaço inicia ou para o transporte. Esc interrompe as vozes. Os 16 passos da tela principal alternam a tônica no compasso atual. Em **Loop Station** selecione uma camada para sobrepor, programe a bateria, edite as notas e guarde até três cenas. Reduzir compassos corta o trecho fora do novo limite. Desfazer recupera a versão anterior.
7. No botão de pasta, baixe o projeto JSON para preservar as cenas e editar depois. WAV gera um ciclo estéreo em 44,1 kHz com PCM de 16 ou 24 bits ou ponto flutuante de 32 bits. MIDI grava notas por canal, expressão e CC74. As duas exportações respeitam solo e mudo. Guarde o JSON antes de mudar de navegador ou de endereço. O armazenamento automático fica restrito à origem atual e à capacidade do navegador.

## Uso com DAW

Em **Configurações → MIDI**, conecte uma entrada ou saída reconhecida pelo navegador. Para uma DAW no mesmo computador, use uma porta MIDI virtual já instalada ou fornecida pelo sistema. Selecione no SPECTRUM a saída correspondente à entrada que a DAW monitora. Evite realimentar a porta na entrada do SPECTRUM. O Vibe Moves transmite a curva de pitch bend por gesto, pressão, CC11 e CC74. Configure o receptor para canais independentes e bend de ±48 semitons. Um acorde de um dedo partilha a curva daquele gesto. A compatibilidade depende do host e do instrumento. Não há plugin nativo nesta versão. MIDI Learn associa um controle CC ao timbre. O arquivo MIDI pode ser importado diretamente na DAW.

Consulte [escopo e limitações](docs/ENGENHARIA.md) e [verificação](docs/TESTES.md) antes de usar ao vivo.
