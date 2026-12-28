import { stepCamera, type CameraPhase, type CameraTrigger } from './camera-life';
import {
  openCamera,
  type CameraFailure,
  type CameraEvents,
  type CameraRequest,
  type Facing,
  type OpenedCamera,
} from './camera';
import type { CameraPolicy } from './camera-policy';
import type { FlipButton } from './flip-button';
import { DemoSource } from './demo-source';
import { InteractEvent, type IdleWatch } from './idle';
import { openFile } from './media';
import { RequestOrder } from './order';
import type { Player } from './player';
import type { Source } from './source';
import type { InputState, StatusBoard } from './status';
import type { Toast } from './toast';

/** 열 수 없는 파일을 골랐을 때 띄우는 안내와 그 시간 */
const UNREADABLE_TEXT = '이 파일은 열 수 없어요. 다른 영상이나 사진을 골라 주세요.';
const UNREADABLE_MS = 4000;
/** 버튼을 누르는 키 */
const ACTIVATION_KEYS: ReadonlySet<string> = new Set(['Enter', ' ']);

/**
 * 조작이 controls 중 하나를 누르는 것인지. origin 은 누른 곳(키면 초점이 있던 곳), key 는 누른 키(누르기면 null)다.
 * 누르기는 그 안을 눌렀으면, 키는 그 안에 초점이 있고 누르는 키(Enter, 스페이스)일 때만 누르는 것이다.
 */
export function pressesControl<T>(
  origin: T | null,
  key: string | null,
  controls: readonly { contains(node: T): boolean }[],
): boolean {
  if (origin === null) return false;
  if (key !== null && !ACTIVATION_KEYS.has(key)) return false;
  return controls.some((control) => control.contains(origin));
}
/** 전면·후면 전환이 안 되어 원래 카메라로 돌아올 때 띄우는 안내와 그 시간 */
const FLIP_FAILED_TEXT = '반대쪽 카메라를 열지 못해 원래 카메라로 돌아왔어요.';
const FLIP_FAILED_MS = 4000;
const DISCONNECTED_TEXT = '카메라 연결이 끊겼어요. Camera를 눌러 다시 연결하세요.';
const DISCONNECTED_MS = 4000;
/** 카메라가 사용 중일 때 다시 열기까지 기다리는 시간 */
const BUSY_RETRY_MS = 600;

/** 카메라 요청의 결과. superseded 는 그사이 다른 입력을 요청해 이 결과를 쓰지 않은 것이다. */
type CameraOutcome =
  | { readonly kind: 'opened' | 'superseded' }
  | { readonly kind: 'failed'; readonly request: number; readonly reason: CameraFailure };

/** 입력을 바꾸면 함께 알려야 하는 것들과, 카메라를 끄고 켤 계기를 알려 주는 것 */
export interface InputParts {
  readonly player: Player;
  readonly board: StatusBoard;
  readonly toast: Toast;
  readonly flip: FlipButton;
  /** 조작과 조작 없음을 알려 준다. 카메라가 켜진 동안만 센다. */
  readonly idle: IdleWatch;
  readonly policy: CameraPolicy;
}

export interface InputElements {
  readonly file: HTMLInputElement;
  readonly cameraButton: HTMLButtonElement;
  /** 카메라가 화면에 올랐는데 그 버튼(Camera, 전면·후면 전환)이 보이지 않을 때, 그 버튼에 있던 키보드 초점을 옮길 곳 */
  readonly focusFallback: HTMLElement;
}

/**
 * 카메라를 열지 못했을 때 할 일. 보던 것은 그대로 두고 이유를 알린다.
 * 예시 실루엣을 보던 중이면 그 이유 문구만 바꾸고, 다른 것을 보던 중이면 이유를 상태 줄에 남긴다.
 * 보던 것이 없으면 이유와 함께 예시 실루엣을 보여 준다.
 */
export function afterCameraFailure(shown: InputState | null): 'show-demo' | 'update-demo' | 'note' {
  if (shown === null) return 'show-demo';
  return shown.kind === 'demo' ? 'update-demo' : 'note';
}

/**
 * 어떤 입력을 쓸지 정한다. 카메라가 기본이고, 못 쓰면 예시 실루엣, 사용자가 고르면 파일이다.
 * 카메라를 끄고 켜는 일은 카메라 상태(phase)와 그 표(stepCamera)로만 정한다. 계기는 모두 apply 로 넘긴다.
 * 새 입력을 화면에 올리면 'replaced', 보이는 입력이나 그 상태(카메라 멈춤, 예시의 이유)가 바뀌면 'shown' 이벤트를 보낸다.
 */
