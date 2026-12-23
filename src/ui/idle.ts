/** 카메라를 켜 둔 채 조작이 없으면 끄기까지의 시간(ms). 2분이다. */
export const IDLE_MS = 120_000;

/** 조작으로 세는 입력. 마우스 움직임은 세지 않는다. */
const INTERACTIONS = ['pointerdown', 'keydown'] as const;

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
 * 조작(누르기, 키)을 지켜본다. 조작마다 'interact'(InteractEvent)를 보내고,
 * 세는 동안(setCounting) 마지막 조작부터 limitMs 동안 조작이 없으면 'idle' 을 한 번 보내고 세기를 멈춘다.
 * 시각은 벽시계로 재서, 다른 탭이나 앱에 가 있어 타이머가 늦게 와도 그 시간을 함께 센다.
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
          this.lastAt = Date.now();
          const key = 'key' in event && typeof event.key === 'string' ? event.key : null;
          this.dispatchEvent(new InteractEvent(event.target, key));
        },
        { capture: true },
      );
    }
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
      this.timer = null;
      const left = this.lastAt + this.limitMs - Date.now();
      if (left > 0) {
        this.schedule(left);
        return;
      }
      this.dispatchEvent(new Event('idle'));
    }, delay);
  }

  private stop(): void {
    if (this.timer === null) return;
    clearTimeout(this.timer);
    this.timer = null;
  }
}
