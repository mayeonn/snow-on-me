import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Toast, type ToastElement } from './toast';

/** 문구와 보임 여부만 기록하는 안내 요소 */
function fakeElement(): ToastElement {
  const classes = new Set<string>();
  return {
    textContent: '',
    classList: {
      add: (...names: string[]) => {
        for (const name of names) classes.add(name);
      },
      remove: (...names: string[]) => {
        for (const name of names) classes.delete(name);
      },
      contains: (name: string) => classes.has(name),
    },
  };
}

describe('안내 토스트', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('이어서 띄울 안내는 지금 안내가 시간을 다 채워 닫힌 뒤에 뜬다', () => {
    const element = fakeElement();
    const toast = new Toast(element);
    toast.show('첫째', 1000);
    toast.queue('둘째', 1000);
    expect(element.textContent).toBe('첫째');
    vi.advanceTimersByTime(1000);
    expect(element.textContent).toBe('둘째');
    expect(toast.showing).toBe(true);
    vi.advanceTimersByTime(1000);
    expect(toast.showing).toBe(false);
  });

  it('띄울 조건은 이어서 띄울 차례가 왔을 때 본다', () => {
    const element = fakeElement();
    const toast = new Toast(element);
    let allowed = true;
    toast.show('첫째', 1000);
    toast.queue('둘째', 1000, () => allowed);
    allowed = false;
    vi.advanceTimersByTime(1000);
    expect(toast.showing).toBe(false);
    expect(element.textContent).toBe('첫째');

    toast.queue('셋째', 1000, () => allowed);
    expect(toast.showing).toBe(false);
  });

  it('떠 있는 안내가 없으면 바로 띄운다', () => {
    const element = fakeElement();
    const toast = new Toast(element);
    toast.queue('바로', 1000);
    expect(element.textContent).toBe('바로');
    expect(toast.showing).toBe(true);
  });

  it('지금 안내가 일찍 닫히면 이어서 띄울 안내는 버린다', () => {
    const element = fakeElement();
    const toast = new Toast(element);
    const close = toast.show('첫째', 1000);
    toast.queue('둘째', 1000);
    close();
    vi.advanceTimersByTime(5000);
    expect(toast.showing).toBe(false);
    expect(element.textContent).toBe('첫째');
  });

  it('지금 안내가 다른 안내에 밀리면 이어서 띄울 안내는 버린다', () => {
    const element = fakeElement();
    const toast = new Toast(element);
    toast.show('첫째', 1000);
    toast.queue('둘째', 1000);
    toast.show('다른 안내', 1000);
    vi.advanceTimersByTime(1000);
    expect(toast.showing).toBe(false);
    expect(element.textContent).toBe('다른 안내');
  });
});
