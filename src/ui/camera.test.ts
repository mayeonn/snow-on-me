import { describe, expect, it, vi, afterEach } from 'vitest';
import { failure, monitorFrames, openCamera } from './camera';

const YIELDS = { yields: true, watchFrames: true };
const error = (name: string) => new DOMException('', name);

describe('카메라를 열지 못한 이유', () => {
  it('권한을 거부하면 권한 문제로 본다', () => {
    expect(failure(error('NotAllowedError'))).toBe('denied');
    expect(failure(error('SecurityError'))).toBe('denied');
  });

  it('카메라가 없으면 카메라 없음으로 본다', () => {
    expect(failure(error('NotFoundError'))).toBe('missing');
    expect(failure(error('OverconstrainedError'))).toBe('missing');
  });

  it('다른 앱이 쓰고 있으면 사용 중으로 본다', () => {
    expect(failure(error('NotReadableError'))).toBe('busy');
    expect(failure(error('AbortError'))).toBe('busy');
  });

  it('그 밖의 오류는 지원하지 않는 환경으로 본다', () => {
    expect(failure(error('NotSupportedError'))).toBe('unsupported');
    expect(failure(new Error('x'))).toBe('unsupported');
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it('권한 응답 전에 다른 화면으로 이동하면 늦게 받은 카메라를 즉시 놓는다', async () => {
  const stop = vi.fn();
  const controller = new AbortController();
  vi.stubGlobal('navigator', {
    mediaDevices: { getUserMedia: () => Promise.resolve({ getTracks: () => [{ stop }] }) },
  });
  const opening = openCamera(
    { facing: 'user', exact: false },
    { onEnded: vi.fn(), onPaused: vi.fn() },
    YIELDS,
    controller.signal,
  );
  controller.abort();
  expect(await opening).toBe('ended');
  expect(stop).toHaveBeenCalledOnce();
});
it('카메라 개방 중 권한이 거부되면 재생이나 재요청 없이 거부로 끝난다', async () => {
  const getUserMedia = vi.fn().mockRejectedValue(new DOMException('denied', 'NotAllowedError'));
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
  expect(
    await openCamera(
      { facing: 'user', exact: false },
      { onEnded: vi.fn(), onPaused: vi.fn() },
      YIELDS,
      new AbortController().signal,
    ),
  ).toBe('denied');
  expect(getUserMedia).toHaveBeenCalledOnce();
});

function watchFrames() {
  vi.useFakeTimers();
  vi.stubGlobal('document', { hidden: false });
  let show: VideoFrameRequestCallback = () => undefined;
  const video = {
    requestVideoFrameCallback: (callback: VideoFrameRequestCallback) => {
      show = callback;
      return 1;
    },
    cancelVideoFrameCallback: vi.fn(),
  } as unknown as HTMLVideoElement;
  const onEnded = vi.fn();
  const stop = monitorFrames(video, { onEnded, onPaused: vi.fn() });
  const frame = (mediaTime: number) => {
    show(0, { mediaTime } as VideoFrameCallbackMetadata);
  };
  return { onEnded, frame, stop };
}
it('페이지가 오래 멈췄다 풀린 것을 카메라 끊김으로 보지 않는다', () => {
  const { onEnded, frame, stop } = watchFrames();
  frame(1);
  // 멈춘 동안에는 타이머도 돌지 못하므로 시계만 흐르고, 풀리면 밀린 확인이 한 번 온다.
  vi.setSystemTime(Date.now() + 6000);
  vi.spyOn(performance, 'now').mockReturnValue(performance.now() + 6000);
  vi.advanceTimersByTime(1000);
  expect(onEnded).not.toHaveBeenCalled();
  stop();
});
it('페이지가 반응하는데 새 화면이 계속 오지 않으면 끊김으로 알린다', () => {
  const { onEnded, frame, stop } = watchFrames();
  for (let second = 1; second <= 10; second += 1) {
    frame(second);
    vi.advanceTimersByTime(1000);
  }
  expect(onEnded).not.toHaveBeenCalled();
  vi.advanceTimersByTime(6000);
  expect(onEnded).toHaveBeenCalledOnce();
  stop();
});

describe('Android에서 카메라를 열 때', () => {
  /** 화면을 직접 내보낼 수 있는 카메라를 연다. */
  function opening() {
    vi.useFakeTimers();
    let show: VideoFrameRequestCallback = () => undefined;
    const video = {
      requestVideoFrameCallback: (callback: VideoFrameRequestCallback) => {
        show = callback;
        return 1;
      },
      cancelVideoFrameCallback: vi.fn(),
      play: () => Promise.resolve(),
      remove: vi.fn(),
    };
    vi.stubGlobal('document', {
      hidden: false,
      createElement: () => video,
      body: { append: vi.fn() },
    });
    vi.stubGlobal('screen', {
      orientation: Object.assign(new EventTarget(), { type: 'portrait-primary' }),
    });
    const track = Object.assign(new EventTarget(), {
      stop: vi.fn(),
      muted: false,
      readyState: 'live',
      getSettings: () => ({ facingMode: 'user' }),
    });
    vi.stubGlobal('navigator', {
      mediaDevices: { getUserMedia: () => Promise.resolve({ getTracks: () => [track] }) },
    });
    const controller = new AbortController();
    const opened = openCamera(
      { facing: 'user', exact: false },
      { onEnded: vi.fn(), onPaused: vi.fn() },
      YIELDS,
      controller.signal,
    );
    const frame = (mediaTime: number) => {
      show(0, { mediaTime } as VideoFrameCallbackMetadata);
    };
    return { opened, frame, track, controller };
  }
  const FRAME_WAIT_MS = 5000;

  it('화면이 움직이면 연 것으로 본다', async () => {
    const { opened, frame, track } = opening();
    await vi.advanceTimersByTimeAsync(0);
    frame(1);
    frame(2);
    expect(await opened).toMatchObject({ paused: false, facing: 'user' });
    expect(track.stop).not.toHaveBeenCalled();
  });

  it('멈춘 화면만 오면 놓고 사용 중으로 알린다', async () => {
    const { opened, frame, track } = opening();
    await vi.advanceTimersByTimeAsync(0);
    frame(1);
    frame(1);
    await vi.advanceTimersByTimeAsync(FRAME_WAIT_MS);
    expect(await opened).toBe('busy');
    expect(track.stop).toHaveBeenCalledOnce();
  });

  it('화면을 기다리는 사이 떠나면 바로 놓는다', async () => {
    const { opened, track, controller } = opening();
    await vi.advanceTimersByTimeAsync(0);
    controller.abort();
    expect(track.stop).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(FRAME_WAIT_MS);
    expect(await opened).toBe('ended');
  });
});
