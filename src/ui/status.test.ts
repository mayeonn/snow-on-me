import { describe as group, expect, it } from 'vitest';
import { ASKING_TEXT } from './messages';
import {
  awaitsHint,
  describe as describeView,
  failureText,
  StatusBoard,
  type InputState,
  type ModelState,
} from './status';

const describe = (input: InputState | null, model: ModelState, asking: boolean) =>
  describeView({ input, model, asking, note: null });

group('상태 문구', () => {
  it('카메라 권한을 묻기 전에는 영상이 기기 밖으로 나가지 않는다고 알린다', () => {
    expect(describe({ kind: 'file' }, { kind: 'loading' }, true)?.text).toBe(ASKING_TEXT);
  });

  it('다시 시도해야 하는 모델 실패는 남겨 둔 안내와 카메라 멈춤보다 먼저 보여 준다', () => {
    const failed = { kind: 'failed', offline: false } as const;
    const note = { kind: 'camera-failed', reason: 'denied' } as const;
    expect(
      describeView({ input: { kind: 'file' }, model: failed, asking: false, note })?.retry,
    ).toBe(true);
    const paused = { kind: 'camera', paused: true } as const;
    expect(describeView({ input: paused, model: failed, asking: false, note: null })?.retry).toBe(
      true,
    );
  });

  it('보던 입력에 남긴 안내를 입력보다 먼저 보여 준다', () => {
    const model = { kind: 'ready' } as const;
    expect(
      describeView({
        input: { kind: 'file' },
        model,
        asking: false,
        note: { kind: 'camera-failed', reason: 'denied' },
      })?.text,
    ).toBe(failureText('denied', false));
    expect(
      describeView({ input: { kind: 'camera', paused: true }, model, asking: false, note: null })
        ?.text,
    ).toContain('잠시 멈췄어요');
  });

  it('보던 것이 없으면 아무것도 보여 주지 않는다', () => {
    expect(describe(null, { kind: 'ready' }, false)).toBeNull();
  });

  it('카메라를 못 쓰면 이유와 함께 예시로 보여 준다고 알리고, 모델 상태는 보이지 않는다', () => {
    const failed = { kind: 'failed', offline: true } as const;
    expect(describe({ kind: 'demo', reason: 'denied' }, failed, false)).toEqual({
      text: '카메라 권한이 없어요. 예시로 보여 드릴게요. 브라우저 설정에서 카메라를 허용한 뒤 Camera를 눌러 주세요.',
      retry: false,
    });
    expect(describe({ kind: 'demo', reason: 'missing' }, failed, false)?.text).toContain(
      '카메라가 없어요',
    );
    expect(describe({ kind: 'demo', reason: 'busy' }, failed, false)?.text).toContain(
      '연결하지 못했어요',
    );
    expect(describe({ kind: 'demo', reason: 'unsupported' }, failed, false)?.text).toContain(
      '브라우저',
    );
    expect(describe({ kind: 'demo', reason: 'unplayable' }, failed, false)?.text).toContain(
      '재생하지',
    );
  });

  it('카메라나 불러온 파일을 쓰면 모델 상태를 보여 주고, 실패했을 때만 다시 시도를 둔다', () => {
    expect(describe({ kind: 'camera', paused: false }, { kind: 'loading' }, false)?.retry).toBe(
      false,
    );
    expect(describe({ kind: 'file' }, { kind: 'slow' }, false)?.text).toContain('오래 걸리고');
    expect(
      describe({ kind: 'camera', paused: false }, { kind: 'failed', offline: true }, false),
    ).toEqual({
      text: '인터넷 연결이 끊겨 있어요.',
      retry: true,
    });
    expect(describe({ kind: 'file' }, { kind: 'failed', offline: false }, false)?.text).toContain(
      '불러오지',
    );
  });

  it('모드를 바꾸는 중에는 알리지 않고, 바꾸기에 실패하면 다시 시도를 둔다', () => {
    expect(describe({ kind: 'camera', paused: false }, { kind: 'switching' }, false)).toBeNull();
    expect(describe({ kind: 'file' }, { kind: 'switch-failed' }, false)?.retry).toBe(true);
  });

  it('모두 준비되면 아무것도 보여 주지 않는다', () => {
    expect(describe({ kind: 'camera', paused: false }, { kind: 'ready' }, false)).toBeNull();
  });

  it('조작이 없어 카메라를 끈 동안은 이유와 다시 켜는 방법을 알린다', () => {
    const view = {
      input: null,
      model: { kind: 'ready' },
      asking: false,
      note: { kind: 'rest' },
    } as const;
    expect(describeView(view)?.text).toBe(
      '2분 동안 조작이 없어 카메라를 껐어요. 화면이나 키를 누르면 다시 켜져요.',
    );
  });
});

group('힌트', () => {
  const camera = { kind: 'camera', paused: false } as const;
  const file = { kind: 'file' } as const;

  it('카메라 화면이 시작될 때마다 기다리기 시작한다', () => {
    expect(awaitsHint(false, null, camera)).toBe(true);
    expect(awaitsHint(false, file, camera)).toBe(true);
  });

  it('카메라가 이어지는 동안에는 이미 띄웠으면 다시 기다리지 않는다', () => {
    expect(awaitsHint(false, camera, camera)).toBe(false);
    expect(awaitsHint(true, camera, camera)).toBe(true);
  });

  it('카메라를 떠나면 그만둔다', () => {
    expect(awaitsHint(true, camera, file)).toBe(false);
    expect(awaitsHint(true, null, { kind: 'demo', reason: 'denied' })).toBe(false);
  });
});

group('카메라를 못 쓴 이유', () => {
  it('예시를 보여 줄 때만 그 말을 넣는다', () => {
    expect(failureText('ended', true)).toBe(
      '카메라 연결이 끊겼어요. 예시로 보여 드릴게요. Camera를 눌러 다시 연결해 주세요.',
    );
    expect(failureText('denied', false)).toBe(
      '카메라 권한이 없어요. 브라우저 설정에서 카메라를 허용한 뒤 Camera를 눌러 주세요.',
    );
  });
});

/** 상태 줄 요소와, 띄운 안내를 기록하는 토스트 */
function board(): { board: StatusBoard; shown: string[]; toast: { showing: boolean } } {
  const shown: string[] = [];
  const toast = {
    showing: false,
    show: (text: string) => {
      shown.push(text);
      toast.showing = true;
      return () => undefined;
    },
  };
  const elements = {
    line: { toggleAttribute: () => true },
    text: { textContent: '' },
    retry: { hidden: false },
  };
  return { board: new StatusBoard(elements, toast), shown, toast };
}

group('힌트를 미룰 때', () => {
  it('미루는 동안에는 띄울 때가 되어도 기다렸다가, 그만 미루면 띄운다', () => {
    const { board: b, shown, toast } = board();
    let hints = 0;
    b.addEventListener('hint', () => {
      // 'hint' 를 받는 쪽(회전 안내)이 떠 있는 안내 뒤에 이을 수 있게, 안내를 띄운 다음에 보낸다.
      expect(toast.showing).toBe(true);
      hints += 1;
    });
    b.holdHints(true);
    b.setInput({ kind: 'camera', paused: false });
    b.setModel({ kind: 'ready' });
    expect(shown).toEqual([]);
    b.holdHints(false);
    expect(shown).toEqual(['움직여 보세요. 쌓인 눈이 떨어져요.']);
    expect(hints).toBe(1);
  });
});
