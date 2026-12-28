import { shareOr } from './share';
import type { Toast } from './toast';

const NOTICE_MS = 3000;
const SITE_TITLE = 'snow on me';
const COPIED = '링크를 복사했어요';
const COPY_FAILED = '링크를 복사하지 못했어요';

export async function copyLink(url: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
}

/** 이 페이지의 링크를 공유하는 버튼. 공유 시트가 있으면 열고, 없거나 열지 못하면 링크를 복사해 알린다. */
export function listenShareLink(button: HTMLButtonElement, toast: Pick<Toast, 'show'>): void {
  button.addEventListener('click', () => {
    const url = location.href;
    void shareOr({ title: SITE_TITLE, url }, async () => {
      toast.show((await copyLink(url)) ? COPIED : COPY_FAILED, NOTICE_MS);
    });
  });
}
