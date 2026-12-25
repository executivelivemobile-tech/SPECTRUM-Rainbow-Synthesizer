# SPECTRUM · continuidade técnica

**Versão 1.0.1** · instrumento web autocontido em português. Este repositório registra o código, as decisões, os testes e o estado técnico necessários para retomar o desenvolvimento. Não armazene dados pessoais, vídeo da câmera ou projetos privados aqui.

O instrumento oferece controle por câmera local, mouse, toque e teclado, síntese Web Audio, seis ambientes e Sound Sculpting, assistência musical e estúdio. O padrão é som imediato com quantização só na gravação. VST3 e AU fazem parte do plano futuro.

## Retomada em cinco minutos

1. Leia este arquivo e [o registro técnico](docs/ENGENHARIA.md). Confira se existem alterações posteriores em [HISTORICO.md](docs/HISTORICO.md).
2. Abra o [guia de uso](README.md) e inicie o servidor a partir da pasta extraída. Use as versões empacotadas em `app/vendor/`. A prévia de nuvem pode expirar.
3. Em uma sessão limpa, importe `Horizonte.json` pelo botão de pasta. Pressione Espaço. Confira 102 BPM, quatro compassos e quatro camadas. O arquivo `Horizonte.wav` é a referência exportada e o `.mid` serve para inspecionar as notas. Baixe qualquer trabalho atual antes de importar um exemplo.
4. Rode os testes conforme [docs/TESTES.md](docs/TESTES.md). Leia a cobertura e os limites, sobretudo de hardware.
5. Faça uma cópia versionada antes de mudar o projeto. Após cada mudança, atualize estado, decisões, testes, limitações e próximo passo. Entregue uma nova cópia portátil com esses registros.

## Câmera em 1.0.1

A imagem local aparece assim que o navegador libera o vídeo. O painel de erro diferencia bloqueio da janela incorporada, falta de dispositivos, negativa de permissão e falha de rastreamento. O modelo roda em worker e pode recorrer ao processo principal. Para empacotar em um arquivo único use `python3 portatil.py`. Valide com os testes de câmera antes de alterar os módulos.

## Próxima frente prioritária

Validar a execução gestual em um notebook físico. Variar câmera, fundo e iluminação. Medir atrasos, notas falsas e taxa de perda por mão em ensaios de 60 segundos. Testar a volta ao quadro, cruzamento das mãos e desconexão no meio da gravação. Registrar navegador, sistema, condições, tamanho de amostra e percentis 50 e 95. Não inventar valores quando uma API omitir uma etapa.

Em seguida, comparar o desempenho do áudio e dos gráficos em dispositivos modestos e estressar 8 compassos com automação densa. Validar Web MIDI com DAW real. Rever a distribuição de canais por nota, mensagens de configuração de MPE, sincronização MIDI Clock e integração nativa. O objetivo futuro é uma camada DSP portável com testes de equivalência, empacotada como VST3/AU e validada em cada host.

## O que levar para outra IA

Envie o endereço do repositório e o identificador do commit ou o ZIP atualizado e, se estiver compondo, o JSON baixado pelo botão de salvar. O ZIP inicial inclui a música de exemplo. A sessão privada atual reside no armazenamento do navegador até você exportá-la. O link temporário de prévia, sozinho, não transporta uma sessão nem garante conservação duradoura.

> Continue o SPECTRUM a partir da pasta anexada. Comece por CONTINUIDADE.md e confira o estado real do código, os documentos técnicos, as decisões e as evidências de teste. Preserve os trabalhos do usuário e a compatibilidade dos arquivos. Priorize o próximo ponto ainda aberto, valide cada alteração e atualize os registros de continuidade. Diferencie testes automáticos, observações em hardware e planos futuros. Responda em português.
