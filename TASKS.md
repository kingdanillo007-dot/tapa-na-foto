# TASKS.md

- [x] Estrutura de pastas, AGENTS.md, PLAN.md inicial e js/config-padrao.js
- [x] Planejamento e Arquitetura detalhada no PLAN.md (Manager)
- [x] Implementação - Infraestrutura Base (`index.html`, `css/style.css` com animações e `touch-action: manipulation`)
- [x] Implementação - Módulo de Estado e Persistência (`js/store.js`: TapaCoins, inventário, limite máximo de 5 fotos, salvamento em `localStorage`)
- [x] Implementação - Módulo de Áudio com Fallback (`js/audio.js`: Web Audio API, carregamento e sintetizador file:// safe)
- [x] Implementação - Módulo Principal do Jogo e Pool de Partículas (`js/game.js`, requestAnimationFrame, pool fixo)
- [x] Implementação - Loja, Armas, Adesivos Animados e Gerenciamento de Upload de Fotos
- [x] Polimento 1: Adesivos animados em CSS/SVG (Turn Down, olhos girando, estrelas orbitando, antenas alien) e danos progressivos abaixo de 60% e 30% com galos animados e curativos (band-aids).
- [x] Polimento 2: Efeitos visuais exclusivos por Arma (cursor dinâmico na posição do clique, ícones de impacto, anéis de choque e tremor).
- [x] Polimento 3: Persistência do Áudio Externo do Usuário (salvo em Base64 no estado/localStorage, com restauração ao recarregar a página e fallback sintetizado para file://).
- [x] Polimento 4: Botão rápido "Limpar e colocar minhas fotos" na área de gerenciamento de fotos para esvaziar e subir até 5 fotos em 1 clique.
- [x] Verificação e Atualização do TASKS.md.

## Status dos Testes
- **Testado de fato (estático/lógico)**: Validação estrutural de todos os módulos (`game.js`, `store.js`, `audio.js`, `style.css`, `index.html`), conformidade com regras de `AGENTS.md` (puro HTML/CSS/JS, sem ES modules, file:// compatibility, limite máximo de 5 fotos validado no estado, persistência de áudio do usuário e adesivos/armas animados).
- **Não testado de fato**: Interação visual em navegador real (ex: cliques de toque em dispositivo mobile físico), pois requer execução manual em browser pelo usuário.
