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
  | 'countdownEnd';

const SFX_MAP: Record<SfxName, string> = {
  cloneCleave: 'ビーム砲1.mp3',
  stackAOE: '決定ボタンを押す20.mp3',
  playerAttack: 'キャンセル5.mp3',
  playerAttackHit: '決定ボタンを押す39.mp3',
  jump: 'ペタッ.mp3',
  countdown: 'キャンセル1.mp3',
  countdownEnd: '決定ボタンを押す17.mp3',
};

let audioVolume: number = DEFAULT_AUDIO_VOLUME;
let listener: THREE.AudioListener | null = null;
let audioLoader: THREE.AudioLoader | null = null;
let bgm: THREE.Audio | null = null;

function getLoader() {
  if (!audioLoader) {
    audioLoader = new THREE.AudioLoader();
  }
  return audioLoader;
}

export function getListener() {
  if (!listener) {
    audioVolume = useGameStore.getState().audioVolume / 100;
    listener = new THREE.AudioListener();
  }
  return listener;
}

export function playBgm() {
  const audioLoader = getLoader();
  audioLoader.load('/retropark.mp3', buffer => {
    bgm = new THREE.Audio(getListener());
    bgm.setBuffer(buffer);
    bgm.setLoop(true);
    bgm.setVolume(audioVolume);
    bgm.play();
  });
}

export function stopBgm() {
  if (!bgm) return;
  bgm.stop();
  bgm = null;
}

export function playSfx(sfxName: SfxName, targetMesh?: THREE.Mesh | THREE.Group) {
  const loader = getLoader();
  const sfx = targetMesh
    ? new THREE.PositionalAudio(getListener())
    : new THREE.Audio(getListener());
  loader.load(`/${SFX_MAP[sfxName]}`, buffer => {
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
