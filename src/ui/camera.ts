import { offscreenVideo, VideoSource } from './video-source';
import type { CameraPolicy } from './camera-policy';
import { followScreen } from './orientation';

/** 전면(user)과 후면(environment) 카메라 */
export type Facing = 'user' | 'environment';

/**
 * 요청하는 카메라 해상도. 폰 카메라의 기본 녹화(1080p)와 같고, 기기가 지원하는 가장 가까운 값으로 열린다.
 * 세로 화면에서도 가로 숫자로 요청한다. iOS Safari는 가로 숫자로 요청해야 세로 화면에서 영상을 세로로 돌려준다.
 */
const IDEAL_WIDTH = 1920;
const IDEAL_HEIGHT = 1080;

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
  watchFrames: boolean,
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
  const stopMonitoring = watchFrames ? monitorFrames(video, events) : undefined;
  return () => {
    stopMonitoring?.();
    for (const track of tracks) {
      track.removeEventListener('ended', events.onEnded);
      track.removeEventListener('mute', onMute);
      track.removeEventListener('unmute', onUnmute);
    }
  };
}

/**
 * 연 카메라와, 열었을 때 이미 멈춰 있었는지(그 뒤로 바뀌면 events 로 알린다).
 * facing 은 실제로 열린 쪽이다. 기기가 알려 주지 않으면 요청한 쪽으로 본다.
 */
export interface OpenedCamera {
  readonly source: VideoSource;
  readonly paused: boolean;
  readonly facing: Facing;
}

/**
 * 어느 쪽 카메라를 열지. exact 면 그쪽이 없을 때 다른 카메라를 열지 않고 실패한다(missing).
 * 처음 켤 때는 아무 카메라나 열리면 되고, 전면·후면을 바꿀 때는 반드시 반대쪽이어야 하기 때문이다.
 */
export interface CameraRequest {
  readonly facing: Facing;
  readonly exact: boolean;
}

/** 실제로 열린 쪽. 기기가 알려 주지 않으면 요청한 쪽으로 본다. */
function openedFacing(tracks: readonly MediaStreamTrack[], requested: Facing): Facing {
  const reported = tracks[0]?.getSettings().facingMode;
  return reported === 'user' || reported === 'environment' ? reported : requested;
}

function constraints({ facing, exact }: CameraRequest): MediaTrackConstraints {
  return {
    facingMode: exact ? { exact: facing } : facing,
    width: { ideal: IDEAL_WIDTH },
    height: { ideal: IDEAL_HEIGHT },
  };
}

/**
 * 요청한 쪽 카메라를 연다. 성공하면 연 카메라를, 아니면 열지 못한 이유를 돌려준다.
 * 화면에 올릴 수 있게 된 뒤부터 끊김과 멈춤을 events 로 알린다. 입력을 멈춰 끈 것은 알리지 않는다.
 * 연 카메라는 화면 방향의 비율로 잘라 쓰고, 폰을 돌리면 따라간다(followScreen).
 * 여는 도중 signal 이 끊기면 받은 카메라를 바로 놓는다.
 */
export async function openCamera(
  request: CameraRequest,
  events: CameraEvents,
  policy: CameraPolicy,
  signal: AbortSignal,
): Promise<OpenedCamera | CameraFailure> {
  // HTTPS가 아니거나 오래된 브라우저에서는 mediaDevices 자체가 없다.
  if (!('mediaDevices' in navigator)) return 'unsupported';
  const stream = await acquire(request, signal);
  if (typeof stream === 'string') return stream;
  const video = offscreenVideo();
  video.srcObject = stream;
  const tracks = stream.getTracks();
  const { release, cleanups } = cameraCleanup(video, tracks);
  signal.addEventListener('abort', release, { once: true });
  const failed = await startPlaying(video, tracks, policy.watchFrames);
  signal.removeEventListener('abort', release);
  if (signal.aborted) return 'ended';
  if (failed !== null) {
    release();
    return failed;
  }
  const facing = openedFacing(tracks, request.facing);
  // 전면만 거울처럼 보여 준다.
  const source = new VideoSource(video, facing === 'user', release);
  // 구독은 걸자마자 정리에 더한다.
  cleanups.push(watch(video, tracks, events, policy.watchFrames));
  cleanups.push(followScreen(source));
  return { source, paused: tracks.some((track) => track.muted), facing };
}

