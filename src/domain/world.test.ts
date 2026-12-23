import { describe, expect, it } from 'vitest';
import { isGone } from './flake';
import { sequence } from '../test/random';
import { SnowWorld } from './world';

const grid = { cols: 10, rows: 10 };
const everywhere = new Array<number>(100).fill(1);
const nowhere = new Array<number>(100).fill(0);
const quiet = { density: 0, stickiness: 1, meltRate: 0 };

describe('SnowWorld', () => {
  it('눈 양에 맞춰 눈송이 수를 늘리고 줄인다', () => {
    const world = new SnowWorld(grid, sequence(0.5), { ...quiet, density: 1 });
    world.step(0);
    const many = world.flakes.length;
    world.settings.density = 0.5;
    world.step(0);
    expect(world.flakes.length).toBe(Math.round(many / 2));
  });

  it('사람 칸을 지나는 눈송이가 달라붙어 쌓인다', () => {
    const world = new SnowWorld(grid, sequence(0.5), { ...quiet, density: 0.1 });
    world.sense(everywhere);
    world.step(0.1);
    expect([...world.depth].some((d) => d > 0)).toBe(true);
  });

  it('달라붙는 정도가 0 이면 쌓이지 않는다', () => {
    const world = new SnowWorld(grid, sequence(0.5), { ...quiet, density: 0.1, stickiness: 0 });
    world.sense(everywhere);
    for (let i = 0; i < 20; i++) world.step(0.1);
    expect([...world.depth].every((d) => d === 0)).toBe(true);
  });

  it('사람이 없으면 쌓이지 않고, 화면을 벗어난 눈송이는 위에서 다시 나타난다', () => {
    const world = new SnowWorld(grid, sequence(0.5), { ...quiet, density: 0.1 });
    world.sense(nowhere);
    for (let i = 0; i < 100; i++) world.step(0.1);
    expect([...world.depth].every((d) => d === 0)).toBe(true);
    expect(world.flakes.every((f) => !isGone(f, grid))).toBe(true);
  });

  it('사람이 벗어나면 쌓인 눈이 덩어리가 되어 떨어지고, 바닥에 닿으면 사라진다', () => {
    const world = new SnowWorld(grid, sequence(0.5), { ...quiet, density: 0.1 });
    world.sense(everywhere);
    world.step(0.1);
    for (let i = 0; i < 4; i++) world.sense(nowhere);
    expect(world.chunks.length).toBeGreaterThan(0);
    expect([...world.depth].every((d) => d === 0)).toBe(true);
    world.settings.density = 0;
    for (let i = 0; i < 30; i++) world.step(0.1);
    expect(world.chunks).toHaveLength(0);
  });

  it('털면 쌓인 눈이 모두 떨어진다', () => {
    const world = new SnowWorld(grid, sequence(0.5), { ...quiet, density: 0.1 });
    world.sense(everywhere);
    world.step(0.1);
    world.shake();
    expect([...world.depth].every((d) => d === 0)).toBe(true);
    expect(world.chunks.length).toBeGreaterThan(0);
  });

  it('녹는 속도에 따라 쌓인 눈이 줄어든다', () => {
    const world = new SnowWorld(grid, sequence(0.5), { ...quiet, density: 0.1 });
    world.sense(everywhere);
    world.step(0.1);
    world.settings.density = 0;
    world.settings.meltRate = 1;
    for (let i = 0; i < 100; i++) world.step(0.1);
    expect([...world.depth].every((d) => d === 0)).toBe(true);
  });

  it('프레임이 느려도 얇은 사람 칸을 건너뛰지 않는다', () => {
    const world = new SnowWorld(grid, sequence(0.5), { ...quiet, density: 0.01 });
    // 8행만 사람이다. 눈송이는 5행에서 출발해 3초 동안 4행 넘게 내려간다.
    world.sense(everywhere.map((_, i) => (Math.floor(i / grid.cols) === 8 ? 1 : 0)));
    world.step(3);
    expect([...world.depth].slice(80, 90).some((d) => d > 0)).toBe(true);
  });

  it('기본 설정과 기본 난수로도 만들 수 있다', () => {
    const world = new SnowWorld(grid);
    world.step(0.016);
    expect(world.flakes.length).toBeGreaterThan(0);
  });
});
