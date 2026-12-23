import { shareOr } from './share';

/** 띄운 녹화. 내려받기는 이 주소를 다시 쓰고, 창을 닫을 때 해제한다. */
interface Shown {
  readonly file: File;
  readonly url: string;
}

export interface CaptureSheetElements {
  readonly dialog: HTMLDialogElement;
  readonly preview: HTMLElement;
  readonly save: HTMLButtonElement;
  readonly download: HTMLButtonElement;
  readonly close: HTMLButtonElement;
}

/**
 * 녹화한 영상을 모달 창에 띄워 보여 주고, 저장하거나 닫게 한다. 닫기 전에는 뒤 화면을 쓸 수 없다.
 * 공유 시트는 사용자가 누른 직후에만 열리는 브라우저가 있어, 저장은 따로 누르게 한다. 저장해도 창은 닫지 않는다.
 * 데스크톱에서는 파일로 받기도 둔다(보이는 조건은 CSS).
 * 영상은 소리 없이 반복 재생하고, 멈출 수 있게 브라우저 기본 재생 도구를 둔다.
 */
export class CaptureSheet {
  private shown: Shown | null = null;

  constructor(private readonly elements: CaptureSheetElements) {
    elements.save.addEventListener('click', () => {
      void this.save();
    });
    elements.download.addEventListener('click', () => {
      if (this.shown !== null) download(this.shown);
    });
    elements.close.addEventListener('click', () => {
      elements.dialog.close();
    });
    // 닫기 버튼과 Esc 키 모두 여기로 온다.
    elements.dialog.addEventListener('close', () => {
      this.cleanUp();
    });
  }

  /** 파일을 띄운다. 초점은 저장 버튼(autofocus)으로 가고, 닫으면 띄우기 전 자리로 돌아간다. */
  show(file: File): void {
    const shown = { file, url: URL.createObjectURL(file) };
    this.shown = shown;
    this.elements.preview.replaceChildren(previewOf(shown.url));
    this.elements.dialog.showModal();
  }

  private async save(): Promise<void> {
    const { shown } = this;
    if (shown === null) return;
    // 공유 시트가 없거나 열지 못하면 내려받는다. 그사이 창을 닫았으면 주소가 해제되었으므로 받지 않는다.
    await shareOr({ files: [shown.file] }, () => {
      if (this.shown === shown) download(shown);
    });
  }

  private cleanUp(): void {
    if (this.shown === null) return;
    const { url } = this.shown;
    this.shown = null;
    // 영상 디코더를 쓰레기 수집에 맡기지 않고 바로 놓는다. 디코더 수가 적은 기기가 있다.
    for (const video of this.elements.preview.querySelectorAll('video')) {
      video.removeAttribute('src');
      video.load();
    }
    this.elements.preview.replaceChildren();
    URL.revokeObjectURL(url);
  }
}

/** 소리 없이 반복해서 보여 주되, 멈출 수 있게 재생 도구를 둔다. */
function previewOf(url: string): HTMLVideoElement {
  const video = document.createElement('video');
  video.src = url;
  video.loop = true;
  video.muted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.controls = true;
  return video;
}

/** 창에 띄운 영상의 주소로 내려받는다. 주소는 창을 닫을 때 해제한다. */
function download({ file, url }: Shown): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
}
