import type { TFunction } from 'i18next';

export class FaultBase {
  constructor(public readonly type: string) {}
}

type FaultEntry = {
  fault: FaultBase;
  ts: number;
};

class FaultManager {
  private entries: FaultEntry[] = [];
  private faultParsers: ((t: TFunction, f: FaultBase) => string | null)[] = [];

  public addFault(fault: FaultBase) {
    this.entries.push({ fault, ts: Date.now() });
  }

  public registerFaultParser(parser: (t: TFunction, f: FaultBase) => string | null): void {
    this.faultParsers.push(parser);
  }

  public getParsedFaults(t: TFunction): { text: string; ts: number }[] {
    return this.entries
      .map(({ fault, ts }) => {
        for (const parser of this.faultParsers) {
          const result = parser(t, fault);
          if (result) return { text: result, ts };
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
