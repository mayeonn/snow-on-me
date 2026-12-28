/** 기기에 따라 달라지는 카메라 동작. 카메라에 관한 기기 판별은 여기서만 하고, 나머지는 이 값만 본다. */
export interface CameraPolicy {
  /**
   * 화면을 떠나면 놓고 돌아오면 다시 켠다. 끊기면 놓고, Camera 를 누를 때까지 다시 켜지 않는다.
   * Android 에서는 한 앱이 카메라를 쥐고 있으면 옮겨 간 브라우저가 쓰지 못할 수 있기 때문이다.
   */
  readonly yields: boolean;
  /** 끊김을 알리지 않고 화면만 멈추는 일이 있어, 새 화면이 오는지 직접 확인한다. */
  readonly watchFrames: boolean;
}

export function cameraPolicy(userAgent: string): CameraPolicy {
  const android = /Android/i.test(userAgent);
  return { yields: android, watchFrames: android };
}
