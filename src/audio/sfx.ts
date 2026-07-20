export function playCleaveSfx(): void {
  const audio = new Audio('/ビーム砲1.mp3');
  void audio.play();
}

export function playStackResolveSfx(): void {
  const audio = new Audio('/決定ボタンを押す20.mp3');
  void audio.play();
}

export function playSkillExecuteSfx(): void {
  const audio = new Audio('/キャンセル5.mp3');
  void audio.play();
}

export function playOrbHitSfx(): void {
  const audio = new Audio('/決定ボタンを押す39.mp3');
  void audio.play();
}

export function playJumpSfx(): void {
  const audio = new Audio('/ペタッ.mp3');
  void audio.play();
}

export function playCountdownSfx(): void {
  const audio = new Audio('/キャンセル1.mp3');
  void audio.play();
}

export function playCountdownEndSfx(): void {
  const audio = new Audio('/決定ボタンを押す17.mp3');
  void audio.play();
}
