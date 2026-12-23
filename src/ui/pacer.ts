const MS_PER_SECOND = 1000;

/** 갱신 시각이 조금씩 흔들려도, 두 번에 한 번이어야 할 때 두 번에 한 번은 하도록 두는 여유(ms) */
const JITTER_MS = 1;

/**
 * 화면 갱신이나 영상 프레임이 올 때마다 이번에 할지 정한다. 초당 perSecond 번까지 한다.
 * 넘친 시간을 다음으로 넘겨, 간격이 나누어떨어지지 않을 때(75Hz 화면, 25fps 영상)도 평균 perSecond 번에 가깝게 한다.
 * 간격 하나 넘게 밀렸으면(다른 탭에 다녀옴, 메인 스레드가 막힘) 넘기지 않고 지금부터 다시 센다. 밀린 만큼 몰아서 하지 않는다.
 */
export class FramePacer {
  /** 다음 간격을 재는 기준 시각(ms) */
  private anchor: number;
  private readonly interval: number;

  constructor(now: number, perSecond: number) {
    this.anchor = now;
    this.interval = MS_PER_SECOND / perSecond;
  }

  /** now(ms)에 갱신됐다. 이번에 할지 돌려준다. */
  tick(now: number): boolean {
    const { interval } = this;
    const elapsed = now - this.anchor;
    if (elapsed < interval - JITTER_MS) return false;
    const over = elapsed - interval;
    this.anchor = over < interval ? now - Math.max(over, 0) : now;
    return true;
  }
}
