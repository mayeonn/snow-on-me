import { openCamera, type CameraFailure } from './camera';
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

export interface InputElements {
  readonly file: HTMLInputElement;
  readonly cameraButton: HTMLButtonElement;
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

/** 어떤 입력을 쓸지 정한다. 카메라가 기본이고, 못 쓰면 예시 실루엣, 사용자가 고르면 파일이다. */
export class Inputs {
  private readonly order = new RequestOrder();
  /** 지금 화면에 보이는 입력 */
  private shown: InputState | null = null;

  constructor(
    private readonly player: Player,
    private readonly board: StatusBoard,
    private readonly toast: Toast,
    private readonly elements: InputElements,
  ) {
    elements.file.addEventListener('change', () => void this.openChosen());
    elements.cameraButton.addEventListener('click', () => void this.useCamera());
  }

  /** 카메라를 켠다. 쓰던 카메라가 도중에 끊기면 이유와 함께 예시 실루엣으로 바꾼다. */
  async useCamera(): Promise<void> {
    const request = this.order.nextCamera();
    this.board.setAsking(true);
    const result = await openCamera({
      onEnded: () => {
        // 같은 순번으로 바꿔, 그사이 요청한 다른 입력이 있으면 그 입력이 이기게 한다.
        this.show(request, new DemoSource(), { kind: 'demo', reason: 'ended' });
      },
      onPaused: (paused) => {
        // 끄지 않은 카메라만 알리므로, 멈춤이 오는 카메라는 지금 보이는 카메라다.
        if (this.shown?.kind === 'camera') this.setShown({ kind: 'camera', paused });
      },
    });
    if (this.order.replaced(request)) {
      if (typeof result !== 'string') result.source.stop();
      return;
    }
    this.board.setAsking(false);
    if (typeof result !== 'string') {
      this.show(request, result.source, { kind: 'camera', paused: result.paused });
    } else if (!this.order.stale(request)) {
      this.cameraFailed(request, result);
    }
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
    switch (afterCameraFailure(this.shown)) {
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

  /** 지금 보이는 입력보다 나중에 요청한 입력만 보여 준다. 아니면 이 입력은 정리한다. */
  private show(request: number, source: Source, input: InputState): void {
    if (!this.order.claim(request)) {
      source.stop();
      return;
    }
    this.player.play(source);
    this.setShown(input);
    this.elements.cameraButton.hidden = input.kind === 'camera';
  }

  /** 지금 보이는 입력을 바꾼다. 상태 줄도 함께 바꾸도록 이 메서드로만 바꾼다. */
  private setShown(input: InputState): void {
    this.shown = input;
    this.board.setInput(input);
  }
}
