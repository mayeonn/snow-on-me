/** 칸의 가운데. 칸 왼쪽 위에서 칸 크기의 절반만큼 떨어진 곳이다. */
const CELL_CENTER = 0.5;

/**
 * width x height 크기의 신뢰도 마스크를 cols x rows 격자로 줄인다.
 * 칸마다 그 칸 가운데에 해당하는 마스크 값을 쓴다.
 */
export function sampleGrid(
  mask: { readonly data: ArrayLike<number>; readonly width: number; readonly height: number },
  cols: number,
  rows: number,
): Float32Array {
  const out = new Float32Array(cols * rows);
  out.forEach((_, index) => {
    const x = Math.floor((((index % cols) + CELL_CENTER) / cols) * mask.width);
    const y = Math.floor(((Math.floor(index / cols) + CELL_CENTER) / rows) * mask.height);
    out[index] = mask.data[y * mask.width + x] ?? 0;
  });
  return out;
}
