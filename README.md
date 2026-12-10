# CORE:complexity ⚛️💻

> 🇧🇷 *Leia esta documentação em [Português](README.pt-BR.md).*

**CORE:complexity** is a bilingual (`PT-BR` / `EN`) interactive educational minigame about **Asymptotic Complexity Analysis (Big O Notation)** applied to **Graph Algorithms**.

The game puts the player in the shoes of a human operator urgently summoned by a sabotaged Artificial Intelligence to prevent a thermonuclear reactor core from collapsing into a micro black hole.

---
## ▶️ PLAY NOW
https://guihummes.github.io/CORE-complexity/

## 🎯 Pedagogical Purpose & Inclusion

**CORE:complexity** is an initial pilot project exploring the use of **Generative Artificial Intelligence** as an accelerator to build gamified educational tools for higher education.

Specifically, this tool aims to **accelerate the memorization of algorithmic complexities through visual and muscle memory**—using fixed thermal color scales and spatial button mapping—turning hours of monotonous reading and rote memorization into just a few minutes of light, engaging gameplay that can be played anywhere, such as on a bus, in waiting rooms, or between classes.

The core mission is to make abstract and traditionally challenging Computer Science topics (such as asymptotic analysis and graph theory) more accessible and intuitive, with a special focus on:
* **Neurodivergent Students:** Leveraging targeted sensory stimuli, immediate visual feedback, clean interfaces without text overload, and active-focus mechanics.
* **Democratizing Learning:** Providing a visual, mobile-friendly, and hands-on bridge for students entering higher education without a strong mathematical background or prior access to quality education.

---

## 🎮 Storyline & Mechanics

A cyberattack left the Sector 7G Power Plant's security AI blind to the computational cost of its core-cooling algorithms. To prevent catastrophe, the player must correctly identify the **Big O** complexity of each algorithm before the holographic timer ring closes:

* **Bilingual Gameplay (`PT` / `EN`):** Switch between Portuguese and English at any time during the session without losing progress.
* **Correct Answers:** Validate memory allocation, cool down the reactor, and award points (with speed-reflex bonuses).
* **Wrong Answers or Timeout:** Cause server overload and rapidly spike the core temperature.
* **Meltdown Mode (≥ 75% temperature):** The core contracts into an animated black hole, emergency lighting flashes red, and the industrial soundtrack speeds up to heighten the tension.
* **Difficulty Levels:** *Intern*, *Senior Operator*, and *Critical Overload* (adjusting round time limits and thermal penalties).

---

## 📊 Educational Content Covered

The challenges cover four fundamental time-complexity classes in graph theory (where V represents the number of vertices and E represents the number of edges):

| Complexity | Classification | Algorithm Examples in the Game |
| :--- | :--- | :--- |
| **O(V + E)** | Linear | Breadth-First Search (BFS), Depth-First Search (DFS), Topological Sort, Eulerian Circuit (Hierholzer), and Tarjan. |
| **\(O(E \log V)\)** | Linearithmic | Dijkstra's Algorithm (with Min-Heap), Prim's Algorithm (with Heap), and Kruskal's Algorithm. |
| **O(V²)** | Quadratic | Dijkstra (Adjacency Matrix / without Heap) and Prim (Adjacency Matrix). |
| **O(V!)** | Factorial | Traveling Salesperson Problem (Brute Force) and Hamiltonian Cycle Permutation Search. |

---

## 🏗️ Software Architecture (SOLID & Modularity)

Built with **Vanilla JavaScript (ES6+ Modules)**, **HTML5 Canvas**, and **CSS3**, applying **SOLID** principles and design patterns to keep the codebase clean, decoupled, and extensible:

```text
core-complexity/
├── index.html              # Semantic layout and responsive proportional stage
├── style.css               # Sci-Fi styling, glassmorphism, and alert animations
├── assets/                 # Reactor visuals, robotic arms, and control buttons
├── sound/                  # Dynamic soundtracks (Normal, Meltdown, and Signal)
└── js/
    ├── main.js             # Composition and dependency injection
    ├── core/               # Pure business logic (GameEngine.js, EventBus.js)
    ├── data/               # Extensible datasets & i18n (locales.js, algorithms.js, difficulties.js, audioTracks.js)
    ├── systems/            # Independent subsystems (AudioManager.js, ReactorView.js)
    └── ui/                 # Exclusive DOM manipulation (UIManager.js)
```

* **Single Responsibility Principle (SRP):** The logic engine (`GameEngine.js`) is completely isolated from the visual layer (`UIManager.js` and `ReactorView.js`) and the audio system (`AudioManager.js`).
* **Observer Pattern (`EventBus.js`):** Modules communicate exclusively through events published and subscribed on a central bus (such as `LANGUAGE_CHANGED` and `MELTDOWN_TRIGGERED`), ensuring loose coupling.
* **Open/Closed Principle (OCP):** New graph algorithms, languages, AI dialogues, or difficulty levels can be added directly inside `js/data/` without modifying the core game engine.

---

## 🚀 Running Locally

Since the project uses **ES Modules (`type="module"`)**, it must be served via a local HTTP server (opening `index.html` directly via `file://` will be blocked by browser CORS policies):

1. Clone this repository:
   ```bash
   git clone https://github.com
   ```
2. Open the folder in **VS Code**.
3. Use the **Live Server** extension (right-click `index.html` > *Open with Live Server*) or run a quick local server via terminal:
   ```bash
   npx serve .
   ```

---

## 🔮 Roadmap & Future Expansions

Thanks to its modular architecture and the *Open/Closed* (OCP) principle, **CORE:complexity** is ready to scale without impacting the core engine (`GameEngine.js`):

* [ ] **Virus Sabotage Events (`SabotageManager`):** Temporary visual glitches that scramble button subtitles or accelerate the timer during critical rounds.
* [ ] **New Prompt Modes:** Alternating between algorithm names, real-world problem scenarios, and short pseudocode snippets.
* [ ] **New Algorithm Domains:** Expanding `js/data/` to include themed modules for **Sorting Algorithms**, **Balanced Trees**, and **Dynamic Programming**.
* [ ] **Combo & Cryogenic Cooling System:** Rapid cooling bonuses triggered by consecutive error-free answer streaks.
* [ ] **Local High-Score Leaderboard:** Persisting top scores per difficulty level using `localStorage` for classroom competitions.

---

## 🎵 Audio Credits

* **Soundtracks (*Steel Horizon*, *Critical Mass*, and *Corrupted Signal*):** Taken from the *Underground Techno Pack*, created by **CAPTNPHANTOM** and freely available on [itch.io](https://itch.io).
* **Sound Effects (SFX):** Procedurally synthesized in real time via the **Web Audio API**.

---

## 📄 License

This project was developed for educational and academic purposes. Feel free to use, study, and adapt the code for your Data Structures and Algorithms classes.
