import { describe, expect, it } from 'vitest';
import { baseType, captureName, videoTypes } from './recording';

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
