import type { AbilityId, SkillId, SkillSystem } from '../skills/skillSystem.ts';
import {
  gamepadButtonLabel,
  type GamepadActionBinds,
} from '../controls/gamepadController.ts';
import { renderSkillBindLabel, type SkillKeyBinds } from '../controls/keyboardMouseController.ts';
import { gTimer } from '../events/eventTimer.ts';

const COMBO_DASH_OUTLINE_COLOR = '#ed632c';
const COMBO_DASH_FILL_COLOR = '#edcd2c';

/**
 * Creates a combo overlay simulating FFXIV combo style, with dash border circulating along the button edge.
 * The dash border has outlines for each dash section.
 * @param rx - The radius of the corners for the combo dash border.
 * @returns The combo overlay that can be used to decorate an action button.
 */
function createComboOverlay(rx = '10'): SVGSVGElement {
  const comboOverlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  comboOverlay.setAttribute('width', '100%');
  comboOverlay.setAttribute('height', '100%');
  comboOverlay.setAttribute('class', 'animated-border');

  // This will be the outlines of the dash sections, with orange color.
  const rect1 = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  rect1.setAttribute('class', 'border-outer');
  rect1.setAttribute('fill', 'none');
  rect1.setAttribute('rx', rx);
  rect1.setAttribute('stroke', COMBO_DASH_OUTLINE_COLOR);
  rect1.setAttribute('stroke-width', '9');

  // This will be the fillings of the dash sections, with yellow color.
  const rect2 = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  rect2.setAttribute('class', 'border-inner');
  rect2.setAttribute('fill', 'none');
  rect2.setAttribute('rx', rx);
  rect2.setAttribute('stroke', COMBO_DASH_FILL_COLOR);
  rect2.setAttribute('stroke-width', '7');

  comboOverlay.appendChild(rect1);
  comboOverlay.appendChild(rect2);
  return comboOverlay;
}

export class SkillBar {
  private root: HTMLElement;
  private abilityRoot: HTMLElement;
  private buttons = new Map<SkillId, HTMLButtonElement>();
  private overlays = new Map<SkillId, HTMLDivElement>();
  private labels = new Map<SkillId, HTMLSpanElement>();
  private abilityButtons = new Map<AbilityId, HTMLButtonElement>();
  private abilityOverlays = new Map<AbilityId, HTMLDivElement>();
  private abilityLabels = new Map<AbilityId, HTMLSpanElement>();
  private abilityComboOverlays = new Map<AbilityId, SVGSVGElement>();
  private onSkill: ((skill: SkillId) => void) | null = null;
  private onAbility: ((ability: AbilityId) => void) | null = null;
  private skills: SkillSystem | null = null;
  private comboOverlay: SVGSVGElement | null = null;

  constructor(rootId = 'skillBar', abilityRootId = 'abilityBar') {
    this.root = document.getElementById(rootId)!;
    this.abilityRoot = document.getElementById(abilityRootId)!;
    this.build();
    this.buildAbilities();
    this.setAdvancedVisible(false);
  }

  private build() {
    this.root.replaceChildren();
    this.comboOverlay = createComboOverlay('10');

    for (const id of [1, 2, 3, 4] as SkillId[]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skill-btn';
      btn.dataset.skill = String(id);

      const face = document.createElement('div');
      face.className = 'skill-face';

      const label = document.createElement('span');
      label.className = 'skill-key';
      label.textContent = String(id);
      face.appendChild(label);

      const overlay = document.createElement('div');
      overlay.className = 'skill-gcd';
      overlay.style.setProperty('--gcd-progress', '0');

      btn.appendChild(face);
      btn.appendChild(overlay);

      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.onSkill?.(id);
        btn.classList.add('is-pressed');
        window.setTimeout(() => btn.classList.remove('is-pressed'), 10);
      });

