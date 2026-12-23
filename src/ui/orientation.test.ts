import { describe, expect, it } from 'vitest';
import { screenOrientation } from './orientation';

describe('화면 방향', () => {
  it('기기 화면이 세로로 놓였는지를 본다', () => {
    expect(screenOrientation('portrait-primary')).toBe('portrait');
    expect(screenOrientation('portrait-secondary')).toBe('portrait');
    expect(screenOrientation('landscape-primary')).toBe('landscape');
    expect(screenOrientation('landscape-secondary')).toBe('landscape');
  });
});
