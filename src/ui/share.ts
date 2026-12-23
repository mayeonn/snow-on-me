/** 공유가 실패한 뒤 대신할 일로 넘어갈지 정한다. 사용자가 공유 시트를 닫은 것(AbortError)만 실패가 아니다. */
export function fallsBackAfter(error: unknown): boolean {
  return !(error instanceof DOMException && error.name === 'AbortError');
}

/** 공유 시트는 한 번에 하나만 뜬다. 떠 있는 동안 다시 부르면 두 번째 공유가 실패하므로 받지 않는다. */
let sharing = false;

/**
 * data 를 공유 시트로 공유한다. 공유 시트가 없거나 열지 못하면 fallback(링크 복사, 내려받기)을 부른다.
 * 공유 시트가 떠 있는 동안 다시 부르면 아무것도 하지 않는다.
 */
export async function shareOr(
  data: ShareData,
  fallback: () => void | Promise<void>,
): Promise<void> {
  if (sharing) return;
  // 공유 시트가 없는 브라우저(데스크톱 Firefox 등)에는 canShare 자체가 없다.
  if (!('canShare' in navigator) || !navigator.canShare(data)) {
    await fallback();
    return;
  }
  sharing = true;
  const fallsBack = await navigator.share(data).then(
    () => false,
    (error: unknown) => fallsBackAfter(error),
  );
  sharing = false;
  if (fallsBack) await fallback();
}
