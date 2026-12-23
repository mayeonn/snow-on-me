import { describe, expect, it } from 'vitest';
import { HelpGuide, type SeenStore } from './help-guide';
import type { InputState } from './status';

/** 브라우저처럼 열고 닫을 때 toggle 이벤트(newState)를 보내는 도움말 창. 여는 toggle 은 브라우저처럼 나중에(flush) 보낸다. */
class FakeHelp extends EventTarget {
  shown = 0;
  private pending = false;

  showPopover(): void {
    this.shown += 1;
    this.pending = true;
  }

  /** 미뤄 둔 여는 toggle 을 보낸다. */
  flush(): void {
    if (!this.pending) return;
    this.pending = false;
    this.toggle('open');
  }

  toggle(newState: 'open' | 'closed'): void {
    this.dispatchEvent(Object.assign(new Event('toggle'), { newState }));
  }
}

/** 안내를 미뤘는지 기록한다. */
class FakeHints {
  held = false;

  holdHints(held: boolean): void {
    this.held = held;
  }
}

function memoryStore(): SeenStore {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}

function seenStore(): SeenStore {
  const store = memoryStore();
  store.setItem('snow-on-me:help-seen', '1');
  return store;
}

/** 쓰기를 막는 저장소(사생활 보호 모드처럼) */
const lockedStore: SeenStore = {
  getItem: () => null,
  setItem: () => {
    throw new DOMException('', 'QuotaExceededError');
  },
};

const camera: InputState = { kind: 'camera', paused: false };

function visit(store: SeenStore | null) {
  const help = new FakeHelp();
  const hints = new FakeHints();
  const guide = new HelpGuide({ help, hints, store });
  return { help, hints, guide };
}

describe('처음 온 기기의 도움말', () => {
  it('카메라 권한을 정하면 한 번만 띄우고, 다음 방문에는 띄우지 않는다', () => {
    const store = memoryStore();
    const first = visit(store);
    expect(first.guide.first).toBe(true);
    first.guide.welcome(camera);
    first.help.flush();
    first.guide.welcome(camera);
    expect(first.help.shown).toBe(1);

    const next = visit(store);
    expect(next.guide.first).toBe(false);
    next.guide.welcome(camera);
    expect(next.help.shown).toBe(0);
  });

  it('카메라를 못 써 예시가 올라와도 권한을 정한 것으로 보고 띄운다', () => {
    const { help, guide } = visit(memoryStore());
    guide.welcome({ kind: 'demo', reason: 'denied' });
    expect(help.shown).toBe(1);
  });

  it('권한을 묻는 동안 연 파일이나 보이는 입력이 없는 때는 띄우지 않고 기다린다', () => {
    const { help, guide } = visit(memoryStore());
    guide.welcome({ kind: 'file' });
    guide.welcome(null);
    expect(help.shown).toBe(0);
    guide.welcome(camera);
    expect(help.shown).toBe(1);
  });

  it('사용자가 먼저 열었으면 띄우지 않는다', () => {
    const { help, guide } = visit(memoryStore());
    help.toggle('open');
    help.toggle('closed');
    guide.welcome(camera);
    expect(help.shown).toBe(0);
  });

  it('창이 열렸다는 toggle 이 오기 전에 다시 불려도 한 번만 띄우고, 그 사이 안내를 미룬다', () => {
    const { help, hints, guide } = visit(memoryStore());
    guide.welcome(camera);
    guide.welcome(camera);
    expect(help.shown).toBe(1);
    expect(hints.held).toBe(true);
    help.flush();
    expect(hints.held).toBe(true);
  });

  it('저장소에 쓰지 못해도 이번 방문에는 한 번만 띄운다', () => {
    const { help, guide } = visit(lockedStore);
    guide.welcome(camera);
    help.flush();
    help.toggle('closed');
    guide.welcome(camera);
    expect(help.shown).toBe(1);
  });
});

describe('안내 토스트 미루기', () => {
  it('처음 온 기기에서는 도움말을 띄우기 전부터 닫을 때까지 미룬다', () => {
    const { help, hints, guide } = visit(memoryStore());
    expect(hints.held).toBe(true);
    guide.welcome(camera);
    help.flush();
    expect(hints.held).toBe(true);
    help.toggle('closed');
    expect(hints.held).toBe(false);
  });

  it('처음이 아니면 도움말이 떠 있는 동안만 미룬다', () => {
    const { help, hints } = visit(seenStore());
    expect(hints.held).toBe(false);
    help.toggle('open');
    expect(hints.held).toBe(true);
    help.toggle('closed');
    expect(hints.held).toBe(false);
  });
});
