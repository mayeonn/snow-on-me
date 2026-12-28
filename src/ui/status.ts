import { IDLE_MS } from './idle';
import { ASKING_TEXT } from './messages';
import type { CameraFailure } from './camera';
import type { Toast } from './toast';

/**
 * 지금 화면에 쓰는 입력. 카메라면 잠시 멈췄는지(다른 앱의 점유, 백그라운드에 다녀옴)를,
 * 예시 실루엣이면 카메라를 못 쓴 이유를 함께 둔다.
 */
export type InputState =
  | { readonly kind: 'file' }
  | { readonly kind: 'camera'; readonly paused: boolean }
  | { readonly kind: 'demo'; readonly reason: CameraFailure };

/**
 * 사람 인식 모델의 상태. switching 은 영상과 사진 모드를 바꾸는 중이라 아직 인식하지 못한다.
 * failed 는 받기에, switch-failed 는 모드 바꾸기에 실패한 것이다.
 */
export type ModelState =
  | { readonly kind: 'loading' | 'slow' | 'switching' | 'ready' | 'switch-failed' }
  | { readonly kind: 'failed'; readonly offline: boolean };

/**
 * 보이는 입력과 따로 상태 줄에 남겨 두는 안내. 다음 입력이 올라오거나 카메라를 다시 열 때 지운다.
 * camera-failed 는 영상·사진을 보다 카메라를 열지 못했거나 쓰던 카메라가 끊긴 이유, rest 는 조작이 오래 없어 카메라를 끈 것,
 * camera-off 는 카메라를 켜지 않았거나 놓아, Camera 를 눌러야 켜지는 것이다.
 */
export type Note =
  | { readonly kind: 'camera-failed'; readonly reason: CameraFailure }
  | { readonly kind: 'rest' | 'camera-off' };

/** 상태 문구를 정하는 데 드는 것 */
export interface StatusView {
  readonly input: InputState | null;
  readonly model: ModelState;
  /** 카메라 권한을 묻는 중인지 */
  readonly asking: boolean;
  readonly note: Note | null;
}

export interface StatusMessage {
  readonly text: string;
  readonly retry: boolean;
}

/** 카메라로 눈이 쌓이기 시작할 때 "움직여 보세요"를 띄워 두는 시간 */
const HINT_MS = 6000;
const HINT_TEXT = '움직여 보세요. 쌓인 눈이 떨어져요.';
const PAUSED_TEXT = '카메라가 잠시 멈췄어요. 다시 이어지면 계속돼요.';
const MS_PER_MINUTE = 60_000;
const REST_TEXT = `${String(IDLE_MS / MS_PER_MINUTE)}분 동안 조작이 없어 카메라를 껐어요. 화면이나 키를 누르면 다시 켜져요.`;

/** 카메라를 못 쓴 이유와, 사용자가 풀 수 있으면 그 방법 */
const FAILURE_TEXT: Record<CameraFailure, { readonly reason: string; readonly fix?: string }> = {
  denied: {
    reason: '카메라 권한이 없어요.',
    fix: '브라우저 설정에서 카메라를 허용한 뒤 Camera를 눌러 주세요.',
  },
  missing: { reason: '사용할 수 있는 카메라가 없어요.' },
  busy: {
    reason: '카메라에 연결하지 못했어요.',
    fix: '카메라를 쓰는 다른 화면을 닫고 Camera를 눌러 주세요.',
  },
  unsupported: { reason: '이 브라우저에서는 카메라를 쓸 수 없어요.' },
  unplayable: {
    reason: '카메라 영상을 재생하지 못했어요.',
    fix: 'Camera를 눌러 다시 시도해 주세요.',
  },
  ended: {
    reason: '카메라 연결이 끊겼어요.',
    fix: 'Camera를 눌러 다시 연결해 주세요.',
  },
};

/** 카메라를 못 쓴 이유와 푸는 방법. demo 면 대신 예시를 보여 준다는 말을 넣는다. */
export function failureText(failure: CameraFailure, demo: boolean): string {
  const { reason, fix } = FAILURE_TEXT[failure];
  const parts = [reason, demo ? '예시로 보여 드릴게요.' : undefined, fix];
  return parts.filter((part) => part !== undefined).join(' ');
}

function needsRetry(model: ModelState): boolean {
  return model.kind === 'failed' || model.kind === 'switch-failed';
}

function describeModel(model: ModelState): StatusMessage | null {
  switch (model.kind) {
    case 'failed':
      return {
        text: model.offline ? '인터넷 연결이 끊겨 있어요.' : '사람 인식 모델을 불러오지 못했어요.',
        retry: true,
      };
    case 'switch-failed':
      return { text: '사람 인식을 준비하지 못했어요.', retry: true };
    case 'loading':
      return { text: '사람 인식 모델을 불러오는 중이에요.', retry: false };
    case 'slow':
      return { text: '모델을 받는 데 오래 걸리고 있어요. 조금만 기다려 주세요.', retry: false };
    // 모드 바꾸기는 금방 끝나서 따로 알리지 않는다.
    case 'switching':
    case 'ready':
      return null;
  }
}

