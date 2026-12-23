import { DEFAULT_SETTINGS } from '../domain/world';

/** 블록 크기 슬라이더의 범위(CSS px). 슬라이더의 단계(2px)에 맞춰 기본값도 짝수로 둔다. */
export const MIN_CELL = 4;
export const MAX_CELL = 16;
export const CELL_STEP = 2;

/** 촬영 화면의 짧은 변에 들어가는 블록 수. 화면이 클수록 블록이 커져, 어느 화면에서나 비슷한 수의 블록이 쌓인다. */
const BLOCKS_ON_SHORT_SIDE = 43;

/** 넓은 화면 배치(촬영 화면 옆에 슬라이더 열)에서 쓰는 눈 양의 기본값. 그 밖의 화면은 DEFAULT_SETTINGS 를 쓴다. */
const WIDE_DENSITY = 1.2;

/** 보이는 크기(CSS px)에 맞춘 블록 크기의 기본값 */
export function defaultCell(width: number, height: number): number {
  const cell = Math.round(Math.min(width, height) / BLOCKS_ON_SHORT_SIDE / CELL_STEP) * CELL_STEP;
  return Math.min(MAX_CELL, Math.max(MIN_CELL, cell));
}

/** 화면 배치에 맞춘 눈 양의 기본값 */
export function defaultDensity(wide: boolean): number {
  return wide ? WIDE_DENSITY : DEFAULT_SETTINGS.density;
}

/** 화면을 따라 바뀌는 값(블록 크기, 눈 양) */
export interface ScreenDefaults {
  readonly cell: number;
  readonly density: number;
}

/**
 * 화면에 맞춘 기본값. screen 은 촬영 화면이 보이는 크기(CSS px)와 화면 배치(wide: 촬영 화면 옆에 슬라이더 열)다.
 */
export function screenDefaults(screen: {
  readonly width: number;
  readonly height: number;
  readonly wide: boolean;
}): ScreenDefaults {
  return { cell: defaultCell(screen.width, screen.height), density: defaultDensity(screen.wide) };
}

/** 화면이 바뀌었을 때의 값. 사용자가 직접 고른 값은 지키고, 고르지 않은 값만 화면에 맞춘 기본값으로 바꾼다. */
export function followScreen(
  chosen: { readonly cell: boolean; readonly density: boolean },
  current: ScreenDefaults,
  defaults: ScreenDefaults,
): ScreenDefaults {
  return {
    cell: chosen.cell ? current.cell : defaults.cell,
    density: chosen.density ? current.density : defaults.density,
  };
}
