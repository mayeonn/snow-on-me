import { describe, expect, it } from 'vitest';
import { afterCameraFailure, pressesControl } from './inputs';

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

describe('카메라 버튼을 누르는 조작', () => {
  const inside = { name: 'inside' };
  const outside = { name: 'outside' };
  const button = { contains: (node: object): boolean => node === inside };

  it('버튼 안을 누르면 버튼을 누른 것이다', () => {
    expect(pressesControl(inside, null, [button])).toBe(true);
    expect(pressesControl(outside, null, [button])).toBe(false);
  });

  it('초점이 버튼에 있을 때 Enter와 스페이스만 버튼을 누른 것이다', () => {
    expect(pressesControl(inside, 'Enter', [button])).toBe(true);
    expect(pressesControl(inside, ' ', [button])).toBe(true);
    expect(pressesControl(inside, 'Tab', [button])).toBe(false);
    expect(pressesControl(inside, 'ArrowDown', [button])).toBe(false);
  });

  it('누른 곳을 모르면 버튼을 누른 것이 아니다', () => {
    expect(pressesControl(null, null, [button])).toBe(false);
  });
});
