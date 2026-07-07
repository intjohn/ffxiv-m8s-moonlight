import type { PartyRoleName } from '../constants.ts';
import { ALL_ROLES, PARTY_ROLES } from '../constants.ts';
import type { RhythmStats } from '../rhythm/rhythmSystem.ts';

export function showRoleSelect(onStart: (role: PartyRoleName) => void) {
  const overlay = document.getElementById('instructions')!;
  overlay.style.display = 'block';

  const select = document.getElementById('roleSelect') as HTMLSelectElement;
  const rhythmKeySelect = document.getElementById('rhythmKeySelect') as HTMLSelectElement;
  const startBtn = document.getElementById('startButton')!;

  const lastRole = localStorage.getItem('lastSelectedRole') as PartyRoleName | null;
  if (lastRole && ALL_ROLES.includes(lastRole)) {
    select.value = lastRole;
  }

  const lastKey = localStorage.getItem('rhythmKey');
  if (lastKey) rhythmKeySelect.value = lastKey;

  startBtn.onclick = () => {
    const role = select.value as PartyRoleName;
    localStorage.setItem('lastSelectedRole', role);
    localStorage.setItem('rhythmKey', rhythmKeySelect.value);
    overlay.style.display = 'none';
    onStart(role);
  };
}

export function showResults(
  rhythmStats: RhythmStats,
  accuracy: number,
  playerHp: number,
  survived: boolean
) {
  const overlay = document.getElementById('results')!;
  overlay.style.display = 'block';

  document.getElementById('resultScore')!.textContent = String(rhythmStats.score);
  document.getElementById('resultCombo')!.textContent = String(rhythmStats.maxCombo);
  document.getElementById('resultAccuracy')!.textContent = `${accuracy}%`;
  document.getElementById('resultHp')!.textContent = String(playerHp);
  document.getElementById('resultStatus')!.textContent = survived ? 'Survived!' : 'Knocked Down';

  const restartBtn = document.getElementById('restartButton')!;
  restartBtn.onclick = () => location.reload();
}

export function getRoleLabel(role: PartyRoleName): string {
  return `${role} (${PARTY_ROLES[role].description})`;
}
