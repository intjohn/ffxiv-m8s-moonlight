type EventListener = (...args: unknown[]) => void;

type EventArgs<
  TEventMap extends Record<keyof TEventMap, unknown>,
  K extends keyof TEventMap,
> = TEventMap[K] extends unknown[] ? TEventMap[K] : [TEventMap[K]];

export class GenericEventSystem<TEventMap extends Record<keyof TEventMap, unknown>> {
  private listeners: Map<keyof TEventMap, EventListener[]> = new Map();

  public on<K extends keyof TEventMap>(
    eventName: K,
    cb: (...args: EventArgs<TEventMap, K>) => void,
  ): () => void {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, []);
    }
    this.listeners.get(eventName)!.push(cb as EventListener);

    return () => {
      this.off(eventName, cb);
    };
  }

  public off<K extends keyof TEventMap>(
    eventName: K,
    cb: (...args: EventArgs<TEventMap, K>) => void,
  ) {
    if (!this.listeners.has(eventName)) {
      return;
    }
    this.listeners.set(
      eventName,
      this.listeners.get(eventName)!.filter(l => l !== cb),
    );
  }

  public emit<K extends keyof TEventMap>(eventName: K, ...args: EventArgs<TEventMap, K>) {
    if (!this.listeners.has(eventName)) {
      return;
    }
    for (const cb of this.listeners.get(eventName)!) {
      cb(...args);
    }
  }

  public destroy() {
    this.listeners.clear();
  }
}
