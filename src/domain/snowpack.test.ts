import { describe, expect, it } from 'vitest';
import { FULL, Snowpack } from './snowpack';
import { sequence } from '../test/random';

// 3x3 격자. 가운데 칸이 4번이다.
const grid = { cols: 3, rows: 3 };
const all = () => new Uint8Array(9).fill(1);

describe('Snowpack', () => {
  it('사람 칸에 내려앉은 눈은 가득 찬 블록이 된다', () => {
    const pack = new Snowpack(grid, sequence(0));
    pack.land(4, all());
    expect(pack.depth[4]).toBe(FULL);
  });

  it('가득 찬 칸에 내려앉은 눈은 이웃 사람 칸으로 흘러간다', () => {
    const pack = new Snowpack(grid, sequence(0));
    const occupied = all();
    pack.land(4, occupied);
    pack.land(4, occupied);
    // 첫 방향은 위쪽이다.
    expect(pack.depth[1]).toBe(FULL);
  });

  it('조금 녹은 칸에 내려앉은 눈도 이웃 사람 칸으로 흘러간다', () => {
    const pack = new Snowpack(grid, sequence(0));
    const occupied = all();
    pack.land(4, occupied);
    pack.melt(0.1);
    pack.land(4, occupied);
    expect(pack.depth[4]).toBeCloseTo(0.9);
    expect(pack.depth[1]).toBe(FULL);
  });

  it('반 넘게 녹은 칸에 내려앉은 눈은 그 칸을 다시 채운다', () => {
    const pack = new Snowpack(grid, sequence(0));
    const occupied = all();
    pack.land(4, occupied);
    pack.melt(0.6);
    pack.land(4, occupied);
    expect(pack.depth[4]).toBe(FULL);
    expect(pack.depth[1]).toBe(0);
  });

  it('막힌 방향은 건너뛰고 다음 방향으로 흘러간다', () => {
    const pack = new Snowpack(grid, sequence(0));
    const occupied = all();
    occupied[1] = 0;
    pack.land(4, occupied);
    pack.land(4, occupied);
    expect(pack.depth[1]).toBe(0);
    expect(pack.depth[3]).toBe(FULL);
  });

  it('흘러갈 이웃이 없으면 눈송이는 사라진다', () => {
    const pack = new Snowpack(grid, sequence(0.5));
    const occupied = new Uint8Array(9);
    occupied[4] = 1;
    pack.land(4, occupied);
    pack.land(4, occupied);
    expect([...pack.depth].filter((d) => d > 0)).toHaveLength(1);
  });

  it('사람이 없는 칸에는 쌓이지 않는다', () => {
    const pack = new Snowpack(grid, sequence(0));
    pack.land(4, new Uint8Array(9));
    expect(pack.depth[4]).toBe(0);
  });

  it('사람이 벗어난 칸의 눈만 비우고 돌려준다', () => {
    const pack = new Snowpack(grid, sequence(0));
    const occupied = all();
    pack.land(0, occupied);
    pack.land(8, occupied);
    occupied[0] = 0;
    expect(pack.release(occupied)).toEqual([{ index: 0, amount: FULL }]);
    expect(pack.depth[0]).toBe(0);
    expect(pack.depth[8]).toBe(FULL);
  });

  it('털면 모든 눈을 비운다', () => {
    const pack = new Snowpack(grid, sequence(0));
    pack.land(0, all());
    pack.land(8, all());
    expect(pack.shake()).toHaveLength(2);
    expect([...pack.depth].every((d) => d === 0)).toBe(true);
  });

  it('녹으면 줄어들고 0 아래로 내려가지 않는다', () => {
    const pack = new Snowpack(grid, sequence(0));
    pack.land(4, all());
    pack.melt(0.25);
    expect(pack.depth[4]).toBeCloseTo(0.75);
    pack.melt(2);
    expect(pack.depth[4]).toBe(0);
  });
});
