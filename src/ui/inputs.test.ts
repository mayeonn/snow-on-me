import { describe, expect, it } from 'vitest';
import { afterCameraFailure } from './inputs';

describe('카메라를 열지 못했을 때', () => {
  it('보던 것이 없으면 예시 실루엣을 보여 준다', () => {
    expect(afterCameraFailure(null)).toBe('show-demo');
  });

  it('예시 실루엣을 보던 중이면 그대로 두고 이유만 바꾼다', () => {
    expect(afterCameraFailure({ kind: 'demo', reason: 'denied' })).toBe('update-demo');
  });

  it('영상·사진을 보던 중이면 그대로 두고 이유를 상태 줄에 남긴다', () => {
    expect(afterCameraFailure({ kind: 'file' })).toBe('note');
  });
});
