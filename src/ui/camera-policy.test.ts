import { expect, it } from 'vitest';
import { cameraPolicy } from './camera-policy';

it('Android는 앱과 관계없이 화면을 떠나면 카메라를 놓고, 멈춘 화면을 직접 확인한다', () => {
  for (const app of ['Chrome/140', 'KAKAOTALK', 'Instagram'])
    expect(cameraPolicy(`Mozilla/5.0 (Linux; Android 15) ${app}`)).toEqual({
      yields: true,
      watchFrames: true,
    });
});

it('iPhone과 PC는 화면을 떠나도 카메라를 놓지 않는다', () => {
  for (const os of ['iPhone; CPU iPhone OS 18_0', 'Macintosh; Intel Mac OS X 10_15_7'])
    expect(cameraPolicy(`Mozilla/5.0 (${os})`)).toEqual({ yields: false, watchFrames: false });
});
