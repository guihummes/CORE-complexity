# Assets Visuais Customizados — CORE:code (Setor 4B)

Coloque arquivos PNG, WebP ou SVG nesta pasta para substituir automaticamente os visuais procedurais de fallback do minigame **CORE:code** (sem alterar o código da lógica).

## Nomes de Arquivos e Dimensões Recomendadas (Proporção 9:16 — Base 1080×1920)

| Chave em `data/assets.js` | Nome do Arquivo | Dimensão Recomendada | Formato | Uso |
| :--- | :--- | :--- | :--- | :--- |
| `background` | `bg-control-room.webp` | `1080 × 1828` (9:16) | WebP / PNG | Fundo da Sala de Controle (servidores e cabos) |
| `backgroundCritical` | `bg-control-room-critical.webp` | `1080 × 1828` | WebP / PNG | Versão em alerta crítico (`>= 75%` temp) |
| `graphFrame` | `graph-monitor-frame.png` | `980 × 440` (RGBA) | PNG / SVG | Moldura do monitor panorâmico do grafo |
| `codePanelFrame` | `code-terminal-frame.png` | `980 × 680` (RGBA) | PNG / SVG | Moldura do terminal de pseudocódigo |
| `nodeSprite` | `node-core.png` | `128 × 128` (RGBA) | PNG / SVG | Sprite customizado dos 6 nós do grafo |

## Ativação
Os caminhos estão declarados em `js/games/coreCode/data/assets.js`.
Enquanto os arquivos não existirem nesta pasta (ou `enabled: false`), o `AssetLoader` ativa o fallback procedural em Canvas/CSS automaticamente sem erros.
Para ativar um arquivo adicionado, basta definir `enabled: true` na entrada correspondente em `data/assets.js`.
