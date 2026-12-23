import type { Grid, Random } from './grid';

/** 내리는 눈송이 하나. 좌표는 칸 단위다. */
export interface Flake {
  x: number;
  y: number;
  /** 낙하 속도(행/초) */
  speed: number;
  /** 좌우로 흔들리는 빠르기(라디안/초)와 시작 위상 */
  swayRate: number;
  swayPhase: number;
  /** 좌우로 흔들리는 폭(열/초) */
  swayWidth: number;
  /** 눈송이 크기(0~1). 화면에서 몇 픽셀로 그릴지는 ui가 정한다. */
  size: number;
  /** 마지막으로 지나간 사람 칸. 한 칸에서 달라붙기를 한 번만 시도하게 한다. */
  lastCell: number;
}

interface Span {
  readonly min: number;
  readonly range: number;
}

/** 낙하 속도. 화면 높이 기준이라 블록 크기를 바꿔도 화면에서 보이는 속도는 같다. */
const FALL: Span = { min: 0.07, range: 0.13 };
const SWAY_RATE: Span = { min: 0.6, range: 1.4 };
/** 흔들리는 폭. 화면 너비 기준. */
const SWAY_WIDTH: Span = { min: 0.014, range: 0.035 };
/** 새 눈송이가 나타나는 화면 위쪽 띠의 두께. 한 줄로 나란히 떨어지지 않게 한다. */
const SPAWN_BAND = 0.03;
const FULL_TURN = 2 * Math.PI;

function pick(random: Random, span: Span): number {
  return span.min + random() * span.range;
}

/** 새 눈송이. fromTop 이면 화면 위에서, 아니면 화면 아무 곳에서 시작한다. */
export function createFlake(grid: Grid, random: Random, fromTop: boolean): Flake {
  return {
    x: random() * grid.cols,
    y: fromTop ? -random() * SPAWN_BAND * grid.rows : random() * grid.rows,
    speed: pick(random, FALL) * grid.rows,
    swayRate: pick(random, SWAY_RATE),
    swayPhase: random() * FULL_TURN,
    swayWidth: pick(random, SWAY_WIDTH) * grid.cols,
    size: random(),
    lastCell: -1,
  };
}

/** 눈송이를 dt 초만큼 움직인다. time 은 흔들림의 기준 시각이다. */
export function moveFlake(flake: Flake, dt: number, time: number): void {
  flake.y += flake.speed * dt;
  flake.x += Math.sin(time * flake.swayRate + flake.swayPhase) * flake.swayWidth * dt;
}

/** 화면 아래로 빠졌거나 옆으로 한 칸 넘게 벗어났는지. */
export function isGone(flake: Flake, grid: Grid): boolean {
  return flake.y >= grid.rows || flake.x < -1 || flake.x > grid.cols + 1;
}
