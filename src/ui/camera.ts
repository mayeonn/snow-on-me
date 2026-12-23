import type { Source } from './source';
import type { CameraFailure } from './status';
import { offscreenVideo, VideoSource } from './video-source';

/** 요청하는 카메라 해상도. 기기가 지원하는 가장 가까운 값으로 열린다. */
const IDEAL_WIDTH = 1280;
const IDEAL_HEIGHT = 720;

/** 카메라를 열지 못한 이유. 브라우저가 알려 주는 오류 이름으로 구분한다. */
export function failure(error: unknown): CameraFailure {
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

/** 전면 카메라를 연다. 성공하면 입력을, 아니면 열지 못한 이유를 돌려준다. */
export async function openCamera(): Promise<Source | CameraFailure> {
  // HTTPS가 아니거나 오래된 브라우저에서는 mediaDevices 자체가 없다.
  if (!('mediaDevices' in navigator)) return 'unsupported';
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: IDEAL_WIDTH }, height: { ideal: IDEAL_HEIGHT } },
      audio: false,
    });
  } catch (error) {
    return failure(error);
  }
  const video = offscreenVideo();
  video.srcObject = stream;
  // 이 입력이 연 스트림과 영상 요소만 정리한다.
  const release = (): void => {
    for (const track of stream.getTracks()) track.stop();
    video.remove();
  };
  try {
    await video.play();
    return new VideoSource(video, true, release);
  } catch (error) {
    release();
    return failure(error);
  }
}
