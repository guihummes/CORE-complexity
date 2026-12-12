export function renderSector7GTemplate() {
  return `
  <section id="console-chassis" class="console-chassis" data-state="SELECT_DIFFICULTY">
    <!-- LAYER 0: Base Reactor Chamber Image + Rotating Normal Core -->
    <div class="reactor-bg-layer" aria-hidden="true">
      <img src="assets/corebackground.webp" alt="" class="reactor-bg-img" draggable="false" />
      <img src="assets/centralcorerotation.png" alt="" class="central-core-img" draggable="false" />
      <div class="meltdown-lighting-wash"></div>
      <div class="victory-lighting-wash"></div>
    </div>

    <!-- LAYER 1: Holographic HUD Reticle & STATUS Arc (SVG) -->
    <svg class="hud-reticle-svg" viewBox="0 0 1080 1920" preserveAspectRatio="none" aria-hidden="true">
      <g transform="translate(540, 735)">
        <circle r="338" fill="none" class="hud-ring-outer" stroke-width="2" stroke-opacity="0.48" />
        <circle r="306" fill="none" class="hud-ring-dashed ring-rotate-slow" stroke-width="3" stroke-dasharray="14 10" />
        <circle r="264" fill="none" class="hud-ring-inner ring-rotate-reverse" stroke-width="2" stroke-dasharray="4 14" />
        <g class="hud-lines" stroke-width="2" stroke-opacity="0.55">
          <line x1="-385" y1="0" x2="-272" y2="0" />
          <line x1="272" y1="0" x2="385" y2="0" />
          <line x1="0" y1="-392" x2="0" y2="-325" />
          <line x1="0" y1="275" x2="0" y2="372" />
          <line x1="-275" y1="-275" x2="-212" y2="-212" />
          <line x1="275" y1="-275" x2="212" y2="-212" />
          <line x1="-275" y1="275" x2="-212" y2="212" />
          <line x1="275" y1="275" x2="212" y2="212" />
        </g>
        <rect x="-108" y="-312" width="216" height="44" rx="6" fill="rgba(6, 12, 20, 0.72)" stroke="rgba(120, 232, 255, 0.45)" stroke-width="2" />
        <text id="chamber-status-text" x="0" y="-282" text-anchor="middle" class="chamber-status-text">STATUS: OK</text>
      </g>
    </svg>

    <!-- LAYER 2: HTML5 Canvas VFX -->
    <canvas id="reactor-canvas" class="reactor-canvas"></canvas>

    <!-- LAYER 3: Top Telemetry Console (assets/topmenu.png + Live Overlays) -->
    <header class="telemetry-panel">
      <img src="assets/topmenu.png" alt="" class="topmenu-art" draggable="false" />

      <section class="crt-overlay" aria-label="Temperatura e Pontuação do Núcleo">
        <div class="crt-top-row">
          <span class="core-label">core</span>
          <span class="crt-meta">
            <span id="difficulty-pill" class="difficulty-pill">MÉDIO</span>
            <span id="temp-percent-badge" class="temp-percent">45%</span>
          </span>
        </div>
        <div id="temp-degrees" class="core-degrees">1610°</div>
        <div class="score-strip">
          <span id="score-label" class="score-label">PTS</span>
          <span id="score-value" class="score-value">0</span>
          <span class="score-target">/ 1500</span>
        </div>
      </section>

      <svg class="topmenu-fx-svg" viewBox="0 0 1080 268" preserveAspectRatio="none" aria-hidden="true">
        <g id="gauge-needle-1" class="gauge-needle gauge-needle-top">
          <line x1="443" y1="56" x2="443" y2="23" stroke="#ffad42" stroke-width="4" stroke-linecap="round" />
          <circle cx="443" cy="56" r="6" fill="#ffd99e" />
        </g>
        <g id="gauge-needle-2" class="gauge-needle gauge-needle-bottom">
          <line x1="443" y1="152" x2="443" y2="119" stroke="#00f0ff" stroke-width="4" stroke-linecap="round" />
          <circle cx="443" cy="152" r="6" fill="#b8ffff" />
        </g>
      </svg>

      <div class="topmenu-led-fx led-fx-left" aria-hidden="true">
        <span class="fx-led fx-red"></span>
        <span class="fx-led fx-red"></span>
        <span class="fx-led fx-red"></span>
        <span class="fx-led fx-amber"></span>
      </div>
      <div class="topmenu-turbine-fx" aria-hidden="true"></div>
      <div class="topmenu-led-fx led-fx-right" aria-hidden="true">
        <span class="fx-led fx-red"></span>
        <span class="fx-led fx-red"></span>
        <span class="fx-led fx-amber"></span>
        <span class="fx-led fx-amber"></span>
        <span class="fx-led fx-cyan"></span>
        <span class="fx-led fx-cyan"></span>
      </div>
      <div class="topmenu-tubes-fx" aria-hidden="true">
        <span class="fx-tube fx-tube-orange"></span>
        <span class="fx-tube fx-tube-amber"></span>
        <span class="fx-tube fx-tube-cyan"></span>
      </div>
    </header>

    <!-- LAYER 4: 3 Articulated Robotic Arms -->
    <div id="robotic-arms-svg" class="arms-layer" aria-hidden="true">
      <div class="arm-wrapper arm-top-left">
        <img src="assets/arm3.png" alt="" class="arm-img" draggable="false" />
        <span class="emitter-flare emitter-tl"></span>
      </div>
      <div class="arm-wrapper arm-bottom-left">
        <img src="assets/arm1.png" alt="" class="arm-img" draggable="false" />
        <span class="emitter-flare emitter-bl"></span>
      </div>
      <div class="arm-wrapper arm-mid-right">
        <img src="assets/arm2.png" alt="" class="arm-img" draggable="false" />
      </div>
    </div>

    <!-- LAYER 5: Vertical Thermometer -->
    <aside class="thermometer-layer" aria-label="Termômetro do Núcleo">
      <img src="assets/verticalemptygauge.png" alt="" class="thermo-frame-img" draggable="false" />
      <div class="thermo-slot">
        <div class="thermo-meltdown-line" title="Limite Meltdown 75%"></div>
        <div id="thermometer-bars" class="thermo-bars" aria-hidden="true"></div>
      </div>
    </aside>

    <div id="score-popup" class="score-popup hidden" aria-live="polite">+150</div>

    <!-- LAYER 6: Bottom Command Deck -->
    <footer class="command-deck">
      <div id="challenge-bar" class="challenge-bar">
        <img src="assets/horizontaltalgorithm.png" alt="" class="challenge-frame-img" draggable="false" />
        <div class="challenge-inner">
          <div class="challenge-scan-beam" aria-hidden="true"></div>
          <div id="challenge-text" class="challenge-text">...</div>
          <span id="streak-badge" class="streak-badge hidden">x0</span>
        </div>
      </div>

      <div class="menubase-panel">
        <img src="assets/menubase.png" alt="" class="menubase-bg-img" draggable="false" />
        <div class="menubase-content">
          <div id="complexity-buttons" class="complexity-grid" role="group" aria-label="Opções de Complexidade Big O"></div>

          <section class="ai-console" aria-live="polite">
            <div class="ai-console-backdrop"></div>
            <img src="assets/dialogbox.png" alt="" class="dialogbox-frame-img" draggable="false" />
            <div class="ai-inner">
              <div id="ai-avatar" class="ai-avatar" data-mood="neutral" aria-hidden="true">
                <svg viewBox="0 0 64 64" class="robot-icon-svg">
                  <line x1="32" y1="9" x2="32" y2="17" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" />
                  <circle cx="32" cy="7" r="3.8" fill="currentColor" />
                  <path d="M 13 22 C 13 16 18 15 32 15 C 46 15 51 16 51 22 L 51 38 C 51 44 46 46 34 46 L 25 55 L 25 46 C 16 46 13 43 13 38 Z" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linejoin="round" />
                  <rect x="7" y="25" width="4.5" height="10" rx="2" fill="currentColor" />
                  <rect x="52.5" y="25" width="4.5" height="10" rx="2" fill="currentColor" />
                  <g class="robot-eyes-normal">
                    <rect x="23" y="25" width="5" height="10" rx="2.5" fill="currentColor" />
                    <rect x="36" y="25" width="5" height="10" rx="2.5" fill="currentColor" />
                  </g>
                  <g class="robot-eyes-happy">
                    <path d="M 21 31 Q 25.5 24 30 31" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" />
                    <path d="M 34 31 Q 38.5 24 43 31" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" />
                  </g>
                  <g class="robot-eyes-angry">
                    <path d="M 21 25 L 30 31" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" />
                    <path d="M 43 25 L 34 31" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" />
                    <circle cx="25.5" cy="33" r="2.3" fill="currentColor" />
                    <circle cx="38.5" cy="33" r="2.3" fill="currentColor" />
                  </g>
                  <g class="robot-eyes-meltdown">
                    <path d="M 22 25 L 29 33 M 29 25 L 22 33" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
                    <path d="M 35 25 L 42 33 M 42 25 L 35 33" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
                  </g>
                </svg>
              </div>
              <div class="ai-content">
                <p id="ai-text" class="ai-text"></p>
                <div id="ai-controls" class="ai-controls hidden">
                  <button id="btn-intro-next" class="intro-next-btn" type="button">Continuar ▶</button>
                  <button id="btn-intro-skip" class="intro-skip-btn" type="button">Pular intro</button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </footer>

    <!-- LAYER 7: Modals / Overlays -->
    <div id="difficulty-overlay" class="chamber-overlay">
      <div class="overlay-card">
        <div id="diff-kicker" class="overlay-kicker"></div>
        <h1 id="diff-title" class="overlay-title"></h1>
        <p id="diff-subtitle" class="overlay-subtitle"></p>
        <div id="difficulty-list" class="difficulty-list"></div>
        <label class="skip-intro-toggle">
          <input type="checkbox" id="checkbox-skip-intro" />
          <span id="skip-intro-text"></span>
        </label>
      </div>
    </div>

    <div id="endgame-overlay" class="chamber-overlay hidden">
      <div class="overlay-card">
        <div id="endgame-kicker" class="overlay-kicker"></div>
        <h2 id="endgame-title" class="overlay-title"></h2>
        <div id="endgame-stats" class="endgame-stats"></div>
        <div class="endgame-actions">
          <button id="btn-restart" class="action-btn action-btn-primary" type="button"></button>
          <button id="btn-change-diff" class="action-btn action-btn-secondary" type="button"></button>
        </div>
      </div>
    </div>

    <div id="damage-flash" class="damage-flash" aria-hidden="true"></div>
    <div id="success-flash" class="success-flash" aria-hidden="true"></div>
    <div class="meltdown-chassis-wash" aria-hidden="true"></div>
    <div class="crt-scanlines" aria-hidden="true"></div>
  </section>
  `;
}
