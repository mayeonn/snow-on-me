import { afterEach, expect, it, vi } from 'vitest';
import { CaptureSheet } from './capture-sheet';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('저장 선택 취소와 쓰기 실패 후에도 같은 영상을 공유하고 다시 저장한다', async () => {
  const click = vi.fn();
  vi.stubGlobal('document', { createElement: () => Object.assign(new EventTarget(), { click }) });
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { userAgent: 'Android', canShare: () => true, share });
  const write = vi.fn().mockRejectedValueOnce(new Error('full')).mockResolvedValue(undefined);
  const abort = vi.fn().mockResolvedValue(undefined);
  const handle = {
    name: 'clip.mp4',
    getFile: () => ({ size: 4 }),
    createWritable: () => ({ write, abort, close: vi.fn() }),
  };
  const picker = vi
    .fn()
    .mockRejectedValueOnce(new DOMException('cancel', 'AbortError'))
    .mockResolvedValue(handle);
  vi.stubGlobal('window', { showSaveFilePicker: picker });
  const saveButton = new EventTarget(),
    shareButton = new EventTarget(),
    status = { textContent: '' };
  const sheet = new CaptureSheet({
    dialog: Object.assign(new EventTarget(), { showModal: vi.fn() }),
    preview: { replaceChildren: vi.fn() },
    shareButton,
    saveButton,
    status,
    close: new EventTarget(),
  } as never);
  const file = new File(['clip'], 'clip.mp4', { type: 'video/mp4' });
  sheet.show(file);
  expect(picker).not.toHaveBeenCalled();
  saveButton.dispatchEvent(new Event('click'));
  await vi.waitFor(() => {
    expect(status.textContent).toContain('저장창');
  });
  // 다음 한 번은 내려받기로 받고, 그다음은 다시 저장창을 연다.
  saveButton.dispatchEvent(new Event('click'));
  expect(click).toHaveBeenCalledOnce();
  saveButton.dispatchEvent(new Event('click'));
  await vi.waitFor(() => {
    expect(abort).toHaveBeenCalledOnce();
  });
  shareButton.dispatchEvent(new Event('click'));
  expect(share).toHaveBeenCalledWith({ files: [file] });
  await vi.waitFor(() => {
    expect(status.textContent).toContain('전송');
  });
  saveButton.dispatchEvent(new Event('click'));
  await vi.waitFor(() => {
    expect(status.textContent).toContain('clip.mp4');
  });
  expect(write).toHaveBeenLastCalledWith(file);
});
it('저장한 파일이 비어 있으면 완료로 표시하지 않고 재시도를 허용한다', async () => {
  vi.stubGlobal('document', { createElement: () => new EventTarget() });
  vi.stubGlobal('navigator', { userAgent: 'Android' });
  const choose = vi.fn().mockResolvedValue({
    getFile: () => ({ size: 0 }),
    createWritable: () => ({ write: vi.fn(), close: vi.fn() }),
  });
  vi.stubGlobal('window', { showSaveFilePicker: choose });
  const saveButton = new EventTarget(),
    status = { textContent: '' };
  const sheet = new CaptureSheet({
    dialog: Object.assign(new EventTarget(), { showModal: vi.fn() }),
    preview: { replaceChildren: vi.fn() },
    shareButton: new EventTarget(),
    saveButton,
    status,
    close: new EventTarget(),
  } as never);
  sheet.show(new File(['clip'], 'clip.mp4', { type: 'video/mp4' }));
  saveButton.dispatchEvent(new Event('click'));
  await vi.waitFor(() => {
    expect(status.textContent).toContain('크기');
  });
  saveButton.dispatchEvent(new Event('click'));
  expect(choose).toHaveBeenCalledTimes(2);
});
it('공유를 취소했을 때 같은 영상으로 다시 시도하고 저장창을 열지 않는다', async () => {
  vi.stubGlobal('document', { createElement: () => new EventTarget() });
  const write = vi.fn();
  vi.stubGlobal('window', { showSaveFilePicker: write });
  const share = vi
    .fn()
    .mockRejectedValueOnce(new DOMException('dismissed', 'AbortError'))
    .mockRejectedValueOnce(new DOMException('blocked', 'NotAllowedError'));
  vi.stubGlobal('navigator', { userAgent: 'Android', canShare: () => true, share });
  const shareButton = new EventTarget(),
    status = { textContent: '' };
  const sheet = new CaptureSheet({
    dialog: Object.assign(new EventTarget(), { showModal: vi.fn() }),
    preview: { replaceChildren: vi.fn() },
    shareButton,
    saveButton: new EventTarget(),
    close: new EventTarget(),
    status,
  } as never);
  const file = new File(['clip'], 'test.mp4', { type: 'video/mp4' });
  sheet.show(file);
  shareButton.dispatchEvent(new Event('click'));
  shareButton.dispatchEvent(new Event('click'));
  expect(share).toHaveBeenCalledTimes(1);
  await vi.waitFor(() => {
    expect(status.textContent).toContain('그대로');
  });
  shareButton.dispatchEvent(new Event('click'));
  await vi.waitFor(() => {
    expect(status.textContent).toContain('저장');
  });
  expect(share).toHaveBeenLastCalledWith({ files: [file] });
  expect(write).not.toHaveBeenCalled();
});