/** 카메라 영상을 재생한다. 재생해 화면에 올릴 수 있으면 null, 아니면 그 이유. */
async function startPlaying(
  video: HTMLVideoElement,
  tracks: readonly MediaStreamTrack[],
  watchFrames: boolean,
): Promise<CameraFailure | null> {
  if (watchFrames) return waitForFrames(video, tracks);
  // 재생을 막으면 play() 가 거부된다. 권한 오류와 이름이 같아도 이유가 다르므로 따로 알린다.
  const playing = await video.play().then(
    () => true,
    () => false,
  );
  if (!playing) return 'unplayable';
  // 그 전에 이미 끊겼으면 연 것이 아니다.
  return tracks.some((track) => track.readyState === 'ended') ? 'ended' : null;
}

/** 기기의 카메라 수. 권한을 받은 뒤에야 정확하다. 셀 수 없으면 0 이다. */
export async function cameraCount(): Promise<number> {
  const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
  return devices.filter((device) => device.kind === 'videoinput').length;
}

/** 카메라를 연 뒤 이만큼 기다려도 화면이 움직이지 않으면 열지 못한 것으로 본다. */
const FRAME_TIMEOUT_MS = 4500;
/** 새 화면 없이 이만큼 연달아 확인되면 카메라가 끊긴 것으로 본다. */
const MAX_MISSED_CHECKS = 5;
/**
 * 새 화면이 계속 오는지 1초마다 확인한다. 흐른 시간이 아니라 확인한 횟수를 센다.
 * 모델을 처음 돌릴 때처럼 페이지 전체가 몇 초 멈추면 새 화면도 확인도 함께 멈추는데, 이를 끊김으로 보지 않기 위해서다.
 */
export function monitorFrames(video: HTMLVideoElement, events: CameraEvents) {
  let missed = 0;
  let mediaTime = -1;
  const frame: VideoFrameRequestCallback = (_, metadata) => {
    if (metadata.mediaTime > mediaTime) {
      mediaTime = metadata.mediaTime;
      missed = 0;
    }
    id = video.requestVideoFrameCallback(frame);
  };
  let id = video.requestVideoFrameCallback(frame);
  const intervalMs = 1000;
  const timer = setInterval(() => {
    if (document.hidden) return;
    missed += 1;
    if (missed === MAX_MISSED_CHECKS) {
      events.onPaused(true);
      events.onEnded();
    }
  }, intervalMs);
  return () => {
    clearInterval(timer);
    video.cancelVideoFrameCallback(id);
  };
}

/** 재생하고, 서로 다른 화면이 두 번 올 때까지 기다린다. 열렸다고 하고도 멈춘 화면만 주는 기기가 있어서다. */
async function waitForFrames(
  video: HTMLVideoElement,
  tracks: readonly MediaStreamTrack[],
): Promise<CameraFailure | null> {
  return new Promise((resolve) => {
    let id = 0;
    const finish = (result: CameraFailure | null) => {
      clearTimeout(timer);
      video.cancelVideoFrameCallback(id);
      resolve(result);
    };
    const timer = setTimeout(() => {
      finish('busy');
    }, FRAME_TIMEOUT_MS);
    id = video.requestVideoFrameCallback((_, first) => {
      const next: VideoFrameRequestCallback = (_now, frame) => {
        if (frame.mediaTime > first.mediaTime)
          finish(tracks.some((track) => track.readyState === 'ended') ? 'ended' : null);
        else id = video.requestVideoFrameCallback(next);
      };
      id = video.requestVideoFrameCallback(next);
    });
    void video.play().catch(() => {
      finish('unplayable');
    });
  });
}

/** 카메라 권한을 묻고 스트림을 받는다. 묻는 사이 signal 이 끊겼으면, 늦게 받은 카메라를 바로 놓는다. */
async function acquire(
  request: CameraRequest,
  signal: AbortSignal,
): Promise<MediaStream | CameraFailure> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: constraints(request),
      audio: false,
    });
    if (!signal.aborted) return stream;
    for (const track of stream.getTracks()) track.stop();
    return 'ended';
  } catch (error) {
    return failure(error);
  }
}

/** 연 카메라를 정리하는 일들. release 는 나중에 더한 것부터 한 번씩만 한다. */
function cameraCleanup(video: HTMLVideoElement, tracks: readonly MediaStreamTrack[]) {
  const cleanups: (() => void)[] = [
    () => {
      for (const track of tracks) track.stop();
      video.srcObject = null;
      video.remove();
    },
  ];
  const release = () => {
    while (cleanups.length > 0) cleanups.pop()?.();
  };
  return { release, cleanups };
}
