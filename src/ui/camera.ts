import type { CameraState } from './status';

/** 요청하는 카메라 해상도. 기기가 지원하는 가장 가까운 값으로 열린다. */
const IDEAL_WIDTH = 1280;
const IDEAL_HEIGHT = 720;

/** 카메라를 열지 못한 이유. 브라우저가 알려 주는 오류 이름으로 구분한다. */
export function failure(error: unknown): CameraState {
  if (!(error instanceof DOMException)) return 'unsupported';
  switch (error.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'denied';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'missing';
    case 'NotReadableError':
    case 'AbortError':
      return 'busy';
    default:
      return 'unsupported';
  }
}

/** 전면 카메라를 video 에 연결하고 재생한다. 성공하면 'ready', 아니면 그 이유를 돌려준다. */
export async function startCamera(video: HTMLVideoElement): Promise<CameraState> {
  // HTTPS가 아니거나 오래된 브라우저에서는 mediaDevices 자체가 없다.
  if (!('mediaDevices' in navigator)) return 'unsupported';
  try {
    video.srcObject = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: IDEAL_WIDTH }, height: { ideal: IDEAL_HEIGHT } },
      audio: false,
    });
    await video.play();
    return 'ready';
  } catch (error) {
    return failure(error);
  }
}
