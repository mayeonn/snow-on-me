import { offscreenVideo, VideoSource } from './video-source';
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
 */
export async function openCamera(
  request: CameraRequest,
  events: CameraEvents,
): Promise<OpenedCamera | CameraFailure> {
  // HTTPS가 아니거나 오래된 브라우저에서는 mediaDevices 자체가 없다.
  if (!('mediaDevices' in navigator)) return 'unsupported';
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: constraints(request),
      audio: false,
    });
  } catch (error) {
    return failure(error);
  }
  const video = offscreenVideo();
  video.srcObject = stream;
  const tracks = stream.getTracks();
  // 이 입력이 연 것(스트림, 영상 요소, 구독)만 정리한다. 여는 동안 생긴 것도 여기에 더한다.
  const cleanups = [
    (): void => {
      for (const track of tracks) track.stop();
    },
    (): void => {
      video.remove();
    },
  ];
  const release = (): void => {
    // 나중에 건 것(구독)부터 거꾸로 푼다. 구독이 살아 있는 채로 트랙을 닫지 않기 위해서다.
    for (const cleanUp of cleanups.toReversed()) cleanUp();
  };
  const failed = await startPlaying(video, tracks);
  if (failed !== null) {
    release();
    return failed;
  }
  const facing = openedFacing(tracks, request.facing);
  // 전면만 거울처럼 보여 준다.
  const source = new VideoSource(video, facing === 'user', release);
  // 구독은 걸자마자 정리에 더한다.
  cleanups.push(watch(video, tracks, events));
  cleanups.push(followScreen(source));
  return { source, paused: tracks.some((track) => track.muted), facing };
}

/** 카메라 영상을 재생한다. 재생해 화면에 올릴 수 있으면 null, 아니면 그 이유. */
async function startPlaying(
  video: HTMLVideoElement,
  tracks: readonly MediaStreamTrack[],
): Promise<CameraFailure | null> {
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
