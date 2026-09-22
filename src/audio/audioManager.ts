import { DEFAULT_AUDIO_VOLUME } from '@/constants';
import { useGameStore } from '@/store/gameStore';
import * as THREE from 'three';

export type SfxName =
  | 'cloneCleave'
  | 'stackAOE'
  | 'playerAttack'
  | 'playerAttackHit'
  | 'jump'
  | 'countdown'
  | 'countdownEnd'
  | 'contiWarning'
  | 'windAttack'
  | 'windBurst';

const SFX_MAP: Record<SfxName, string> = {
  cloneCleave: 'ビーム砲1.mp3',
  stackAOE: '決定ボタンを押す20.mp3',
  playerAttack: 'キャンセル5.mp3',
  playerAttackHit: '決定ボタンを押す39.mp3',
  jump: 'ペタッ.mp3',
  countdown: 'キャンセル1.mp3',
  countdownEnd: '決定ボタンを押す17.mp3',
  contiWarning: 'メニューを開く2.mp3',
  windAttack: 'パンチの風切り音（スローモーション）2.mp3',
  windBurst: '大パンチ.mp3',
};

const BGM_URL = '/retropark.mp3';

let audioVolume: number = DEFAULT_AUDIO_VOLUME;
let listener: THREE.AudioListener | null = null;
let audioLoader: THREE.AudioLoader | null = null;
let bgm: THREE.Audio | null = null;
let bgmGeneration = 0;

const bufferCache = new Map<string, Promise<AudioBuffer>>();
let preloadPromise: Promise<void> | null = null;

function getLoader() {
  if (!audioLoader) {
    audioLoader = new THREE.AudioLoader();
  }
  return audioLoader;
}

function loadBuffer(url: string): Promise<AudioBuffer> {
  const cached = bufferCache.get(url);
  if (cached) return cached;

  const promise = new Promise<AudioBuffer>((resolve, reject) => {
    getLoader().load(url, resolve, undefined, reject);
  });
  bufferCache.set(url, promise);
  return promise;
}

function sfxUrl(sfxName: SfxName): string {
  return `/${SFX_MAP[sfxName]}`;
}

/** Prefetch BGM and all SFX into memory so later plays hit no network. */
export function preloadAudio(): Promise<void> {
  if (!preloadPromise) {
    const urls = [BGM_URL, ...Object.keys(SFX_MAP).map(name => sfxUrl(name as SfxName))];
    preloadPromise = Promise.all(urls.map(url => loadBuffer(url))).then(() => undefined);
  }
  return preloadPromise;
}

export function getListener() {
  if (!listener) {
    audioVolume = useGameStore.getState().audioVolume / 100;
    listener = new THREE.AudioListener();
  }
  return listener;
}

export function playBgm() {
  stopBgm();
  const generation = bgmGeneration;
  void loadBuffer(BGM_URL).then(buffer => {
    if (generation !== bgmGeneration) return;
    bgm = new THREE.Audio(getListener());
    bgm.setBuffer(buffer);
    bgm.setLoop(true);
    bgm.setVolume(audioVolume);
    bgm.play();
  });
}

export function stopBgm() {
  bgmGeneration++;
  if (!bgm) return;
  bgm.stop();
  bgm = null;
}

export function playSfx(sfxName: SfxName, targetMesh?: THREE.Mesh | THREE.Group | THREE.Object3D) {
  const sfx = targetMesh
    ? new THREE.PositionalAudio(getListener())
    : new THREE.Audio(getListener());

  void loadBuffer(sfxUrl(sfxName)).then(buffer => {
    sfx.setBuffer(buffer);
    sfx.setVolume(audioVolume);
    if (targetMesh && sfx instanceof THREE.PositionalAudio) {
      targetMesh.add(sfx);
      sfx.setRefDistance(1);
      sfx.setRolloffFactor(0.5);
      sfx.setDirectionalCone(360, 360, 1);
      sfx.setDistanceModel('linear');
    }
    sfx.play();
  });
}
