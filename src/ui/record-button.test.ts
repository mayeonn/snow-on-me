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

it('Android 저장 선택창이 즉시 취소되면 녹화를 시작하지 않고 외부 브라우저를 안내한다', async () => {
  const button = Object.assign(new EventTarget(), {
    classList: { toggle: vi.fn() },
    ariaLabel: '',
    ariaDisabled: null,
  });
  const inputs = Object.assign(new EventTarget(), { shown: { kind: 'file' } });
  const scene = new EventTarget();
  const externalHelp = { showModal: vi.fn() };
  const start = vi.spyOn(Recording, 'start').mockReturnValue(null);
  vi.spyOn(Recording, 'preferredType').mockReturnValue('video/mp4');
  vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Linux; Android 15) KAKAOTALK' });
  vi.stubGlobal('window', {
    showSaveFilePicker: vi.fn().mockRejectedValue(new DOMException('취소됨', 'AbortError')),
  });
  vi.stubGlobal('document', new EventTarget());

  new RecordButton(
    {
      button: button as unknown as HTMLButtonElement,
      time: { textContent: '' } as HTMLElement,
      canvas: {} as HTMLCanvasElement,
      sheet: { show: vi.fn() } as never,
      toast: { show: vi.fn() } as never,
      externalHelp: externalHelp as unknown as HTMLDialogElement,
    },
    { inputs: inputs as unknown as Inputs, scene: scene as unknown as Scene },
  );
  button.dispatchEvent(new Event('click'));
  await Promise.resolve();

  expect(start).not.toHaveBeenCalled();
  expect(externalHelp.showModal).toHaveBeenCalledOnce();
});

it('일반 Android 브라우저에서 저장 선택을 취소하면 외부 브라우저 안내를 띄우지 않는다', async () => {
  const button = Object.assign(new EventTarget(), {
    classList: { toggle: vi.fn() },
    ariaLabel: '',
    ariaDisabled: null,
  });
  const inputs = Object.assign(new EventTarget(), { shown: { kind: 'file' } });
  const externalHelp = { showModal: vi.fn() };
  const toast = { show: vi.fn() };
  const start = vi.spyOn(Recording, 'start').mockReturnValue(null);
  vi.spyOn(Recording, 'preferredType').mockReturnValue('video/mp4');
  vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Linux; Android 15) Chrome/132.0' });
  vi.stubGlobal('window', {
    showSaveFilePicker: vi.fn().mockRejectedValue(new DOMException('취소됨', 'AbortError')),
  });
  vi.stubGlobal('document', new EventTarget());

  new RecordButton(
    {
      button: button as unknown as HTMLButtonElement,
      time: { textContent: '' } as HTMLElement,
      canvas: {} as HTMLCanvasElement,
      sheet: { show: vi.fn() } as never,
      toast: toast as never,
      externalHelp: externalHelp as unknown as HTMLDialogElement,
    },
    { inputs: inputs as unknown as Inputs, scene: new EventTarget() as unknown as Scene },
  );
  button.dispatchEvent(new Event('click'));
  await Promise.resolve();

  expect(start).not.toHaveBeenCalled();
  expect(externalHelp.showModal).not.toHaveBeenCalled();
  expect(toast.show).toHaveBeenCalledWith(expect.stringContaining('저장 위치'), expect.any(Number));
});

