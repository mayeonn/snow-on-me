import { describe, expect, it } from 'vitest';
import { centerCrop } from './crop';

describe('가운데 자르기', () => {
  it('넓은 그림은 양옆을 잘라 비율을 맞춘다', () => {
    expect(centerCrop(1280, 720, 9 / 16)).toEqual({ x: 438, y: 0, width: 405, height: 720 });
  });

  it('높은 그림은 위아래를 잘라 비율을 맞춘다', () => {
    expect(centerCrop(720, 1280, 16 / 9)).toEqual({ x: 0, y: 438, width: 720, height: 405 });
  });

  it('비율이 같으면 그대로 둔다', () => {
    expect(centerCrop(720, 1280, 9 / 16)).toEqual({ x: 0, y: 0, width: 720, height: 1280 });
  });
});
