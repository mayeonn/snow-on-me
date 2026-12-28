import { canShareFile, isMobile, webmWarning } from './export-route';
import { canPickFile, saveToPicked, type SaveResult } from './save-file';
import { fallsBackAfter } from './share';

/** 띄운 녹화. 미리보기 주소는 창을 닫을 때 해제한다. */
interface Shown {
  readonly file: File;
  readonly url: string;
  sharing: boolean;
  /** 저장하는 중이다. 끝날 때까지 창을 닫지 못한다. */
  saving: boolean;
  /** 저장한 파일을 다시 읽어 크기가 같은 것을 확인한 적이 있다. */
  verified: boolean;
  /** 저장창에서 파일을 고르지 못했다. 사용자가 닫았는지 앱이 막았는지 알 수 없어, 다음 저장은 내려받기로 한다. */
  unpicked: boolean;
}
/** Chromium 이 한 번에 공유하는 크기의 상한(50 MiB). 넘으면 canShare 가 true 여도 공유가 실패한다. */
const SHARE_LIMIT = 52_428_800;
export interface CaptureSheetElements {
  readonly dialog: HTMLDialogElement;
  readonly preview: HTMLElement;
  readonly status: HTMLElement;
  readonly shareButton: HTMLButtonElement;
  readonly saveButton: HTMLButtonElement;
  readonly close: HTMLButtonElement;
}

/**
 * 녹화한 영상을 모달 창에 띄워 보여 주고, 공유하거나 저장하거나 닫게 한다. 닫기 전에는 뒤 화면을 쓸 수 없다.
 * 공유와 저장은 사용자가 버튼을 누를 때만 시작한다. 어느 쪽이 실패해도 창과 영상을 그대로 두고 다른 방법을 내놓는다.
 */
export class CaptureSheet {
  private shown: Shown | null = null;

  constructor(private readonly elements: CaptureSheetElements) {
    elements.shareButton.addEventListener('click', () => void this.share());
    elements.saveButton.addEventListener('click', () => void this.save());
    elements.close.addEventListener('click', () => {
      if (!this.shown?.saving) elements.dialog.close();
    });
    elements.dialog.addEventListener('cancel', (event) => {
      if (this.shown?.saving) event.preventDefault();
    });
    elements.dialog.addEventListener('close', () => {
      this.cleanUp();
    });
  }

  /** 파일을 띄운다. 초점은 공유 버튼(autofocus)으로 가고, 닫으면 띄우기 전 자리로 돌아간다. */
  show(file: File): void {
    const shown: Shown = {
      file,
      url: URL.createObjectURL(file),
      sharing: false,
      saving: false,
      verified: false,
      unpicked: false,
    };
    this.shown = shown;
    const { preview, shareButton, saveButton, status, dialog } = this.elements;
    const player = previewOf(shown.url);
    player.addEventListener('error', () => {
      if (this.shown === shown) status.textContent += ' 미리보기를 재생할 수 없어요.';
    });
    preview.replaceChildren(player);
    shareButton.hidden = !canShareFile(file);
    // 폰의 앱 안 브라우저에서는 내려받기가 막힐 수 있어, 저장창이 없으면 공유가 안 될 때만 내놓는다.
    saveButton.hidden = isMobile() && !canPickFile() && !shareButton.hidden;
    this.mark(shown, {});
    status.hidden = false;
    status.textContent = exportMessage(file, saveButton.hidden, shareButton.hidden);
    dialog.showModal();
  }

  private async share(): Promise<void> {
    const { shown } = this;
    const { shareButton, saveButton } = this.elements;
    if (shown === null || shown.sharing || shown.saving || shareButton.hidden) return;
    this.mark(shown, { sharing: true });
    try {
      await navigator.share({ files: [shown.file] });
      this.say(
        shown,
        shown.verified
          ? '파일을 저장했어요. 공유한 앱에서 전송 결과를 확인하세요.'
          : '공유한 앱에서 전송 결과를 확인하세요. 영상은 이 창에 남아 있어요.',
      );
    } catch (error) {
      const failed = fallsBackAfter(error);
      if (failed && this.shown === shown) saveButton.hidden = false;
      this.say(shown, shareFailure(failed, shown.verified));
    } finally {
      this.mark(shown, { sharing: false });
    }
  }

