import { describe, expect, it } from 'vitest';
import { sequence } from '../test/random';
import { createFlake, isGone, moveFlake } from './flake';

const grid = { cols: 10, rows: 10 };

describe('flake', () => {
  it('위에서 시작한 눈송이는 화면 위쪽 띠에서 나타난다', () => {
    const flake = createFlake(grid, sequence(0.5), true);
    expect(flake.y).toBeLessThanOrEqual(0);
    expect(flake.y).toBeGreaterThan(-1);
  });

  it('아래로 떨어지고, 화면을 벗어나면 사라진 것으로 본다', () => {
    const flake = createFlake(grid, sequence(0.5), false);
    const start = flake.y;
    moveFlake(flake, 1, 0);
    expect(flake.y).toBeGreaterThan(start);
    expect(isGone({ ...flake, y: 10 }, grid)).toBe(true);
    expect(isGone({ ...flake, x: -1.1 }, grid)).toBe(true);
    expect(isGone({ ...flake, x: 11.1 }, grid)).toBe(true);
    expect(isGone({ ...flake, x: 5, y: 5 }, grid)).toBe(false);
  });
});
