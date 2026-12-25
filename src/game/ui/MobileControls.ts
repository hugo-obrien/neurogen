import type { TextsContent } from '../content';

export type MobileLabels = TextsContent['mobile'];

export interface MobileControlHandlers {
  onAttack: () => void;
  onInteract: () => void;
  onRestart: () => void;
  onBack: () => void;
}

const JOYSTICK_TRAVEL_RATIO = 0.3;
const JOYSTICK_DEADZONE_RATIO = 0.12;

function makeElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  testId?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (testId) node.dataset.testid = testId;
  return node;
}

function bindTap(button: HTMLButtonElement, onTap: () => void): void {
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    button.classList.add('is-pressed');
    onTap();
  });
  const release = (): void => button.classList.remove('is-pressed');
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('pointerleave', release);
}

function makeButton(
  className: string,
  testId: string,
  text: string,
  ariaLabel: string,
  onTap: () => void,
): HTMLButtonElement {
  const button = makeElement('button', className, testId);
  button.type = 'button';
  button.textContent = text;
  button.setAttribute('aria-label', ariaLabel);
  button.title = ariaLabel;
  bindTap(button, onTap);
  return button;
}

/**
 * DOM overlay with a virtual joystick and touch buttons for mobile devices.
 * It sits exactly over the game canvas; the scene polls `move()` every frame
 * and gets button presses through the handlers (queued by the scene).
 */
export class MobileControls {
  private readonly root: HTMLDivElement;
  private readonly stickZone: HTMLDivElement;
  private readonly knob: HTMLDivElement;
  private readonly moveVector = { x: 0, y: 0 };
  private activePointerId: number | null = null;

  constructor(handlers: MobileControlHandlers, labels: MobileLabels) {
    this.root = makeElement('div', 'mobile-controls', 'mobile-controls');

    this.stickZone = makeElement('div', 'mobile-stick-zone', 'mobile-stick');
    this.stickZone.setAttribute('role', 'group');
    this.stickZone.setAttribute('aria-label', labels.move);
    const stickBase = makeElement('div', 'mobile-stick-base');
    this.knob = makeElement('div', 'mobile-stick-knob', 'mobile-stick-knob');
    stickBase.appendChild(this.knob);
    this.stickZone.appendChild(stickBase);
    this.stickZone.addEventListener('pointerdown', this.handleStickDown);

    const buttons = makeElement('div', 'mobile-buttons');
    buttons.append(
      makeButton(
        'mobile-btn mobile-action',
        'mobile-interact',
        'E',
        labels.action,
        handlers.onInteract,
      ),
      makeButton(
        'mobile-btn mobile-attack',
        'mobile-attack',
        labels.attack,
        labels.attack,
        handlers.onAttack,
      ),
    );

    const top = makeElement('div', 'mobile-top');
    top.append(
      makeButton(
        'mobile-pill',
        'mobile-restart',
        labels.restart,
        labels.restart,
        handlers.onRestart,
      ),
      makeButton('mobile-pill', 'mobile-back', labels.heroes, labels.heroes, handlers.onBack),
    );

    this.root.append(this.stickZone, buttons, top);
    document.body.appendChild(this.root);

    window.addEventListener('pointermove', this.handlePointerMove, { passive: false });
    window.addEventListener('pointerup', this.handlePointerEnd);
    window.addEventListener('pointercancel', this.handlePointerEnd);
    window.addEventListener('resize', this.syncBounds);
    window.addEventListener('orientationchange', this.syncBounds);
    this.syncBounds();
  }

  /** Current joystick direction (unit vector) or `{ 0, 0 }` when released. */
  move(): { x: number; y: number } {
    return { x: this.moveVector.x, y: this.moveVector.y };
  }

  destroy(): void {
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerEnd);
    window.removeEventListener('pointercancel', this.handlePointerEnd);
    window.removeEventListener('resize', this.syncBounds);
    window.removeEventListener('orientationchange', this.syncBounds);
    this.stickZone.removeEventListener('pointerdown', this.handleStickDown);
    this.resetStick();
    this.root.remove();
  }

  /** Aligns the overlay with the scaled canvas (Phaser FIT letterboxes it). */
  private readonly syncBounds = (): void => {
    const canvas = document.querySelector<HTMLCanvasElement>('#game canvas');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    this.root.style.left = `${rect.left}px`;
    this.root.style.top = `${rect.top}px`;
    this.root.style.width = `${rect.width}px`;
    this.root.style.height = `${rect.height}px`;
  };

  private readonly handleStickDown = (event: PointerEvent): void => {
    if (this.activePointerId !== null) return;
    event.preventDefault();
    this.activePointerId = event.pointerId;
    this.stickZone.classList.add('is-active');
    this.updateStick(event);
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.activePointerId) return;
    event.preventDefault();
    this.updateStick(event);
  };

  private readonly handlePointerEnd = (event: PointerEvent): void => {
    if (event.pointerId !== this.activePointerId) return;
    this.resetStick();
  };

  private updateStick(event: PointerEvent): void {
    const rect = this.stickZone.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dx = event.clientX - centerX;
    const dy = event.clientY - centerY;
    const distance = Math.hypot(dx, dy);
    const maxTravel = Math.min(rect.width, rect.height) * JOYSTICK_TRAVEL_RATIO;
    const travel = distance > 0 ? Math.min(1, maxTravel / distance) : 0;

    this.knob.style.transform = `translate(${dx * travel}px, ${dy * travel}px)`;
    if (distance <= maxTravel * JOYSTICK_DEADZONE_RATIO) {
      this.moveVector.x = 0;
      this.moveVector.y = 0;
      return;
    }
    this.moveVector.x = dx / distance;
    this.moveVector.y = dy / distance;
  }

  private resetStick(): void {
    this.activePointerId = null;
    this.moveVector.x = 0;
    this.moveVector.y = 0;
    this.knob.style.transform = 'translate(0px, 0px)';
    this.stickZone.classList.remove('is-active');
  }
}
