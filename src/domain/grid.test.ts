import { describe, expect, it } from 'vitest';
import { cellAt, cellCount, neighbor, sameGrid } from './grid';

const grid = { cols: 4, rows: 3 };

describe('grid', () => {
  it('칸 수가 같은 격자인지 본다. 화면 배율만 바뀌면 같은 격자라 눈을 지우지 않는다', () => {
    expect(sameGrid(grid, { cols: 4, rows: 3 })).toBe(true);
    expect(sameGrid(grid, { cols: 4, rows: 4 })).toBe(false);
    expect(sameGrid(grid, { cols: 5, rows: 3 })).toBe(false);
  });

  it('칸 수를 센다', () => {
    expect(cellCount(grid)).toBe(12);
  });

  it('좌표가 들어 있는 칸 번호를 돌려준다', () => {
    expect(cellAt(grid, 0, 0)).toBe(0);
    expect(cellAt(grid, 3.9, 2.5)).toBe(11);
  });

  it('격자 밖 좌표는 -1 이다', () => {
    expect(cellAt(grid, -0.1, 0)).toBe(-1);
    expect(cellAt(grid, 4, 0)).toBe(-1);
    expect(cellAt(grid, 0, -0.1)).toBe(-1);
    expect(cellAt(grid, 0, 3)).toBe(-1);
  });

  it('이웃 칸은 줄을 넘어가지 않는다', () => {
    expect(neighbor(grid, 5, 1, 0)).toBe(6);
    expect(neighbor(grid, 4, -1, 0)).toBe(-1);
    expect(neighbor(grid, 3, 1, 0)).toBe(-1);
    expect(neighbor(grid, 1, 0, -1)).toBe(-1);
  });
});
