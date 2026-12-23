import { describe, expect, it } from 'vitest';
import { initialOrientation } from './camera-tools';

describe('카메라 화면의 처음 방향', () => {
  it('첫 카메라가 준 영상 모양을 따른다', () => {
    expect(initialOrientation(720, 1280)).toBe('portrait');
    expect(initialOrientation(1280, 720)).toBe('landscape');
    expect(initialOrientation(640, 640)).toBe('landscape');
  });
});
