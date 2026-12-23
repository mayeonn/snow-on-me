import type { Grid } from '../domain/grid';

/** 화면 캔버스의 긴 변(px). 이보다 크게 그려도 블록 효과에서는 차이가 없다. */
const LONG_SIDE = 720;
/** 블록 한 칸의 기본 크기(px) */
export const DEFAULT_CELL = 10;

/** 캔버스 크기와, 그 위에 눈이 쌓이는 격자 */
export interface Stage {
  readonly width: number;
  readonly height: number;
  readonly cell: number;
  readonly grid: Grid;
}

/** 영상 비율에 맞춰 캔버스와 격자 크기를 정한다. */
export function fitStage(sourceWidth: number, sourceHeight: number, cell: number): Stage {
  const scale = LONG_SIDE / Math.max(sourceWidth, sourceHeight);
  const width = Math.round(sourceWidth * scale);
  const height = Math.round(sourceHeight * scale);
  return {
    width,
    height,
    cell,
    grid: { cols: Math.ceil(width / cell), rows: Math.ceil(height / cell) },
  };
}
