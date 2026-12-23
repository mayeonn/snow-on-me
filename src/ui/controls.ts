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

/** 조절 슬라이더. 범위, 표시 형식, 바꾸는 값이 이 표에만 있다. */
const SLIDERS: readonly Slider[] = [
  {
    name: 'Snowfall',
    hint: '눈 양',
    min: 0.1,
    max: 1.6,
    step: 0.1,
    format: (v) => `${v.toFixed(1)}×`,
    get: (scene) => scene.settings.density,
    set: (scene, v) => (scene.settings.density = v),
  },
  {
    name: 'Block size',
    hint: '블록 크기',
    min: 4,
    max: 16,
    step: 2,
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
    set: (scene, v) => (scene.settings.stickiness = v),
  },
  {
    name: 'Melt',
    hint: '녹는 속도',
    min: 0,
    max: 1,
    step: 0.1,
    format: (v) => (v === 0 ? 'off' : v.toFixed(1)),
    get: (scene) => scene.settings.meltRate,
    set: (scene, v) => (scene.settings.meltRate = v),
  },
  {
    name: 'Flake opacity',
    hint: '눈송이 진하기',
    min: 0.2,
    max: 1,
    step: 0.1,
    format: percent,
    get: (scene) => scene.flakeOpacity,
    set: (scene, v) => (scene.flakeOpacity = v),
  },
];

function text(tag: 'span' | 'small' | 'output', content: string): HTMLElement {
  const element = document.createElement(tag);
  element.textContent = content;
  return element;
}

/**
 * 슬라이더 하나. 보조 기술에는 이름과 한국어 설명을 이름으로, 화면에 보이는 값("20%")을 값으로 읽힌다.
 * 화면의 값 표시는 이름에 섞이지 않게 뺀다.
 */
function createSlider(slider: Slider, scene: Scene, index: number): HTMLLabelElement {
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
  };
  show();
  input.addEventListener('input', () => {
    slider.set(scene, input.valueAsNumber);
    show();
  });
  const label = document.createElement('label');
  label.append(name, value, hint, input);
  return label;
}

/** container 안에 장면을 조절하는 슬라이더들을 만든다. */
export function renderControls(container: HTMLElement, scene: Scene): void {
  container.replaceChildren(...SLIDERS.map((slider, index) => createSlider(slider, scene, index)));
}
