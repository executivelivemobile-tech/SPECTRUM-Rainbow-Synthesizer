# Registro de continuidade

## 1.1.1 · controle das prévias e auditoria

A reprodução de exemplo podia persistir na sessão e no transporte. A nova prévia usa uma passagem separada. Para trazer as camadas, escolha Editar na pasta. A parada descarta o grafo de efeitos e restaura o controle ao vivo. A preferência Silenciar fundo conserva a sessão e pode ser revertida. A migração tenta reconhecer os exemplos antigos sem remover eventos.

Os testes encontraram mais três problemas musicais. As inversões do Vibe Moves precisavam do acorde anterior por dedo. O Glide dependia de uma referência que se perdia na gravação. Uma exclusão de evento podia ficar sem persistência enquanto o painel estava aberto. A correção inclui esses fluxos e a desconexão MIDI. Camadas com volume zero ficam fora do envio de notas MIDI.

Um ensaio de compatibilidade detectou oito dedos e gravou zero eventos. Na rota síncrona, a câmera consulta o relógio e prioriza o próximo bloco quando necessário. As três repetições com vídeo gravaram oito dedos. Passos vencidos ainda ocorreram nessa alternativa. A calibração agora solta os contatos da câmera. A contagem correta no seletor é de nove escalas.

Os ensaios automatizados e a versão portátil passaram nos cenários da [auditoria](AUDITORIA.md). O próximo passo é medir atraso acústico e perdas em movimento real com uma e duas mãos, além de validar a saída com dispositivos MIDI e DAW. O material audiovisual de ensino e as cópias privadas são entregues separadamente.

## 1.1.0 · Vibe Moves e resposta rápida

Concluída a fase de refinamento, a interação nova passou a ser o padrão de projetos novos. A decisão central é separar o ritmo das posições. Clicar num bloco prepara o ataque. Quando ele chega, o motor lê os dedos disponíveis. A sustentação conserva a voz durante o deslocamento. A referência de pitch foi interpretada como primeira nota e oitava, com afinação ajustável ao parar. O modo Livre conserva a interpretação anterior de pinça e toque imediato.

O estado musical usa o formato 1 com extensão vibe e migração na abertura de projetos e cenas anteriores. O modo Por dedo inclui grades, timbres e registros individuais. O gesto de uma volta pode ser reprocessado, invertido, isolado e impresso numa camada. O áudio recebeu o timbre Luz de Seda, correção de cancelamento em mono, envios após fader, WAV PCM24 e float32 e proteção de picos com caminho rápido. A saída MIDI ganhou curvas de pitch bend por gesto. O exemplo Travessia pode ser reproduzido a partir do código e exportado no próprio instrumento.

A resposta rápida mede as etapas localmente. O ensaio com impulso isolou 6 ms de antecipação do compressor. O modo de uma mão reduziu o custo de reconhecimento no vídeo simulado. Há um limite prático de carga e passos vencidos podem ser ignorados. Os dados do painel não representam medição acústica. Confira [testes](TESTES.md) e [qualidade sonora](QUALIDADE-SONORA.md).

O próximo ensaio deve medir tempo até o som com câmera física e comparar timbres com referências em uma DAW. Verificar também polegares, cruzamento, oscilação em fronteiras de cor, dez dedos em carga, navegadores móveis reais, recepção de RPN e o limite de canais. Preservar os ensaios da versão anterior e a distinção entre aprovação de um conceito e valores iniciais ajustáveis.


## Direção sonora · instrumentos do FL Studio e VSTis

O refinamento incorporou a reutilização de trajetórias por dedo e uma meta de qualidade comparável aos instrumentos de referência. O [plano de escuta](QUALIDADE-SONORA.md) registra um teste com duas vozes, a medição de Horizonte e a ausência de pitch bend na transmissão e na exportação MIDI da versão 1.0.1. A comparação auditiva segue pendente. Apenas documentação.

## Confirmação do autor · dedos deslizando na corda

A referência ao violino foi esclarecida. Interessa o deslizamento dos dedos ao longo da corda. A proposta de ouvir esse percurso enquanto um bloco estiver sustentado está em discussão. A afinação no repouso continua aberta. Registro documental, sem alteração no instrumento ou teste de som.

## Correção do autor · movimento lateral

