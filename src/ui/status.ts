import { ASKING_TEXT } from './messages';
import type { Toast } from './toast';

/** 카메라를 열지 못한 이유 */
export type CameraFailure = 'denied' | 'missing' | 'busy' | 'unsupported';

/** 지금 화면에 쓰는 입력. 예시 실루엣이면 카메라를 못 쓴 이유도 함께 둔다. */
export type InputState =
  | { readonly kind: 'asking' | 'camera' | 'file' }
  | { readonly kind: 'demo'; readonly reason: CameraFailure };

export type ModelState =
  | { readonly kind: 'loading' | 'slow' | 'ready' }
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
};

function describeModel(model: ModelState): StatusMessage | null {
  switch (model.kind) {
    case 'failed':
      return {
        text: model.offline ? '인터넷 연결이 끊겨 있어요.' : '사람 인식 모델을 불러오지 못했어요.',
        retry: true,
      };
    case 'loading':
      return { text: '사람 인식 모델을 불러오는 중이에요.', retry: false };
    case 'slow':
      return { text: '모델을 받는 데 오래 걸리고 있어요. 조금만 기다려 주세요.', retry: false };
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

/** 화면의 상태 문구. 입력과 모델은 상태만 알리고, 무엇을 보여 줄지는 여기서 정한다. */
export class StatusBoard {
  /** "다시 시도"를 눌렀을 때 할 일 */
  onRetry: () => void = () => undefined;
  private input: InputState = { kind: 'asking' };
  private model: ModelState = { kind: 'loading' };
  /** 카메라 화면이 시작됐고, 모델이 준비되면 힌트를 띄워야 한다. */
  private hintDue = false;

  constructor(
    private readonly element: HTMLElement,
    private readonly toast: Toast,
  ) {}

  setInput(input: InputState): void {
    const starting = input.kind === 'camera' && this.input.kind !== 'camera';
    this.hintDue = starting || (this.hintDue && input.kind === 'camera');
    if (input.kind !== 'camera') this.toast.hide();
    this.input = input;
    this.render();
  }

  setModel(model: ModelState): void {
    this.model = model;
    this.render();
  }

  private render(): void {
    this.updateHint();
    const message = describe(this.input, this.model);
    this.element.replaceChildren(message?.text ?? '');
    if (message?.retry !== true) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = '다시 시도';
    button.addEventListener(
      'click',
      () => {
        this.onRetry();
      },
      { once: true },
    );
    this.element.append(' ', button);
  }

  /** 카메라 화면이 시작될 때마다, 모델까지 준비되면 움직여 보라고 화면 위에 띄운다. */
  private updateHint(): void {
    if (!this.hintDue || this.model.kind !== 'ready') return;
    this.hintDue = false;
    this.toast.show(HINT_TEXT, HINT_MS);
  }
}
