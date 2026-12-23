import { openCamera } from './camera';
import { DemoSource } from './demo-source';
import { openFile } from './media';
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

/** 어떤 입력을 쓸지 정한다. 카메라가 기본이고, 못 쓰면 예시 실루엣, 사용자가 고르면 파일이다. */
export class Inputs {
  /**
   * 입력 요청에 매기는 순번과, 지금 화면에 보이는 입력의 순번.
   * 여는 데 오래 걸린 입력은 그 뒤에 요청해 먼저 보인 입력을 덮지 않는다.
   * 열지 못한 요청은 아무것도 보이지 않으므로, 앞서 기다리던 요청을 막지 않는다.
   */
  private requested = 0;
  private shown = 0;

  constructor(
    private readonly player: Player,
    private readonly board: StatusBoard,
    private readonly toast: Toast,
    private readonly elements: InputElements,
  ) {
    elements.file.addEventListener('change', () => void this.openChosen());
    elements.cameraButton.addEventListener('click', () => void this.useCamera());
  }

  /** 카메라를 켠다. 쓸 수 없으면 그 이유와 함께 예시 실루엣을 보여 준다. */
  async useCamera(): Promise<void> {
    const request = ++this.requested;
    this.board.setInput({ kind: 'asking' });
    const result = await openCamera();
    if (typeof result === 'string') {
      this.show(request, new DemoSource(), { kind: 'demo', reason: result });
    } else {
      this.show(request, result, { kind: 'camera' });
    }
  }

  /** 고른 파일을 연다. 열 수 없으면 지금 입력을 그대로 두고 잠깐 알린다. */
  private async openChosen(): Promise<void> {
    const { file } = this.elements;
    const chosen = file.files?.[0];
    // 같은 파일을 다시 골라도 change 가 일어나도록 비운다.
    file.value = '';
    if (chosen === undefined) return;
    const request = ++this.requested;
    const source = await openFile(chosen);
    if (source === null) {
      this.toast.show(UNREADABLE_TEXT, UNREADABLE_MS);
      return;
    }
    this.show(request, source, { kind: 'file' });
  }

  /** 지금 보이는 입력보다 나중에 요청한 입력만 보여 준다. 아니면 이 입력은 정리한다. */
  private show(request: number, source: Source, input: InputState): void {
    if (request < this.shown) {
      source.stop();
      return;
    }
    this.shown = request;
    this.player.play(source);
    this.board.setInput(input);
    this.elements.cameraButton.hidden = input.kind === 'camera';
  }
}
