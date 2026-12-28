import { describe, expect, it } from 'vitest';
import { stepCamera, type CameraPhase, type CameraTrigger } from './camera-life';

const TRIGGERS: readonly CameraTrigger[] = [
  'idle',
  'interact',
  'open',
  'file-shown',
  'pick-ended',
  'camera',
  'flip',
  'opened',
  'failed',
  'ended',
  'leave',
  'release',
];

/** #20의 상태×계기 표. "–"는 상태를 그대로 두고 아무것도 하지 않는 칸이다. 칸은 "다음 상태 / 할 일"이다. */
const EXPECTED: Record<CameraPhase, Record<CameraTrigger, string>> = {
  opening: {
    idle: '–',
    interact: '–',
    open: 'picking / drop',
    'file-shown': '–',
    'pick-ended': '–',
    camera: 'opening / open-camera',
    flip: '–',
    opened: 'live / none',
    failed: 'away / none',
    ended: '–',
    leave: 'resting / drop',
    release: 'away / release',
  },
  live: {
    idle: 'resting / rest',
    interact: '–',
    open: 'picking / drop',
    'file-shown': '–',
    'pick-ended': '–',
    camera: '–',
    flip: 'opening / flip',
    opened: '–',
    failed: '–',
    ended: 'away / none',
    leave: 'resting / drop',
    release: 'away / release',
  },
  resting: {
    idle: '–',
    interact: 'opening / open-camera',
    open: 'picking / drop',
    'file-shown': '–',
    'pick-ended': '–',
    camera: 'opening / open-camera',
    flip: '–',
    opened: '–',
    failed: 'away / none',
    ended: '–',
    leave: '–',
    release: 'away / release',
  },
  picking: {
    idle: '–',
    interact: '–',
    open: '–',
    'file-shown': 'away / none',
    'pick-ended': 'opening / open-camera',
    camera: 'opening / open-camera',
    flip: '–',
    opened: '–',
    failed: '–',
    ended: '–',
    leave: '–',
    release: '–',
  },
  away: {
    idle: '–',
    interact: '–',
    open: '–',
    'file-shown': '–',
    'pick-ended': '–',
    camera: 'opening / open-camera',
    flip: '–',
    opened: '–',
    failed: '–',
    ended: '–',
    leave: '–',
    release: '–',
  },
};

const PHASES = Object.keys(EXPECTED) as CameraPhase[];
const cells = PHASES.flatMap((phase) =>
  TRIGGERS.map((trigger) => [phase, trigger, EXPECTED[phase][trigger]] as const),
);

describe('카메라 상태×계기 표', () => {
  it.each(cells)('%s 에서 %s → %s', (phase, trigger, expected) => {
    const { phase: next, action } = stepCamera(phase, trigger);
    const actual = next === phase && action === 'none' ? '–' : `${next} / ${action}`;
    expect(actual).toBe(expected);
  });
});
