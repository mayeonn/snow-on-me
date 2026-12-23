import {
  openCamera,
  type CameraFailure,
  type CameraEvents,
  type CameraRequest,
  type Facing,
  type OpenedCamera,
} from './camera';
import type { CameraTools } from './camera-tools';
import { DemoSource } from './demo-source';
import { openFile } from './media';
import { RequestOrder } from './order';
import type { Player } from './player';
import type { Source } from './source';
import type { InputState, StatusBoard } from './status';
import type { Toast } from './toast';

/** 열 수 없는 파일을 골랐을 때 띄우는 안내와 그 시간 */
const UNREADABLE_TEXT = '이 파일은 열 수 없어요. 다른 영상이나 사진을 골라 주세요.';
const UNREADABLE_MS = 4000;
/** 전면·후면 전환이 안 되어 원래 카메라로 돌아올 때 띄우는 안내와 그 시간 */
const FLIP_FAILED_TEXT = '반대쪽 카메라를 열지 못해 원래 카메라로 돌아왔어요.';
const FLIP_FAILED_MS = 4000;

/** 카메라 요청의 결과. superseded 는 그사이 다른 입력을 요청해 이 결과를 쓰지 않은 것이다. */
type CameraOutcome =
  | { readonly kind: 'opened' | 'superseded' }
  | { readonly kind: 'failed'; readonly request: number; readonly reason: CameraFailure };

/** 입력을 바꾸면 함께 알려야 하는 것들 */
export interface InputParts {
  readonly player: Player;
  readonly board: StatusBoard;
  readonly toast: Toast;
  readonly tools: CameraTools;
}

export interface InputElements {
  readonly file: HTMLInputElement;
  readonly cameraButton: HTMLButtonElement;
  readonly flipButton: HTMLButtonElement;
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
 * 새 입력을 화면에 올리면 'replaced', 보이는 입력이나 그 상태(카메라 멈춤, 예시의 이유)가 바뀌면 'shown' 이벤트를 보낸다.
 */
export class Inputs extends EventTarget {
  private readonly order = new RequestOrder();
  /** 지금 화면에 보이는 입력 */
  private state: InputState | null = null;
  /** 쓰는 카메라 쪽. 그 카메라가 화면에 올랐을 때만 바뀐다. */
  private facing: Facing = 'user';

  private readonly player: Player;
  private readonly board: StatusBoard;
  private readonly toast: Toast;
  private readonly tools: CameraTools;

  constructor(
    parts: InputParts,
    private readonly elements: InputElements,
  ) {
    super();
    this.player = parts.player;
    this.board = parts.board;
    this.toast = parts.toast;
    this.tools = parts.tools;
    elements.file.addEventListener('change', () => void this.openChosen());
    elements.cameraButton.addEventListener('click', () => void this.useCamera());
    elements.flipButton.addEventListener('click', () => void this.flip());
  }

  /** 카메라를 켠다. 쓰던 카메라가 도중에 끊기면 이유와 함께 예시 실루엣으로 바꾼다. */
  async useCamera(): Promise<void> {
    const request = this.order.nextCamera();
    const outcome = await this.openCamera({ facing: this.facing, exact: false }, request);
    if (outcome.kind === 'failed') this.cameraFailed(outcome.request, outcome.reason);
  }

  /**
   * 전면과 후면을 바꾼다. 한 기기에서 두 카메라를 함께 열지 못하는 경우가 많아 지금 카메라를 먼저 끈다.
   * 그동안은 보이는 카메라가 없으므로 Camera 버튼을 보인다. 열기가 매달려도 다시 누를 수 있게 하기 위해서다.
   * 반대쪽을 열지 못하면 원래 카메라를 다시 열고, 그것도 안 되면 보던 것이 없으므로 예시를 보여 준다.
   */
  private async flip(): Promise<void> {
    const previous = this.facing;
    this.player.stop();
    this.tools.detach();
    this.setShown(null);
    this.elements.cameraButton.hidden = false;
    const target = previous === 'user' ? 'environment' : 'user';
    const request = this.order.nextCamera();
    const outcome = await this.openCamera({ facing: target, exact: true }, request);
    if (outcome.kind !== 'failed') return;
    if (outcome.reason === 'missing') this.tools.forgetOtherSide();
    // 같은 순번으로 다시 열어, 그사이 사용자가 고른 입력이 있으면 그 입력이 이기게 한다.
    const back = await this.openCamera({ facing: previous, exact: false }, request);
    if (back.kind === 'opened') this.toast.show(FLIP_FAILED_TEXT, FLIP_FAILED_MS);
    if (back.kind === 'failed') this.cameraFailed(back.request, back.reason);
  }

  /** request 는 이 카메라 요청의 순번이다. 다시 여는 요청은 앞 요청의 순번을 이어받는다. */
  private async openCamera(camera: CameraRequest, request: number): Promise<CameraOutcome> {
    this.board.setAsking(true);
    const result = await openCamera(camera, this.cameraEvents(request));
    if (this.order.replaced(request)) {
      if (typeof result !== 'string') result.source.stop();
      return { kind: 'superseded' };
    }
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
    if (chosen === undefined) return;
    const request = this.order.next();
    const source = await openFile(chosen);
    if (source === null) {
      this.toast.show(UNREADABLE_TEXT, UNREADABLE_MS);
      return;
    }
    this.show(request, source, { kind: 'file' });
  }

  /** 카메라를 열지 못했다. 보던 것은 그대로 두고 이유를 알리거나, 보던 것이 없으면 예시를 보여 준다. */
  private cameraFailed(request: number, reason: CameraFailure): void {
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
        // 같은 순번으로 바꿔, 그사이 요청한 다른 입력이 있으면 그 입력이 이기게 한다.
        this.show(request, new DemoSource(), { kind: 'demo', reason: 'ended' });
      },
      onPaused: (paused) => {
        // 끄지 않은 카메라만 알리므로, 멈춤이 오는 카메라는 지금 보이는 카메라다.
        if (this.state?.kind === 'camera') this.setShown({ kind: 'camera', paused });
      },
    };
  }

  /** 연 카메라를 보여 준다. 화면에 올렸으면 그 쪽을 쓰는 카메라로 정하고 카메라 버튼들을 붙인다. */
  private showCamera(request: number, { source, paused, facing }: OpenedCamera): boolean {
    if (!this.show(request, source, { kind: 'camera', paused })) return false;
    this.facing = facing;
    this.tools.attach(source);
    return true;
  }

  /** 지금 보이는 입력보다 나중에 요청한 입력만 보여 준다. 아니면 이 입력은 정리하고 false 를 돌려준다. */
  private show(request: number, source: Source, input: InputState): boolean {
    if (!this.order.claim(request)) {
      source.stop();
      return false;
    }
    this.player.play(source);
    this.dispatchEvent(new Event('replaced'));
    this.setShown(input);
    const onCamera = input.kind === 'camera';
    this.elements.cameraButton.hidden = onCamera;
    if (!onCamera) {
      this.tools.detach();
      // 카메라 버튼들에 있던 키보드 초점은, 그 버튼들이 다시 보이지 않으므로 Camera 버튼으로 옮긴다.
      if (this.tools.takeLostFocus()) this.elements.cameraButton.focus();
    }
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
