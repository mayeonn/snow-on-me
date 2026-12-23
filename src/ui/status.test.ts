import { describe as group, expect, it } from 'vitest';
import { ASKING_TEXT } from './messages';
import { describe } from './status';

group('상태 문구', () => {
  it('카메라 권한을 묻기 전에는 영상이 기기 밖으로 나가지 않는다고 알린다', () => {
    expect(describe('asking', { kind: 'loading' })?.text).toBe(ASKING_TEXT);
  });

  it('카메라를 열 수 없으면 모델 상태와 상관없이 그 이유를 보여 준다', () => {
    expect(describe('denied', { kind: 'ready' })?.text).toContain('권한');
    expect(describe('missing', { kind: 'ready' })?.text).toContain('카메라가 없어요');
    expect(describe('busy', { kind: 'ready' })?.text).toContain('다른 앱');
    expect(describe('unsupported', { kind: 'failed', offline: true })).toEqual({
      text: '이 브라우저에서는 카메라를 쓸 수 없어요.',
      retry: false,
    });
  });

  it('카메라가 켜지면 모델 상태를 보여 주고, 실패했을 때만 다시 시도를 둔다', () => {
    expect(describe('ready', { kind: 'loading' })?.retry).toBe(false);
    expect(describe('ready', { kind: 'slow' })?.text).toContain('오래 걸리고');
    expect(describe('ready', { kind: 'failed', offline: true })).toEqual({
      text: '인터넷 연결이 끊겨 있어요.',
      retry: true,
    });
    expect(describe('ready', { kind: 'failed', offline: false })?.text).toContain('불러오지');
  });

  it('모두 준비되면 아무것도 보여 주지 않는다', () => {
    expect(describe('ready', { kind: 'ready' })).toBeNull();
  });
});