      this.root.appendChild(btn);
      this.buttons.set(id, btn);
      this.overlays.set(id, overlay);
      this.labels.set(id, label);
    }
  }

  private buildHotbar() {
    const hotbar = document.createElement('div');
    hotbar.id = 'hotbar';
  }

  private buildButton(id: SkillId, className: string) {
    const btn = document.createElement('button');
  }

  private buildHotbarSkillRow() {
    const row = document.createElement('div');
    row.id = 'hotbar-skill-row';

    for (const id of [1, 2, 3, 4] as SkillId[]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skill-btn';
      btn.dataset.skill = String(id);

      const face = document.createElement('div');
      face.className = 'skill-face';

      const label = document.createElement('span');
      label.className = 'skill-key';
      label.textContent = String(id);
      face.appendChild(label);

      const overlay = document.createElement('div');
      overlay.className = 'skill-gcd';
      overlay.style.setProperty('--gcd-progress', '0');

      btn.appendChild(face);
      btn.appendChild(overlay);

      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.onSkill?.(id);
        btn.classList.add('is-pressed');
        window.setTimeout(() => btn.classList.remove('is-pressed'), 10);
      });

      row.appendChild(btn);
      this.buttons.set(id, btn);
      this.overlays.set(id, overlay);
      this.labels.set(id, label);
    }

    return row;
  }

  private buildAbilities() {
    this.abilityRoot.replaceChildren();

    for (const id of [1, 2] as AbilityId[]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skill-btn ability-btn';
      btn.dataset.ability = String(id);
      btn.disabled = true;

      const face = document.createElement('div');
      face.className = 'skill-face';

      const label = document.createElement('span');
      label.className = 'skill-key';
      label.textContent = String(id + 4);
      face.appendChild(label);

      const overlay = document.createElement('div');
      overlay.className = 'skill-gcd';
      overlay.style.setProperty('--gcd-progress', '0');

      btn.appendChild(face);
      btn.appendChild(overlay);

      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.onAbility?.(id);
        btn.classList.add('is-pressed');
        window.setTimeout(() => btn.classList.remove('is-pressed'), 100);
      });

      this.abilityRoot.appendChild(btn);
      this.abilityButtons.set(id, btn);
      this.abilityOverlays.set(id, overlay);
      this.abilityLabels.set(id, label);
      this.abilityComboOverlays.set(id, createComboOverlay('8'));
    }
  }

  onSkillClick(cb: (skill: SkillId) => void) {
    this.onSkill = cb;
  }

  onAbilityClick(cb: (ability: AbilityId) => void) {
    this.onAbility = cb;
  }

  setSkillBarVisible(visible: boolean) {
    this.root.classList.toggle('is-hidden', !visible);
  }

  setAdvancedVisible(visible: boolean) {
    this.abilityRoot.classList.toggle('is-hidden', !visible);
  }

  setKeyLabels(binds: SkillKeyBinds) {
    for (const id of [1, 2, 3, 4] as SkillId[]) {
      const label = this.labels.get(id);
      const bind = binds[`skill${id}` as keyof SkillKeyBinds];
      if (label && bind) renderSkillBindLabel(label, bind);
    }
    for (const id of [1, 2] as AbilityId[]) {
      const label = this.abilityLabels.get(id);
      const bind = binds[`ability${id}` as keyof SkillKeyBinds];
      if (label && bind) renderSkillBindLabel(label, bind);
    }
  }

  setGamepadKeyLabels(binds: GamepadActionBinds) {
    for (const id of [1, 2, 3, 4] as SkillId[]) {
      const label = this.labels.get(id);
      const slot = `skill${id}` as keyof GamepadActionBinds;
      if (label) {
        label.replaceChildren();
        label.textContent = gamepadButtonLabel(binds[slot]);
      }
    }
    for (const id of [1, 2] as AbilityId[]) {
      const label = this.abilityLabels.get(id);
      const slot = `ability${id}` as keyof GamepadActionBinds;
      if (label) {
        label.replaceChildren();
        label.textContent = gamepadButtonLabel(binds[slot]);
      }
    }
  }

  attach(skills: SkillSystem) {
    this.skills = skills;
    // this.startTick();
    // this.refresh();
  }

  detach() {
    this.skills = null;
    // this.stopTick();
    // this.refresh();
  }

  flash(skill: SkillId) {
    const btn = this.buttons.get(skill);
    if (!btn) return;
    btn.classList.add('is-pressed');
    window.setTimeout(() => btn.classList.remove('is-pressed'), 100);
  }

  flashAbility(ability: AbilityId) {
    const btn = this.abilityButtons.get(ability);
    if (!btn) return;
    btn.classList.add('is-pressed');
    window.setTimeout(() => btn.classList.remove('is-pressed'), 100);
  }

  update() {
    const now = gTimer.getElapsed();
    const state = this.skills?.getUiState(now) ?? {
      combo: 0,
      nextSkill: 1 as SkillId,
      gcdProgress: 0,
      gcdActive: false,
      enabled: false,
      advancedMode: false,
      ability1: { enabled: false, highlighted: false, cdProgress: 0, cdActive: false },
      ability2: { enabled: false, highlighted: false, cdProgress: 0, cdActive: false },
    };

    this.setAdvancedVisible(state.advancedMode);

    for (const id of [1, 2, 3, 4] as SkillId[]) {
      const btn = this.buttons.get(id)!;
      const overlay = this.overlays.get(id)!;
      btn.disabled = !state.enabled;
      overlay.style.setProperty('--gcd-progress', String(state.gcdProgress));
      overlay.classList.toggle('is-active', state.gcdActive);
      if (state.enabled && id > 1 && id === state.nextSkill) {
        if (!btn.contains(this.comboOverlay!)) {
          btn.appendChild(this.comboOverlay!);
        }
      } else if (btn.contains(this.comboOverlay!)) {
        btn.removeChild(this.comboOverlay!);
      }
    }

    for (const id of [1, 2] as AbilityId[]) {
      const btn = this.abilityButtons.get(id)!;
      const overlay = this.abilityOverlays.get(id)!;
      const combo = this.abilityComboOverlays.get(id)!;
      const slot = id === 1 ? state.ability1 : state.ability2;
      btn.disabled = !slot.enabled;
      overlay.style.setProperty('--gcd-progress', String(slot.cdProgress));
      overlay.classList.toggle('is-active', slot.cdActive);
      if (slot.highlighted) {
        if (!btn.contains(combo)) btn.appendChild(combo);
      } else if (btn.contains(combo)) {
        btn.removeChild(combo);
      }
    }
  }
}
