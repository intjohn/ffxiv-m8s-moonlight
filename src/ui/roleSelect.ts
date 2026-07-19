import { playBgm } from '../audio/bgm.ts';
import { loadTiltCamera, saveTiltCamera } from '../camera/tiltCamera.ts';
import type { PartyRoleName } from '../constants.ts';
import { ALL_ROLES, PARTY_ROLES } from '../constants.ts';
import {
  isBindableKey,
  keyCodeToLabel,
  loadMovementKeys,
  loadSkillKeys,
  MOVEMENT_SLOTS,
  renderSkillBindLabel,
  saveMovementKeys,
  saveSkillKeys,
  skillBindFromEvent,
  SKILL_SLOTS,
  type BindSlot,
  type MovementKeyBinds,
  type MovementSlot,
  type SkillKeyBinds,
} from '../controls/keyboardMouseController.ts';
import {
  loadMovementMode,
  saveMovementMode,
} from '../controls/movementMode.ts';
import type { SkillStats } from '../skills/skillSystem.ts';
import { initCreditsFooter, setCreditsFooterAllowed } from './creditsFooter.ts';

const GAME_MODE_STORAGE_KEY = 'gameMode';

export type GameMode = 'normal' | 'advanced';

function loadGameMode(): GameMode {
  return localStorage.getItem(GAME_MODE_STORAGE_KEY) === 'advanced' ? 'advanced' : 'normal';
}

function saveGameMode(mode: GameMode) {
  localStorage.setItem(GAME_MODE_STORAGE_KEY, mode);
}

function isMovementSlot(slot: BindSlot): slot is MovementSlot {
  return (MOVEMENT_SLOTS as string[]).includes(slot);
}

function hasAnyModifier(e: KeyboardEvent): boolean {
  return e.shiftKey || e.altKey || e.ctrlKey || e.metaKey;
}