A referência da gaita é o deslocamento lateral entre as notas. A proposta de controlar sopro e aspiração está descartada. Esta correção prevalece sobre as hipóteses anteriores. A grade seleciona instantes do percurso e a interpretação do violino permanece em discussão. Apenas documentação.

## Refinamento · gaita e arco de violino

A referência ao violino levou à hipótese de distinguir blocos curtos de uma arcada longa. Um exercício de quatro tempos em [Vibe Moves](VIBE-MOVES.md#gaita-e-violino-no-mesmo-gesto) compara ataques rítmicos e um gesto contínuo. A posição do controle de sopro e a afinação durante o gesto seguem abertas. Esta revisão é conceitual, sem mudança no instrumento ou ensaio sonoro.

## Refinamento de Vibe Moves · discussão musical

Ficou decidido refinar a experiência antes de alterar o código. O [estudo de pitch](PITCH.md) compara três interpretações com o mesmo movimento. A referência posterior à gaita acrescentou a hipótese de duas notas por posição, com sopro e aspiração. A decisão sobre o pitch, a participação dos dedos e o comportamento entre blocos continua aberta. Nenhuma mudança na execução ou na gravação nesta etapa.

## Planejamento após 1.0.1 · Vibe Moves

A nova direção é marcar o ritmo antes de tocar. Cada bloco ativo lê a posição dos dedos para extrair as notas e suas intensidades. A implementação de referência grava a tônica quando se clica no bloco. O [plano](VIBE-MOVES.md) propõe separar os padrões rítmicos dos eventos gravados. A primeira validação deve provar que atravessar cores entre dois blocos não cria ataques extras.

O projeto recebeu orientação de retomada em AGENTS.md, um mapa de estado em CONTINUIDADE.md e critérios de aceitação. Esta etapa é documental. O código e o formato de projeto permanecem na versão 1.0.1. A interpretação de pitch e a autorização para iniciar a mudança ficam registradas no estado de continuidade.

## 1.0.1 · acesso à câmera

A prévia da câmera permanece no instrumento durante a execução. Ganharam mensagens específicas a negativa de permissão, a janela bloqueada, a ausência de dispositivo e a falha de inferência. O monitor apresenta o estado da detecção de mãos. O carregamento tem limite de espera e alternativa sem worker de visão. Uma captura autorizada depois de cancelar é fechada imediatamente. O script portatil.py gera uma distribuição local em HTML único.

## 1.0.0 · primeira entrega

**Objetivo e decisão.** Priorizaram-se resposta imediata, privacidade da câmera, sons originais e projeto legível por outras ferramentas. Foram escolhidos JavaScript com módulos ES e recursos locais para dispensar compilação e serviços remotos.

**Implementação.** As etapas Touchless, Intelligence, Spectrum, Sound e Studio estão reunidas em uma aplicação. A execução não exige uma conta. Os dados privados são locais. A organização e os limites estão em ENGENHARIA.md. A versão empacota fontes, ícones, MediaPipe, o modelo de mãos, testes e a composição Horizonte com seu gerador.

**Falhas observadas e correções.** Uma leitura logo após importar JSON encontrou o estado anterior enquanto a gravação automática aguardava 350 ms. A importação agora persiste o conteúdo imediatamente quando o armazenamento está disponível. Uma comparação posterior conferiu o objeto inteiro, inclusive após recarregar. A navegação e os controles excediam 320 px em telas pequenas. Foram ajustados os limites das colunas e os espaçamentos. O desenho foi transferido para um segundo worker nos navegadores compatíveis, com um quadro pendente por vez. A janela de agendamento usa o relógio de áudio independentemente do desenho.

**A retomar.** Registrar medições físicas de câmera, acústica e interoperabilidade MIDI. Rever a carga com projetos longos e a preservação de notas sustentadas através da borda do loop. Hoje o evento fica limitado ao fim do ciclo. Avaliar migração do armazenamento para IndexedDB e persistência de histórico. Não quebrar a importação do formato 1.

## Modelo para nova entrada

Registre versão, pedido, decisões e motivação, arquivos alterados, como reproduzir, evidências, riscos, migração do formato quando necessária e próximo passo. Atualize também CONTINUIDADE.md. Conserve as versões anteriores dos projetos musicais de teste.
