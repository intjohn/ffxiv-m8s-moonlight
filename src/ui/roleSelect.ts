import { loadTiltCamera, saveTiltCamera } from '../camera/tiltCamera.ts';
import type { PartyRoleName } from '../constants.ts';
import { ALL_ROLES, PARTY_ROLES } from '../constants.ts';
import type { RhythmStats } from '../rhythm/rhythmSystem.ts';

export function showRoleSelect(onStart: (role: PartyRoleName) => void) {
  const overlay = document.getElementById('instructions')!;
  overlay.style.display = 'block';

  const select = document.getElementById('roleSelect') as HTMLSelectElement;
  const rhythmKeySelect = document.getElementById('rhythmKeySelect') as HTMLSelectElement;
  const tiltInput = document.getElementById('tiltCameraInput') as HTMLInputElement;
  const tiltValue = document.getElementById('tiltCameraValue')!;
  const startBtn = document.getElementById('startButton')!;

  const lastRole = localStorage.getItem('lastSelectedRole') as PartyRoleName | null;
  if (lastRole && ALL_ROLES.includes(lastRole)) {
    select.value = lastRole;
  }

  const lastKey = localStorage.getItem('rhythmKey');
  if (lastKey) rhythmKeySelect.value = lastKey;

  const tilt = loadTiltCamera();
  tiltInput.value = String(tilt);
  tiltValue.textContent = String(tilt);
  tiltInput.oninput = () => {
    tiltValue.textContent = tiltInput.value;
  };

  startBtn.onclick = () => {
    const role = select.value as PartyRoleName;
    localStorage.setItem('lastSelectedRole', role);
    localStorage.setItem('rhythmKey', rhythmKeySelect.value);
    saveTiltCamera(Number(tiltInput.value));
    overlay.style.display = 'none';
    onStart(role);
  };
}

export function showResults(
  rhythmStats: RhythmStats,
  accuracy: number,
  playerHp: number,
  survived: boolean,
  faults: string[] = []
) {
  const overlay = document.getElementById('results')!;
  overlay.style.display = 'block';

  document.getElementById('resultScore')!.textContent = String(rhythmStats.score);
  document.getElementById('resultCombo')!.textContent = String(rhythmStats.maxCombo);
  document.getElementById('resultAccuracy')!.textContent = `${accuracy}%`;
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

  const restartBtn = document.getElementById('restartButton')!;
  restartBtn.onclick = () => location.reload();
}

export function getRoleLabel(role: PartyRoleName): string {
  return `${role} (${PARTY_ROLES[role].description})`;
}
