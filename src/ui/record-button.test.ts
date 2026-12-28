import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Inputs } from './inputs';
import { canRecord, formatElapsed, MAX_RECORD_MS, RecordButton } from './record-button';
import { Recording } from './recording';
import type { Scene } from './scene';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function press(canShare: boolean) {
  vi.useFakeTimers();
  const picker = vi.fn();
  const button = Object.assign(new EventTarget(), {
    classList: { toggle: vi.fn() },
    ariaLabel: '',
    ariaDisabled: null,
  });
  const inputs = Object.assign(new EventTarget(), {
    shown: { kind: 'camera', paused: false },
  });
  const canvas = { captureStream: vi.fn() } as unknown as HTMLCanvasElement;
  const recording = {
    format: 'video/mp4',
    finished: new Promise(() => undefined),
  } as unknown as Recording;
  const start = vi.spyOn(Recording, 'start').mockReturnValue(recording);
  const recorder = { isTypeSupported: () => true };
  vi.stubGlobal('MediaRecorder', recorder);
  vi.stubGlobal('navigator', {
    userAgent: 'Mozilla/5.0 (Linux; Android 15)',
    share: vi.fn(),
    canShare: () => canShare,
  });
  vi.stubGlobal('window', { showSaveFilePicker: picker, MediaRecorder: recorder });
  vi.stubGlobal('document', new EventTarget());
  const show = vi.fn();
  new RecordButton(
    {
      button: button as unknown as HTMLButtonElement,
      time: { textContent: '' } as HTMLElement,
      canvas,
      sheet: { show: vi.fn() } as never,
      toast: { show: vi.fn() } as never,
      exit: { show },
    },
    { inputs: inputs as unknown as Inputs, scene: new EventTarget() as unknown as Scene },
  );
  button.dispatchEvent(new Event('click'));
  expect(picker).not.toHaveBeenCalled();
  return { start, show };
}

it('파일을 공유할 수 있으면 저장창 없이 바로 녹화한다', () => {
  const { start, show } = press(true);
  expect(start).toHaveBeenCalledOnce();
  expect(show).not.toHaveBeenCalled();
});

it('저장 함수만 있고 파일을 공유할 수 없으면 브라우저 안내를 띄운다', () => {
  const { start, show } = press(false);
  expect(start).not.toHaveBeenCalled();
  expect(show).toHaveBeenCalledOnce();
});

describe('녹화한 시간 표시', () => {
  it('분:초로 쓰고 초는 두 자리로 채운다', () => {
    expect(formatElapsed(0)).toBe('0:00');
    expect(formatElapsed(9_999)).toBe('0:09');
    expect(formatElapsed(MAX_RECORD_MS)).toBe('1:00');
  });
});

describe('녹화할 수 있는지', () => {
  it('보이는 입력이 있고 카메라가 멈추지 않았으면 녹화할 수 있다', () => {
    expect(canRecord({ kind: 'camera', paused: false })).toBe(true);
    expect(canRecord({ kind: 'file' })).toBe(true);
    expect(canRecord({ kind: 'demo', reason: 'denied' })).toBe(true);
  });

  it('보이는 입력이 없거나 카메라가 멈췄으면 녹화할 수 없다', () => {
    expect(canRecord(null)).toBe(false);
    expect(canRecord({ kind: 'camera', paused: true })).toBe(false);
  });
});
