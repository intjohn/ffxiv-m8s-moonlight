import type { SkillId, SkillSystem } from '../skills/skillSystem.ts';
import { renderSkillBindLabel, type SkillKeyBinds } from '../controls/keyboardMouseController.ts';

export class SkillBar {
  private root: HTMLElement;
  private buttons = new Map<SkillId, HTMLButtonElement>();
  private overlays = new Map<SkillId, HTMLDivElement>();
  private labels = new Map<SkillId, HTMLSpanElement>();
  private onSkill: ((skill: SkillId) => void) | null = null;
  private animationFrame: number | null = null;
  private skills: SkillSystem | null = null;
  private comboOverlay: SVGSVGElement | null = null;

  constructor(rootId = 'skillBar') {
    this.root = document.getElementById(rootId)!;
    this.build();
  }

  private build() {
    this.root.replaceChildren();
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
        window.setTimeout(() => btn.classList.remove('is-pressed'), 100);
      });

      this.root.appendChild(btn);
      this.buttons.set(id, btn);
      this.overlays.set(id, overlay);
      this.labels.set(id, label);
      
      
      const comboOverlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      comboOverlay.setAttribute('width', '100%');
      comboOverlay.setAttribute('height', '100%');
      comboOverlay.setAttribute('class', 'animated-border');

      const rect1 = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect1.setAttribute('class', 'border-outer');
      rect1.setAttribute('fill', 'none');
      rect1.setAttribute('rx', '10');
      rect1.setAttribute('stroke', '#ed632c');
      rect1.setAttribute('stroke-width', '9');

      const rect2 = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect2.setAttribute('class', 'border-inner');
      rect2.setAttribute('fill', 'none');
      rect2.setAttribute('rx', '10');
      rect2.setAttribute('stroke', '#edcd2c');
      rect2.setAttribute('stroke-width', '7');

      comboOverlay.appendChild(rect1);
      comboOverlay.appendChild(rect2);

      this.comboOverlay = comboOverlay;
    }
  }

  onSkillClick(cb: (skill: SkillId) => void) {
    this.onSkill = cb;
  }

  setKeyLabels(binds: SkillKeyBinds) {
    (Object.entries(binds) as [keyof SkillKeyBinds, string][]).forEach(([key, bind]) => {
      const id = Number(key.replace('skill', '')) as SkillId;
      const label = this.labels.get(id);
      if (label) renderSkillBindLabel(label, bind);
    });
  }

  attach(skills: SkillSystem) {
    this.skills = skills;
    this.startTick();
    this.refresh();
  }

  detach() {
    this.skills = null;
    this.stopTick();
    this.refresh();
  }

  flash(skill: SkillId) {
    const btn = this.buttons.get(skill);
    if (!btn) return;
    btn.classList.add('is-pressed');
    window.setTimeout(() => btn.classList.remove('is-pressed'), 100);
  }

  refresh() {
    const state = this.skills?.getUiState() ?? {
      combo: 0,
      nextSkill: 1 as SkillId,
      gcdProgress: 0,
      gcdActive: false,
      enabled: false,
    };

    for (const id of [1, 2, 3, 4] as SkillId[]) {
      const btn = this.buttons.get(id)!;
      const overlay = this.overlays.get(id)!;
      btn.disabled = !state.enabled;
      // btn.classList.toggle('is-combo', id === state.nextSkill);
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
  }

  private startTick() {
    if (this.animationFrame !== null) return;
    const tick = () => {
      this.refresh();
      this.animationFrame = requestAnimationFrame(tick);
    };
    this.animationFrame = requestAnimationFrame(tick);
  }

  private stopTick() {
    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
  }
}
