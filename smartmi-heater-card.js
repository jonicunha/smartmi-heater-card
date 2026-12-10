class SmartmiHeaterCard extends HTMLElement {
  setConfig(config) {
    if (!config.entity) {
      throw new Error("Define a entidade principal 'entity' (ex: climate.zhimi_zb1_b1cb_heater)");
    }
    this._config = {
      name: "Aquecedor",
      min_temp: 16,
      max_temp: 28,
      ...config,
    };
    this._timerDrawerOpen = false;
    this._dragging = false;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this._buildDOM();
    }
  }

  getCardSize() {
    return 5;
  }

  getGridOptions() {
    return {
      columns: 12,
      min_columns: 6,
      rows: 5,
    };
  }

  _buildDOM() {
    const presetHours = [0, 1, 2, 4, 6, 8];
    const presetsHtml = presetHours
      .map(
        (h) => `
          <button class="preset-btn" data-hours="${h}">
            ${h === 0 ? "Desligar" : `${h}h`}
          </button>
        `
      )
      .join("");

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          --accent-teal: #1de9b6;
          --accent-heat: #ff6d00;
          --accent-warm: #ffab40;
          --accent-gold: #ffd54f;
          display: block;
        }
        ha-card {
          position: relative;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          user-select: none;
          -webkit-user-select: none;
        }

        /* Cabeçalho */
        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px 0 20px;
          gap: 8px;
        }
        .title {
          font-size: 20px;
          font-weight: 400;
          color: var(--primary-text-color, #ffffff);
          letter-spacing: 0.2px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .header-right {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
        }
        .mini-toggle {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.08);
          color: rgba(255, 255, 255, 0.5);
          cursor: pointer;
          transition: all 0.2s ease;
          -webkit-tap-highlight-color: transparent;
        }
        .mini-toggle ha-icon {
          --mdc-icon-size: 16px;
        }
        .mini-toggle.active {
          background: rgba(29, 233, 182, 0.16);
          color: var(--accent-teal);
          border: 1px solid rgba(29, 233, 182, 0.4);
        }
        .mini-toggle.warm-on {
          background: rgba(255, 171, 64, 0.18);
          color: var(--accent-warm);
          border: 1px solid rgba(255, 171, 64, 0.45);
        }
        .mini-toggle:active {
          transform: scale(0.9);
        }

        /* Alerta de Erro */
        .alert-pill {
          display: none;
          align-items: center;
          gap: 4px;
          font-size: 11px;
          font-weight: 600;
          color: #ff6b6b;
          background: rgba(255, 82, 82, 0.18);
          border: 1px solid rgba(255, 82, 82, 0.45);
          padding: 3px 8px;
          border-radius: 12px;
          white-space: nowrap;
        }
        .alert-pill.visible {
          display: inline-flex;
        }

        /* Zona Visual SVG (Smartmi 1S Limpo e Proporcional) */
        .visual-wrap {
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 4px 0 4px 0;
        }
        .heater-svg {
          width: 230px;
          height: 170px;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          transition: transform 0.15s ease;
        }
        .heater-svg:active {
          transform: scale(0.98);
        }

        /* Grelha Superior e Ondas de Calor */
        .grille-slot {
          stroke: rgba(255, 255, 255, 0.55);
          transition: stroke 0.4s ease, filter 0.4s ease;
        }
        ha-card.is-heating .grille-slot {
          stroke: var(--accent-warm);
          filter: drop-shadow(0 0 5px var(--accent-heat)) drop-shadow(0 0 10px var(--accent-warm));
          animation: grillePulse 2.2s ease-in-out infinite;
        }
        ha-card.is-idle-on .grille-slot {
          stroke: var(--accent-gold);
          filter: drop-shadow(0 0 4px rgba(255, 213, 79, 0.55));
        }
        @keyframes grillePulse {
          0%, 100% { opacity: 0.85; }
          50% { opacity: 1; }
        }

        .heat-waves {
          opacity: 0;
          transition: opacity 0.5s ease;
          pointer-events: none;
        }
        ha-card.is-heating .heat-waves {
          opacity: 0.92;
        }
        .wave-line {
          fill: none;
          stroke: var(--accent-warm);
          stroke-linecap: round;
          opacity: 0;
        }
        ha-card.is-heating .wave-1 {
          animation: riseHeat 2.5s ease-in-out infinite;
        }
        ha-card.is-heating .wave-2 {
          animation: riseHeat 2.8s ease-in-out 0.8s infinite;
        }
        ha-card.is-heating .wave-3 {
          animation: riseHeat 2.6s ease-in-out 1.5s infinite;
        }
        @keyframes riseHeat {
          0%   { transform: translateY(7px); opacity: 0; }
          30%  { opacity: 0.8; }
          100% { transform: translateY(-14px); opacity: 0; }
        }

        /* Visor Lateral OLED */
        .side-oled-bg {
          fill: rgba(0, 0, 0, 0.52);
          stroke: rgba(255, 255, 255, 0.72);
        }
        .oled-main-txt {
          font-family: inherit;
          font-size: 8.5px;
          font-weight: 700;
          fill: #ffffff;
          text-anchor: middle;
          transition: opacity 0.3s ease;
        }
        .oled-sub-txt {
          font-family: inherit;
          font-size: 6px;
          font-weight: 600;
          fill: var(--accent-teal);
          text-anchor: middle;
          transition: opacity 0.3s ease;
        }
        ha-card.led-off .oled-main-txt,
        ha-card.led-off .oled-sub-txt {
          opacity: 0.14;
        }
        ha-card.is-off .oled-main-txt,
        ha-card.is-off .oled-sub-txt {
          opacity: 0.3;
        }

        /* Gaveta do Temporizador */
        .timer-drawer {
          display: none;
          background: rgba(0, 0, 0, 0.28);
          border-top: 1px solid rgba(255, 255, 255, 0.14);
          border-bottom: 1px solid rgba(255, 255, 255, 0.14);
          padding: 8px 12px;
          animation: fadeSlide 0.15s ease-out;
        }
        .timer-drawer.open {
          display: block;
        }
        @keyframes fadeSlide {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .drawer-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 6px;
          font-size: 11px;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.78);
        }
        .drawer-close {
          cursor: pointer;
          padding: 2px 6px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.1);
          color: #ffffff;
          font-size: 10px;
        }
        .presets-row {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 5px;
        }
        .preset-btn {
          background: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(255, 255, 255, 0.18);
          color: #ffffff;
          font-size: 11px;
          font-weight: 600;
          padding: 5px 9px;
          border-radius: 8px;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
        }
        .preset-btn.selected {
          background: rgba(29, 233, 182, 0.22);
          border-color: var(--accent-teal);
          color: var(--accent-teal);
        }
        .preset-btn:active {
          transform: scale(0.93);
        }

        /* Faixa Intermédia (3 Colunas) */
        .info-row {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          padding: 4px 0 10px 0;
          border-bottom: 1px solid rgba(255, 255, 255, 0.28);
        }
        .info-col {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          position: relative;
          padding: 2px 4px;
        }
        .info-col:not(:last-child)::after {
          content: "";
          position: absolute;
          right: 0;
          top: 10%;
          height: 80%;
          width: 1px;
          background: #00bfa5;
          opacity: 0.85;
        }
        .info-col.clickable {
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
        }
        .info-col.clickable.editing .info-val {
          color: var(--accent-teal);
        }
        .info-label {
          font-size: 11px;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.85);
          margin-bottom: 3px;
        }
        .info-val {
          font-size: 13.5px;
          font-weight: 700;
          color: #ffffff;
          text-align: center;
        }
        .info-val.heating {
          color: var(--accent-warm);
        }
        .info-val.target-highlight {
          color: var(--accent-teal);
        }

        /* Barra Inferior: Botão Ligar + Slider de Temperatura */
        .controls-bar {
          display: flex;
          align-items: center;
          gap: 16px;
          background: rgba(0, 0, 0, 0.14);
          padding: 10px 20px 12px 16px;
        }
        .power-btn {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          min-width: 56px;
          cursor: pointer;
          color: rgba(255, 255, 255, 0.9);
          -webkit-tap-highlight-color: transparent;
          transition: color 0.2s ease, transform 0.1s ease;
        }
        .power-btn:active {
          transform: scale(0.92);
        }
        .power-btn ha-icon {
          --mdc-icon-size: 22px;
        }
        .power-label {
          font-size: 11.5px;
          font-weight: 600;
        }
        .power-btn.active {
          color: var(--accent-warm);
        }

        .slider-box {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .slider-labels {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 11px;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.65);
          padding: 0 2px;
        }
        .slider-cur {
          color: #ffffff;
          font-size: 12px;
          font-weight: 700;
        }
        ha-card.is-heating .slider-cur {
          color: var(--accent-warm);
        }

        .temp-slider {
          -webkit-appearance: none;
          appearance: none;
          width: 100%;
          height: 10px;
          border-radius: 999px;
          outline: none;
          cursor: pointer;
          background: linear-gradient(
            to right,
            var(--slider-fill, #1de9b6) 0%,
            var(--slider-fill, #1de9b6) var(--pct, 50%),
            rgba(255, 255, 255, 0.18) var(--pct, 50%),
            rgba(255, 255, 255, 0.18) 100%
          );
          -webkit-tap-highlight-color: transparent;
        }
        ha-card.is-heating .temp-slider {
          --slider-fill: #ff9100;
        }
        ha-card.is-idle-on .temp-slider {
          --slider-fill: #ffd54f;
        }
        .temp-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #ffffff;
          border: 2px solid var(--slider-fill, #1de9b6);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
          transition: transform 0.12s ease;
        }
        .temp-slider::-webkit-slider-thumb:active {
          transform: scale(1.14);
        }
        .temp-slider::-moz-range-thumb {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #ffffff;
          border: 2px solid var(--slider-fill, #1de9b6);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
        }
      </style>

      <ha-card id="card">
        <!-- Cabeçalho -->
        <div class="header">
          <div class="title" id="title">Aquecedor</div>
          <div class="header-right">
            <div class="alert-pill" id="pillFault">⚠ Erro</div>
            <div class="mini-toggle" id="btnLock" title="Bloqueio de segurança">
              <ha-icon id="iconLock" icon="mdi:lock-open-outline"></ha-icon>
            </div>
            <div class="mini-toggle" id="btnLed" title="Luz do visor (toque longo para brilho)">
              <ha-icon id="iconLed" icon="mdi:led-on"></ha-icon>
            </div>
            <div class="mini-toggle" id="btnAlarm" title="Som / Alerta sonoro">
              <ha-icon id="iconAlarm" icon="mdi:volume-high"></ha-icon>
            </div>
          </div>
        </div>

        <!-- Ilustração Vetorial Limpa do Smartmi Convector Heater 1S -->
        <div class="visual-wrap">
          <svg class="heater-svg" id="heaterSvg" viewBox="0 0 245 175" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="frontGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="rgba(255,255,255,0.22)" />
                <stop offset="100%" stop-color="rgba(255,255,255,0.09)" />
              </linearGradient>
              <linearGradient id="sideGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="rgba(255,255,255,0.14)" />
                <stop offset="100%" stop-color="rgba(255,255,255,0.05)" />
              </linearGradient>
              <linearGradient id="topGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="rgba(255,255,255,0.08)" />
                <stop offset="100%" stop-color="rgba(255,255,255,0.18)" />
              </linearGradient>
            </defs>

            <!-- Ondas de Calor Suaves Acima da Grelha -->
            <g class="heat-waves">
              <path class="wave-line wave-1" stroke-width="2" d="M 78 33 Q 83 25 78 17" />
              <path class="wave-line wave-2" stroke-width="2.2" d="M 118 36 Q 124 27 118 18" />
              <path class="wave-line wave-3" stroke-width="2" d="M 158 39 Q 163 31 158 23" />
            </g>

            <!-- Pé Esquerdo (sem sobreposição com o painel) -->
            <g class="foot-left">
              <polygon
                points="52,132 62,133 62,143 52,142"
                fill="rgba(255,255,255,0.18)"
                stroke="rgba(255,255,255,0.8)"
                stroke-width="1.6"
                stroke-linejoin="round"
              />
              <polygon
                points="35,146 77,136 81,140 39,150"
                fill="rgba(255,255,255,0.22)"
                stroke="#ffffff"
                stroke-width="1.8"
                stroke-linejoin="round"
              />
            </g>

            <!-- Pé Direito (sem sobreposição com o painel) -->
            <g class="foot-right">
              <polygon
                points="162,142 172,143 172,153 162,152"
                fill="rgba(255,255,255,0.18)"
                stroke="rgba(255,255,255,0.8)"
                stroke-width="1.6"
                stroke-linejoin="round"
              />
              <polygon
                points="146,156 194,143 198,147 150,160"
                fill="rgba(255,255,255,0.22)"
                stroke="#ffffff"
                stroke-width="1.8"
                stroke-linejoin="round"
              />
            </g>

            <!-- Topo do Aquecedor (Paralelogramo Exato) -->
            <polygon
              points="32,44 58,36 210,50 184,58"
              fill="url(#topGrad)"
              stroke="#ffffff"
              stroke-width="2.2"
              stroke-linejoin="round"
            />
            <!-- Ranhuras da Grelha de Convecção -->
            <line class="grille-slot" x1="42" y1="42" x2="188" y2="55.4" stroke-width="1.4" stroke-linecap="round" />
            <line class="grille-slot" x1="49" y1="39.8" x2="195" y2="53.2" stroke-width="1.4" stroke-linecap="round" />
            <line class="grille-slot" x1="56" y1="37.7" x2="202" y2="51.1" stroke-width="1.4" stroke-linecap="round" />

            <!-- Face Frontal Larga do Smartmi 1S -->
            <polygon
              points="32,44 184,58 184,144 32,130"
              fill="url(#frontGrad)"
              stroke="#ffffff"
              stroke-width="2.4"
              stroke-linejoin="round"
            />

            <!-- Marcação subtil "smartmi" no painel frontal -->
            <g transform="translate(108, 122) skewY(5.26)">
              <text
                x="0"
                y="0"
                text-anchor="middle"
                font-size="7.5"
                font-weight="500"
                letter-spacing="0.6"
                fill="rgba(255,255,255,0.42)"
              >smartmi</text>
            </g>

            <!-- Face Lateral Direita -->
            <polygon
              points="184,58 210,50 210,136 184,144"
              fill="url(#sideGrad)"
              stroke="#ffffff"
              stroke-width="2.2"
              stroke-linejoin="round"
            />

            <!-- Detalhes da Face Lateral Alinhados na Perspetiva (-17.1°) -->
            <g transform="translate(188, 63) skewY(-17.1)">
              <!-- Visor OLED Preto -->
              <rect class="side-oled-bg" x="0" y="0" width="18" height="24" rx="2.5" stroke-width="1.3" />
              <text class="oled-main-txt" id="oledTemp" x="9" y="10.5">22°</text>
              <text class="oled-sub-txt" id="oledHum" x="9" y="19.5">55%</text>

              <!-- Pega Embutida -->
              <rect
                x="2"
                y="31"
                width="14"
                height="9.5"
                rx="2"
                fill="rgba(0,0,0,0.22)"
                stroke="rgba(255,255,255,0.68)"
                stroke-width="1.2"
              />

              <!-- Interruptor Físico Inferior -->
              <rect
                x="5"
                y="56"
                width="8"
                height="5"
                rx="1.5"
                fill="rgba(255,255,255,0.22)"
                stroke="rgba(255,255,255,0.6)"
                stroke-width="1"
              />
            </g>
          </svg>
        </div>

        <!-- Gaveta Rápida do Temporizador -->
        <div class="timer-drawer" id="timerDrawer">
          <div class="drawer-head">
            <span>Temporizador (0h – 8h)</span>
            <span class="drawer-close" id="timerClose">Fechar ✕</span>
          </div>
          <div class="presets-row">
            ${presetsHtml}
          </div>
        </div>

        <!-- Faixa Intermédia (3 Colunas) -->
        <div class="info-row">
          <div class="info-col">
            <span class="info-label">Ambiente</span>
            <span class="info-val" id="valEnv">— °C</span>
          </div>
          <div class="info-col">
            <span class="info-label" id="lblState">Estado</span>
            <span class="info-val target-highlight" id="valTarget">22 °C</span>
          </div>
          <div class="info-col clickable" id="colTimer" title="Toca para definir o temporizador">
            <span class="info-label">Temporizador</span>
            <span class="info-val" id="valTimer">Desligado</span>
          </div>
        </div>

        <!-- Barra Inferior: Ligar + Slider de Temperatura -->
        <div class="controls-bar">
          <div class="power-btn" id="btnPower">
            <ha-icon id="iconPower" icon="mdi:power"></ha-icon>
            <span class="power-label" id="lblPower">Ligar</span>
          </div>

          <div class="slider-box">
            <div class="slider-labels">
              <span id="lblMin">16 °C</span>
              <span class="slider-cur" id="lblSliderCur">Alvo: 22 °C</span>
              <span id="lblMax">28 °C</span>
            </div>
            <input
              type="range"
              class="temp-slider"
              id="tempSlider"
              min="16"
              max="28"
              step="1"
              value="22"
            />
          </div>
        </div>
      </ha-card>
    `;

    this._els = {
      card: this.shadowRoot.getElementById("card"),
      title: this.shadowRoot.getElementById("title"),
      pillFault: this.shadowRoot.getElementById("pillFault"),
      btnLock: this.shadowRoot.getElementById("btnLock"),
      iconLock: this.shadowRoot.getElementById("iconLock"),
      btnLed: this.shadowRoot.getElementById("btnLed"),
      iconLed: this.shadowRoot.getElementById("iconLed"),
      btnAlarm: this.shadowRoot.getElementById("btnAlarm"),
      iconAlarm: this.shadowRoot.getElementById("iconAlarm"),
      heaterSvg: this.shadowRoot.getElementById("heaterSvg"),
      oledTemp: this.shadowRoot.getElementById("oledTemp"),
      oledHum: this.shadowRoot.getElementById("oledHum"),
      timerDrawer: this.shadowRoot.getElementById("timerDrawer"),
      timerClose: this.shadowRoot.getElementById("timerClose"),
      valEnv: this.shadowRoot.getElementById("valEnv"),
      lblState: this.shadowRoot.getElementById("lblState"),
      valTarget: this.shadowRoot.getElementById("valTarget"),
      colTimer: this.shadowRoot.getElementById("colTimer"),
      valTimer: this.shadowRoot.getElementById("valTimer"),
      btnPower: this.shadowRoot.getElementById("btnPower"),
      iconPower: this.shadowRoot.getElementById("iconPower"),
      lblPower: this.shadowRoot.getElementById("lblPower"),
      tempSlider: this.shadowRoot.getElementById("tempSlider"),
      lblMin: this.shadowRoot.getElementById("lblMin"),
      lblMax: this.shadowRoot.getElementById("lblMax"),
      lblSliderCur: this.shadowRoot.getElementById("lblSliderCur"),
    };

    this._bindEvents();
  }

  _bindEvents() {
    this._els.heaterSvg.addEventListener("click", () => {
      this._haptic("light");
      this._togglePower();
    });

    this._els.btnPower.addEventListener("click", () => {
      this._haptic("medium");
      this._togglePower();
    });

    // Slider de Temperatura (atualiza visual ao arrastar, envia ao largar)
    this._els.tempSlider.addEventListener("input", (e) => {
      this._dragging = true;
      const val = parseInt(e.target.value, 10);
      this._syncSliderVisual(val);
      this._els.valTarget.textContent = `${val} °C`;
      this._els.oledTemp.textContent = `${val}°`;
    });

    this._els.tempSlider.addEventListener("change", (e) => {
      this._dragging = false;
      const val = parseInt(e.target.value, 10);
      this._haptic("light");
      this._setTemperature(val);
    });

    // Temporizador
    this._els.colTimer.addEventListener("click", () => {
      this._haptic("light");
      this._timerDrawerOpen = !this._timerDrawerOpen;
      this._els.timerDrawer.classList.toggle("open", this._timerDrawerOpen);
      this._els.colTimer.classList.toggle("editing", this._timerDrawerOpen);
    });

    this._els.timerClose.addEventListener("click", () => {
      this._haptic("light");
      this._timerDrawerOpen = false;
      this._els.timerDrawer.classList.remove("open");
      this._els.colTimer.classList.remove("editing");
    });

    this.shadowRoot.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._haptic("light");
        this._setCountdown(parseInt(btn.dataset.hours, 10));
        this._timerDrawerOpen = false;
        this._els.timerDrawer.classList.remove("open");
        this._els.colTimer.classList.remove("editing");
      });
    });

    // Bloqueio de segurança
    this._els.btnLock.addEventListener("click", () => {
      if (!this._config.lock_entity || !this._hass) return;
      this._haptic("light");
      this._hass.callService("switch", "toggle", { entity_id: this._config.lock_entity });
    });

    // Luz do visor: clique simples liga/desliga; toque longo abre detalhes (brilho)
    let ledHold = null;
    let didLedHold = false;
    const clearLedHold = () => {
      if (ledHold) {
        clearTimeout(ledHold);
        ledHold = null;
      }
    };

    this._els.btnLed.addEventListener("contextmenu", (e) => e.preventDefault());
    this._els.btnLed.addEventListener("pointerdown", () => {
      didLedHold = false;
      clearLedHold();
      ledHold = setTimeout(() => {
        didLedHold = true;
        this._haptic("medium");
        if (this._config.indicator_light_entity) {
          this._openMoreInfo(this._config.indicator_light_entity);
        }
      }, 500);
    });
    this._els.btnLed.addEventListener("pointerup", () => {
      clearLedHold();
      if (!didLedHold && this._config.indicator_light_entity && this._hass) {
        this._haptic("light");
        this._hass.callService("light", "toggle", {
          entity_id: this._config.indicator_light_entity,
        });
      }
    });
    this._els.btnLed.addEventListener("pointercancel", clearLedHold);
    this._els.btnLed.addEventListener("pointerleave", clearLedHold);

    // Som / Alerta sonoro
    this._els.btnAlarm.addEventListener("click", () => {
      if (!this._config.alarm_entity || !this._hass) return;
      this._haptic("light");
      this._hass.callService("switch", "toggle", { entity_id: this._config.alarm_entity });
    });
  }

  _syncSliderVisual(val) {
    const min = parseFloat(this._els.tempSlider.min) || 16;
    const max = parseFloat(this._els.tempSlider.max) || 28;
    const clamped = Math.max(min, Math.min(max, val));
    const pct = ((clamped - min) / (max - min)) * 100;
    this._els.tempSlider.value = clamped;
    this._els.tempSlider.style.setProperty("--pct", `${pct}%`);
    this._els.lblSliderCur.textContent = `Alvo: ${Math.round(clamped)} °C`;
  }

  _haptic(type) {
    const ev = new Event("haptic", { bubbles: true, composed: true });
    ev.detail = type;
    this.dispatchEvent(ev);
  }

  _openMoreInfo(entityId) {
    const ev = new Event("hass-more-info", { bubbles: true, composed: true });
    ev.detail = { entityId };
    this.dispatchEvent(ev);
  }

  _togglePower() {
    if (!this._hass) return;
    const climate = this._hass.states[this._config.entity];
    if (!climate) return;
    const isOff = climate.state === "off";
    const modes = climate.attributes.hvac_modes || [];
    const targetMode = isOff ? (modes.includes("auto") ? "auto" : modes.find((m) => m !== "off") || "heat") : "off";
    this._hass.callService("climate", "set_hvac_mode", {
      entity_id: this._config.entity,
      hvac_mode: targetMode,
    });
  }

  _setTemperature(temp) {
    if (!this._hass) return;
    this._hass.callService("climate", "set_temperature", {
      entity_id: this._config.entity,
      temperature: temp,
    });
  }

  _setCountdown(hours) {
    if (!this._hass || !this._config.countdown_entity) return;
    this._hass.callService("number", "set_value", {
      entity_id: this._config.countdown_entity,
      value: hours,
    });
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config || !this._els) return;

    const climate = hass.states[this._config.entity];
    const tempSensor = this._config.temperature_entity ? hass.states[this._config.temperature_entity] : null;
    const humSensor = this._config.humidity_entity ? hass.states[this._config.humidity_entity] : null;
    const countdownObj = this._config.countdown_entity ? hass.states[this._config.countdown_entity] : null;
    const lockObj = this._config.lock_entity ? hass.states[this._config.lock_entity] : null;
    const ledObj = this._config.indicator_light_entity ? hass.states[this._config.indicator_light_entity] : null;
    const alarmObj = this._config.alarm_entity ? hass.states[this._config.alarm_entity] : null;

    const sig = JSON.stringify([
      climate?.state,
      climate?.attributes?.temperature,
      climate?.attributes?.current_temperature,
      climate?.attributes?.hvac_action,
      climate?.attributes?.min_temp,
      climate?.attributes?.max_temp,
      tempSensor?.state,
      humSensor?.state,
      countdownObj?.state,
      lockObj?.state,
      ledObj?.state,
      alarmObj?.state,
    ]);
    if (sig === this._lastSig) return;
    this._lastSig = sig;

    this._els.title.textContent = this._config.name || "Aquecedor";

    const minT = climate?.attributes?.min_temp ?? this._config.min_temp;
    const maxT = climate?.attributes?.max_temp ?? this._config.max_temp;
    this._els.tempSlider.min = minT;
    this._els.tempSlider.max = maxT;
    this._els.lblMin.textContent = `${minT} °C`;
    this._els.lblMax.textContent = `${maxT} °C`;

    const isOff = !climate || climate.state === "off" || ["unavailable", "unknown"].includes(climate.state);
    const targetTemp = parseFloat(climate?.attributes?.temperature);

    const rawRoomTemp = tempSensor && !["unavailable", "unknown"].includes(tempSensor.state)
      ? parseFloat(tempSensor.state)
      : parseFloat(climate?.attributes?.current_temperature);

    const rawHum = humSensor && !["unavailable", "unknown"].includes(humSensor.state)
      ? parseFloat(humSensor.state)
      : parseFloat(climate?.attributes?.current_humidity);

    const hvacAction = (climate?.attributes?.hvac_action || "").toLowerCase();
    const isHeating =
      !isOff &&
      (hvacAction === "heating" ||
        (!isNaN(rawRoomTemp) && !isNaN(targetTemp) && rawRoomTemp < targetTemp));

    this._els.card.classList.toggle("is-off", isOff);
    this._els.card.classList.toggle("is-heating", isHeating);
    this._els.card.classList.toggle("is-idle-on", !isOff && !isHeating);

    // Coluna 1: Ambiente
    const roomStr = !isNaN(rawRoomTemp) ? `${rawRoomTemp.toFixed(1).replace(".", ",")} °C` : "—";
    const humStr = !isNaN(rawHum) ? ` · ${Math.round(rawHum)}%` : "";
    this._els.valEnv.textContent = `${roomStr}${humStr}`;

    // Coluna 2: Estado / Alvo + Slider + OLED
    if (!this._dragging && !isNaN(targetTemp)) {
      this._els.valTarget.textContent = `${Math.round(targetTemp)} °C`;
      this._els.oledTemp.textContent = `${Math.round(targetTemp)}°`;
      this._syncSliderVisual(targetTemp);
    }
    this._els.valTarget.classList.toggle("heating", isHeating);

    if (isOff) {
      this._els.lblState.textContent = "Desligado";
    } else if (isHeating) {
      this._els.lblState.textContent = "A Aquecer";
    } else {
      this._els.lblState.textContent = "Temperatura OK";
    }

    this._els.oledHum.textContent = !isNaN(rawHum) ? `${Math.round(rawHum)}%` : "--%";

    // Coluna 3: Temporizador
    const hoursVal = parseFloat(countdownObj?.state);
    const activeHours = !isNaN(hoursVal) && hoursVal > 0 ? hoursVal : 0;
    this._els.valTimer.textContent = activeHours > 0 ? `${activeHours} h` : "Desligado";

    this.shadowRoot.querySelectorAll(".preset-btn").forEach((btn) => {
      const h = parseInt(btn.dataset.hours, 10);
      btn.classList.toggle("selected", h === activeHours);
    });

    // Botão Principal Ligar / Desligar
    this._els.btnPower.classList.toggle("active", !isOff);
    this._els.lblPower.textContent = isOff ? "Ligar" : "Desligar";

    // Toggles de Topo
    if (lockObj) {
      this._els.btnLock.style.display = "inline-flex";
      const locked = lockObj.state === "on";
      this._els.btnLock.classList.toggle("warm-on", locked);
      this._els.iconLock.setAttribute("icon", locked ? "mdi:lock" : "mdi:lock-open-outline");
    } else {
      this._els.btnLock.style.display = "none";
    }

    if (ledObj) {
      this._els.btnLed.style.display = "inline-flex";
      const ledOn = ledObj.state === "on";
      this._els.btnLed.classList.toggle("active", ledOn);
      this._els.iconLed.setAttribute("icon", ledOn ? "mdi:led-on" : "mdi:led-off");
      this._els.card.classList.toggle("led-off", !ledOn);
    } else {
      this._els.btnLed.style.display = "none";
      this._els.card.classList.remove("led-off");
    }

    if (alarmObj) {
      this._els.btnAlarm.style.display = "inline-flex";
      const alarmOn = alarmObj.state === "on";
      this._els.btnAlarm.classList.toggle("active", alarmOn);
      this._els.iconAlarm.setAttribute("icon", alarmOn ? "mdi:volume-high" : "mdi:volume-off");
    } else {
      this._els.btnAlarm.style.display = "none";
    }

    // Erro / Falha do equipamento
    const faultCode = climate?.attributes?.["heater.fault"];
    const hasFault = typeof faultCode === "number" && faultCode > 0;
    this._els.pillFault.classList.toggle("visible", hasFault);
  }
}

customElements.define("smartmi-heater-card", SmartmiHeaterCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: "smartmi-heater-card",
  name: "Smartmi Heater Card",
  description: "Card minimalista vetorial para Smartmi Smart Convector Heater 1S (ZB1)",
});