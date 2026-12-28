import { find } from './dom';
import { copyLink } from './share-link';
import type { Toast } from './toast';

const COPY_NOTICE_MS = 3000;
/** 이 시간이 지나도 화면이 그대로면 브라우저가 열리지 않은 것으로 본다. */
const STUCK_MS = 1500;
const STUCK_TEXT =
  '브라우저가 열리지 않았나요? 이 앱의 메뉴에서 ‘다른 브라우저로 열기’를 누르거나, 링크를 복사해 브라우저에 붙여 넣으세요.';
const COPY_FAILED_TEXT = '아래 주소를 길게 눌러 복사한 뒤 브라우저에 붙여 넣으세요.';

/**
 * 지금 앱을 벗어나 브라우저로 page 를 여는 주소. 앱 이름은 여는 방법을 고를 때만 쓴다.
 * 모두 앱이 막을 수 있는 방법이므로, 열리지 않았을 때의 안내를 함께 둔다.
 */
export function browserLink(userAgent: string, page: string): string {
  if (/KAKAOTALK/i.test(userAgent))
    return `kakaotalk://web/openExternal?url=${encodeURIComponent(page)}`;
  const { protocol, host, pathname, search } = new URL(page);
  const scheme = protocol.slice(0, -1);
  const address = `${host}${pathname}${search}`;
  if (/Android/i.test(userAgent)) {
    // package 를 정하지 않아 사용자가 기본으로 정한 브라우저가 열린다.
    return `intent://${address}#Intent;scheme=${scheme};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
  }
  return `x-safari-${scheme}://${address}`;
}

/** 다른 브라우저로 옮기는 안내 창. 옮기기 전에 leaving 으로 카메라를 놓게 한다. */
export class BrowserExit {
  private readonly dialog = find(document, 'record-external', HTMLDialogElement);
  private readonly help = find(document, 'browser-help', HTMLElement);
  private readonly address = find(document, 'browser-url', HTMLInputElement);
  private readonly page = location.origin + location.pathname;
  private stuck: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly toast: Pick<Toast, 'show'>,
    private readonly on: { readonly leaving: () => void; readonly stay: () => void },
  ) {
    this.address.value = this.page;
    this.address.addEventListener('click', () => {
      this.address.select();
    });
    find(document, 'open-browser', HTMLButtonElement).addEventListener('click', () => {
      this.open();
    });
    find(document, 'record-copy-link', HTMLButtonElement).addEventListener('click', () => {
      void this.copy();
    });
    find(document, 'continue-camera', HTMLButtonElement).addEventListener('click', () => {
      this.dialog.close();
      this.on.stay();
    });
    this.dialog.addEventListener('close', () => {
      this.reset();
    });
  }

  show(): void {
    if (!this.dialog.open) this.dialog.showModal();
  }

  private open(): void {
    this.on.leaving();
    clearTimeout(this.stuck);
    // 화면이 가려져도 취소하지 않는다. 앱 선택창을 닫고 돌아왔을 때도 다른 방법이 보여야 한다.
    this.stuck = setTimeout(() => {
      this.help.textContent = STUCK_TEXT;
    }, STUCK_MS);
    location.href = browserLink(navigator.userAgent, this.page);
  }

  private async copy(): Promise<void> {
    this.on.leaving();
    const copied = await copyLink(this.page);
    if (!this.dialog.open) return;
    if (copied) {
      this.dialog.close();
      this.toast.show('복사했어요. 브라우저 주소창에 붙여 넣으세요.', COPY_NOTICE_MS);
      return;
    }
    clearTimeout(this.stuck);
    this.help.textContent = COPY_FAILED_TEXT;
    this.address.hidden = false;
    this.address.select();
  }

  private reset(): void {
    clearTimeout(this.stuck);
    this.help.textContent = '';
    this.address.hidden = true;
  }
}
