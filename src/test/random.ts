import type { Random } from '../domain/grid';

/** 주어진 값을 차례로, 끝나면 처음부터 다시 돌려주는 테스트용 난수. */
export function sequence(...values: number[]): Random {
  let next = 0;
  return () => {
    const value = values[next % values.length] ?? 0;
    next += 1;
    return value;
  };
}
