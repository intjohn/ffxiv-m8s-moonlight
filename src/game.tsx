import { useRef, useEffect } from 'react';
import { Game as GameCore } from './gameCore';

export const Game = () => {
  const gameContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (gameContainerRef.current) {
      new GameCore();
    }
  }, []);

  return (
    <div id="gameContainer" ref={gameContainerRef}>
      <div id="menuBlur" aria-hidden="true"></div>
      <div id="ui">
        <div id="score">Score: <span id="scoreValue">0</span></div>
        <div id="health">HP: 10000</div>
        <div id="phase">Phase: —</div>
        <div id="partyList"></div>
      </div>

      <div id="countdown"></div>

      <div id="barContainer" className="is-hidden"></div>
      <div id="abilityBar" className="is-hidden"></div>
      <div id="skillBar" className="is-hidden"></div>

      <div id="instructions">
        <button type="button" className="panel-icon-btn" id="detailConfigBtn" aria-label="Settings" title="Settings">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54A.5.5 0 0 0 14.3 2h-4.6a.5.5 0 0 0-.49.42l-.36 2.54c-.59.24-1.13.55-1.62.94l-2.39-.96a.5.5 0 0 0-.6.22L2.32 8.48a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94L2.44 14.58a.5.5 0 0 0-.12.64l1.92 3.32c.14.24.43.34.68.22l2.39-.96c.5.39 1.04.71 1.62.94l.36 2.54c.05.24.25.42.49.42h4.6c.24 0 .44-.18.49-.42l.36-2.54c.59-.24 1.13-.55 1.62-.94l2.39.96c.25.1.54 0 .68-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"/>
          </svg>
        </button>
        <h2>M8S「幻狼招來」模擬器</h2>
        <p>閃躲的同時打出技能連段！</p>
        <div className="mode-toggle" role="group" aria-label="Input device">
          <button type="button" className="mode-toggle-btn is-active" id="inputKeyboardBtn" data-device="keyboard">Keyboard</button>
          <button type="button" className="mode-toggle-btn" id="inputGamepadBtn" data-device="gamepad">Gamepad</button>
        </div>
        <div className="controls-hint" id="controlsHint">
          WASD — Move &nbsp;|&nbsp; Mouse — Camera<br/>
          Q/E — Strafe &nbsp;|&nbsp; Scroll — Zoom &nbsp;|&nbsp; 1–4 / Click — Skills (2.5s GCD)<br/>
          Advanced: 5–6 — oGCD Abilities
        </div>
        <div className="mode-toggle" role="group" aria-label="Game mode">
          <button type="button" className="mode-toggle-btn is-active" id="modeNormalBtn" data-mode="normal">Normal</button>
          <button type="button" className="mode-toggle-btn" id="modeAdvancedBtn" data-mode="advanced">Advanced</button>
        </div>
        <label htmlFor="roleSelect"><strong>Select your role:</strong></label>
        <select id="roleSelect">
          <option value="MT">MT (Main Tank)</option>
          <option value="ST">ST (Sub Tank)</option>
          <option value="H1">H1 (Healer 1)</option>
          <option value="H2">H2 (Healer 2)</option>
          <option value="D1">D1 (DPS 1)</option>
          <option value="D2">D2 (DPS 2)</option>
          <option value="D3">D3 (DPS 3)</option>
          <option value="D4">D4 (DPS 4)</option>
        </select>
        <br/>
        <button id="startButton">Start Game</button>
      </div>

      <div id="detailConfig" aria-hidden="true">
        <button type="button" className="panel-icon-btn" id="detailConfigClose" aria-label="Close">×</button>
        <h2>Settings</h2>
        <div id="keyboardSettings">
          <strong>Movement keys:</strong>
          <div className="skill-binds" id="movementBinds">
            <div className="skill-bind-row">
              <label>Forward</label>
              <button type="button" className="skill-bind-btn" data-slot="up">W</button>
            </div>
            <div className="skill-bind-row">
              <label>Back</label>
              <button type="button" className="skill-bind-btn" data-slot="down">S</button>
            </div>
            <div className="skill-bind-row">
              <label>Turn Left</label>
              <button type="button" className="skill-bind-btn" data-slot="left">A</button>
            </div>
            <div className="skill-bind-row">
              <label>Turn Right</label>
              <button type="button" className="skill-bind-btn" data-slot="right">D</button>
            </div>
            <div className="skill-bind-row">
              <label>Strafe Left</label>
              <button type="button" className="skill-bind-btn" data-slot="upLeft">Q</button>
            </div>
            <div className="skill-bind-row">
              <label>Strafe Right</label>
              <button type="button" className="skill-bind-btn" data-slot="upRight">E</button>
            </div>
          </div>
          <label><strong>Movement type:</strong></label>
          <div className="mode-toggle" role="group" aria-label="Movement type">
            <button type="button" className="mode-toggle-btn is-active" id="movementStandardBtn" data-mode="standard">Standard (character-based)</button>
            <button type="button" className="mode-toggle-btn" id="movementLegacyBtn" data-mode="legacy">Legacy (camera-based)</button>
          </div>
          <strong>Skill keys:</strong>
          <div className="skill-binds" id="skillBinds">
            <div className="skill-bind-row">
              <label>Skill 1</label>
              <button type="button" className="skill-bind-btn" data-slot="skill1">1</button>
            </div>
            <div className="skill-bind-row">
              <label>Skill 2</label>
              <button type="button" className="skill-bind-btn" data-slot="skill2">2</button>
            </div>
            <div className="skill-bind-row">
              <label>Skill 3</label>
              <button type="button" className="skill-bind-btn" data-slot="skill3">3</button>
            </div>
            <div className="skill-bind-row">
              <label>Skill 4</label>
              <button type="button" className="skill-bind-btn" data-slot="skill4">4</button>
            </div>
            <div className="skill-bind-row">
              <label>Ability 1</label>
              <button type="button" className="skill-bind-btn" data-slot="ability1">5</button>
            </div>
            <div className="skill-bind-row">
              <label>Ability 2</label>
              <button type="button" className="skill-bind-btn" data-slot="ability2">6</button>
            </div>
          </div>
        </div>
        <div id="gamepadSettings" className="is-hidden">
          <p className="controls-hint" style={{ marginTop: '0' }}>LS — Move (camera-relative) &nbsp;|&nbsp; RS — Camera &nbsp;|&nbsp; LB+RS — Zoom</p>
          <strong>Gamepad binds:</strong>
          <div className="skill-binds" id="gamepadBinds">
            <div className="skill-bind-row">
              <label>Skill 1</label>
              <button type="button" className="skill-bind-btn gamepad-bind-btn" data-gamepad-slot="skill1">X</button>
            </div>
            <div className="skill-bind-row">
              <label>Skill 2</label>
              <button type="button" className="skill-bind-btn gamepad-bind-btn" data-gamepad-slot="skill2">Y</button>
            </div>
            <div className="skill-bind-row">
              <label>Skill 3</label>
              <button type="button" className="skill-bind-btn gamepad-bind-btn" data-gamepad-slot="skill3">B</button>
            </div>
            <div className="skill-bind-row">
              <label>Skill 4</label>
              <button type="button" className="skill-bind-btn gamepad-bind-btn" data-gamepad-slot="skill4">D↑</button>
            </div>
            <div className="skill-bind-row">
              <label>Ability 1</label>
              <button type="button" className="skill-bind-btn gamepad-bind-btn" data-gamepad-slot="ability1">RB</button>
            </div>
            <div className="skill-bind-row">
              <label>Ability 2</label>
              <button type="button" className="skill-bind-btn gamepad-bind-btn" data-gamepad-slot="ability2">D←</button>
            </div>
            <div className="skill-bind-row">
              <label>Jump</label>
              <button type="button" className="skill-bind-btn gamepad-bind-btn" data-gamepad-slot="jump">A</button>
            </div>
          </div>
        </div>
        <label htmlFor="tiltCameraInput"><strong>Camera tilt:</strong></label>
        <div className="tilt-row">
          <input type="range" id="tiltCameraInput" min="0" max="10" step="1" value="0" />
          <span id="tiltCameraValue">0</span>
        </div>
      </div>

      <div id="results">
        <h2>Results</h2>
        <div className="result-row"><span className="result-label">Score</span><span className="result-value" id="resultScore">0</span></div>
        <div className="result-row"><span className="result-label">GCDs Landed</span><span className="result-value" id="resultSkillsUsed">0</span></div>
        <div className="result-row"><span className="result-label">Final HP</span><span className="result-value" id="resultHp">0</span></div>
        <div className="result-row"><span className="result-label">Status</span><span className="result-value" id="resultStatus">—</span></div>
        <div className="result-faults">
          <div className="result-faults-title">Faults</div>
          <div id="resultFaults"></div>
        </div>
        <button id="restartButton">Play Again</button>
      </div>

      <footer id="creditsFooter" className="credits-footer" aria-expanded="false">
        <div className="credits-bar">
          <div className="credits-edge-line credits-edge-line--left" aria-hidden="true"></div>
          <button type="button" id="creditsToggle" className="credits-toggle">Credits</button>
          <div className="credits-edge-line credits-edge-line--right" aria-hidden="true"></div>
        </div>
        <div id="creditsPanel" className="credits-panel">
          <p>Background Music by <a href="https://amachamusic.chagasi.com/" target="_blank" rel="noopener noreferrer">Amacha Music Factory</a></p>
          <p>Sound Effects by <a href="https://soundeffect-lab.info/" target="_blank" rel="noopener noreferrer">Sound Effect Lab</a></p>
        </div>
      </footer>
    </div>
  );
};