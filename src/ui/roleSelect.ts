import { fadeOutBgm, playBgm } from '../audio/bgm.ts';
import { loadTiltCamera, saveTiltCamera } from '../camera/tiltCamera.ts';
import type { PartyRoleName } from '../constants.ts';
import { ALL_ROLES, PARTY_ROLES } from '../constants.ts';
import {
  isBindableSkillKey,
  keyCodeToLabel,
  loadSkillKeys,
  saveSkillKeys,
  type SkillKeyBinds,
  type SkillSlot,
} from '../controls/keyboardMouseController.ts';
import type { SkillStats } from '../skills/skillSystem.ts';
import { initCreditsFooter, setCreditsFooterAllowed } from './creditsFooter.ts';

export function showRoleSelect(onStart: (role: PartyRoleName, skillKeys: SkillKeyBinds) => void) {
  const overlay = document.getElementById('instructions')!;
  const menuBlur = document.getElementById('menuBlur')!;
  overlay.style.display = 'block';
  menuBlur.classList.remove('is-hidden');
  initCreditsFooter();
  setCreditsFooterAllowed(true);

  const select = document.getElementById('roleSelect') as HTMLSelectElement;
  const tiltInput = document.getElementById('tiltCameraInput') as HTMLInputElement;
  const tiltValue = document.getElementById('tiltCameraValue')!;
  const startBtn = document.getElementById('startButton')!;
  const bindButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>('.skill-bind-btn')
  );

  let skillKeys = loadSkillKeys();
  let listeningSlot: SkillSlot | null = null;

  const lastRole = localStorage.getItem('lastSelectedRole') as PartyRoleName | null;
  if (lastRole && ALL_ROLES.includes(lastRole)) {
    select.value = lastRole;
  }

  const refreshBindLabels = () => {
    for (const btn of bindButtons) {
      const slot = btn.dataset.slot as SkillSlot;
      btn.textContent = listeningSlot === slot ? 'Press a key…' : keyCodeToLabel(skillKeys[slot]);
      btn.classList.toggle('is-listening', listeningSlot === slot);
    }
  };
  refreshBindLabels();

  const stopListening = () => {
    listeningSlot = null;
    refreshBindLabels();
  };

  const onKeyCapture = (e: KeyboardEvent) => {
    if (!listeningSlot) return;
    e.preventDefault();
    e.stopPropagation();

    if (e.code === 'Escape') {
      stopListening();
      return;
    }
    if (!isBindableSkillKey(e.code)) return;

    const next = { ...skillKeys, [listeningSlot]: e.code };
    // If another skill already uses this key, swap
    for (const slot of ['skill1', 'skill2', 'skill3', 'skill4'] as SkillSlot[]) {
      if (slot !== listeningSlot && next[slot] === e.code) {
        next[slot] = skillKeys[listeningSlot];
      }
    }
    skillKeys = next;
    saveSkillKeys(skillKeys);
    stopListening();
  };

  document.addEventListener('keydown', onKeyCapture, true);

  for (const btn of bindButtons) {
    btn.onclick = () => {
      const slot = btn.dataset.slot as SkillSlot;
      listeningSlot = listeningSlot === slot ? null : slot;
      refreshBindLabels();
    };
  }

  const tilt = loadTiltCamera();
  tiltInput.value = String(tilt);
  tiltValue.textContent = String(tilt);
  tiltInput.oninput = () => {
    tiltValue.textContent = tiltInput.value;
  };

  startBtn.onclick = () => {
    document.removeEventListener('keydown', onKeyCapture, true);
    const role = select.value as PartyRoleName;
    localStorage.setItem('lastSelectedRole', role);
    saveSkillKeys(skillKeys);
    saveTiltCamera(Number(tiltInput.value));
    overlay.style.display = 'none';
    menuBlur.classList.add('is-hidden');
    setCreditsFooterAllowed(false);
    playBgm();
    onStart(role, skillKeys);
  };
}

export function showResults(
  skillStats: SkillStats,
  playerHp: number,
  survived: boolean,
  faults: string[] = []
) {
  const overlay = document.getElementById('results')!;
  overlay.style.display = 'block';
  setCreditsFooterAllowed(true);

  document.getElementById('resultScore')!.textContent = String(skillStats.score);
  document.getElementById('resultSkillsUsed')!.textContent = String(skillStats.skillsUsed);
  document.getElementById('resultHp')!.textContent = String(playerHp);
  document.getElementById('resultStatus')!.textContent = survived ? 'Survived!' : 'Knocked Down';

  const faultsEl = document.getElementById('resultFaults')!;
  faultsEl.replaceChildren();
  if (faults.length === 0) {
    const none = document.createElement('div');
    none.className = 'fault-item';
    none.textContent = 'None';
    faultsEl.appendChild(none);
  } else {
    for (const fault of faults) {
      const item = document.createElement('div');
      item.className = 'fault-item';
      item.textContent = `• ${fault}`;
      faultsEl.appendChild(item);
    }
  }

  const restartBtn = document.getElementById('restartButton') as HTMLButtonElement;
  restartBtn.onclick = () => {
    location.reload();
  };
}

export function getRoleLabel(role: PartyRoleName): string {
  return `${role} (${PARTY_ROLES[role].description})`;
}
