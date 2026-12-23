import { describe, expect, it } from 'vitest';
import {
  defaultCell,
  defaultDensity,
  followScreen,
  MAX_CELL,
  MIN_CELL,
  screenDefaults,
} from './defaults';

describe('화면에 맞춘 기본값', () => {
  it('블록 크기는 짧은 변에 같은 수의 블록이 들어가는 짝수로, 화면이 클수록 커진다', () => {
    // 세로 폰(390×844)의 촬영 화면
    expect(defaultCell(351, 624)).toBe(8);
    // 데스크톱(1440×900)의 촬영 화면
    expect(defaultCell(876, 493)).toBe(12);
    // 큰 모니터
    expect(defaultCell(1600, 900)).toBe(MAX_CELL);
    expect(defaultCell(160, 90)).toBe(MIN_CELL);
    expect(defaultCell(0, 0)).toBe(MIN_CELL);
  });

  it('눈 양은 넓은 화면 배치에서 1.2, 그 밖에서 0.4다', () => {
    expect(defaultDensity(true)).toBe(1.2);
    expect(defaultDensity(false)).toBe(0.4);
  });

  it('화면의 기본값은 보이는 크기로 블록 크기를, 화면 배치로 눈 양을 정한다', () => {
    expect(screenDefaults({ width: 876, height: 493, wide: true })).toEqual({
      cell: 12,
      density: 1.2,
    });
    expect(screenDefaults({ width: 351, height: 624, wide: false })).toEqual({
      cell: 8,
      density: 0.4,
    });
  });

  it('화면이 바뀌면 고르지 않은 값만 기본값을 따르고, 직접 고른 값은 지킨다', () => {
    const current = { cell: 6, density: 0.9 };
    const desktop = { cell: 12, density: 1.2 };
    expect(followScreen({ cell: false, density: false }, current, desktop)).toEqual({
      cell: 12,
      density: 1.2,
    });
    expect(followScreen({ cell: true, density: false }, current, desktop)).toEqual({
      cell: 6,
      density: 1.2,
    });
    expect(followScreen({ cell: false, density: true }, current, desktop)).toEqual({
      cell: 12,
      density: 0.9,
    });
  });
});
