export type BtnSubscriber = () => void;

export interface ControllerRotation {
  x: number;
  y: number;
}

export type RotationSubscriber = (rotation: ControllerRotation) => void;
export type ZoomSubscriber = (deltaY: number) => void;

export class ControllerBase {
  private btnUpPressedSubscribers: BtnSubscriber[] = [];
  private btnUpReleasedSubscribers: BtnSubscriber[] = [];
  private btnDownPressedSubscribers: BtnSubscriber[] = [];
  private btnDownReleasedSubscribers: BtnSubscriber[] = [];
  private btnLeftPressedSubscribers: BtnSubscriber[] = [];
  private btnLeftReleasedSubscribers: BtnSubscriber[] = [];
  private btnRightPressedSubscribers: BtnSubscriber[] = [];
  private btnRightReleasedSubscribers: BtnSubscriber[] = [];
  private btnUpLeftPressedSubscribers: BtnSubscriber[] = [];
  private btnUpLeftReleasedSubscribers: BtnSubscriber[] = [];
  private btnUpRightPressedSubscribers: BtnSubscriber[] = [];
  private btnUpRightReleasedSubscribers: BtnSubscriber[] = [];
  private btnAttackPressedSubscribers: BtnSubscriber[] = [];
  private btnAttackReleasedSubscribers: BtnSubscriber[] = [];
  private btnAutoMovePressedSubscribers: BtnSubscriber[] = [];
  private btnAutoMoveReleasedSubscribers: BtnSubscriber[] = [];
  private btnMainRotatePressedSubscribers: BtnSubscriber[] = [];
  private btnMainRotateReleasedSubscribers: BtnSubscriber[] = [];
  private btnSubRotatePressedSubscribers: BtnSubscriber[] = [];
  private btnSubRotateReleasedSubscribers: BtnSubscriber[] = [];
  private mainRotationSubscribers: RotationSubscriber[] = [];
  private subRotationSubscribers: RotationSubscriber[] = [];
  private zoomSubscribers: ZoomSubscriber[] = [];

  constructor() {
    this._onBtnUpPressed = this._onBtnUpPressed.bind(this);
    this._onBtnUpReleased = this._onBtnUpReleased.bind(this);
    this._onBtnDownPressed = this._onBtnDownPressed.bind(this);
    this._onBtnDownReleased = this._onBtnDownReleased.bind(this);
    this._onBtnLeftPressed = this._onBtnLeftPressed.bind(this);
    this._onBtnLeftReleased = this._onBtnLeftReleased.bind(this);
    this._onBtnRightPressed = this._onBtnRightPressed.bind(this);
    this._onBtnRightReleased = this._onBtnRightReleased.bind(this);
    this._onBtnUpLeftPressed = this._onBtnUpLeftPressed.bind(this);
    this._onBtnUpLeftReleased = this._onBtnUpLeftReleased.bind(this);
    this._onBtnUpRightPressed = this._onBtnUpRightPressed.bind(this);
    this._onBtnUpRightReleased = this._onBtnUpRightReleased.bind(this);
    this._onBtnAttackPressed = this._onBtnAttackPressed.bind(this);
    this._onBtnAttackReleased = this._onBtnAttackReleased.bind(this);
    this._onBtnAutoMovePressed = this._onBtnAutoMovePressed.bind(this);
    this._onBtnAutoMoveReleased = this._onBtnAutoMoveReleased.bind(this);
    this._onBtnMainRotatePressed = this._onBtnMainRotatePressed.bind(this);
    this._onBtnMainRotateReleased = this._onBtnMainRotateReleased.bind(this);
    this._onBtnSubRotatePressed = this._onBtnSubRotatePressed.bind(this);
    this._onBtnSubRotateReleased = this._onBtnSubRotateReleased.bind(this);
    this._onMainRotation = this._onMainRotation.bind(this);
    this._onSubRotation = this._onSubRotation.bind(this);
    this._onZoom = this._onZoom.bind(this);
  }