  private async save(): Promise<void> {
    const { shown } = this;
    if (shown === null || shown.saving || this.elements.saveButton.hidden) return;
    if (!canPickFile() || shown.unpicked) {
      shown.unpicked = false;
      this.say(shown, '다운로드를 요청했어요. 받은 파일을 확인하기 전에는 이 창을 닫지 마세요.');
      download(shown);
      return;
    }
    this.mark(shown, { saving: true });
    const result = await saveToPicked(shown.file, () => {
      this.say(shown, '파일 저장 중…');
    });
    this.say(shown, saveText(result, shown.verified));
    shown.verified ||= result.kind === 'saved';
    shown.unpicked = result.kind === 'cancelled' || result.kind === 'blocked';
    this.mark(shown, { saving: false });
  }

  /** 이 영상의 창이 떠 있는 동안만 알린다. 늦게 끝난 저장이 다음 영상의 창을 바꾸지 않게 한다. */
  private say(shown: Shown, text: string): void {
    if (this.shown === shown) this.elements.status.textContent = text;
  }

  /**
   * 공유나 저장이 시작되고 끝난 것을 버튼에 나타낸다. 공유하는 동안에도 저장하거나 닫을 수 있다.
   * disabled 로 두면 방금 누른 버튼이 키보드 초점을 잃으므로 aria-disabled 로 둔다.
   */
  private mark(shown: Shown, change: Partial<Pick<Shown, 'sharing' | 'saving'>>): void {
    Object.assign(shown, change);
    if (this.shown !== shown) return;
    const { shareButton, saveButton, close } = this.elements;
    const { sharing, saving } = shown;
    shareButton.ariaDisabled = sharing || saving ? 'true' : null;
    saveButton.ariaDisabled = close.ariaDisabled = saving ? 'true' : null;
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

function exportMessage(file: File, noSave: boolean, noShare: boolean) {
  const hints: string[] = [];
  if (noShare && isMobile())
    hints.push('이 영상은 공유할 수 없어요. 기기에 저장하세요. 닫으면 이 영상은 사라져요.');
  else if (noSave) hints.push('영상 공유를 눌러 보관하거나 보내세요. 닫으면 이 영상은 사라져요.');
  else hints.push('아직 저장하지 않았어요. 닫으면 이 영상은 사라져요.');
  if (file.size > SHARE_LIMIT && !noSave && !noShare)
    hints.push(
      '50 MiB를 넘어 일부 브라우저에서 공유가 실패할 수 있어요. 가능하면 먼저 저장하세요.',
    );
  const warning = webmWarning(file.type);
  if (warning !== null) hints.push(warning);
  return hints.join(' ');
}
function shareFailure(failed: boolean, saved: boolean) {
  if (saved) return '파일은 기기에 저장돼 있어요. 공유를 마치지 않았어요.';
  if (failed)
    return '공유하지 못했어요. 다시 공유하거나 기기에 저장하세요. 닫으면 이 영상은 사라져요.';
  return '공유를 마치지 않았어요. 영상은 그대로 있어요.';
}

/** 저장 결과를 알리는 문구. saved 는 이 영상을 저장한 적이 있는지다. */
function saveText(result: SaveResult, saved: boolean): string {
  const rest = saved ? '앞서 저장한 파일은 그대로 있어요.' : '닫으면 이 영상은 사라져요.';
  const again = '기기에 저장을 한 번 더 누르면 다운로드로 받아요.';
  switch (result.kind) {
    case 'saved':
      return `저장했어요 · ${result.name}`;
    case 'unverified':
      return '파일 쓰기를 마쳤어요. 파일 앱에서 확인해 주세요.';
    case 'mismatch':
      return `저장한 파일 크기가 달라요. 다른 위치에 다시 저장하세요. ${rest}`;
    case 'unwritten':
      return `파일을 쓰지 못했어요. 다른 위치에 다시 저장하세요. ${rest}`;
    case 'cancelled':
      return `저장하지 않았어요. 저장창을 닫았거나 브라우저가 막았어요. ${again} ${rest}`;
    case 'blocked':
      return `저장창을 열지 못했어요. ${again} ${rest}`;
  }
}
