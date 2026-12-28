# SPECTRUM · continuidade técnica

**Versão 1.1.1** · instrumento web autocontido em português. Este repositório registra o código, as decisões, os testes e o estado técnico necessários para retomar o desenvolvimento. Não armazene dados pessoais, vídeo da câmera ou projetos privados aqui.

O instrumento oferece controle por câmera local, mouse, toque e teclado, síntese Web Audio, seis ambientes e Sound Sculpting, assistência musical e estúdio. Projetos novos começam no Vibe Moves, com a resposta rápida ligada. Projetos importados de 1.0.1 preservam o modo Livre. VST3 e AU permanecem no plano.

## Onde paramos

| Item | Situação |
|---|---|
| Instrumento | [Abrir 1.1.1](https://executivelivemobile-tech.github.io/SPECTRUM-Rainbow-Synthesizer/app/) · referência anterior [829bd4f](https://github.com/executivelivemobile-tech/SPECTRUM-Rainbow-Synthesizer/commit/829bd4f451aab368094300985c864968dda2410b) |
| Parada e retomada | Ouvir toca uma vez sem sobrescrever a sessão. Esc encerra áudio e câmera. Silenciar fundo preserva as notas. Confira a [auditoria funcional](docs/AUDITORIA.md) antes de editar o transporte. |
| Decisão criativa | O deslocamento lateral da gaita percorre notas. Nos blocos sustentados o dedo desliza pela corda como no violino. Sopro e arco ficam fora do conceito. |
| Implementação | Blocos ativos leem os dedos no instante do ataque. Grade única ou dez grades individuais. Eixo horizontal escolhe a nota, vertical controla a intensidade. Toques curtos e deslizes contínuos. |
| Escolhas ajustáveis do protótipo | Pitch como primeira nota mais oitava. C3, escala maior, padrão Fluxo, timbre Luz de Seda e atração de 80% no repouso. A escolha artística final continua aberta. |
| Retomada musical | Trajetória e notas gravadas são distintas. Captura de uma volta, inversão, velocidade, isolamento e fixação. JSON mantém a tomada. Use Editar ao lado de Travessia para abrir as camadas. |
| Áudio | 12 timbres, MIDI com bend por gesto, WAV 16, 24 e float 32. [Medições e protocolo de escuta](docs/QUALIDADE-SONORA.md). A comparação com FL Studio e VSTis continua em aberto. |
| Atraso | Resposta rápida em Configurações → Latência. Pedido de 60 fps, último quadro disponível, até duas mãos, caminho de áudio com proteção de picos e medição local por etapa. |
| Próxima ação | Medir a latência do gesto ao som em hardware real, com uma e duas mãos. Comparar escuta em volumes iguais e testar roteamento para DAW. [Evidências](docs/TESTES.md). |

## Mapa de leitura

- [Plano musical](docs/VIBE-MOVES.md) para entender a interação.
- [Escolha do pitch](docs/PITCH.md) para retomar a conversa criativa e ouvir mentalmente as alternativas.
- [Histórico](docs/HISTORICO.md) para saber por que foram tomadas as decisões.
- [Engenharia](docs/ENGENHARIA.md) para encontrar módulos e limites da aplicação atual.
- [Testes](docs/TESTES.md) para reproduzir o que foi verificado.
- [Guia do instrumento](README.md) para tocar ou executar o projeto localmente.

## Retomada em cinco minutos

1. Leia este arquivo e [o registro técnico](docs/ENGENHARIA.md). Confira se existem alterações posteriores em [HISTORICO.md](docs/HISTORICO.md).
2. Abra o [guia de uso](README.md) e inicie o servidor a partir da pasta extraída. Use as versões empacotadas em `app/vendor/`. A prévia de nuvem pode expirar.
3. Em uma sessão limpa, teste Ouvir exemplo, Parar exemplo e Play sem contatos. Confirme o silêncio com o metrônomo desligado. Depois importe `Horizonte.json` pelo botão de pasta. Pressione Espaço. Confira 102 BPM, quatro compassos e quatro camadas. O arquivo `Horizonte.wav` é a referência exportada e o `.mid` serve para inspecionar as notas. Baixe qualquer trabalho atual antes de importar um exemplo.
4. Rode os testes conforme [docs/TESTES.md](docs/TESTES.md). Leia a cobertura e os limites, sobretudo de hardware.
5. Faça uma cópia versionada antes de mudar o projeto. Após cada mudança, atualize estado, decisões, testes, limitações e próximo passo. Entregue uma nova cópia portátil com esses registros.

## Câmera em 1.1.1

A imagem local aparece assim que o navegador libera o vídeo. O painel de erro diferencia bloqueio da janela incorporada, falta de dispositivos, negativa de permissão e falha de rastreamento. O modelo roda em worker e pode recorrer ao processo principal. Para empacotar em um arquivo único use `python3 portatil.py`. Valide com os testes de câmera antes de alterar os módulos.

## Validação de hardware em aberto

Validar a execução gestual em um notebook físico. Variar câmera, fundo e iluminação. Medir atrasos, notas falsas e taxa de perda por mão em ensaios de 60 segundos. Testar a volta ao quadro, cruzamento das mãos e desconexão no meio da gravação. Registrar navegador, sistema, condições, tamanho de amostra e percentis 50 e 95. Não inventar valores quando uma API omitir uma etapa.

Em seguida, comparar o desempenho do áudio e dos gráficos em dispositivos modestos e estressar 8 compassos com automação densa. Validar Web MIDI com DAW real. Rever a distribuição de canais por nota, mensagens de configuração de MPE, sincronização MIDI Clock e integração nativa. O objetivo futuro é uma camada DSP portável com testes de equivalência, empacotada como VST3/AU e validada em cada host.

## O que levar para outra IA

Envie o endereço do repositório e o identificador do commit ou o ZIP atualizado e, se estiver compondo, o JSON baixado pelo botão de salvar. A versão inclui os exemplos Horizonte e Travessia. A sessão privada atual reside no armazenamento do navegador até você exportá-la. O link temporário de prévia, sozinho, não transporta uma sessão nem garante conservação duradoura.

> Continue o SPECTRUM a partir do repositório ou da pasta anexada. Comece por CONTINUIDADE.md e confira o estado real do código, os documentos técnicos, as decisões e as evidências de teste. Preserve os trabalhos do usuário e a compatibilidade dos arquivos. Respeite as decisões ainda pendentes, priorize o próximo ponto aberto, valide cada alteração e atualize os registros de continuidade. Diferencie testes automáticos, observações em hardware e planos futuros. Responda em português.
