import { ASKING_TEXT } from './messages';
import type { CameraFailure } from './camera';
import type { Toast } from './toast';

/** 지금 화면에 쓰는 입력. 예시 실루엣이면 카메라를 못 쓴 이유도 함께 둔다. */
export type InputState =
  | { readonly kind: 'asking' | 'camera' | 'file' }
  | { readonly kind: 'demo'; readonly reason: CameraFailure };

/**
 * 사람 인식 모델의 상태. switching 은 영상과 사진 모드를 바꾸는 중이라 아직 인식하지 못한다.
 * failed 는 받기에, switch-failed 는 모드 바꾸기에 실패한 것이다.
 */
export type ModelState =
  | { readonly kind: 'loading' | 'slow' | 'switching' | 'ready' | 'switch-failed' }
  | { readonly kind: 'failed'; readonly offline: boolean };

export interface StatusMessage {
  readonly text: string;
  readonly retry: boolean;
}

/** 카메라로 눈이 쌓이기 시작할 때 "움직여 보세요"를 띄워 두는 시간 */
const HINT_MS = 6000;
const HINT_TEXT = '움직여 보세요. 쌓인 눈이 떨어져요.';

/** 카메라를 못 쓴 이유와, 사용자가 풀 수 있으면 그 방법 */
const FAILURE_TEXT: Record<CameraFailure, { readonly reason: string; readonly fix?: string }> = {
  denied: {
    reason: '카메라 권한이 없어요.',
    fix: '브라우저 설정에서 카메라를 허용한 뒤 Camera를 눌러 주세요.',
  },
  missing: { reason: '사용할 수 있는 카메라가 없어요.' },
  busy: {
    reason: '다른 앱이 카메라를 쓰고 있어요.',
    fix: '그 앱을 닫은 뒤 Camera를 눌러 주세요.',
  },
  unsupported: { reason: '이 브라우저에서는 카메라를 쓸 수 없어요.' },
  unplayable: {
    reason: '카메라 영상을 재생하지 못했어요.',
    fix: 'Camera를 눌러 다시 시도해 주세요.',
  },
};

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
 * 예시 실루엣은 모델 없이 돌아가므로, 그때는 모델 상태를 보여 주지 않는다.
 */
export function describe(input: InputState, model: ModelState): StatusMessage | null {
  switch (input.kind) {
    case 'asking':
      return { text: ASKING_TEXT, retry: false };
    case 'demo': {
      const { reason, fix } = FAILURE_TEXT[input.reason];
      const text = [reason, '예시로 보여 드릴게요.', fix].filter((part) => part !== undefined);
      return { text: text.join(' '), retry: false };
    }
    case 'camera':
    case 'file':
      return describeModel(model);
  }
}

/**
 * 힌트를 기다리는지. 카메라 화면이 새로 시작되면 기다리기 시작하고, 카메라를 떠나면 그만둔다.
 * 기다리다가 모델이 준비되면 힌트를 띄운다.
 */
export function awaitsHint(waiting: boolean, from: InputState, to: InputState): boolean {
  if (to.kind !== 'camera') return false;
  return waiting || from.kind !== 'camera';
}

export interface StatusElements {
  /** 상태 줄 전체. 보여 줄 문구가 없으면 숨긴다. */
  readonly line: HTMLElement;
  readonly text: HTMLElement;
  /** 누르면 할 일은 만든 쪽이 정한다. 여기서는 보일지만 정한다. */
  readonly retry: HTMLButtonElement;
}

/** 화면의 상태 문구와 힌트. 입력과 모델은 상태만 알리고, 무엇을 보여 줄지는 여기서 정한다. */
export class StatusBoard {
  private input: InputState = { kind: 'asking' };
  private model: ModelState = { kind: 'loading' };
  private waitingHint = false;
  private closeHint: () => void = () => undefined;

  constructor(
    private readonly elements: StatusElements,
    private readonly toast: Toast,
  ) {}

  setInput(input: InputState): void {
    this.waitingHint = awaitsHint(this.waitingHint, this.input, input);
    if (input.kind !== 'camera') this.closeHint();
    this.input = input;
    this.render();
  }

  setModel(model: ModelState): void {
    this.model = model;
    this.render();
  }

  private render(): void {
    if (this.waitingHint && this.model.kind === 'ready') {
      this.waitingHint = false;
      this.closeHint = this.toast.show(HINT_TEXT, HINT_MS);
    }
    const message = describe(this.input, this.model);
    const { line, text, retry } = this.elements;
    line.hidden = message === null;
    text.textContent = message?.text ?? '';
    retry.hidden = message?.retry !== true;
  }
}
