import { cellCount, neighbor, type Grid, type Random } from './grid';

/** 가득 찬 칸의 눈 양. 0 은 비어 있는 칸이다. */
export const FULL = 1;
/**
 * 이만큼 넘게 남은 칸은 눈이 덮인 칸이라, 내려앉은 눈이 이웃으로 흘러간다.
 * 이보다 덜 남은 칸은 녹아 가는 칸이라 다시 채운다.
 */
const COVERED = 0.5;

/**
 * 눈이 덮인 칸에 내려앉은 눈이 흘러갈 수 있는 이웃(열, 행).
 * 아래 대각선은 빼서 눈이 위와 옆으로 덩어리지며 자라게 한다. 모두 막혀 있으면 그 눈송이는 사라진다.
 */
const SPILL_DIRECTIONS: readonly (readonly [number, number])[] = [
  [0, -1],
  [-1, 0],
  [1, 0],
  [0, 1],
  [-1, -1],
  [1, -1],
];

/** 칸에서 떨어져 나온 눈 */
export interface Fallen {
  readonly index: number;
  readonly amount: number;
}

/** 칸마다 쌓인 눈. 사람이 있는 칸에만 쌓인다. */
export class Snowpack {
  readonly depth: Float32Array;

  constructor(
    readonly grid: Grid,
    private readonly random: Random,
  ) {
    this.depth = new Float32Array(cellCount(grid));
  }

  /**
   * 눈송이가 칸에 내려앉아 그 칸을 가득 채운다. 이미 눈이 덮인 칸이면 사람이 있는 이웃 칸으로 흘러간다.
   * 조금 녹은 칸도 덮인 칸으로 본다. 녹기를 켜도 눈이 덩어리지며 자라게 하기 위해서다.
   */
  land(index: number, occupied: Uint8Array): void {
    const target = this.isOpen(index, occupied) ? index : this.spillFrom(index, occupied);
    if (target >= 0) this.depth[target] = FULL;
  }

  /** 사람이 없는 칸의 눈을 비우고, 비운 칸 번호와 그 칸의 눈 양을 돌려준다. */
  release(occupied: Uint8Array): Fallen[] {
    const fallen: Fallen[] = [];
    this.depth.forEach((amount, index) => {
      if (amount > 0 && occupied[index] !== 1) {
        fallen.push({ index, amount });
        this.depth[index] = 0;
      }
    });
    return fallen;
  }

  /** 모든 칸의 눈을 비우고 돌려준다. */
  shake(): Fallen[] {
    return this.release(new Uint8Array(this.depth.length));
  }

  /** 쌓인 눈을 amount 만큼 줄인다. */
  melt(amount: number): void {
    // 녹기를 끄면 매 tick 모든 칸을 돌 필요가 없다.
    if (amount <= 0) return;
    this.depth.forEach((depth, index) => {
      this.depth[index] = Math.max(0, depth - amount);
    });
  }

  private isOpen(index: number, occupied: Uint8Array): boolean {
    return index >= 0 && occupied[index] === 1 && (this.depth[index] ?? FULL) <= COVERED;
  }

  /** 무작위로 고른 방향부터 돌아가며, 처음 만나는 빈 이웃 칸을 고른다. 없으면 -1. */
  private spillFrom(index: number, occupied: Uint8Array): number {
    const start = Math.floor(this.random() * SPILL_DIRECTIONS.length);
    const order = [...SPILL_DIRECTIONS.slice(start), ...SPILL_DIRECTIONS.slice(0, start)];
    for (const [dCol, dRow] of order) {
      const next = neighbor(this.grid, index, dCol, dRow);
      if (this.isOpen(next, occupied)) return next;
    }
    return -1;
  }
}