  subscribeBtnUpPressed(s: BtnSubscriber) { this.btnUpPressedSubscribers.push(s); }
  subscribeBtnUpReleased(s: BtnSubscriber) { this.btnUpReleasedSubscribers.push(s); }
  subscribeBtnDownPressed(s: BtnSubscriber) { this.btnDownPressedSubscribers.push(s); }
  subscribeBtnDownReleased(s: BtnSubscriber) { this.btnDownReleasedSubscribers.push(s); }
  subscribeBtnLeftPressed(s: BtnSubscriber) { this.btnLeftPressedSubscribers.push(s); }
  subscribeBtnLeftReleased(s: BtnSubscriber) { this.btnLeftReleasedSubscribers.push(s); }
  subscribeBtnRightPressed(s: BtnSubscriber) { this.btnRightPressedSubscribers.push(s); }
  subscribeBtnRightReleased(s: BtnSubscriber) { this.btnRightReleasedSubscribers.push(s); }
  subscribeBtnUpLeftPressed(s: BtnSubscriber) { this.btnUpLeftPressedSubscribers.push(s); }
  subscribeBtnUpLeftReleased(s: BtnSubscriber) { this.btnUpLeftReleasedSubscribers.push(s); }
  subscribeBtnUpRightPressed(s: BtnSubscriber) { this.btnUpRightPressedSubscribers.push(s); }
  subscribeBtnUpRightReleased(s: BtnSubscriber) { this.btnUpRightReleasedSubscribers.push(s); }
  subscribeBtnAttackPressed(s: BtnSubscriber) { this.btnAttackPressedSubscribers.push(s); }
  subscribeBtnAttackReleased(s: BtnSubscriber) { this.btnAttackReleasedSubscribers.push(s); }
  subscribeBtnAutoMovePressed(s: BtnSubscriber) { this.btnAutoMovePressedSubscribers.push(s); }
  subscribeBtnAutoMoveReleased(s: BtnSubscriber) { this.btnAutoMoveReleasedSubscribers.push(s); }
  subscribeBtnMainRotatePressed(s: BtnSubscriber) { this.btnMainRotatePressedSubscribers.push(s); }
  subscribeBtnMainRotateReleased(s: BtnSubscriber) { this.btnMainRotateReleasedSubscribers.push(s); }
  subscribeBtnSubRotatePressed(s: BtnSubscriber) { this.btnSubRotatePressedSubscribers.push(s); }
  subscribeBtnSubRotateReleased(s: BtnSubscriber) { this.btnSubRotateReleasedSubscribers.push(s); }
  subscribeMainRotation(s: RotationSubscriber) { this.mainRotationSubscribers.push(s); }
  subscribeSubRotation(s: RotationSubscriber) { this.subRotationSubscribers.push(s); }
  subscribeZoom(s: ZoomSubscriber) { this.zoomSubscribers.push(s); }

  _onBtnUpPressed() { this.btnUpPressedSubscribers.forEach(s => s()); }
  _onBtnUpReleased() { this.btnUpReleasedSubscribers.forEach(s => s()); }
  _onBtnDownPressed() { this.btnDownPressedSubscribers.forEach(s => s()); }
  _onBtnDownReleased() { this.btnDownReleasedSubscribers.forEach(s => s()); }
  _onBtnLeftPressed() { this.btnLeftPressedSubscribers.forEach(s => s()); }
  _onBtnLeftReleased() { this.btnLeftReleasedSubscribers.forEach(s => s()); }
  _onBtnRightPressed() { this.btnRightPressedSubscribers.forEach(s => s()); }
  _onBtnRightReleased() { this.btnRightReleasedSubscribers.forEach(s => s()); }
  _onBtnUpLeftPressed() { this.btnUpLeftPressedSubscribers.forEach(s => s()); }
  _onBtnUpLeftReleased() { this.btnUpLeftReleasedSubscribers.forEach(s => s()); }
  _onBtnUpRightPressed() { this.btnUpRightPressedSubscribers.forEach(s => s()); }
  _onBtnUpRightReleased() { this.btnUpRightReleasedSubscribers.forEach(s => s()); }
  _onBtnAttackPressed() { this.btnAttackPressedSubscribers.forEach(s => s()); }
  _onBtnAttackReleased() { this.btnAttackReleasedSubscribers.forEach(s => s()); }
  _onBtnAutoMovePressed() { this.btnAutoMovePressedSubscribers.forEach(s => s()); }
  _onBtnAutoMoveReleased() { this.btnAutoMoveReleasedSubscribers.forEach(s => s()); }
  _onBtnMainRotatePressed() { this.btnMainRotatePressedSubscribers.forEach(s => s()); }
  _onBtnMainRotateReleased() { this.btnMainRotateReleasedSubscribers.forEach(s => s()); }
  _onBtnSubRotatePressed() { this.btnSubRotatePressedSubscribers.forEach(s => s()); }
  _onBtnSubRotateReleased() { this.btnSubRotateReleasedSubscribers.forEach(s => s()); }
  _onMainRotation(r: ControllerRotation) { this.mainRotationSubscribers.forEach(s => s(r)); }
  _onSubRotation(r: ControllerRotation) { this.subRotationSubscribers.forEach(s => s(r)); }
  _onZoom(deltaY: number) { this.zoomSubscribers.forEach(s => s(deltaY)); }
}
