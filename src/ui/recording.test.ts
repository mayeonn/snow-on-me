import { afterEach, describe, expect, it, vi } from 'vitest';
import { baseType, bitrate, captureName, Recording, recordingSize, videoTypes } from './recording';

afterEach(() => vi.unstubAllGlobals());

describe('녹화 형식', () => {
  it('MP4를 먼저, WebM을 나중에 둔다', () => {
    expect(videoTypes(() => true)).toEqual([
      'video/mp4;codecs=avc1',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm',
    ]);
  });

  it('녹화할 수 있는 형식만 남긴다', () => {
    expect(videoTypes((type) => type.startsWith('video/webm'))).toEqual([
      'video/webm;codecs=vp9',
      'video/webm',
    ]);
    expect(videoTypes(() => false)).toEqual([]);
  });

  it('MP4만 내보낼 수 있다면 WebM으로 바꾸어 녹화하지 않는다', () => {
    vi.stubGlobal('navigator', { userAgent: 'Android' });
    const attempted: string[] = [];
    class FailingRecorder {
      readonly state = 'inactive';

      static isTypeSupported(): boolean {
        return true;
      }

      constructor(_stream: MediaStream, options: MediaRecorderOptions) {
        attempted.push(options.mimeType ?? '');
        throw new DOMException('녹화 불가', 'NotSupportedError');
      }
    }
    vi.stubGlobal('MediaRecorder', FailingRecorder);
    vi.stubGlobal('window', { MediaRecorder: FailingRecorder });
    const canvas = {
      width: 1080,
      height: 1920,
      captureStream: () => ({ getTracks: () => [{ stop: vi.fn() }] }),
    } as unknown as HTMLCanvasElement;

    expect(Recording.start(canvas, (type) => type === 'video/mp4')).toBeNull();
    expect(attempted).toEqual(['video/mp4;codecs=avc1', 'video/mp4']);
  });

  it('내보낼 수 있는 첫 녹화 형식을 고른다', () => {
    const recorder = { isTypeSupported: () => true };
    vi.stubGlobal('MediaRecorder', recorder);
    vi.stubGlobal('window', { MediaRecorder: recorder });
    expect(Recording.preferredType((type) => type !== 'video/mp4')).toBe('video/webm;codecs=vp9');
  });
});

describe('녹화 크기', () => {
  const phone = { width: 1053, height: 1872 };

  it('폰 카메라의 1080p 세로 영상은 그대로 찍는다', () => {
    expect(recordingSize({ width: 1080, height: 1920 }, phone)).toEqual({
      width: 1080,
      height: 1920,
    });
  });

  it('입력이 화면보다 작으면 화면 크기로 찍는다', () => {
    expect(recordingSize({ width: 405, height: 720 }, phone)).toEqual({
      width: 1054,
      height: 1872,
    });
  });

  it('긴 변이 1920px을 넘으면 비율대로 줄인다', () => {
    expect(recordingSize({ width: 4032, height: 3024 }, phone)).toEqual({
      width: 1920,
      height: 1440,
    });
  });

  it('입력과 화면이 모두 작으면 키우지 않고, 크기만 가까운 짝수로 맞춘다', () => {
    expect(recordingSize({ width: 405, height: 720 }, { width: 351, height: 624 })).toEqual({
      width: 406,
      height: 720,
    });
  });

  it('화질은 화소 수에 비례한다', () => {
    expect(bitrate({ width: 1080, height: 1920 })).toBe(4 * bitrate({ width: 540, height: 960 }));
  });
});

describe('저장할 파일 이름', () => {
  const at = new Date(2026, 11, 3, 9, 5, 7);

  it('찍은 시각과 형식에 맞는 확장자를 붙인다', () => {
    expect(captureName('video/mp4;codecs=avc1', at)).toBe('snow-on-me-20261203-090507.mp4');
    expect(captureName('video/webm;codecs=vp9', at)).toBe('snow-on-me-20261203-090507.webm');
  });
});

describe('형식 이름', () => {
  it('매개변수를 뺀다', () => {
    expect(baseType('video/mp4;codecs=avc1')).toBe('video/mp4');
    expect(baseType('video/webm')).toBe('video/webm');
  });
});
