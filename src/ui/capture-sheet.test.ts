import { afterEach, expect, it, vi } from 'vitest';
import { CaptureSheet } from './capture-sheet';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('Android에서 고른 파일에 녹화를 쓰고, 공유 실패를 blob 다운로드로 바꾸지 않는다', async () => {
  const created: string[] = [];
  vi.stubGlobal('document', {
    createElement: (tag: string) => {
      created.push(tag);
      return {};
    },
  });
  vi.stubGlobal('navigator', {});
  const dialog = Object.assign(new EventTarget(), { showModal: vi.fn(), close: vi.fn() });
  const save = Object.assign(new EventTarget(), { ariaDisabled: null });
  const writable = { write: vi.fn(), close: vi.fn(), abort: vi.fn() };
  const handle = {
    name: 'snow-test.mp4',
    createWritable: vi.fn().mockResolvedValue(writable),
  } as unknown as FileSystemFileHandle;
  const status = { hidden: true, textContent: '' };
  const sheet = new CaptureSheet({
    dialog: dialog as unknown as HTMLDialogElement,
    preview: { replaceChildren: vi.fn(), querySelectorAll: () => [] } as unknown as HTMLElement,
    status: status as unknown as HTMLElement,
    save: save as unknown as HTMLButtonElement,
    download: new EventTarget() as HTMLButtonElement,
    close: new EventTarget() as HTMLButtonElement,
  });
  const file = new File(['clip'], 'snow-test.mp4', { type: 'video/mp4' });

  sheet.show(file, handle);
  await vi.waitFor(() => {
    expect(status.textContent).toBe('파일에 저장했어요.');
  });
  expect(writable.write).toHaveBeenCalledWith(file);
  expect(writable.close).toHaveBeenCalledOnce();
  expect(save.ariaDisabled).toBeNull();

  save.dispatchEvent(new Event('click'));
  await vi.waitFor(() => {
    expect(status.textContent).toContain('공유는 이 브라우저에서');
  });
  expect(created).toEqual(['video']);
});

it('파일 쓰기에 실패해도 녹화 미리보기를 남기고 Save로 다시 시도한다', async () => {
  vi.stubGlobal('document', { createElement: () => ({}) });
  const dialog = Object.assign(new EventTarget(), { showModal: vi.fn(), close: vi.fn() });
  const save = Object.assign(new EventTarget(), { ariaDisabled: null });
  const first = {
    write: vi.fn().mockRejectedValue(new Error('쓰기 실패')),
    close: vi.fn(),
    abort: vi.fn().mockResolvedValue(undefined),
  };
  const second = { write: vi.fn(), close: vi.fn(), abort: vi.fn() };
  const handle = {
    name: 'snow-test.mp4',
    createWritable: vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(second),
  } as unknown as FileSystemFileHandle;
  const status = { hidden: true, textContent: '' };
  const preview = { replaceChildren: vi.fn(), querySelectorAll: () => [] };
  const sheet = new CaptureSheet({
    dialog: dialog as unknown as HTMLDialogElement,
    preview: preview as unknown as HTMLElement,
    status: status as unknown as HTMLElement,
    save: save as unknown as HTMLButtonElement,
    download: new EventTarget() as HTMLButtonElement,
    close: new EventTarget() as HTMLButtonElement,
  });

  sheet.show(new File(['clip'], 'snow-test.mp4', { type: 'video/mp4' }), handle);
  await vi.waitFor(() => {
    expect(status.textContent).toContain('다시 시도');
  });
  expect(first.abort).toHaveBeenCalledOnce();
  expect(preview.replaceChildren).toHaveBeenCalledOnce();

  save.dispatchEvent(new Event('click'));
  await vi.waitFor(() => {
    expect(status.textContent).toBe('파일에 저장했어요.');
  });
  expect(second.close).toHaveBeenCalledOnce();
  expect(dialog.close).not.toHaveBeenCalled();
});
