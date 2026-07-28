import { GlobalEventMap } from './globalEvents';

class GlobalEventSystem {
  private listeners: Map<keyof GlobalEventMap, ((event: GlobalEventMap[keyof GlobalEventMap]) => void)[]> = new Map();

  public subscribe<K extends keyof GlobalEventMap>(eventName: K, cb: (event: GlobalEventMap[K]) => void) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, []);
    }
    this.listeners.get(eventName)!.push(cb);
  }

  public unsubscribe<K extends keyof GlobalEventMap>(eventName: K, cb: (event: GlobalEventMap[K]) => void) {
    if (!this.listeners.has(eventName)) {
      return;
    }
    this.listeners.set(eventName, this.listeners.get(eventName)!.filter(l => l !== cb));
  }

  public publish<K extends keyof GlobalEventMap>(eventName: K, event: GlobalEventMap[K]) {
    if (!this.listeners.has(eventName)) {
      return;
    }
    for (const cb of this.listeners.get(eventName)!) {
      cb(event);
    }
  }
}

export const globalEventSystem = new GlobalEventSystem();