export class Inputs extends EventTarget {
  private readonly order = new RequestOrder();
  /** 카메라 상태. 처음에는 아무것도 열지 않았고, start 로 카메라를 연다. */
  private phase: CameraPhase = 'away';
  /** 지금 화면에 보이는 입력 */
  private state: InputState | null = null;
  /** 쓰는 카메라 쪽. 그 카메라가 화면에 올랐을 때만 바뀐다. */
  private facing: Facing = 'user';
  /** 여는 중인 카메라 요청을 거두는 것. 여는 중이 아니면 null. */
  private pendingCamera: AbortController | null = null;

  private readonly player: Player;
  private readonly board: StatusBoard;
  private readonly toast: Toast;
  private readonly flip: FlipButton;
  private readonly idle: IdleWatch;
  private readonly policy: CameraPolicy;

  constructor(
    parts: InputParts,
    private readonly elements: InputElements,
  ) {
    super();
    this.player = parts.player;
    this.board = parts.board;
    this.toast = parts.toast;
    this.flip = parts.flip;
    this.idle = parts.idle;
    this.policy = parts.policy;
    const { file, cameraButton } = elements;
    // 파일 창을 띄우는 것은 input 의 click 이다. Open(label)을 누르거나 키로 눌러도 여기로 온다.
    file.addEventListener('click', () => {
      this.apply('open');
    });
    file.addEventListener('change', () => void this.openChosen());
    file.addEventListener('cancel', () => {
      this.apply('pick-ended');
    });
    cameraButton.addEventListener('click', () => {
      this.apply('camera');
    });
    this.flip.addEventListener('flip', () => {
      this.apply('flip');
    });
    this.idle.addEventListener('interact', (event) => {
      if (event instanceof InteractEvent && !this.pressesCameraControl(event)) {
        this.apply('interact');
      }
    });
    this.idle.addEventListener('idle', () => {
      this.apply('idle');
    });
  }

  /** 카메라를 켠다. */
  start(): void {
    this.apply('camera');
  }
  /** 카메라를 켜지 않고, 사용자가 Camera 를 누르기를 기다린다. */
  wait(): void {
    this.elements.cameraButton.hidden = false;
    this.board.setAsking(false);
    this.board.setNote({ kind: 'camera-off' });
  }
  /** 다른 브라우저로 옮긴다. 옮겨 간 곳에서 쓸 수 있게 기기와 관계없이 놓는다. */
  handOver(): void {
    this.apply('release');
  }
  /** 화면을 떠났다. 놓을지는 policy 가 정한다. */
  leave(): void {
    if (this.policy.yields) this.apply('leave');
  }
  /** 화면으로 돌아왔다. 떠나며 놓았거나 쉬던 카메라를 다시 켠다. */
  comeBack(): void {
    if (this.policy.yields) this.apply('interact');
  }

  /** 계기를 카메라 상태 표에 넘기고, 나온 할 일을 한다. 조작 없는 시간은 켜짐에서만 센다. */
  private apply(trigger: CameraTrigger): void {
    const { phase, action } = stepCamera(this.phase, trigger);
    this.phase = phase;
    this.idle.setCounting(phase === 'live');
    switch (action) {
      case 'open-camera':
        // 가려진 동안에는 요청하지 않고, 떠난 것으로 보고 돌아오기를 기다린다.
        if (document.hidden && this.policy.yields) this.leave();
        else void this.useCamera();
        return;
      case 'flip':
        void this.switchSide();
        return;
      case 'rest':
        this.turnOff();
        this.board.setNote({ kind: 'rest' });
        return;
      case 'drop':
        this.dropCamera();
        return;
      case 'release':
        this.dropCamera();
        this.board.setNote({ kind: 'camera-off' });
        return;
      case 'none':
        return;
    }
  }

  /**
   * Open, Camera 버튼은 각자의 계기로만 센다. 그 버튼을 누르는 것(누르기, Enter, 스페이스)은 조작으로 다시 세지 않는다.
   * 초점이 그 버튼에 있어도 다른 키(Tab, 방향키)는 조작이다.
   * 전환 버튼은 거르지 않는다. 켜짐에서만 보이고, 켜짐에서 조작은 타이머를 다시 세는 일만 하기 때문이다.
   */
  private pressesCameraControl({ origin, key }: InteractEvent): boolean {
    const { file, cameraButton } = this.elements;
    const controls = [file, cameraButton, ...(file.labels ?? [])];
    return pressesControl(origin instanceof Node ? origin : null, key, controls);
  }

