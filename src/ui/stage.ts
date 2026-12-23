import type { Grid } from '../domain/grid';

/** 화소 수(px) */
export interface PixelSize {
  readonly width: number;
  readonly height: number;
}

/** 블록 한 칸의 기본 크기(CSS px) */
export const DEFAULT_CELL = 8;

/** 화면에 보이는 캔버스 크기(CSS px)와, 그 위에 눈이 쌓이는 격자 */
export interface Stage {
  readonly width: number;
  readonly height: number;
  readonly cell: number;
  readonly grid: Grid;
}

export function fitStage(width: number, height: number, cell: number): Stage {
  return {
    width,
    height,
    cell,
    grid: { cols: Math.ceil(width / cell), rows: Math.ceil(height / cell) },
  };
}
