import { describe as group, expect, it } from 'vitest';
import { ASKING_TEXT } from './messages';
import { describe } from './status';

group('상태 문구', () => {
  it('카메라 권한을 묻기 전에는 영상이 기기 밖으로 나가지 않는다고 알린다', () => {
    expect(describe({ kind: 'asking' }, { kind: 'loading' })?.text).toBe(ASKING_TEXT);
  });

  it('카메라를 못 쓰면 이유와 함께 예시로 보여 준다고 알리고, 모델 상태는 보이지 않는다', () => {
    const failed = { kind: 'failed', offline: true } as const;
    expect(describe({ kind: 'demo', reason: 'denied' }, failed)).toEqual({
      text: '카메라 권한이 없어요. 예시로 보여 드릴게요. 브라우저 설정에서 카메라를 허용한 뒤 Camera를 눌러 주세요.',
      retry: false,
    });
    expect(describe({ kind: 'demo', reason: 'missing' }, failed)?.text).toContain(
      '카메라가 없어요',
    );
    expect(describe({ kind: 'demo', reason: 'busy' }, failed)?.text).toContain('다른 앱');
    expect(describe({ kind: 'demo', reason: 'unsupported' }, failed)?.text).toContain('브라우저');
  });

  it('카메라나 불러온 파일을 쓰면 모델 상태를 보여 주고, 실패했을 때만 다시 시도를 둔다', () => {
    expect(describe({ kind: 'camera' }, { kind: 'loading' })?.retry).toBe(false);
    expect(describe({ kind: 'file' }, { kind: 'slow' })?.text).toContain('오래 걸리고');
    expect(describe({ kind: 'camera' }, { kind: 'failed', offline: true })).toEqual({
      text: '인터넷 연결이 끊겨 있어요.',
      retry: true,
    });
    expect(describe({ kind: 'file' }, { kind: 'failed', offline: false })?.text).toContain(
      '불러오지',
    );
  });

  it('모두 준비되면 아무것도 보여 주지 않는다', () => {
    expect(describe({ kind: 'camera' }, { kind: 'ready' })).toBeNull();
  });
});
