import { afterEach, expect, it, vi } from 'vitest';
import { BrowserExit, browserLink } from './browser-exit';

const PAGE = 'https://example.com/snow?a=1&b=2';

it('카카오톡은 Android와 iPhone 모두 카카오톡의 외부 열기 주소를 쓴다', () => {
  for (const os of ['Linux; Android 15', 'iPhone; CPU iPhone OS 18_0'])
    expect(browserLink(`Mozilla/5.0 (${os}) KAKAOTALK/25`, PAGE)).toBe(
      'kakaotalk://web/openExternal?url=https%3A%2F%2Fexample.com%2Fsnow%3Fa%3D1%26b%3D2',
    );
});

it('그 밖의 Android 앱은 브라우저를 지정하지 않은 intent 주소를 쓴다', () => {
  const link = browserLink('Mozilla/5.0 (Linux; Android 15; wv) Instagram', PAGE);
  expect(link).toMatch(/^intent:\/\/example\.com\/snow\?a=1&b=2#Intent;scheme=https;/);
  expect(link).toMatch(/;end$/);
  expect(link).not.toContain('package=');
});

it('그 밖의 iPhone 앱은 Safari 주소를 쓴다', () => {
  expect(browserLink('Mozilla/5.0 (iPhone) Instagram', PAGE)).toBe(
    'x-safari-https://example.com/snow?a=1&b=2',
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function setup(writeText = () => Promise.resolve()) {
  vi.useFakeTimers();
  class FakeElement extends EventTarget {
    textContent = '';
    hidden = false;
    value = '';
    open = true;
    select = vi.fn();
    close = () => {
      this.open = false;
    };
  }
  for (const name of ['HTMLElement', 'HTMLDialogElement', 'HTMLInputElement', 'HTMLButtonElement'])
    vi.stubGlobal(name, FakeElement);
  const elements = new Map<string, FakeElement>();
  const byId = (id: string) => {
    const element = elements.get(id) ?? new FakeElement();
    elements.set(id, element);
    return element;
  };
  const page = Object.assign(new EventTarget(), { getElementById: byId, hidden: false });
  vi.stubGlobal('document', page);
  vi.stubGlobal('navigator', { userAgent: 'Android', clipboard: { writeText } });
  const place = { origin: 'https://example.com', pathname: '/', href: '' };
  vi.stubGlobal('location', place);
  const on = { leaving: vi.fn(), stay: vi.fn() };
  const show = vi.fn();
  new BrowserExit({ show }, on);
  return { byId, page, place, show, ...on };
}

it('앱 선택창에 가려졌다가 돌아와도 다른 방법을 알리고, 창을 닫으면 지운다', () => {
  const { byId, page, place, leaving } = setup();
  byId('open-browser').dispatchEvent(new Event('click'));
  expect(leaving).toHaveBeenCalledOnce();
  expect(place.href).toMatch(/^intent:/);
  for (const hidden of [true, false]) {
    page.hidden = hidden;
    page.dispatchEvent(new Event('visibilitychange'));
  }
  vi.runAllTimers();
  expect(byId('browser-help').textContent).toContain('다른 브라우저로 열기');

  byId('record-external').dispatchEvent(new Event('close'));
  expect(byId('browser-help').textContent).toBe('');
});

it('링크를 복사하면 창을 닫고 알리고, 복사하지 못하면 주소를 보여 준다', async () => {
  const copied = setup();
  copied.byId('record-copy-link').dispatchEvent(new Event('click'));
  await vi.advanceTimersByTimeAsync(0);
  expect(copied.show).toHaveBeenCalledOnce();
  expect(copied.byId('record-external').open).toBe(false);

  const failed = setup(() => Promise.reject(new Error('막힘')));
  failed.byId('browser-url').hidden = true;
  failed.byId('record-copy-link').dispatchEvent(new Event('click'));
  await vi.advanceTimersByTimeAsync(0);
  expect(failed.byId('record-external').open).toBe(true);
  expect(failed.byId('browser-url').hidden).toBe(false);
});

it('녹화 없이 구경하기를 누르면 카메라를 놓지 않고 알린다', () => {
  const { byId, leaving, stay } = setup();
  byId('continue-camera').dispatchEvent(new Event('click'));
  expect(stay).toHaveBeenCalledOnce();
  expect(leaving).not.toHaveBeenCalled();
});
