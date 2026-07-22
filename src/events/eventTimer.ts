import * as THREE from 'three';

export const gTimer = new THREE.Timer();

type gameEvent = {
  id: number;
  remainSec: number;
  callback: () => void;
}

class EventTimer {
  private idx = 0;
  private events: gameEvent[] = [];

  setTimeout(cb: () => void, remainSec: number) {
    const id = this.idx++;
    this.events.push({ id, remainSec, callback: cb });
    return id;
  }

  clearTimeout(id: number) {
    this.events = this.events.filter(event => event.id !== id);
  }
  
  update() {
    const dt = gTimer.getDelta();
    for (let i = this.events.length - 1; i >= 0; i--) {
      this.events[i].remainSec -= dt;
      if (this.events[i].remainSec <= 0) {
        this.events[i].callback();
        this.events.splice(i, 1);
      }
    }
  }

  reset() {
    this.events = [];
  }
}

export const eventTimer = new EventTimer();
