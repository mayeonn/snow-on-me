/**
 * 카메라 쪽 상태. 카메라를 끄고 켜는 일은 모두 이 상태와 아래 표로만 정한다.
 * - opening: 카메라를 여는 중. 화면은 이전 그대로다.
 * - live: 카메라가 켜져 화면에 보인다(잠시 멈춤 포함). 조작이 없는 시간은 이 상태에서만 센다.
 * - resting: 조작이 오래 없어 카메라를 껐다. 마지막 화면을 멈춘 채 둔다.
 * - picking: 카메라 쪽 상태에서 Open을 눌러 카메라를 끄고 파일 창을 띄웠다. 마지막 화면을 멈춘 채 둔다.
 * - away: 카메라와 상관없다. 파일이나 예시 실루엣을 보고 있거나, 아직 아무것도 열지 않았다(처음).
 */
export type CameraPhase = 'opening' | 'live' | 'resting' | 'picking' | 'away';

/**
 * 카메라 상태를 바꿀 수 있는 계기.
 * - idle: 켜진 뒤 조작 없이 정한 시간이 지났다.
 * - interact: 화면이나 버튼을 눌렀거나 키를 눌렀다(수정 키만 누른 것은 빼고). Open, Camera 버튼은 각자의 계기로만 센다.
 * - open: Open을 눌렀다.
 * - file-shown: 고른 파일을 화면에 올렸다.
 * - pick-ended: 파일 창을 취소했거나, 고른 파일을 열 수 없다.
 * - camera: Camera 버튼을 눌렀다.
 * - flip: 전면·후면 전환 버튼을 눌렀다.
 * - opened / failed: 연 카메라를 화면에 올렸다 / 카메라를 열지 못했다.
 * - ended: 쓰던 카메라가 끊겼다.
 */
export type CameraTrigger =
  | 'idle'
  | 'interact'
  | 'open'
  | 'file-shown'
  | 'pick-ended'
  | 'camera'
  | 'flip'
  | 'opened'
  | 'failed'
  | 'ended';

/**
 * 전이에서 할 일.
 * - open-camera: 쓰던 쪽 카메라를 새로 연다.
 * - flip: 반대쪽 카메라로 바꿔 연다.
 * - rest: 카메라를 끄고 쉬는 중으로 마지막 화면을 둔다.
 * - pick: 카메라를 끄고(여는 중이면 그 요청을 버리고) 마지막 화면을 둔다.
 * 파일과 예시를 보여 주거나 실패를 알리는 일은 그 계기를 만든 쪽이 이미 했다.
 */
export type CameraAction = 'none' | 'open-camera' | 'flip' | 'rest' | 'pick';

export interface CameraStep {
  readonly phase: CameraPhase;
  readonly action: CameraAction;
}

const to = (phase: CameraPhase, action: CameraAction = 'none'): CameraStep => ({ phase, action });

/** 상태×계기 표(#20). 표에 없는 칸은 상태를 그대로 두고 아무것도 하지 않는다. */
const TABLE: Readonly<Record<CameraPhase, Partial<Record<CameraTrigger, CameraStep>>>> = {
  opening: {
    open: to('picking', 'pick'),
    camera: to('opening', 'open-camera'),
    opened: to('live'),
    failed: to('away'),
  },
  live: {
    idle: to('resting', 'rest'),
    open: to('picking', 'pick'),
    flip: to('opening', 'flip'),
    ended: to('away'),
  },
  resting: {
    interact: to('opening', 'open-camera'),
    open: to('picking', 'pick'),
    camera: to('opening', 'open-camera'),
  },
  picking: {
    'file-shown': to('away'),
    'pick-ended': to('opening', 'open-camera'),
    camera: to('opening', 'open-camera'),
  },
  away: {
    camera: to('opening', 'open-camera'),
  },
};

/** 지금 상태에서 계기가 오면 다음 상태와 할 일을 돌려준다. */
export function stepCamera(phase: CameraPhase, trigger: CameraTrigger): CameraStep {
  return TABLE[phase][trigger] ?? to(phase);
}
