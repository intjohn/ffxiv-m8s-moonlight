import { GameEventMap } from './gameEvents';

type EventArgs<K extends keyof GameEventMap> = GameEventMap[K] extends unknown[]
  ? GameEventMap[K]
  : [GameEventMap[K]];
type EventListener = (...args: unknown[]) => void;

class GameEventSystem {
  private listeners: Map<keyof GameEventMap, EventListener[]> = new Map();

  public on<K extends keyof GameEventMap>(
    eventName: K,
    cb: (...args: EventArgs<K>) => void,
  ): () => void {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, []);
    }
    this.listeners.get(eventName)!.push(cb as EventListener);

    return () => {
      this.off(eventName, cb);
    };
  }

  public off<K extends keyof GameEventMap>(eventName: K, cb: (...args: EventArgs<K>) => void) {
    if (!this.listeners.has(eventName)) {
      return;
    }
    this.listeners.set(
      eventName,
      this.listeners.get(eventName)!.filter(l => l !== cb),
    );
  }

  public emit<K extends keyof GameEventMap>(eventName: K, ...args: EventArgs<K>) {
    if (!this.listeners.has(eventName)) {
      return;
    }
    for (const cb of this.listeners.get(eventName)!) {
      cb(...args);
    }
  }
}

export const gameEventSystem = new GameEventSystem();
