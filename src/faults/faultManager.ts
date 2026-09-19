import type { TFunction } from 'i18next';

export class FaultBase {
  constructor(public readonly type: string) {}
}

type FaultEntry = {
  fault: FaultBase;
  ts: number;
  index: number;
};

export class FaultManager {
  private entries: FaultEntry[] = [];
  private faultParsers: ((t: TFunction, f: FaultBase) => string | null)[] = [];
  private currentTs: number = 0;
  private currentIndex: number = 0;

  public addFault(fault: FaultBase) {
    const ts = Date.now();
    if (ts === this.currentTs) {
      this.currentIndex++;
    } else {
      this.currentTs = ts;
      this.currentIndex = 0;
    }
    this.entries.push({ fault, ts, index: this.currentIndex });
  }

  public registerFaultParser(parser: (t: TFunction, f: FaultBase) => string | null): void {
    this.faultParsers.push(parser);
  }

  public getParsedFaults(t: TFunction): { text: string; ts: number; index: number }[] {
    return this.entries
      .map(({ fault, ts, index }) => {
        for (const parser of this.faultParsers) {
          const result = parser(t, fault);
          if (result) return { text: result, ts, index };
        }
        return null;
      })
      .filter(result => result !== null);
  }

  public reset(): void {
    this.entries = [];
  }
}

export const faultManager = new FaultManager();
