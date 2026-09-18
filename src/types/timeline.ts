export interface Timeline {
  play: () => Promise<void>;
  destroy: () => void;
}
