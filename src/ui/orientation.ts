import type { VideoSource } from './video-source';

/** 찍는 방향. 비율은 가로 16:9, 세로 9:16 한 가지다. */
type Orientation = 'landscape' | 'portrait';

const LONG_SIDE = 16;
const SHORT_SIDE = 9;
const ASPECT: Record<Orientation, number> = {
  landscape: LONG_SIDE / SHORT_SIDE,
  portrait: SHORT_SIDE / LONG_SIDE,
};

/** 화면(기기)의 방향. 창의 모양이 아니라 기기 화면이 세로로 놓였는지를 본다. */
export function screenOrientation(type: OrientationType): Orientation {
  return type.startsWith('portrait') ? 'portrait' : 'landscape';
}

/** 기기를 돌려 가로로 찍는 법을 알려 줄 상태인지. 터치 기기(폰, 태블릿)를 세로로 들고 있을 때다. */
export function canTurnToLandscape(): boolean {
  return (
    matchMedia('(pointer: coarse)').matches &&
    screenOrientation(screen.orientation.type) === 'portrait'
  );
}

/**
 * 카메라 영상을 화면 방향의 비율로 잘라 쓰게 한다. 폰을 돌려 화면 방향이 바뀌면 다시 맞춘다.
 * 돌려받은 함수로 그만 따른다.
 */
export function followScreen(camera: VideoSource): () => void {
  const apply = (): void => {
    camera.setAspect(ASPECT[screenOrientation(screen.orientation.type)]);
  };
  apply();
  screen.orientation.addEventListener('change', apply);
  return () => {
    screen.orientation.removeEventListener('change', apply);
  };
}
