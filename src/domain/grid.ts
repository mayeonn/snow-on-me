/** 눈이 쌓이는 격자. 좌표 단위는 칸이고, 칸 번호는 왼쪽 위부터 행 순서로 센다. */
export interface Grid {
  readonly cols: number;
  readonly rows: number;
}

/** 0 이상 1 미만의 난수를 돌려준다. 테스트에서는 정해진 값을 넣는다. */
export type Random = () => number;

/** 두 격자의 칸 수가 같은지 */
export function sameGrid(a: Grid, b: Grid): boolean {
  return a.cols === b.cols && a.rows === b.rows;
}

export function cellCount(grid: Grid): number {
  return grid.cols * grid.rows;
}

/** 좌표가 들어 있는 칸 번호. 격자 밖이면 -1. */
export function cellAt(grid: Grid, x: number, y: number): number {
  const col = Math.floor(x);
  const row = Math.floor(y);
  if (col < 0 || col >= grid.cols || row < 0 || row >= grid.rows) return -1;
  return row * grid.cols + col;
}

/** 칸 번호를 열과 행만큼 옮긴 칸 번호. 격자 밖이면 -1. */
export function neighbor(grid: Grid, index: number, dCol: number, dRow: number): number {
  return cellAt(grid, (index % grid.cols) + dCol, Math.floor(index / grid.cols) + dRow);
}