function openSheet(canShare: (data: ShareData) => boolean, share = vi.fn()) {
  const link = { href: '', download: '', click: vi.fn() };
  vi.stubGlobal('document', {
    createElement: (tag: string) => (tag === 'a' ? link : new EventTarget()),
  });
  vi.stubGlobal('window', {});
  vi.stubGlobal('navigator', { userAgent: 'Android', canShare, share });
  const shareButton = Object.assign(new EventTarget(), { hidden: false });
  const saveButton = Object.assign(new EventTarget(), { hidden: false });
  const status = { textContent: '' };
  const sheet = new CaptureSheet({
    dialog: Object.assign(new EventTarget(), { showModal: vi.fn() }),
    preview: { replaceChildren: vi.fn() },
    shareButton,
    saveButton,
    status,
    close: new EventTarget(),
  } as never);
  sheet.show(new File(['real clip'], 'clip.mp4', { type: 'video/mp4' }));
  return { shareButton, saveButton, status, link };
}
it('촬영 전 작은 파일만 통과하고 실제 영상은 공유할 수 없으면 내려받기를 내놓는다', () => {
  const { shareButton, saveButton, status, link } = openSheet(
    (data) => (data.files?.[0]?.size ?? Infinity) <= 5,
  );
  expect(shareButton.hidden).toBe(true);
  expect(saveButton.hidden).toBe(false);
  expect(status.textContent).toContain('사라져요');
  saveButton.dispatchEvent(new Event('click'));
  expect(link.click).toHaveBeenCalledOnce();
  expect(status.textContent).toContain('요청');
});
it('공유할 때 거부되면 저장창이 없어도 내려받기를 내놓고, 취소는 실패로 보지 않는다', async () => {
  const share = vi
    .fn()
    .mockRejectedValueOnce(new DOMException('', 'AbortError'))
    .mockRejectedValueOnce(new DOMException('too large', 'NotAllowedError'));
  const { shareButton, saveButton, status } = openSheet(() => true, share);
  expect(saveButton.hidden).toBe(true);
  shareButton.dispatchEvent(new Event('click'));
  await vi.waitFor(() => {
    expect(status.textContent).toContain('그대로');
  });
  expect(saveButton.hidden).toBe(true);
  shareButton.dispatchEvent(new Event('click'));
  await vi.waitFor(() => {
    expect(status.textContent).toContain('사라져요');
  });
  expect(shareButton.hidden).toBe(false);
  expect(saveButton.hidden).toBe(false);
});
it('앞 영상의 저장이 늦게 끝나도 새 영상의 창을 저장된 것으로 바꾸지 않는다', async () => {
  vi.stubGlobal('document', { createElement: () => new EventTarget() });
  vi.stubGlobal('navigator', { userAgent: 'Android' });
  let finish: () => void = () => undefined;
  const close = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
  const getFile = vi.fn(() => ({ size: 5 }));
  vi.stubGlobal('window', {
    showSaveFilePicker: () =>
      Promise.resolve({
        name: 'first.mp4',
        getFile,
        createWritable: () => ({ write: vi.fn(), close }),
      }),
  });
  const dialog = Object.assign(new EventTarget(), { showModal: vi.fn() });
  const saveButton = Object.assign(new EventTarget(), { hidden: false, ariaDisabled: null });
  const status = { textContent: '' };
  const sheet = new CaptureSheet({
    dialog,
    preview: { replaceChildren: vi.fn(), querySelectorAll: () => [] },
    shareButton: new EventTarget(),
    saveButton,
    status,
    close: new EventTarget(),
  } as never);
  sheet.show(new File(['first'], 'first.mp4', { type: 'video/mp4' }));
  saveButton.dispatchEvent(new Event('click'));
  await vi.waitFor(() => {
    expect(close).toHaveBeenCalledOnce();
  });
  dialog.dispatchEvent(new Event('close'));
  sheet.show(new File(['second'], 'second.mp4', { type: 'video/mp4' }));
  const before = status.textContent;
  finish();
  await vi.waitFor(() => {
    expect(getFile).toHaveBeenCalledOnce();
  });
  await new Promise((resolve) => setTimeout(resolve));
  expect(status.textContent).toBe(before);
  expect(saveButton.hidden).toBe(false);
  expect(saveButton.ariaDisabled).toBeNull();
});

