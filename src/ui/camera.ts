import { offscreenVideo, VideoSource } from './video-source';

/** 요청하는 카메라 해상도. 기기가 지원하는 가장 가까운 값으로 열린다. */
const IDEAL_WIDTH = 1280;
const IDEAL_HEIGHT = 720;

/**
 * 카메라를 쓸 수 없는 이유. unplayable 은 카메라는 열었지만 영상을 재생하지 못한 것이다.
 * 절전 모드처럼 사용자가 누르기 전에는 재생을 막는 브라우저가 있다.
 * ended 는 카메라가 도중에 끊긴 것이다(권한 회수, 장치 분리).
 */
export type CameraFailure = 'denied' | 'missing' | 'busy' | 'unsupported' | 'unplayable' | 'ended';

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

/**
 * 연 카메라에 일어나는 일. 끊김(ended)은 권한 회수나 장치 분리처럼 되돌릴 수 없는 것이고,
 * 멈춤(paused)은 다른 앱이 잠시 가져가거나 백그라운드에 다녀올 때처럼 저절로 이어지는 것이다.
 */
export interface CameraEvents {
  readonly onEnded: () => void;
  readonly onPaused: (paused: boolean) => void;
}

/**
 * 트랙의 끊김과 멈춤이 바뀌면 events 로 알린다. 돌려받은 함수로 알림을 멈춘다.
 */
function watch(
  video: HTMLVideoElement,
  tracks: readonly MediaStreamTrack[],
  events: CameraEvents,
): () => void {
  const onMute = (): void => {
    events.onPaused(true);
  };
  // 백그라운드에 다녀온 뒤 영상이 멈춘 채 남는 브라우저가 있어 다시 재생한다.
  // 다시 재생해야 이어진 것으로 알린다. 재생이 막히면 멈춤 안내를 그대로 둔다.
  const onUnmute = (): void => {
    video.play().then(
      () => {
        events.onPaused(false);
      },
      () => undefined,
    );
  };
  for (const track of tracks) {
    track.addEventListener('ended', events.onEnded);
    track.addEventListener('mute', onMute);
    track.addEventListener('unmute', onUnmute);
  }
  return () => {
    for (const track of tracks) {
      track.removeEventListener('ended', events.onEnded);
      track.removeEventListener('mute', onMute);
      track.removeEventListener('unmute', onUnmute);
    }
  };
}

/** 연 카메라와, 열었을 때 이미 멈춰 있었는지. 그 뒤로 바뀌면 events 로 알린다. */
export interface OpenedCamera {
  readonly source: VideoSource;
  readonly paused: boolean;
}

/**
 * 전면 카메라를 연다. 성공하면 연 카메라를, 아니면 열지 못한 이유를 돌려준다.
 * 화면에 올릴 수 있게 된 뒤부터 끊김과 멈춤을 events 로 알린다. 입력을 멈춰 끈 것은 알리지 않는다.
 */
export async function openCamera(events: CameraEvents): Promise<OpenedCamera | CameraFailure> {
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
  const tracks = stream.getTracks();
  let unwatch = (): void => undefined;
  // 이 입력이 연 스트림과 영상 요소만 정리한다.
  const release = (): void => {
    unwatch();
    for (const track of tracks) track.stop();
    video.remove();
  };
  // 재생을 막으면 play() 가 거부된다. 권한 오류와 이름이 같아도 이유가 다르므로 따로 알린다.
  const playing = await video.play().then(
    () => true,
    () => false,
  );
  if (!playing) {
    release();
    return 'unplayable';
  }
  // 그 전에 이미 끊겼으면 연 것이 아니다.
  if (tracks.some((track) => track.readyState === 'ended')) {
    release();
    return 'ended';
  }
  unwatch = watch(video, tracks, events);
  const paused = tracks.some((track) => track.muted);
  return { source: new VideoSource(video, true, release), paused };
}
