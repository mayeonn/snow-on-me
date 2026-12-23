import type { Toast } from './toast';

/** 처음 온 기기에 "움직여 보세요" 다음에 띄우는 회전 안내 */
export const ROTATE_TEXT = '화면 자동 회전을 켜고 기기를 돌리면 가로로도 찍을 수 있어요.';
const ROTATE_MS = 6000;

/**
 * 처음 온 기기에서 부른다. 안내 토스트("움직여 보세요")가 처음 뜨면, 그 안내가 끝까지 뜬 뒤 회전 안내를 한 번 잇는다.
 * 돌려 찍을 수 있는 상태(canRotate)인지는 이어서 띄울 차례가 왔을 때 본다. 그 사이 기기를 돌렸을 수 있기 때문이다.
 */
export function chainRotateTip(
  hints: EventTarget,
  toast: Pick<Toast, 'queue'>,
  canRotate: () => boolean,
): void {
  hints.addEventListener(
    'hint',
    () => {
      toast.queue(ROTATE_TEXT, ROTATE_MS, canRotate);
    },
    { once: true },
  );
}
