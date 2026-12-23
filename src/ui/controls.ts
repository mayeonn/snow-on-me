import { CELL_STEP, MAX_CELL, MIN_CELL } from './defaults';
import type { Scene } from './scene';

interface Slider {
  /** 크게 보이는 영어 이름 */
  readonly name: string;
  /** 그 아래 작게 보이는 한국어 이름 */
  readonly hint: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly format: (value: number) => string;
  readonly get: (scene: Scene) => number;
  readonly set: (scene: Scene, value: number) => void;
}

const PERCENT = 100;
const percent = (v: number): string => `${String(Math.round(v * PERCENT))}%`;

/** 조절 슬라이더. 범위, 표시 형식, 바꾸는 값을 이 표에 둔다. 블록 크기의 범위는 기본값 계산과 함께 defaults.ts 에 둔다. */
const SLIDERS: readonly Slider[] = [
  {
    name: 'Snowfall',
    hint: '눈 양',
    min: 0.1,
    max: 1.6,
    step: 0.1,
    format: (v) => `${v.toFixed(1)}×`,
    get: (scene) => scene.settings.density,
    set: (scene, v) => {
      scene.setDensity(v);
    },
  },
  {
    name: 'Block size',
    hint: '블록 크기',
    min: MIN_CELL,
    max: MAX_CELL,
    step: CELL_STEP,
    format: (v) => `${String(v)}px`,
    get: (scene) => scene.cell,
    set: (scene, v) => {
      scene.setCell(v);
    },
  },
  {
    name: 'Stickiness',
    hint: '달라붙는 정도',
    min: 0.05,
    max: 0.6,
    step: 0.05,
    format: percent,
    get: (scene) => scene.settings.stickiness,
    set: (scene, v) => {
      scene.setStickiness(v);
    },
  },
  {
    name: 'Melt',
    hint: '녹는 속도',
    min: 0,
    max: 1,
    step: 0.1,
    format: (v) => (v === 0 ? 'off' : v.toFixed(1)),
    get: (scene) => scene.settings.meltRate,
    set: (scene, v) => {
      scene.setMeltRate(v);
    },
  },
  {
    name: 'Flake opacity',
    hint: '눈송이 진하기',
    min: 0.2,
    max: 1,
    step: 0.1,
    format: percent,
    get: (scene) => scene.flakeOpacity,
    set: (scene, v) => {
      scene.setFlakeOpacity(v);
    },
  },
];

function text(tag: 'span' | 'small' | 'output', content: string): HTMLElement {
  const element = document.createElement(tag);
  element.textContent = content;
  return element;
}

/**
 * 슬라이더 하나. 보조 기술에는 이름과 한국어 설명을 이름으로, 화면에 보이는 값("20%")을 값으로 읽힌다.
 * 화면의 값 표시는 이름에 섞이지 않게 뺀다. 돌려준 sync 는 장면의 값을 다시 읽어 표시를 맞춘다.
 */
function createSlider(
  slider: Slider,
  scene: Scene,
  index: number,
): { readonly label: HTMLLabelElement; readonly sync: () => void } {
  const input = document.createElement('input');
  input.type = 'range';
  input.min = String(slider.min);
  input.max = String(slider.max);
  input.step = String(slider.step);
  input.valueAsNumber = slider.get(scene);
  const name = text('span', slider.name);
  name.lang = 'en';
  name.id = `slider-${String(index)}-name`;
  const hint = text('small', slider.hint);
  hint.id = `slider-${String(index)}-hint`;
  input.setAttribute('aria-labelledby', `${name.id} ${hint.id}`);
  const value = text('output', '');
  value.ariaHidden = 'true';
  const show = (): void => {
    const formatted = slider.format(input.valueAsNumber);
    value.textContent = formatted;
    input.ariaValueText = formatted;
    // 트랙을 지금 값까지 채운다(style.css 의 --fill).
    const fill = (input.valueAsNumber - slider.min) / (slider.max - slider.min);
    input.style.setProperty('--fill', String(fill));
  };
  show();
  input.addEventListener('input', () => {
    slider.set(scene, input.valueAsNumber);
    show();
  });
  const label = document.createElement('label');
  label.append(name, value, hint, input);
  const sync = (): void => {
    input.valueAsNumber = slider.get(scene);
    show();
  };
  return { label, sync };
}

/**
 * container 안에 장면을 조절하는 슬라이더들을 만든다.
 * 고르기 전의 기본값은 화면에 따라 바뀌므로, 바뀌면('defaultschange') 표시를 장면에 맞춘다.
 */
export function renderControls(container: HTMLElement, scene: Scene): void {
  const sliders = SLIDERS.map((slider, index) => createSlider(slider, scene, index));
  container.replaceChildren(...sliders.map(({ label }) => label));
  scene.addEventListener('defaultschange', () => {
    for (const { sync } of sliders) sync();
  });
}
