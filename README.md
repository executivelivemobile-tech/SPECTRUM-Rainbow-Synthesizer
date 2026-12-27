# SPECTRUM — Rainbow Synthesizer

Instrumento musical de navegador em português. Para retomar o desenvolvimento com outra IA, comece por [CONTINUIDADE.md](CONTINUIDADE.md).

[Abrir o instrumento no navegador](https://executivelivemobile-tech.github.io/SPECTRUM-Rainbow-Synthesizer/app/) · [Plano da próxima experiência musical](docs/VIBE-MOVES.md) · [Testes](docs/TESTES.md)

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

Clique no ícone de pasta e em **Ouvir Horizonte**. A música tem quatro camadas que você pode isolar e editar. Se já estiver compondo, salve o projeto primeiro. Para voltar à sessão anterior logo após abrir o exemplo, use **Loop Station → Desfazer**. Na pasta extraída há cópias em WAV, MIDI e JSON.

## Primeira sessão

1. Comece com volume baixo. Pressione **A S D F G H J K L Ç**. A última posição corresponde à tecla imediatamente à direita de L. Também é possível pressionar e arrastar a superfície. Subir aumenta a intensidade. Há suporte a múltiplos toques.
2. Mude o timbre, a escala e a oitava na faixa superior. Em **Sintetizador**, os ajustes valem para as próximas notas. Use **Ouvir timbre** para conferir. No rodapé escolha o modo de experiência. O modo muda escala, assistência, ambiente e articulação, mantendo a gravação.
3. Use **Ativar câmera** em localhost ou HTTPS e permita apenas vídeo. Faça uma pinça entre indicador e polegar. A posição do indicador escolhe a nota. Solte para silenciar. Use a outra mão aberta para variar o timbre e a segunda pinça para outra voz. Em **Configurações → Câmera**, selecione a mão dominante, calibre a pinça e ajuste a sensibilidade. Use luz uniforme e deixe a palma visível.
4. Escolha **Sound Sculpting** no menu Rainbow Ribbon. Estique, comprima e gire as mãos. As duas pinças paradas por cerca de um segundo congelam a textura. Abra as duas, mantendo as mãos no quadro, para ouvir a evolução. A perda do rastreamento tem prioridade sobre o congelamento.
5. Use **Assistência musical → Ritmo** para escolher resposta livre, quantização só na gravação ou estrita. Em 120 BPM uma semicolcheia dura 125 ms. Uma nota estrita pode esperar quase esse intervalo. Em **Harmonia**, escolha acordes, inversões e progressões.
6. Pressione o círculo vermelho, toque e pressione de novo para fechar a gravação. Espaço inicia ou para o transporte. Esc interrompe as vozes. Os 16 passos da tela principal alternam a tônica no compasso atual. Em **Loop Station** selecione uma camada para sobrepor, programe a bateria, edite as notas e guarde até três cenas. Reduzir compassos corta o trecho fora do novo limite. Desfazer recupera a versão anterior.
7. No botão de pasta, baixe o projeto JSON para preservar as cenas e editar depois. WAV gera um ciclo estéreo de 44,1 kHz e 16 bits. MIDI grava notas por canal, expressão e CC74. As duas exportações respeitam solo e mudo. Guarde o JSON antes de mudar de navegador ou de endereço. O armazenamento automático fica restrito à origem atual e à capacidade do navegador.

## Uso com DAW

Em **Configurações → MIDI**, conecte uma entrada ou saída reconhecida pelo navegador. Para uma DAW no mesmo computador, use uma porta MIDI virtual já instalada ou fornecida pelo sistema. Selecione no SPECTRUM a saída correspondente à entrada que a DAW monitora. Evite realimentar a porta na entrada do SPECTRUM. O modo de expressão usa canais por gesto, pressão e CC74. MIDI Learn associa um controle CC ao timbre. O arquivo MIDI pode ser importado diretamente na DAW.

Consulte [escopo e limitações](docs/ENGENHARIA.md) e [verificação](docs/TESTES.md) antes de usar ao vivo.