/**
 * 입력과 모델 상태를 합쳐 지금 보여 줄 문구 하나를 정한다.
 * 카메라 권한을 묻는 동안(asking)은 보던 입력과 상관없이 권한 안내를 보여 준다.
 * 예시 실루엣은 모델 없이 돌아가므로, 그때는 모델 상태를 보여 주지 않는다.
 */
export function describe({ input, model, asking, note }: StatusView): StatusMessage | null {
  if (asking) return { text: ASKING_TEXT, retry: false };
  // 다시 시도해야 하는 모델 실패는 남겨 둔 안내보다 먼저 보여 준다.
  if (input?.kind !== 'demo' && needsRetry(model)) return describeModel(model);
  if (note !== null) return describeNote(note);
  return input === null ? null : describeInput(input, model);
}

function describeNote(note: Note): StatusMessage {
  switch (note.kind) {
    case 'camera-failed':
      return { text: failureText(note.reason, false), retry: false };
    case 'camera-off':
      return { text: 'Camera를 눌러 카메라를 시작하세요.', retry: false };
    case 'rest':
      return { text: REST_TEXT, retry: false };
  }
}

function describeInput(input: InputState, model: ModelState): StatusMessage | null {
  switch (input.kind) {
    case 'demo':
      return { text: failureText(input.reason, true), retry: false };
    case 'camera':
      return input.paused ? { text: PAUSED_TEXT, retry: false } : describeModel(model);
    case 'file':
      return describeModel(model);
  }
}

/**
 * 힌트를 기다리는지. 카메라 화면이 새로 시작되면 기다리기 시작하고, 카메라를 떠나면 그만둔다.
 * 기다리다가 모델이 준비되면 힌트를 띄운다.
 */
export function awaitsHint(waiting: boolean, from: InputState | null, to: InputState): boolean {
  if (to.kind !== 'camera') return false;
  return waiting || from?.kind !== 'camera';
}

export interface StatusElements {
  /** 상태 줄 전체. 보여 줄 문구가 없으면 data-empty 를 단다(자리만 비우고 안내 영역은 남긴다. style.css 참고). */
  readonly line: Pick<HTMLElement, 'toggleAttribute'>;
  readonly text: Pick<HTMLElement, 'textContent'>;
  /** 누르면 할 일은 만든 쪽이 정한다. 여기서는 보일지만 정한다. */
  readonly retry: Pick<HTMLElement, 'hidden'>;
}

/**
 * 화면의 상태 문구와 힌트. 입력과 모델은 상태만 알리고, 무엇을 보여 줄지는 여기서 정한다.
 * 힌트를 띄우면 'hint' 이벤트를 보낸다. 힌트를 미루는 동안(holdHints)은 띄울 때가 되어도 기다린다.
 */
export class StatusBoard extends EventTarget {
  private input: InputState | null = null;
  private model: ModelState = { kind: 'loading' };
  private asking = false;
  private note: Note | null = null;
  private waitingHint = false;
  private hintsHeld = false;
  private closeHint: () => void = () => undefined;

  constructor(
    private readonly elements: StatusElements,
    private readonly toast: Pick<Toast, 'showing' | 'show'>,
  ) {
    super();
  }

  /** 힌트를 미룰지. 도움말 창처럼 화면을 가리는 것이 떠 있는 동안 미룬다. 그만 미루면 기다리던 힌트를 띄운다. */
  holdHints(held: boolean): void {
    this.hintsHeld = held;
    this.render();
  }

  /** 지금 보이는 입력. null 이면 보이는 입력이 없다(카메라를 끄고 마지막 화면을 멈춰 둔 동안이나, 다시 여는 동안). */
  setInput(input: InputState | null): void {
    this.waitingHint = input !== null && awaitsHint(this.waitingHint, this.input, input);
    if (input?.kind !== 'camera') this.closeHint();
    this.input = input;
    this.note = null;
    this.render();
  }

  /** 카메라 권한을 묻는 중인지. 보던 입력은 그대로 기억한다. */
  setAsking(asking: boolean): void {
    this.asking = asking;
    if (asking) this.note = null;
    this.render();
  }

  /** 보던 입력은 그대로 두고 상태 줄에 남길 안내. null 이면 지운다. */
  setNote(note: Note | null): void {
    this.note = note;
    this.render();
  }

  setModel(model: ModelState): void {
    this.model = model;
    this.render();
  }

  private render(): void {
    if (this.waitingHint && !this.hintsHeld && this.model.kind === 'ready') {
      this.waitingHint = false;
      // 다른 안내(전환 실패 등)가 떠 있으면 그것을 덮지 않고 힌트는 건너뛴다.
      if (!this.toast.showing) {
        this.closeHint = this.toast.show(HINT_TEXT, HINT_MS);
        this.dispatchEvent(new Event('hint'));
      }
    }
    const { input, model, asking, note } = this;
    const message = describe({ input, model, asking, note });
    const { line, text, retry } = this.elements;
    line.toggleAttribute('data-empty', message === null);
    text.textContent = message?.text ?? '';
    retry.hidden = message?.retry !== true;
  }
}
