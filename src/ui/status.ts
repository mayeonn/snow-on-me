import { ASKING_TEXT } from './messages';

/** 카메라를 열지 못한 이유까지 담은 카메라 상태 */
export type CameraState = 'asking' | 'ready' | 'denied' | 'missing' | 'busy' | 'unsupported';

export type ModelState =
  | { readonly kind: 'loading' | 'slow' | 'ready' }
  | { readonly kind: 'failed'; readonly offline: boolean };

export interface StatusMessage {
  readonly text: string;
  readonly retry: boolean;
}

const CAMERA_TEXT: Record<CameraState, string | null> = {
  asking: ASKING_TEXT,
  ready: null,
  denied: '카메라 권한이 없어요. 브라우저 설정에서 카메라를 허용해 주세요.',
  missing: '사용할 수 있는 카메라가 없어요.',
  busy: '다른 앱이 카메라를 쓰고 있어요. 그 앱을 닫고 새로고침해 주세요.',
  unsupported: '이 브라우저에서는 카메라를 쓸 수 없어요.',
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

/** 카메라와 모델 상태를 합쳐 지금 보여 줄 문구 하나를 정한다. 카메라 문제가 먼저다. */
export function describe(camera: CameraState, model: ModelState): StatusMessage | null {
  const cameraText = CAMERA_TEXT[camera];
  return cameraText === null ? describeModel(model) : { text: cameraText, retry: false };
}

/** 화면의 상태 문구. 카메라와 모델은 상태만 알리고, 무엇을 보여 줄지는 여기서 정한다. */
export class StatusBoard {
  /** "다시 시도"를 눌렀을 때 할 일 */
  onRetry: () => void = () => undefined;
  private camera: CameraState = 'asking';
  private model: ModelState = { kind: 'loading' };

  constructor(private readonly element: HTMLElement) {}

  setCamera(camera: CameraState): void {
    this.camera = camera;
    this.render();
  }

  setModel(model: ModelState): void {
    this.model = model;
    this.render();
  }

  private render(): void {
    const message = describe(this.camera, this.model);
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
}
