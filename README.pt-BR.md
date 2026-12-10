# CORE:complexity ⚛️💻

> 🇺🇸 *Read this documentation in [English](README.md).*

**CORE:complexity** é um minigame educativo interativo e bilíngue (`PT-BR` / `EN`) sobre **Análise de Complexidade Assintótica (Notação Big O)** aplicada a **Algoritmos de Grafos**.

O jogo coloca o jogador no papel de um operador humano convocado às pressas por uma Inteligência Artificial sabotada para evitar que o núcleo de um reator termonuclear colapse em um micro buraco negro.

---

## 🎯 Propósito Pedagógico e Inclusão

O **CORE:complexity** é um projeto piloto que investiga o uso de **Inteligência Artificial Generativa** como aceleradora na criação de ferramentas educacionais gamificadas para o ensino superior.

Em específico, esta ferramenta tem o intuito de **acelerar a memorização das complexidades algorítmicas através da memória visual e muscular** — combinando escalas térmicas de cores e posicionamento fixo dos controles —, transformando horas de leitura monótona e "decoreba" tradicional em apenas alguns minutos de gameplay leve e divertida que pode ser levada para qualquer lugar, como no ônibus, em salas de espera ou nos intervalos entre aulas.

O objetivo central é tornar temas abstratos e tradicionalmente áridos da Ciência da Computação (como análise assintótica e teoria dos grafos) mais acessíveis e intuitivos, com foco especial em:
* **Estudantes Neurodivergentes:** Utilizando estímulos sensoriais direcionados, feedback visual imediato, interface limpa sem sobrecarga textual e mecânicas de foco ativo.
* **Democratização do Aprendizado:** Oferecendo uma ponte visual, responsiva para dispositivos móveis e prática para alunos que ingressam no ensino superior sem uma base matemática sólida ou que não tiveram acesso prévio a uma educação de qualidade.

---

## 🎮 Enredo e Mecânicas

Um ataque cibernético deixou a IA de segurança da Usina Setor 7G às cegas quanto ao custo computacional dos algoritmos de resfriamento do núcleo. Para impedir a catástrofe, o jogador precisa identificar corretamente a complexidade **Big O** de cada algoritmo antes que o círculo holográfico de tempo se feche:

* **Gameplay Bilíngue (`PT` / `EN`):** Alterne entre Português e Inglês a qualquer momento da partida sem perder o progresso.
* **Acertos:** Validam a alocação de memória, resfriam o reator e garantem pontos (com bônus por reflexo rápido).
* **Erros ou Tempo Esgotado:** Causam sobrecarga no servidor e elevam rapidamente a temperatura do núcleo.
* **Modo Meltdown (≥ 75% de temperatura):** O núcleo se contrai em um buraco negro animado, a iluminação de emergência entra em alerta vermelho e a trilha sonora industrial acelera para aumentar a adrenalina.
* **Níveis de Dificuldade:** *Estagiário*, *Operador Pleno* e *Sobrecarga Crítica* (ajustando o limite de tempo por rodada e a penalidade térmica).

---

## 📊 Conteúdo Educativo Abordado

Os desafios cobrem quatro classes fundamentais de complexidade de tempo em teoria dos grafos (onde V representa o número de vértices e E o número de arestas):

| Complexidade | Classificação | Exemplos de Algoritmos no Jogo |
| :--- | :--- | :--- |
| **O(V + E)** | Linear | Busca em Largura (BFS), Busca em Profundidade (DFS), Ordenação Topológica, Ciclo Euleriano (Hierholzer) e Tarjan. |
| **\(O(E \log V)\)** | Linearítmica | Algoritmo de Dijkstra (com Min-Heap), Algoritmo de Prim (com Heap) e Algoritmo de Kruskal. |
| **O(V²)** | Quadrática | Dijkstra (Matriz de Adjacência / sem Heap) e Prim (Matriz de Adjacência). |
| **O(V!)** | Fatorial | Problema do Caixeiro Viajante (Força Bruta) e Busca de Ciclo Hamiltoniano por Permutação. |

---

## 🏗️ Arquitetura de Software (SOLID & Modularidade)

