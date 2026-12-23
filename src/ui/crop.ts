/** 그림 안의 사각형(px) */
export interface Region {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** width x height 그림의 가운데에서 aspect(너비/높이) 비율로 가장 크게 자른 부분 */
export function centerCrop(width: number, height: number, aspect: number): Region {
  if (width / height > aspect) {
    const cropped = Math.round(height * aspect);
    return { x: Math.round((width - cropped) / 2), y: 0, width: cropped, height };
  }
  const cropped = Math.round(width / aspect);
  return { x: 0, y: Math.round((height - cropped) / 2), width, height: cropped };
}
