# Assets de Áudio Customizados — CORE:code (Setor 4B)

Coloque arquivos `.mp3`, `.ogg` ou `.wav` nesta pasta para substituir a trilha e os efeitos sonoros procedurais do minigame **CORE:code** (sem alterar o código da lógica).

## Nomes Recomendados (Declarados em `js/games/coreCode/data/audioConfig.js`)

| Chave em `audioConfig.js` | Nome do Arquivo | Uso |
| :--- | :--- | :--- |
| `bgmNormal` | `control-room-loop.mp3` (ou `.wav`/`.ogg`) | Trilha loop padrão da Sala de Controle |
| `bgmCritical` | `server-overload-loop.mp3` | Trilha loop quando temperatura >= 75% |
| `sfxPatchSuccess` | `patch-success.wav` | Efeito ao aplicar patch correto |
| `sfxBugShock` | `bug-short-circuit.wav` | Efeito ao inserir patch com bug |
| `sfxCompile` | `compile-complete.wav` | Fanfarra de compilação final (Vitória) |

## Ativação
Configure `enabled: true` e o caminho desejado em `js/games/coreCode/data/audioConfig.js`.
Enquanto desativados ou ausentes, o módulo utiliza síntese procedural via Web Audio API respeitando o controle global de Mute da plataforma.
