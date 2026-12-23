import { describe, expect, it } from 'vitest';
import { sampleGrid } from './sample';

describe('sampleGrid', () => {
  it('칸 가운데에 해당하는 마스크 값을 쓴다', () => {
    // 4x2 마스크: 오른쪽 절반만 사람이다.
    const mask = { data: [0, 0, 1, 1, 0, 0, 1, 1], width: 4, height: 2 };
    expect([...sampleGrid(mask, 2, 1)]).toEqual([0, 1]);
  });

  it('격자가 마스크보다 촘촘해도 칸마다 값이 있다', () => {
    const mask = { data: [0.2, 0.8], width: 2, height: 1 };
    expect([...sampleGrid(mask, 4, 2)].map((v) => v.toFixed(1))).toEqual([
      '0.2',
      '0.2',
      '0.8',
      '0.8',
      '0.2',
      '0.2',
      '0.8',
      '0.8',
    ]);
  });
});