O projeto foi desenvolvido em **JavaScript Vanilla (ES6+ Modules)**, **HTML5 Canvas** e **CSS3**, aplicando princípios **SOLID** e padrões de projeto para manter o código limpo, desacoplado e extensível:

```text
core-complexity/
├── index.html              # Estrutura semântica e palco proporcional responsivo
├── style.css               # Estilização Sci-Fi, glassmorphism e animações de alerta
├── assets/                 # Elementos visuais do reator, braços robóticos e botões
├── sound/                  # Trilhas sonoras dinâmicas (Normal, Meltdown e Sinal)
└── js/
    ├── main.js             # Composição e injeção de dependências
    ├── core/               # Regras de negócio puras (GameEngine.js, EventBus.js)
    ├── data/               # Bancos extensíveis e i18n (locales.js, algorithms.js, difficulties.js, audioTracks.js)
    ├── systems/            # Subsistemas independentes (AudioManager.js, ReactorView.js)
    └── ui/                 # Manipulação exclusiva do DOM (UIManager.js)
```

* **Single Responsibility Principle (SRP):** O motor lógico (`GameEngine.js`) é totalmente isolado da camada visual (`UIManager.js` e `ReactorView.js`) e do sistema de som (`AudioManager.js`).
* **Observer Pattern (`EventBus.js`):** Os módulos comunicam-se exclusivamente por eventos publicados e escutados em um barramento central (como `LANGUAGE_CHANGED` e `MELTDOWN_TRIGGERED`), garantindo baixo acoplamento.
* **Open/Closed Principle (OCP):** Novos algoritmos de grafos, idiomas, falas da IA ou níveis de dificuldade podem ser adicionados diretamente nos arquivos da pasta `js/data/` sem alterar o motor do jogo.

---

## 🚀 Como Executar Localmente

Como o projeto utiliza **ES Modules (`type="module"`)**, é necessário servi-lo através de um servidor HTTP local (abrir o arquivo `index.html` diretamente via `file://` será bloqueado pelo navegador por políticas de CORS):

1. Clone este repositório:
   ```bash
   git clone https://github.com
   ```
2. Abra a pasta no **VS Code**.
3. Utilize a extensão **Live Server** (clique com o botão direito em `index.html` > *Open with Live Server*) ou execute um servidor simples via terminal:
   ```bash
   npx serve .
   ```

---

## 🔮 Roadmap e Expansões Futuras

Graças à arquitetura modular e ao princípio *Open/Closed* (OCP), o **CORE:complexity** está preparado para receber novas funcionalidades sem impacto no motor principal (`GameEngine.js`):

* [ ] **Eventos de Sabotagem do Vírus (`SabotageManager`):** Glitches visuais temporários que embaralham os subtítulos dos botões ou aceleram o cronômetro em rodadas críticas.
* [ ] **Novos Modos de Enunciado:** Alternância entre o nome do algoritmo, problemas práticos do mundo real e trechos curtos de pseudocódigo.
* [ ] **Novos Domínios de Algoritmos:** Expansão dos arquivos em `js/data/` para incluir módulos temáticos de **Algoritmos de Ordenação**, **Árvores Balanceadas** e **Programação Dinâmica**.
* [ ] **Sistema de Combo e Resfriamento Criogênico:** Bônus de resfriamento rápido após sequências consecutivas de acertos sem erro.
* [ ] **Placar Local de Recordes:** Persistência das maiores pontuações por nível de dificuldade usando `localStorage` para competições em sala de aula.

---

## 🎵 Créditos de Áudio

* **Trilhas Sonoras (*Steel Horizon*, *Critical Mass* e *Corrupted Signal*):** Extraídas do pacote *Underground Techno Pack*, criado por **CAPTNPHANTOM** e disponibilizado gratuitamente via [itch.io](https://itch.io).
* **Efeitos Sonoros (SFX):** Sintetizados proceduralmente em tempo real via **Web Audio API**.

---

## 📄 Licença

Este projeto foi desenvolvido para fins educativos e acadêmicos. Sinta-se à vontade para utilizar, estudar e adaptar o código em suas aulas de Estruturas de Dados e Algoritmos.
