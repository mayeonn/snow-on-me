import type { Grid } from '../domain/grid';
import type { Frame } from '../vision/segmenter';
import type { Source, SourceHandlers } from './source';

const WIDTH = 640;
const HEIGHT = 480;
const MS_PER_SECOND = 1000;
const OPAQUE = 255;
/** 픽셀 하나의 값 수(RGBA)와, 그중 불투명도의 위치 */
const CHANNELS = 4;
const ALPHA = 3;

/** 타원. 좌표와 크기는 화면 높이에 대한 비율이고, x 는 가운데에서 잰다. */
interface Ellipse {
  readonly kind: 'ellipse';
  readonly x: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
}

/** 팔다리처럼 한쪽 끝에서 뻗은 둥근 막대. angle 은 위쪽에서 잰 기울기, swing 은 흔드는 폭(라디안). */
interface Limb {
  readonly kind: 'limb';
  readonly x: number;
  readonly y: number;
  readonly length: number;
  readonly width: number;
  readonly angle: number;
  readonly swing: number;
}

type Part = Ellipse | Limb;

/** 예시 사람의 몸. 뒤에 있는 것부터 그린다. */
const FIGURE: readonly Part[] = [
  { kind: 'ellipse', x: 0, y: 0.31, rx: 0.14, ry: 0.17 },
  { kind: 'limb', x: 0, y: 0.62, length: 0.2, width: 0.12, angle: 0, swing: 0 },
  { kind: 'ellipse', x: 0, y: 0.98, rx: 0.4, ry: 0.4 },
  { kind: 'limb', x: 0.3, y: 0.75, length: 0.38, width: 0.09, angle: -0.5, swing: 0.6 },
  { kind: 'limb', x: -0.3, y: 0.75, length: 0.36, width: 0.09, angle: 0.45, swing: 0 },
];

/** 흰 눈이 보이도록 배경은 회색 한 가지, 사람은 검정 실루엣으로만 그린다. */
const COLOR = { backdrop: '#c8c8c8', body: '#000', mask: '#fff' };
/** 몸이 좌우로 흔들리는 폭(화면 너비 비율)과 빠르기, 팔을 흔드는 빠르기(라디안/초) */
const SWAY = 0.05;
const SWAY_RATE = 0.5;
const WAVE_RATE = 1.1;

function drawPart(context: CanvasRenderingContext2D, part: Part, time: number): void {
  const x = part.x * HEIGHT;
  const y = part.y * HEIGHT;
  context.beginPath();
  if (part.kind === 'ellipse') {
    context.ellipse(x, y, part.rx * HEIGHT, part.ry * HEIGHT, 0, 0, 2 * Math.PI);
    context.fill();
    return;
  }
  const angle = part.angle + Math.sin(time * WAVE_RATE) * part.swing;
  context.lineWidth = part.width * HEIGHT;
  context.moveTo(x, y);
  context.lineTo(
    x + Math.sin(angle) * part.length * HEIGHT,
    y - Math.cos(angle) * part.length * HEIGHT,
  );
  context.stroke();
}

/** 몸을 color 로 그린다. */
function drawFigure(context: CanvasRenderingContext2D, time: number, color: string): void {
  context.save();
  context.translate(WIDTH / 2 + Math.sin(time * SWAY_RATE) * SWAY * WIDTH, 0);
  context.fillStyle = color;
  context.strokeStyle = color;
  context.lineCap = 'round';
  for (const part of FIGURE) drawPart(context, part, time);
  context.restore();
}

function context2d(canvas: HTMLCanvasElement, readBack = false): CanvasRenderingContext2D {
  const context = canvas.getContext('2d', { willReadFrequently: readBack });
  if (context === null) throw new Error('캔버스를 만들 수 없습니다.');
  return context;
}

function canvasOf(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/**
 * 카메라를 쓸 수 없을 때 보여 주는 예시 실루엣.
 * 사람 모양을 직접 그리므로, 어디가 사람인지 모델 없이 그림에서 바로 안다.
 */
export class DemoSource implements Source {
  readonly mirrored = false;
  /** 사람 모양을 직접 그리므로 모델이 필요 없다. */
  readonly mode = null;
  private readonly picture = canvasOf(WIDTH, HEIGHT);
  readonly frame: Frame = { source: this.picture, x: 0, y: 0, width: WIDTH, height: HEIGHT };
  private readonly mask = canvasOf(WIDTH, HEIGHT);
  /** 사람 모양을 격자 크기로 줄여 읽는 캔버스와 그 결과. 격자가 바뀔 때만 다시 잡는다. */
  private readonly cells = canvasOf(1, 1);
  private readonly cellsContext = context2d(this.cells, true);
  private confidence = new Float32Array(1);
  private frameRequest = 0;

  start(handlers: SourceHandlers): void {
    const next = (now: number): void => {
      this.render(now / MS_PER_SECOND);
      handlers.onFrame();
      this.frameRequest = requestAnimationFrame(next);
    };
    this.frameRequest = requestAnimationFrame(next);
  }

  /** 다음 프레임이 곧 오므로 따로 할 일이 없다. */
  refresh(): void {
    return;
  }

  /** 사람 모양 그림을 격자 크기로 줄여, 칸마다 덮인 정도를 신뢰도로 쓴다. */
  presence(grid: Grid): Float32Array {
    const { cols, rows } = grid;
    // 캔버스 크기를 넣으면 같은 값이어도 내용과 상태가 초기화되므로, 바뀔 때만 넣는다.
    if (this.cells.width !== cols || this.cells.height !== rows) {
      this.cells.width = cols;
      this.cells.height = rows;
      this.confidence = new Float32Array(cols * rows);
    }
    const context = this.cellsContext;
    context.clearRect(0, 0, cols, rows);
    context.drawImage(this.mask, 0, 0, cols, rows);
    const { data } = context.getImageData(0, 0, cols, rows);
    this.confidence.forEach((_, i) => {
      this.confidence[i] = (data[i * CHANNELS + ALPHA] ?? 0) / OPAQUE;
    });
    return this.confidence;
  }

  stop(): void {
    cancelAnimationFrame(this.frameRequest);
  }

  private render(time: number): void {
    const picture = context2d(this.picture);
    picture.fillStyle = COLOR.backdrop;
    picture.fillRect(0, 0, WIDTH, HEIGHT);
    drawFigure(picture, time, COLOR.body);
    const mask = context2d(this.mask);
    mask.clearRect(0, 0, WIDTH, HEIGHT);
    drawFigure(mask, time, COLOR.mask);
  }
}
