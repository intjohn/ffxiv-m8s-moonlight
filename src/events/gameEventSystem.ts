import { GameEventMap } from './gameEvents';

class GameEventSystem {
  private listeners: Map<keyof GameEventMap, ((...args: any[]) => void)[]> = new Map();

  public on<K extends keyof GameEventMap>(
    eventName: K,
    cb: (...args: GameEventMap[K] extends any[] ? GameEventMap[K] : [GameEventMap[K]]) => void
  ): () => void  {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, []);
    }
    this.listeners.get(eventName)!.push(cb);

    return () => {
      this.off(eventName, cb);
    };
  }

  public off<K extends keyof GameEventMap>(
    eventName: K,
    cb: (...args: GameEventMap[K] extends any[] ? GameEventMap[K] : [GameEventMap[K]]) => void
  ) {
    if (!this.listeners.has(eventName)) {
      return;
    }
    this.listeners.set(eventName, this.listeners.get(eventName)!.filter(l => l !== cb));
  }

  public emit<K extends keyof GameEventMap>(
    eventName: K,
    ...args: GameEventMap[K] extends any[] ? GameEventMap[K] : [GameEventMap[K]]
  ) {
    if (!this.listeners.has(eventName)) {
      return;
    }
    for (const cb of this.listeners.get(eventName)!) {
      cb(...args);
    }
  }
}

export const gameEventSystem = new GameEventSystem();
