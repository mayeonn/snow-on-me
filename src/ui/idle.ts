/** 카메라를 켜 둔 채 조작이 없으면 끄기까지의 시간(ms). 2분이다. */
export const IDLE_MS = 120_000;

/**
 * 조작으로 세는 입력. 누르기와 키 입력이다. 스크린 리더로 누르면 pointerdown 이나 keydown 없이 click 이나 input 만 오므로 함께 센다.
 * 마우스 움직임은 세지 않는다.
 */
const INTERACTIONS = ['pointerdown', 'keydown', 'click', 'input'] as const;

/**
 * 혼자 눌러서는 조작으로 세지 않는 키. 다른 키와 함께 누르는 키라서, 쉬는 중에 ⌘+Tab 으로 다른 앱으로 떠날 때
 * 페이지에 오는 ⌘ 만으로 카메라가 켜지지 않게 한다.
 */
const MODIFIER_KEYS: ReadonlySet<string> = new Set(['Shift', 'Control', 'Alt', 'Meta']);

/**
 * 조작이 있었다. origin 은 누른 곳(키면 초점이 있던 곳), key 는 누른 키(누르기면 null)다.
 * 카메라를 끄고 켜는 버튼처럼 따로 세는 곳을 가려내는 데 쓴다.
 */
export class InteractEvent extends Event {
  constructor(
    readonly origin: EventTarget | null,
    readonly key: string | null,
  ) {
    super('interact');
  }
}

/**
 * 조작(누르기, 키, 클릭, 값 바꾸기)을 지켜본다. 조작마다 'interact'(InteractEvent)를 보내고,
 * 세는 동안(setCounting) 마지막 조작부터 limitMs 동안 조작이 없으면 'idle' 을 한 번 보내고 세기를 멈춘다.
 * 남은 시간은 조작 때마다 타이머를 다시 걸지 않고, 타이머가 올 때 벽시계로 다시 잰다.
 * 기기가 잠들면 타이머도 멈출 수 있으므로, 화면이 다시 보이면(visibilitychange) 그 자리에서 다시 잰다.
 * 그래야 돌아와서 처음 누른 조작이 그동안 지난 시간을 지우지 않는다.
 */
export class IdleWatch extends EventTarget {
  private lastAt = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    source: EventTarget,
    private readonly limitMs: number,
  ) {
    super();
    for (const type of INTERACTIONS) {
      source.addEventListener(
        type,
        (event) => {
          const key = 'key' in event && typeof event.key === 'string' ? event.key : null;
          if (key !== null && MODIFIER_KEYS.has(key)) return;
          this.lastAt = Date.now();
          this.dispatchEvent(new InteractEvent(event.target, key));
        },
        { capture: true },
      );
    }
    source.addEventListener('visibilitychange', () => {
      if (this.timer !== null) this.check();
    });
  }

  /** 셀지 정한다. 세기 시작하는 순간을 조작으로 친다. 이미 세는 중이면 다시 시작하지 않는다. */
  setCounting(counting: boolean): void {
    if (!counting) {
      this.stop();
      return;
    }
    if (this.timer !== null) return;
    this.lastAt = Date.now();
    this.schedule(this.limitMs);
  }

  private schedule(delay: number): void {
    this.timer = setTimeout(() => {
      this.check();
    }, delay);
  }

  /** 마지막 조작부터 지난 시간을 잰다. 다 지났으면 'idle' 을 보내고 세기를 멈추고, 아니면 남은 만큼 다시 기다린다. */
  private check(): void {
    this.stop();
    const left = this.lastAt + this.limitMs - Date.now();
    if (left > 0) {
      this.schedule(left);
      return;
    }
    this.dispatchEvent(new Event('idle'));
  }

  private stop(): void {
    if (this.timer === null) return;
    clearTimeout(this.timer);
    this.timer = null;
  }
}
