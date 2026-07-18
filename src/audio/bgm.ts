const audio = new Audio('/retropark.mp3');
audio.loop = true;

let fading = false;

export function playBgm(): void {
  fading = false;
  audio.volume = 1;
  audio.currentTime = 0;
  void audio.play();
}

export function fadeOutBgm(durationMs: number, onComplete?: () => void): void {
  if (fading) return;
  fading = true;

  const startVolume = audio.volume;
  const startTime = performance.now();

  function step() {
    const t = Math.min((performance.now() - startTime) / durationMs, 1);
    audio.volume = startVolume * (1 - t);

    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = 1;
      fading = false;
      onComplete?.();
    }
  }

  requestAnimationFrame(step);
}
