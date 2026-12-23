/** 내려받기를 시작한 뒤 파일 주소를 해제하기까지 기다리는 시간(ms) */
const REVOKE_AFTER_MS = 10_000;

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
  private file: File | null = null;
  private url = '';
  /** 공유 시트가 떠 있는 동안 저장을 다시 누르면 공유가 실패하므로 받지 않는다. */
  private saving = false;

  constructor(private readonly elements: CaptureSheetElements) {
    elements.save.addEventListener('click', () => {
      void this.save();
    });
    elements.download.addEventListener('click', () => {
      if (this.file !== null) download(this.file);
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
    this.file = file;
    this.url = URL.createObjectURL(file);
    this.elements.preview.replaceChildren(previewOf(this.url));
    this.elements.dialog.showModal();
  }

  private async save(): Promise<void> {
    if (this.file === null || this.saving) return;
    this.saving = true;
    await saveFile(this.file).finally(() => {
      this.saving = false;
    });
  }

  private cleanUp(): void {
    this.file = null;
    // 영상 디코더를 쓰레기 수집에 맡기지 않고 바로 놓는다. 디코더 수가 적은 기기가 있다.
    for (const video of this.elements.preview.querySelectorAll('video')) {
      video.removeAttribute('src');
      video.load();
    }
    this.elements.preview.replaceChildren();
    URL.revokeObjectURL(this.url);
    this.url = '';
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

/** 파일을 공유 시트로 저장하거나 공유한다. 공유 시트가 없거나 공유하지 못하면 내려받는다. */
async function saveFile(file: File): Promise<void> {
  const data = { files: [file] };
  // 공유 시트가 없는 브라우저(데스크톱 Firefox 등)에는 canShare 자체가 없다.
  if ('canShare' in navigator && navigator.canShare(data)) {
    const fallBack = await navigator.share(data).then(
      () => false,
      (error: unknown) => downloadsAfter(error),
    );
    if (!fallBack) return;
  }
  download(file);
}

/** 공유가 실패한 뒤 내려받을지 정한다. 사용자가 공유 시트를 닫은 것(AbortError)만 실패가 아니다. */
export function downloadsAfter(error: unknown): boolean {
  return !(error instanceof DOMException && error.name === 'AbortError');
}

function download(file: File): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(link.href);
  }, REVOKE_AFTER_MS);
}
