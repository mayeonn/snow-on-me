import { baseType, Recording } from './recording';

/** 이 파일을 공유 시트로 넘길 수 있다. 링크 공유만 되는 브라우저는 여기서 걸러진다. */
export function canShareFile(file: File): boolean {
  try {
    return (
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    );
  } catch {
    return false;
  }
}

/** 폰이나 태블릿. iPadOS 의 Safari 는 자신을 Mac 으로 알리므로 터치 지원으로 가린다. */
export function isMobile(): boolean {
  const { userAgent, maxTouchPoints } = navigator;
  return (
    /Android|iPhone|iPad|iPod/i.test(userAgent) ||
    (userAgent.includes('Macintosh') && maxTouchPoints > 1)
  );
}

/**
 * 이 형식으로 찍은 영상을 기기로 꺼낼 수 있다.
 * PC는 내려받을 수 있다. 폰과 태블릿의 앱 안 브라우저는 내려받기가 막히는 경우가 많아 파일 공유가 되는지로만 정한다.
 * 저장 위치 선택 함수(showSaveFilePicker)는 근거로 쓰지 않는다. Android WebView 는 함수가 있어도 앱이 처리하지 않으면 바로 AbortError 를 낸다.
 */
export function canTakeOut(type: string): boolean {
  if (!isMobile()) return true;
  const base = baseType(type);
  return canShareFile(new File(['probe'], base.replace('video/', 'probe.'), { type: base }));
}

/** 폰과 태블릿에서 WebM 으로 찍었을 때의 안내. PC 는 재생할 앱이 많아 알리지 않는다. */
export function webmWarning(type: string): string | null {
  return isMobile() && baseType(type) === 'video/webm'
    ? 'WebM 영상은 일부 앱에서 재생되지 않아요.'
    : null;
}

/** ok 는 녹화, leave 는 다른 브라우저 안내, unsupported 는 녹화 자체를 못 하는 브라우저다. */
export type ExportRoute = 'ok' | 'leave' | 'unsupported';

/** 찍기 전에, 이 브라우저에서 녹화할지 다른 브라우저로 안내할지 정한다. */
export function exportRoute(canvas: HTMLCanvasElement): ExportRoute {
  if (typeof canvas.captureStream !== 'function' || Recording.preferredType() === null)
    return 'unsupported';
  return Recording.preferredType(canTakeOut) === null ? 'leave' : 'ok';
}
