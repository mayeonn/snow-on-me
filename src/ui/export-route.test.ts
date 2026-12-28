import { afterEach, expect, it, vi } from 'vitest';
import { canTakeOut, exportRoute, webmWarning } from './export-route';

afterEach(() => vi.unstubAllGlobals());

const ANDROID = 'Mozilla/5.0 (Linux; Android 15) Chrome/140';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
const canvas = { captureStream: vi.fn() } as unknown as HTMLCanvasElement;

function browser(
  userAgent: string,
  canShare?: (data: ShareData) => boolean,
  { touch = 0, formats = ['video/mp4', 'video/webm'] } = {},
) {
  const recorder = { isTypeSupported: (type: string) => formats.includes(type) };
  vi.stubGlobal('MediaRecorder', recorder);
  vi.stubGlobal('window', { MediaRecorder: recorder, showSaveFilePicker: vi.fn() });
  vi.stubGlobal('navigator', {
    userAgent,
    maxTouchPoints: touch,
    ...(canShare && { share: vi.fn(), canShare }),
  });
}
const files = (data: ShareData) => data.files !== undefined;

it.each([ANDROID, IPHONE, `${ANDROID} KAKAOTALK`, `${ANDROID} Instagram`, `${IPHONE} KAKAOTALK`])(
  '앱 이름과 관계없이 파일 공유가 되는지로만 정한다: %s',
  (userAgent) => {
    browser(userAgent, files);
    expect(exportRoute(canvas)).toBe('ok');
    browser(userAgent);
    expect(exportRoute(canvas)).toBe('leave');
  },
);

it('링크 공유만 되거나 검사에서 예외가 나면 다른 브라우저로 안내한다', () => {
  browser(ANDROID, (data) => data.url !== undefined);
  expect(exportRoute(canvas)).toBe('leave');
  browser(ANDROID, () => {
    throw new TypeError('invalid');
  });
  expect(exportRoute(canvas)).toBe('leave');
});

it('PC는 파일 공유가 없어도 내려받을 수 있어 녹화한다', () => {
  browser(MAC);
  expect(exportRoute(canvas)).toBe('ok');
});

it('Mac으로 알리는 iPad는 태블릿으로 본다', () => {
  browser(MAC, undefined, { touch: 5 });
  expect(exportRoute(canvas)).toBe('leave');
});

it('공유할 수 있는 형식만 고른다', () => {
  browser(ANDROID, (data) => data.files?.[0]?.type === 'video/webm');
  expect(canTakeOut('video/mp4;codecs=avc1')).toBe(false);
  expect(canTakeOut('video/webm;codecs=vp9')).toBe(true);
  expect(exportRoute(canvas)).toBe('ok');
});

it('녹화할 수 있는 형식이나 캔버스 스트림이 없으면 녹화 불가다', () => {
  browser(ANDROID, files, { formats: [] });
  expect(exportRoute(canvas)).toBe('unsupported');
  browser(ANDROID, files);
  expect(exportRoute({} as HTMLCanvasElement)).toBe('unsupported');
});

it('WebM 안내는 폰과 태블릿에서만 띄운다', () => {
  browser(ANDROID, files);
  expect(webmWarning('video/webm;codecs=vp9')).toContain('재생되지 않아요');
  expect(webmWarning('video/mp4')).toBeNull();
  browser(MAC);
  expect(webmWarning('video/webm;codecs=vp9')).toBeNull();
});
