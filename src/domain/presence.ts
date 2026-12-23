/** 인식 신뢰도가 이 값 이상인 칸을 이번 프레임의 사람으로 본다. */
const CONFIDENT = 0.5;
/** 이전 프레임 점수를 이만큼 유지한다. 높을수록 깜빡임에 둔감하다. */
const MEMORY = 0.6;
/** 점수가 이 이상이면 사람이 들어온 칸이 된다. 한 번 인식되면 바로 넘는 값이다. */
const ENTER = 1 - MEMORY;
/** 점수가 이 미만이면 사람이 나간 칸이 된다. 몇 프레임 연속으로 빠져야 내려간다. */
const LEAVE = 0.15;

/**
 * 칸마다 사람이 있는지 판단한다.
 * 들어오는 기준과 나가는 기준을 다르게 두어, 경계에서 인식이 깜빡여도 눈이 떨어지지 않게 한다.
 */
export class Presence {
  readonly occupied: Uint8Array;
  private readonly score: Float32Array;

  constructor(cells: number) {
    this.occupied = new Uint8Array(cells);
    this.score = new Float32Array(cells);
  }

  /** 칸마다의 인식 신뢰도(0~1)로 갱신한다. 칸 수가 격자와 다르면 예외를 던진다. */
  update(confidence: ArrayLike<number>): void {
    if (confidence.length !== this.score.length) {
      throw new RangeError(
        `신뢰도 칸 수(${String(confidence.length)})가 격자(${String(this.score.length)})와 다릅니다.`,
      );
    }
    this.score.forEach((previous, i) => {
      const seen = (confidence[i] ?? 0) >= CONFIDENT ? 1 - MEMORY : 0;
      const next = previous * MEMORY + seen;
      this.score[i] = next;
      if (next >= ENTER) this.occupied[i] = 1;
      else if (next < LEAVE) this.occupied[i] = 0;
    });
  }
}
