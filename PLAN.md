# PLAN.md — Tapa na Foto (Cyber-Slap Arena)

## Conceito
Mini-game web mobile-first, neon arcade cômico: toque na foto para dar tapas, zerar o HP, ganhar TapaCoins e comprar na loja.

## Arquivos
index.html, css/style.css, js/config-padrao.js (pronto), js/audio.js, js/store.js, js/game.js

## Requisitos
- Fotos: 3 padrão da config (com fallback desenhado), upload múltiplo, máximo 5, contador X/5, remover e trocar.
- Níveis: HP 100, 250, 500, 900 e crescente; a foto avança para a próxima da fila.
- Dano em 75%, 50% e 25%: curativos, galos, estrelinhas, vermelhidão, tremor elástico.
- HUD: nível, combo x2/x3, dano por toque, TapaCoins (por tapa e bônus de nível).
- Loja em abas, itens GRÁTIS ou com preço:
  - Armas: Mão Biônica (grátis), Chinelo Turbo (grátis), Luva Gigante, Martelo Sônico, Frigideira Espacial, Soco Meteoro. Cada uma com cursor, dano e impacto próprios.
  - Adesivos animados: Óculos Turn Down (grátis), Nariz de Palhaço (grátis), Coroa, Antenas Alien, Olhos Esbugalhados, Estrelinhas.
  - Sons: Tapa (grátis), Buzina (grátis), Boing, Grito, Explosão; e "Carregar Meu Áudio Externo".

## Arquitetura Detalhada
- **Loop `requestAnimationFrame`**:
  - Centraliza a atualização física e visual a 60fps constantes.
  - Atualiza posições, escalas, opacidades e tempo de vida de partículas ativas e animações de dano/tremor.
  - Evita gargalos de Garbage Collection reutilizando objetos e operando sem alocações dinâmicas no loop de renderização.

- **Pool Fixo de Partículas**:
  - Pré-aloca um array estático de instâncias de partículas reutilizáveis (slaps, estrelas, galos, números de dano flutuantes).
  - Gerencia índices de ativos/inativos para evitar `new` ou garbage collection excessivo durante toques rápidos (spam de cliques/taps).

- **Web Audio API com Fallback Sintetizado (`file://` safe)**:
  - Inicializa o `AudioContext` sob o primeiro gesto do usuário (clique/toque) para atender às políticas de autoplay de navegadores mobile/desktop.
  - Tenta carregar e decodificar arquivos de áudio externos (MP3/WAV).
  - Implementa um fallback robusto com osciladores (`AudioContext` oscillators e ruído branco filtrado) que sintetiza os efeitos sonoros (tapa, buzina, boing, grito, explosão) garantindo funcionamento perfeito mesmo abrindo diretamente via `file://`.

- **Revogação de ObjectURLs**:
  - Gerencia o ciclo de vida de URLs criadas via `URL.createObjectURL()` para fotos enviadas por upload.
  - Executa `URL.revokeObjectURL()` imediatamente ao remover uma foto da rotação ou ao substituir uma imagem existente, prevenindo vazamentos de memória (*memory leaks*).

- **Responsabilidades dos Módulos**:
  - `js/audio.js`: Gerenciamento completo de áudio, encapsulando `AudioContext`, carregamento de buffers, reprodução com controle de volume/pitch e o sintetizador de fallback para execução offline/file.
  - `js/store.js`: Gerenciamento de estado global e persistência (`localStorage`), controlando TapaCoins, itens comprados e equipados na loja (armas, adesivos, sons), fotos ativas e progresso de nível.
  - `js/game.js`: Orquestração do ciclo de vida do jogo, integração com o loop `requestAnimationFrame`, manipulação de eventos de toque/clique (`touch-action: manipulation`), gerenciamento do limite rígido de 5 fotos na rotação, aplicação de danos e estados visuais da foto (75%, 50%, 25% de HP).
