import { shareOr } from './share';
import type { Toast } from './toast';

const NOTICE_MS = 3000;
const SITE_TITLE = 'snow on me';
const COPIED = '링크를 복사했어요';
const COPY_FAILED = '링크를 복사하지 못했어요';

/** 이 페이지의 링크를 공유하는 버튼. 공유 시트가 있으면 열고, 없거나 열지 못하면 링크를 복사해 알린다. */
export function listenShareLink(button: HTMLButtonElement, toast: Toast): void {
  button.addEventListener('click', () => {
    const url = location.href;
    void shareOr({ title: SITE_TITLE, url }, async () => {
      // 보안 연결(HTTPS)이 아니면 clipboard 자체가 없다.
      const copied =
        'clipboard' in navigator &&
        (await navigator.clipboard.writeText(url).then(
          () => true,
          () => false,
        ));
      toast.show(copied ? COPIED : COPY_FAILED, NOTICE_MS);
    });
  });
}
