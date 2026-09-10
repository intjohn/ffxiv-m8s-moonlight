export enum TickerPriority {
  LOGIC = 1,
  CANVAS = 0,
};

export interface TickerData {
  delta: number; // delta seconds
  elapsed: number; // elapsed seconds
  alpha: number; // alpha value
}

export class Ticker {
  private listeners: {
    listener: (data: TickerData) => void;
    priority: number;
  }[] = [];

  public add(listener: (data: TickerData) => void, priority: number = 0): () => void {
    this.listeners.push({ listener, priority });
    this.listeners.sort((a, b) => b.priority - a.priority); // higher priority first
    return () => {
      this.remove(listener);
    };
  }

  public remove(listener: (data: TickerData) => void): void {
    this.listeners = this.listeners.filter((l) => l.listener !== listener);
  }

  public update(delta: number, elapsed: number, alpha: number): void {
    for (const listener of this.listeners) {
      listener.listener({ delta, elapsed, alpha });
    }
  }
}

export const canvasTicker = new Ticker();
export const logicTicker = new Ticker();