it('Android에서는 파일을 고른 뒤에만 그 파일 형식으로 녹화를 시작한다', async () => {
  vi.useFakeTimers();
  let chooseFile!: (handle: FileSystemFileHandle) => void;
  const picker = vi.fn().mockReturnValue(
    new Promise<FileSystemFileHandle>((resolve) => {
      chooseFile = resolve;
    }),
  );
  const button = Object.assign(new EventTarget(), {
    classList: { toggle: vi.fn() },
    ariaLabel: '',
    ariaDisabled: null,
  });
  const inputs = Object.assign(new EventTarget(), {
    shown: { kind: 'camera', paused: false },
  });
  const canvas = {} as HTMLCanvasElement;
  const recording = { finished: new Promise(() => undefined) } as unknown as Recording;
  const start = vi.spyOn(Recording, 'start').mockReturnValue(recording);
  vi.spyOn(Recording, 'preferredType').mockReturnValue('video/mp4;codecs=avc1');
  vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Linux; Android 15)' });
  vi.stubGlobal('window', { showSaveFilePicker: picker });
  vi.stubGlobal('document', new EventTarget());

  new RecordButton(
    {
      button: button as unknown as HTMLButtonElement,
      time: { textContent: '' } as HTMLElement,
      canvas,
      sheet: { show: vi.fn() } as never,
      toast: { show: vi.fn() } as never,
      externalHelp: { showModal: vi.fn() } as unknown as HTMLDialogElement,
    },
    { inputs: inputs as unknown as Inputs, scene: new EventTarget() as unknown as Scene },
  );
  button.dispatchEvent(new Event('click'));
  expect(start).not.toHaveBeenCalled();
  expect(picker).toHaveBeenCalledWith(
    expect.objectContaining({
      types: [{ description: '동영상', accept: { 'video/mp4': ['.mp4'] } }],
    }),
  );

  inputs.shown = { kind: 'camera', paused: true };
  inputs.dispatchEvent(new Event('shown'));
  chooseFile({ name: 'snow-test.mp4' } as FileSystemFileHandle);
  await Promise.resolve();
  expect(start).not.toHaveBeenCalled();
  inputs.shown = { kind: 'camera', paused: false };
  inputs.dispatchEvent(new Event('shown'));
  await Promise.resolve();
  expect(start).toHaveBeenCalledWith(canvas, 'video/mp4');
});

it('선택한 MP4 형식으로 녹화기를 시작하지 못하면 다음에는 WebM 파일을 고른다', async () => {
  const button = Object.assign(new EventTarget(), {
    classList: { toggle: vi.fn() },
    ariaLabel: '',
    ariaDisabled: null,
  });
  const inputs = Object.assign(new EventTarget(), { shown: { kind: 'file' } });
  const picker = vi.fn().mockResolvedValue({ name: 'snow-test.mp4' });
  const toast = { show: vi.fn() };
  const start = vi.spyOn(Recording, 'start').mockReturnValue(null);
  vi.spyOn(Recording, 'preferredType').mockImplementation((excluded) => {
    if (excluded?.has('video/mp4') && excluded.has('video/webm')) return null;
    return excluded?.has('video/mp4') ? 'video/webm' : 'video/mp4';
  });
  vi.stubGlobal('navigator', { userAgent: 'Android' });
  vi.stubGlobal('window', { showSaveFilePicker: picker });
  vi.stubGlobal('document', new EventTarget());

  new RecordButton(
    {
      button: button as unknown as HTMLButtonElement,
      time: { textContent: '' } as HTMLElement,
      canvas: {} as HTMLCanvasElement,
      sheet: { show: vi.fn() } as never,
      toast: toast as never,
      externalHelp: { showModal: vi.fn() } as unknown as HTMLDialogElement,
    },
    { inputs: inputs as unknown as Inputs, scene: new EventTarget() as unknown as Scene },
  );

  button.dispatchEvent(new Event('click'));
  await vi.waitFor(() => {
    expect(start).toHaveBeenCalledTimes(1);
  });
  expect(toast.show).toHaveBeenCalledWith(expect.stringContaining('다른 형식'), expect.any(Number));

  button.dispatchEvent(new Event('click'));
  await vi.waitFor(() => {
    expect(picker).toHaveBeenCalledTimes(2);
  });
  expect(picker.mock.calls[1]?.[0]).toEqual(
    expect.objectContaining({
      types: [{ description: '동영상', accept: { 'video/webm': ['.webm'] } }],
    }),
  );

  await vi.waitFor(() => {
    expect(start).toHaveBeenCalledTimes(2);
  });
  button.dispatchEvent(new Event('click'));
  await vi.waitFor(() => {
    expect(picker).toHaveBeenCalledTimes(3);
  });
  expect(picker.mock.calls[2]?.[0]).toEqual(
    expect.objectContaining({
      types: [{ description: '동영상', accept: { 'video/mp4': ['.mp4'] } }],
    }),
  );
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