export function showRoleSelect(
  onStart: (
    role: PartyRoleName,
    skillKeys: SkillKeyBinds,
    movementKeys: MovementKeyBinds,
    advancedMode: boolean
  ) => void
) {
  const overlay = document.getElementById('instructions')!;
  const menuBlur = document.getElementById('menuBlur')!;
  const detailConfig = document.getElementById('detailConfig')!;
  const detailConfigBtn = document.getElementById('detailConfigBtn')!;
  const detailConfigClose = document.getElementById('detailConfigClose')!;
  overlay.style.display = 'block';
  menuBlur.classList.remove('is-hidden');
  initCreditsFooter();
  setCreditsFooterAllowed(true);

  const select = document.getElementById('roleSelect') as HTMLSelectElement;
  const tiltInput = document.getElementById('tiltCameraInput') as HTMLInputElement;
  const tiltValue = document.getElementById('tiltCameraValue')!;
  const startBtn = document.getElementById('startButton')!;
  const modeNormalBtn = document.getElementById('modeNormalBtn')!;
  const modeAdvancedBtn = document.getElementById('modeAdvancedBtn')!;
  const movementStandardBtn = document.getElementById('movementStandardBtn')!;
  const movementLegacyBtn = document.getElementById('movementLegacyBtn')!;
  const bindButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>('.skill-bind-btn')
  );

  let skillKeys = loadSkillKeys();
  let movementKeys = loadMovementKeys();
  let listeningSlot: BindSlot | null = null;
  let gameMode = loadGameMode();
  let movementMode = loadMovementMode();

  const refreshModeToggle = () => {
    modeNormalBtn.classList.toggle('is-active', gameMode === 'normal');
    modeAdvancedBtn.classList.toggle('is-active', gameMode === 'advanced');
  };
  refreshModeToggle();

  modeNormalBtn.onclick = () => {
    gameMode = 'normal';
    saveGameMode(gameMode);
    refreshModeToggle();
  };
  modeAdvancedBtn.onclick = () => {
    gameMode = 'advanced';
    saveGameMode(gameMode);
    refreshModeToggle();
  };

  const refreshMovementModeToggle = () => {
    movementStandardBtn.classList.toggle('is-active', movementMode === 'standard');
    movementLegacyBtn.classList.toggle('is-active', movementMode === 'legacy');
  };
  refreshMovementModeToggle();

  movementStandardBtn.onclick = () => {
    movementMode = 'standard';
    saveMovementMode(movementMode);
    refreshMovementModeToggle();
  };
  movementLegacyBtn.onclick = () => {
    movementMode = 'legacy';
    saveMovementMode(movementMode);
    refreshMovementModeToggle();
  };

  const lastRole = localStorage.getItem('lastSelectedRole') as PartyRoleName | null;
  if (lastRole && ALL_ROLES.includes(lastRole)) {
    select.value = lastRole;
  }

  const setBindButtonLabel = (btn: HTMLButtonElement, slot: BindSlot) => {
    if (listeningSlot === slot) {
      btn.textContent = 'Press a key…';
      return;
    }
    if (isMovementSlot(slot)) {
      btn.textContent = keyCodeToLabel(movementKeys[slot]);
      return;
    }
    renderSkillBindLabel(btn, skillKeys[slot]);
  };

  const refreshBindLabels = () => {
    for (const btn of bindButtons) {
      const slot = btn.dataset.slot as BindSlot;
      setBindButtonLabel(btn, slot);
      btn.classList.toggle('is-listening', listeningSlot === slot);
    }
  };

  const stopListening = () => {
    listeningSlot = null;
    refreshBindLabels();
  };

  const isConfigOpen = () => detailConfig.classList.contains('is-open');

  const openConfig = () => {
    detailConfig.classList.add('is-open');
    detailConfig.setAttribute('aria-hidden', 'false');
  };

  const closeConfig = () => {
    stopListening();
    detailConfig.classList.remove('is-open');
    detailConfig.setAttribute('aria-hidden', 'true');
  };

  refreshBindLabels();

  const applyBind = (slot: BindSlot, bind: string) => {
    const previous = isMovementSlot(slot) ? movementKeys[slot] : skillKeys[slot];
    const nextMovement = { ...movementKeys };
    const nextSkill = { ...skillKeys };

    if (isMovementSlot(slot)) {
      nextMovement[slot] = bind;
    } else {
      nextSkill[slot] = bind;
    }

    for (const other of MOVEMENT_SLOTS) {
      if (other !== slot && nextMovement[other] === bind) {
        nextMovement[other] = previous;
      }
    }
    for (const other of SKILL_SLOTS) {
      if (other !== slot && nextSkill[other] === bind) {
        nextSkill[other] = previous;
      }
    }

    movementKeys = nextMovement;
    skillKeys = nextSkill;
    saveMovementKeys(movementKeys);
    saveSkillKeys(skillKeys);
  };

  const onKeyCapture = (e: KeyboardEvent) => {
    if (listeningSlot) {
      e.preventDefault();
      e.stopPropagation();

      if (e.code === 'Escape') {
        stopListening();
        return;
      }

      if (isMovementSlot(listeningSlot)) {
        if (hasAnyModifier(e)) return;
        if (!isBindableKey(e.code)) return;
        applyBind(listeningSlot, e.code);
        stopListening();
        return;
      }

      const skillBind = skillBindFromEvent(e);
      if (!skillBind) return;
      applyBind(listeningSlot, skillBind);
      stopListening();
      return;
    }

    if (e.code === 'Escape' && isConfigOpen()) {
      e.preventDefault();
      e.stopPropagation();
      closeConfig();
    }
  };

  document.addEventListener('keydown', onKeyCapture, true);

  detailConfigBtn.onclick = () => {
    if (isConfigOpen()) closeConfig();
    else openConfig();
  };
  detailConfigClose.onclick = () => closeConfig();

  for (const btn of bindButtons) {
    btn.onclick = () => {
      const slot = btn.dataset.slot as BindSlot;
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
    closeConfig();
    const role = select.value as PartyRoleName;
    localStorage.setItem('lastSelectedRole', role);
    saveMovementKeys(movementKeys);
    saveSkillKeys(skillKeys);
    saveGameMode(gameMode);
    saveMovementMode(movementMode);
    saveTiltCamera(Number(tiltInput.value));
    overlay.style.display = 'none';
    menuBlur.classList.add('is-hidden');
    setCreditsFooterAllowed(false);
    playBgm();
    onStart(role, skillKeys, movementKeys, gameMode === 'advanced');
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