  /**
   * 카메라를 끄고 마지막 화면을 멈춘 채 둔다. 멈춘 화면은 보던 입력이 아니므로 보이는 입력은 없다.
   * 카메라가 화면에 없으므로 Camera 버튼을 보인다.
   */
  private turnOff(): void {
    this.player.freeze();
    this.flip.detach();
    this.elements.cameraButton.hidden = false;
    this.setShown(null);
  }

  /** 카메라를 끈다. 여는 중이던 카메라는 열려도 쓰지 않고, 권한 안내도 함께 거둔다. */
  private dropCamera(): void {
    this.pendingCamera?.abort();
    this.pendingCamera = null;
    this.order.dropCamera();
    this.board.setAsking(false);
    this.turnOff();
  }

  /** 쓰던 쪽 카메라를 새로 연다. */
  private async useCamera(): Promise<void> {
    const request = this.order.nextCamera();
    const outcome = await this.openCamera({ facing: this.facing, exact: false }, request);
    if (outcome.kind === 'failed') this.cameraFailed(outcome.request, outcome.reason);
  }

  /**
   * 전면과 후면을 바꾼다. 한 기기에서 두 카메라를 함께 열지 못하는 경우가 많아 지금 카메라를 먼저 끈다.
   * 그동안은 보이는 카메라가 없으므로 Camera 버튼을 보인다. 열기가 매달려도 다시 누를 수 있게 하기 위해서다.
   * 반대쪽을 열지 못하면 원래 카메라를 다시 열고, 그것도 안 되면 보던 것이 없으므로 예시를 보여 준다.
   */
  private async switchSide(): Promise<void> {
    const previous = this.facing;
    this.turnOff();
    const target = previous === 'user' ? 'environment' : 'user';
    const request = this.order.nextCamera();
    const outcome = await this.openCamera({ facing: target, exact: true }, request);
    if (outcome.kind !== 'failed') return;
    if (outcome.reason === 'missing') this.flip.forgetOtherSide();
    // 같은 순번으로 다시 열어, 그사이 사용자가 고른 입력이 있으면 그 입력이 이기게 한다.
    const back = await this.openCamera({ facing: previous, exact: false }, request);
    if (back.kind === 'opened') this.toast.show(FLIP_FAILED_TEXT, FLIP_FAILED_MS);
    if (back.kind === 'failed') this.cameraFailed(back.request, back.reason);
  }

  /** 카메라를 연다. 앞서 쓰던 화면이 아직 놓지 않았을 수 있어, 사용 중이면 잠시 뒤 한 번 더 연다. */
  private async connect(camera: CameraRequest, request: number) {
    this.pendingCamera?.abort();
    const controller = new AbortController();
    this.pendingCamera = controller;
    const attempt = () =>
      openCamera(camera, this.cameraEvents(request), this.policy, controller.signal);
    const result = await attempt();
    if (result !== 'busy' || this.order.replaced(request)) return result;
    await new Promise((resolve) => setTimeout(resolve, BUSY_RETRY_MS));
    return this.order.replaced(request) ? result : attempt();
  }

  /** request 는 이 카메라 요청의 순번이다. 다시 여는 요청은 앞 요청의 순번을 이어받는다. */
  private async openCamera(camera: CameraRequest, request: number): Promise<CameraOutcome> {
    this.board.setAsking(true);
    const result = await this.connect(camera, request);
    if (this.order.replaced(request)) {
      if (typeof result !== 'string') result.source.stop();
      // 떠난 사이 온 거부는 버리지 않는다. 버리면 돌아올 때 다시 묻는다.
      if (result === 'denied' && this.phase === 'resting') this.cameraFailed(request, result);
      return { kind: 'superseded' };
    }
    this.pendingCamera = null;
    this.board.setAsking(false);
    if (typeof result === 'string') {
      return this.order.stale(request)
        ? { kind: 'superseded' }
        : { kind: 'failed', request, reason: result };
    }
    return this.showCamera(request, result) ? { kind: 'opened' } : { kind: 'superseded' };
  }