it.each([
  ['PC', 'Macintosh'],
  ['저장 위치를 고를 수 있는 Android', 'Android'],
])('%s 에서도 저장하지 않고 닫으면 영상이 사라진다고 알린다', (_, userAgent) => {
  vi.stubGlobal('document', { createElement: () => new EventTarget() });
  vi.stubGlobal('window', { showSaveFilePicker: vi.fn() });
  vi.stubGlobal('navigator', { userAgent, canShare: () => true, share: vi.fn() });
  const status = { textContent: '' };
  const saveButton = Object.assign(new EventTarget(), { hidden: true });
  new CaptureSheet({
    dialog: Object.assign(new EventTarget(), { showModal: vi.fn() }),
    preview: { replaceChildren: vi.fn() },
    shareButton: new EventTarget(),
    saveButton,
    status,
    close: new EventTarget(),
  } as never).show(new File(['clip'], 'clip.mp4', { type: 'video/mp4' }));
  expect(saveButton.hidden).toBe(false);
  expect(status.textContent).toContain('닫으면 이 영상은 사라져요');
});

it('공유가 끝나지 않아도 저장하고 닫을 수 있고, 저장하는 동안에는 닫지 않는다', async () => {
  vi.stubGlobal('document', { createElement: () => new EventTarget() });
  let pick: (error: Error) => void = () => undefined;
  const showSaveFilePicker = () => new Promise((_, reject) => (pick = reject));
  vi.stubGlobal('window', { showSaveFilePicker });
  const share = () => new Promise(() => undefined);
  vi.stubGlobal('navigator', { userAgent: 'Android', canShare: () => true, share });
  const dialog = Object.assign(new EventTarget(), { showModal: vi.fn(), close: vi.fn() });
  const shareButton = new EventTarget();
  const saveButton = new EventTarget();
  const close = Object.assign(new EventTarget(), { ariaDisabled: null });
  new CaptureSheet({
    dialog,
    preview: { replaceChildren: vi.fn() },
    shareButton,
    saveButton,
    status: { textContent: '' },
    close,
  } as never).show(new File(['clip'], 'clip.mp4', { type: 'video/mp4' }));
  shareButton.dispatchEvent(new Event('click'));
  saveButton.dispatchEvent(new Event('click'));
  expect(close.ariaDisabled).toBe('true');
  close.dispatchEvent(new Event('click'));
  expect(dialog.close).not.toHaveBeenCalled();
  pick(new DOMException('', 'AbortError'));
  await vi.waitFor(() => {
    expect(close.ariaDisabled).toBeNull();
  });
  close.dispatchEvent(new Event('click'));
  expect(dialog.close).toHaveBeenCalledOnce();
});

it('저장한 뒤 다시 저장하다 취소해도 영상이 사라진다고 알리지 않는다', async () => {
  vi.stubGlobal('document', { createElement: () => new EventTarget() });
  const handle = {
    name: 'clip.mp4',
    getFile: () => ({ size: 4 }),
    createWritable: () => ({ write: vi.fn(), close: vi.fn() }),
  };
  const showSaveFilePicker = vi
    .fn()
    .mockResolvedValueOnce(handle)
    .mockRejectedValueOnce(new DOMException('', 'AbortError'));
  vi.stubGlobal('window', { showSaveFilePicker });
  vi.stubGlobal('navigator', { userAgent: 'Android' });
  const status = { textContent: '' };
  const saveButton = new EventTarget();
  new CaptureSheet({
    dialog: Object.assign(new EventTarget(), { showModal: vi.fn() }),
    preview: { replaceChildren: vi.fn() },
    shareButton: new EventTarget(),
    saveButton,
    status,
    close: new EventTarget(),
  } as never).show(new File(['clip'], 'clip.mp4', { type: 'video/mp4' }));
  saveButton.dispatchEvent(new Event('click'));
  await vi.waitFor(() => {
    expect(status.textContent).toContain('저장했어요');
  });
  await new Promise((resolve) => setTimeout(resolve));
  saveButton.dispatchEvent(new Event('click'));
  await vi.waitFor(() => {
    expect(status.textContent).toContain('앞서 저장한 파일');
  });
  expect(status.textContent).not.toContain('사라져요');
});
