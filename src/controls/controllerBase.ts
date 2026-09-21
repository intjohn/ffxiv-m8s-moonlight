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
  private btnSkill1PressedSubscribers: BtnSubscriber[] = [];
  private btnSkill1ReleasedSubscribers: BtnSubscriber[] = [];
  private btnSkill2PressedSubscribers: BtnSubscriber[] = [];
  private btnSkill2ReleasedSubscribers: BtnSubscriber[] = [];
  private btnSkill3PressedSubscribers: BtnSubscriber[] = [];
  private btnSkill3ReleasedSubscribers: BtnSubscriber[] = [];
  private btnSkill4PressedSubscribers: BtnSubscriber[] = [];
  private btnSkill4ReleasedSubscribers: BtnSubscriber[] = [];
  private btnAbility1PressedSubscribers: BtnSubscriber[] = [];
  private btnAbility1ReleasedSubscribers: BtnSubscriber[] = [];
  private btnAbility2PressedSubscribers: BtnSubscriber[] = [];
  private btnAbility2ReleasedSubscribers: BtnSubscriber[] = [];
  private btnAutoMovePressedSubscribers: BtnSubscriber[] = [];
  private btnAutoMoveReleasedSubscribers: BtnSubscriber[] = [];
  private btnJumpPressedSubscribers: BtnSubscriber[] = [];
  private btnJumpReleasedSubscribers: BtnSubscriber[] = [];
  private btnSprintPressedSubscribers: BtnSubscriber[] = [];
  private btnSprintReleasedSubscribers: BtnSubscriber[] = [];
  private btnArmLengthPressedSubscribers: BtnSubscriber[] = [];
  private btnArmLengthReleasedSubscribers: BtnSubscriber[] = [];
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
    this._onBtnSkill1Pressed = this._onBtnSkill1Pressed.bind(this);
    this._onBtnSkill1Released = this._onBtnSkill1Released.bind(this);
    this._onBtnSkill2Pressed = this._onBtnSkill2Pressed.bind(this);
    this._onBtnSkill2Released = this._onBtnSkill2Released.bind(this);
    this._onBtnSkill3Pressed = this._onBtnSkill3Pressed.bind(this);
    this._onBtnSkill3Released = this._onBtnSkill3Released.bind(this);
    this._onBtnSkill4Pressed = this._onBtnSkill4Pressed.bind(this);
    this._onBtnSkill4Released = this._onBtnSkill4Released.bind(this);
    this._onBtnAbility1Pressed = this._onBtnAbility1Pressed.bind(this);
    this._onBtnAbility1Released = this._onBtnAbility1Released.bind(this);
    this._onBtnAbility2Pressed = this._onBtnAbility2Pressed.bind(this);
    this._onBtnAbility2Released = this._onBtnAbility2Released.bind(this);
    this._onBtnAutoMovePressed = this._onBtnAutoMovePressed.bind(this);
    this._onBtnAutoMoveReleased = this._onBtnAutoMoveReleased.bind(this);
    this._onBtnJumpPressed = this._onBtnJumpPressed.bind(this);
    this._onBtnJumpReleased = this._onBtnJumpReleased.bind(this);
    this._onBtnSprintPressed = this._onBtnSprintPressed.bind(this);
    this._onBtnSprintReleased = this._onBtnSprintReleased.bind(this);
    this._onBtnArmLengthPressed = this._onBtnArmLengthPressed.bind(this);
    this._onBtnArmLengthReleased = this._onBtnArmLengthReleased.bind(this);
    this._onBtnMainRotatePressed = this._onBtnMainRotatePressed.bind(this);
    this._onBtnMainRotateReleased = this._onBtnMainRotateReleased.bind(this);
    this._onBtnSubRotatePressed = this._onBtnSubRotatePressed.bind(this);
    this._onBtnSubRotateReleased = this._onBtnSubRotateReleased.bind(this);
    this._onMainRotation = this._onMainRotation.bind(this);
    this._onSubRotation = this._onSubRotation.bind(this);
    this._onZoom = this._onZoom.bind(this);
  }

  subscribeBtnUpPressed(s: BtnSubscriber) {
    this.btnUpPressedSubscribers.push(s);
  }
  subscribeBtnUpReleased(s: BtnSubscriber) {
    this.btnUpReleasedSubscribers.push(s);
  }
  subscribeBtnDownPressed(s: BtnSubscriber) {
    this.btnDownPressedSubscribers.push(s);
  }
  subscribeBtnDownReleased(s: BtnSubscriber) {
    this.btnDownReleasedSubscribers.push(s);
  }
  subscribeBtnLeftPressed(s: BtnSubscriber) {
    this.btnLeftPressedSubscribers.push(s);
  }
  subscribeBtnLeftReleased(s: BtnSubscriber) {
    this.btnLeftReleasedSubscribers.push(s);
  }
  subscribeBtnRightPressed(s: BtnSubscriber) {
    this.btnRightPressedSubscribers.push(s);
  }
  subscribeBtnRightReleased(s: BtnSubscriber) {
    this.btnRightReleasedSubscribers.push(s);
  }
  subscribeBtnUpLeftPressed(s: BtnSubscriber) {
    this.btnUpLeftPressedSubscribers.push(s);
  }
  subscribeBtnUpLeftReleased(s: BtnSubscriber) {
    this.btnUpLeftReleasedSubscribers.push(s);
  }
  subscribeBtnUpRightPressed(s: BtnSubscriber) {
    this.btnUpRightPressedSubscribers.push(s);
  }
  subscribeBtnUpRightReleased(s: BtnSubscriber) {
    this.btnUpRightReleasedSubscribers.push(s);
  }
  subscribeBtnSkill1Pressed(s: BtnSubscriber) {
    this.btnSkill1PressedSubscribers.push(s);
  }
  subscribeBtnSkill1Released(s: BtnSubscriber) {
    this.btnSkill1ReleasedSubscribers.push(s);
  }
  subscribeBtnSkill2Pressed(s: BtnSubscriber) {
    this.btnSkill2PressedSubscribers.push(s);
  }
  subscribeBtnSkill2Released(s: BtnSubscriber) {
    this.btnSkill2ReleasedSubscribers.push(s);
  }
  subscribeBtnSkill3Pressed(s: BtnSubscriber) {
    this.btnSkill3PressedSubscribers.push(s);
  }
  subscribeBtnSkill3Released(s: BtnSubscriber) {
    this.btnSkill3ReleasedSubscribers.push(s);
  }
  subscribeBtnSkill4Pressed(s: BtnSubscriber) {
    this.btnSkill4PressedSubscribers.push(s);
  }
  subscribeBtnSkill4Released(s: BtnSubscriber) {
    this.btnSkill4ReleasedSubscribers.push(s);
  }
  subscribeBtnAbility1Pressed(s: BtnSubscriber) {
    this.btnAbility1PressedSubscribers.push(s);
  }
  subscribeBtnAbility1Released(s: BtnSubscriber) {
    this.btnAbility1ReleasedSubscribers.push(s);
  }
  subscribeBtnAbility2Pressed(s: BtnSubscriber) {
    this.btnAbility2PressedSubscribers.push(s);
  }
  subscribeBtnAbility2Released(s: BtnSubscriber) {
    this.btnAbility2ReleasedSubscribers.push(s);
  }
  subscribeBtnAutoMovePressed(s: BtnSubscriber) {
    this.btnAutoMovePressedSubscribers.push(s);
  }
  subscribeBtnAutoMoveReleased(s: BtnSubscriber) {
    this.btnAutoMoveReleasedSubscribers.push(s);
  }
  subscribeBtnJumpPressed(s: BtnSubscriber) {
    this.btnJumpPressedSubscribers.push(s);
  }
  subscribeBtnJumpReleased(s: BtnSubscriber) {
    this.btnJumpReleasedSubscribers.push(s);
  }
  subscribeBtnSprintPressed(s: BtnSubscriber) {
    this.btnSprintPressedSubscribers.push(s);
  }
  subscribeBtnSprintReleased(s: BtnSubscriber) {
    this.btnSprintReleasedSubscribers.push(s);
  }
  subscribeBtnArmLengthPressed(s: BtnSubscriber) {
    this.btnArmLengthPressedSubscribers.push(s);
  }
  subscribeBtnArmLengthReleased(s: BtnSubscriber) {
    this.btnArmLengthReleasedSubscribers.push(s);
  }
  subscribeBtnMainRotatePressed(s: BtnSubscriber) {
    this.btnMainRotatePressedSubscribers.push(s);
  }
  subscribeBtnMainRotateReleased(s: BtnSubscriber) {
    this.btnMainRotateReleasedSubscribers.push(s);
  }
  subscribeBtnSubRotatePressed(s: BtnSubscriber) {
    this.btnSubRotatePressedSubscribers.push(s);
  }
  subscribeBtnSubRotateReleased(s: BtnSubscriber) {
    this.btnSubRotateReleasedSubscribers.push(s);
  }
  subscribeMainRotation(s: RotationSubscriber) {
    this.mainRotationSubscribers.push(s);
  }
  subscribeSubRotation(s: RotationSubscriber) {
    this.subRotationSubscribers.push(s);
  }
  subscribeZoom(s: ZoomSubscriber) {
    this.zoomSubscribers.push(s);
  }

  _onBtnUpPressed() {
    this.btnUpPressedSubscribers.forEach(s => s());
  }
  _onBtnUpReleased() {
    this.btnUpReleasedSubscribers.forEach(s => s());
  }
  _onBtnDownPressed() {
    this.btnDownPressedSubscribers.forEach(s => s());
  }
  _onBtnDownReleased() {
    this.btnDownReleasedSubscribers.forEach(s => s());
  }
  _onBtnLeftPressed() {
    this.btnLeftPressedSubscribers.forEach(s => s());
  }
  _onBtnLeftReleased() {
    this.btnLeftReleasedSubscribers.forEach(s => s());
  }
  _onBtnRightPressed() {
    this.btnRightPressedSubscribers.forEach(s => s());
  }
  _onBtnRightReleased() {
    this.btnRightReleasedSubscribers.forEach(s => s());
  }
  _onBtnUpLeftPressed() {
    this.btnUpLeftPressedSubscribers.forEach(s => s());
  }
  _onBtnUpLeftReleased() {
    this.btnUpLeftReleasedSubscribers.forEach(s => s());
  }
  _onBtnUpRightPressed() {
    this.btnUpRightPressedSubscribers.forEach(s => s());
  }
  _onBtnUpRightReleased() {
    this.btnUpRightReleasedSubscribers.forEach(s => s());
  }
  _onBtnSkill1Pressed() {
    this.btnSkill1PressedSubscribers.forEach(s => s());
  }
  _onBtnSkill1Released() {
    this.btnSkill1ReleasedSubscribers.forEach(s => s());
  }
  _onBtnSkill2Pressed() {
    this.btnSkill2PressedSubscribers.forEach(s => s());
  }
  _onBtnSkill2Released() {
    this.btnSkill2ReleasedSubscribers.forEach(s => s());
  }
  _onBtnSkill3Pressed() {
    this.btnSkill3PressedSubscribers.forEach(s => s());
  }
  _onBtnSkill3Released() {
    this.btnSkill3ReleasedSubscribers.forEach(s => s());
  }
  _onBtnSkill4Pressed() {
    this.btnSkill4PressedSubscribers.forEach(s => s());
  }
  _onBtnSkill4Released() {
    this.btnSkill4ReleasedSubscribers.forEach(s => s());
  }
  _onBtnAbility1Pressed() {
    this.btnAbility1PressedSubscribers.forEach(s => s());
  }
  _onBtnAbility1Released() {
    this.btnAbility1ReleasedSubscribers.forEach(s => s());
  }
  _onBtnAbility2Pressed() {
    this.btnAbility2PressedSubscribers.forEach(s => s());
  }
  _onBtnAbility2Released() {
    this.btnAbility2ReleasedSubscribers.forEach(s => s());
  }
  _onBtnAutoMovePressed() {
    this.btnAutoMovePressedSubscribers.forEach(s => s());
  }
  _onBtnAutoMoveReleased() {
    this.btnAutoMoveReleasedSubscribers.forEach(s => s());
  }
  _onBtnJumpPressed() {
    this.btnJumpPressedSubscribers.forEach(s => s());
  }
  _onBtnJumpReleased() {
    this.btnJumpReleasedSubscribers.forEach(s => s());
  }
  _onBtnSprintPressed() {
    this.btnSprintPressedSubscribers.forEach(s => s());
  }
  _onBtnSprintReleased() {
    this.btnSprintReleasedSubscribers.forEach(s => s());
  }
  _onBtnArmLengthPressed() {
    this.btnArmLengthPressedSubscribers.forEach(s => s());
  }
  _onBtnArmLengthReleased() {
    this.btnArmLengthReleasedSubscribers.forEach(s => s());
  }
  _onBtnMainRotatePressed() {
    this.btnMainRotatePressedSubscribers.forEach(s => s());
  }
  _onBtnMainRotateReleased() {
    this.btnMainRotateReleasedSubscribers.forEach(s => s());
  }
  _onBtnSubRotatePressed() {
    this.btnSubRotatePressedSubscribers.forEach(s => s());
  }
  _onBtnSubRotateReleased() {
    this.btnSubRotateReleasedSubscribers.forEach(s => s());
  }
  _onMainRotation(r: ControllerRotation) {
    this.mainRotationSubscribers.forEach(s => s(r));
  }
  _onSubRotation(r: ControllerRotation) {
    this.subRotationSubscribers.forEach(s => s(r));
  }
  _onZoom(deltaY: number) {
    this.zoomSubscribers.forEach(s => s(deltaY));
  }
}