  /** 고른 파일을 연다. 열 수 없으면 지금 입력을 그대로 두고 잠깐 알린다. */
  private async openChosen(): Promise<void> {
    const { file } = this.elements;
    const chosen = file.files?.[0];
    // 같은 파일을 다시 골라도 change 가 일어나도록 비운다.
    file.value = '';
    if (chosen === undefined) {
      this.apply('pick-ended');
      return;
    }
    const request = this.order.next();
    const source = await openFile(chosen);
    if (source === null) {
      this.toast.show(UNREADABLE_TEXT, UNREADABLE_MS);
      this.apply('pick-ended');
      return;
    }
    this.show(request, source, { kind: 'file' }, () => {
      this.apply('file-shown');
    });
  }

  /**
   * 카메라를 열지 못했다. 보던 것은 그대로 두고 이유를 알리거나, 보던 것이 없으면 예시를 보여 준다.
   * 멈춰 둔 마지막 화면은 보던 입력이 아니므로, 그때도 예시를 보여 준다.
   */
  private cameraFailed(request: number, reason: CameraFailure): void {
    this.apply('failed');
    switch (afterCameraFailure(this.state)) {
      case 'show-demo':
        this.show(request, new DemoSource(), { kind: 'demo', reason });
        return;
      case 'update-demo':
        this.setShown({ kind: 'demo', reason });
        return;
      case 'note':
        this.board.setNote({ kind: 'camera-failed', reason });
    }
  }

  /** request 로 연 카메라가 끊기거나 멈출 때 할 일 */
  private cameraEvents(request: number): CameraEvents {
    return {
      onEnded: () => {
        if (this.order.replaced(request)) return;
        if (this.policy.yields) {
          this.apply('release');
          this.toast.show(DISCONNECTED_TEXT, DISCONNECTED_MS);
          return;
        }
        // 같은 순번으로 바꿔, 그사이 요청한 다른 입력이 있으면 그 입력이 이기게 한다.
        this.show(request, new DemoSource(), { kind: 'demo', reason: 'ended' }, () => {
          this.apply('ended');
        });
      },
      onPaused: (paused) => {
        // 끄지 않은 카메라만 알리므로, 멈춤이 오는 카메라는 지금 보이는 카메라다.
        if (!this.order.replaced(request) && this.state?.kind === 'camera')
          this.setShown({ kind: 'camera', paused });
      },
    };
  }

  /** 연 카메라를 보여 준다. 화면에 올렸으면 그 쪽을 쓰는 카메라로 정하고 전환 버튼을 붙인다. */
  private showCamera(request: number, { source, paused, facing }: OpenedCamera): boolean {
    return this.show(request, source, { kind: 'camera', paused }, () => {
      this.facing = facing;
      this.flip.attach(source, this.elements.focusFallback);
      this.apply('opened');
    });
  }

  /**
   * 새 입력을 화면에 올린다. 지금 보이는 입력보다 나중에 요청한 입력만 올리고, 아니면 이 입력은 정리하고 false 를 돌려준다.
   * 올리면 settle(부른 쪽이 할 일: 상태 전이, 전환 버튼)을 하고, Camera 버튼과 키보드 초점을 정리한 뒤 마지막에 보이는 입력이 바뀌었다고 알린다.
   * 지켜보는 쪽(도움말 창 띄우기 등)이 정리 중인 화면을 보지 않게 하기 위해서다. 새 입력을 올리는 경로는 모두 이 메서드를 거친다.
   */
  private show(
    request: number,
    source: Source,
    input: InputState,
    settle: () => void = () => undefined,
  ): boolean {
    if (!this.order.claim(request)) {
      source.stop();
      return false;
    }
    this.player.play(source);
    this.dispatchEvent(new Event('replaced'));
    settle();
    const onCamera = input.kind === 'camera';
    const { cameraButton, focusFallback } = this.elements;
    // 숨기면 초점을 잃으므로, 숨기기 전에 거기 있었는지 본다.
    const focused = document.activeElement === cameraButton;
    cameraButton.hidden = onCamera;
    if (onCamera && focused) focusFallback.focus();
    if (!onCamera) {
      // 전환 버튼에 있던 키보드 초점은, 그 버튼이 다시 보이지 않으므로 방금 보인 Camera 버튼으로 옮긴다.
      this.flip.leave(cameraButton);
    }
    this.setShown(input);
    return true;
  }

  /** 지금 화면에 보이는 입력. 없으면 null. */
  get shown(): InputState | null {
    return this.state;
  }

  /** 지금 보이는 입력을 바꾼다. 상태 줄과 지켜보는 쪽에도 알리도록 이 메서드로만 바꾼다. */
  private setShown(input: InputState | null): void {
    this.state = input;
    this.board.setInput(input);
    this.dispatchEvent(new Event('shown'));
  }
}
