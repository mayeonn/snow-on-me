import type { InputState } from './status';

/** 이 기기에서 도움말을 한 번이라도 열었는지 기억하는 키 */
const SEEN_KEY = 'snow-on-me:help-seen';

/** 본 적이 있는지 기억하는 곳. 기기에서는 localStorage 다. */
export type SeenStore = Pick<Storage, 'getItem' | 'setItem'>;

/**
 * 도움말 창(popover)에서 이 모듈이 쓰는 부분.
 * 열고 닫기 직전에 beforetoggle 이벤트(newState)를 그 자리에서 보낸다. showPopover() 안에서도 바로 온다.
 */
export interface Popover extends EventTarget {
  showPopover(): void;
}

/** 이 beforetoggle 이 창을 여는 것인지 */
function isOpening(event: Event): boolean {
  return 'newState' in event && event.newState === 'open';
}

export interface HelpGuideParts {
  readonly help: Popover;
  /** 안내 토스트("움직여 보세요")를 미루고 다시 띄우게 하는 곳 */
  readonly hints: { holdHints(held: boolean): void };
  /** 저장소를 쓸 수 없는 브라우저(사생활 보호 모드 등)에서는 null. 기억하지 못해 다음 방문에도 처음으로 본다. */
  readonly store: SeenStore | null;
}

/**
 * 도움말 창을 맡는다. 도움말을 한 번도 열지 않은 기기는 처음 온 기기다.
 * - 안내 토스트는 도움말 창이 떠 있는 동안, 그리고 처음 온 기기에서 도움말을 띄우기 전까지 미룬다. 창 뒤에 가려 보이지 않기 때문이다.
 *   미룰지는 여기서만 정한다.
 * - 처음 온 기기에서는 카메라 권한을 정한 뒤(welcome) 도움말 창을 한 번 띄운다. 사용자가 먼저 열었으면 띄우지 않는다.
 */
export class HelpGuide {
  /** 이번 방문이 처음인지. 시작할 때 한 번 정한다. */
  readonly first: boolean;
  /** 이번 방문에 도움말을 연 적이 있는지 */
  private opened = false;

  constructor(private readonly parts: HelpGuideParts) {
    this.first = !readSeen(parts.store);
    // toggle 은 나중에 오고 빠르게 열고 닫으면 하나로 합쳐지므로, 그 자리에서 오는 beforetoggle 을 듣는다.
    parts.help.addEventListener('beforetoggle', (event) => {
      const open = isOpening(event);
      if (open && !this.opened) {
        this.opened = true;
        writeSeen(parts.store);
      }
      this.hold(open);
    });
    this.hold(false);
  }

  /**
   * 보이는 입력이 바뀌었다. 카메라 요청이 끝나 카메라나 예시가 화면에 오르면 카메라 권한을 정한 것이다.
   * 그때 처음 온 기기이고 아직 도움말을 연 적이 없으면 띄운다. 권한을 묻는 동안 연 파일은 세지 않는다.
   */
  welcome(shown: InputState | null): void {
    if (!this.first || this.opened) return;
    if (shown === null || shown.kind === 'file') return;
    this.parts.help.showPopover();
  }

  /** open: 도움말 창이 떠 있는지. 따로 들고 있지 않고 창이 보낸 이벤트에서 받는다. */
  private hold(open: boolean): void {
    this.parts.hints.holdHints(open || (this.first && !this.opened));
  }
}

/** 기기의 저장소. 접근부터 막는 브라우저에서는 null. */
export function deviceStore(): SeenStore | null {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

function readSeen(store: SeenStore | null): boolean {
  try {
    return store?.getItem(SEEN_KEY) != null;
  } catch {
    return false;
  }
}

function writeSeen(store: SeenStore | null): void {
  try {
    store?.setItem(SEEN_KEY, '1');
  } catch {
    // 기억하지 못해도 이번 방문에서는 이미 열었으므로 다시 띄우지 않는다.
  }
}
