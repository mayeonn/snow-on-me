import type { SnowWorld } from '../domain/world';
import type { Frame } from '../vision/segmenter';
import type { Stage } from './stage';

/** 눈은 모두 흰색이고, 진하기는 globalAlpha 로 준다. 칸마다 색 문자열을 만들지 않기 위해서다. */
const SNOW = '#fff';
/** 눈송이의 가장 작은 크기와, 크기 차이의 폭(CSS px) */
const FLAKE_MIN = 1;
const FLAKE_RANGE = 1.8;
/** 쌓인 눈의 투명도 단계 수 */
const ALPHA_LEVELS = 10;
/** 눈송이 진하기의 기본값(0~1) */
export const DEFAULT_FLAKE_OPACITY = 0.8;

/** 한 프레임을 그린다. mirrored 면 거울처럼 좌우를 뒤집는다. */
export function drawScene(
  context: CanvasRenderingContext2D,
  frame: Frame,
  world: SnowWorld,
  view: { readonly stage: Stage; readonly mirrored: boolean; readonly flakeOpacity: number },
): void {
  const { stage, mirrored } = view;
  context.save();
  if (mirrored) {
    context.translate(stage.width, 0);
    context.scale(-1, 1);
  }
  const { source, x, y, width, height } = frame;
  context.drawImage(source, x, y, width, height, 0, 0, stage.width, stage.height);
  drawPack(context, world, stage);
  drawChunks(context, world, stage.cell);
  drawFlakes(context, world, stage.cell, view.flakeOpacity);
  context.restore();
}

/**
 * 쌓인 눈. 남은 양을 ALPHA_LEVELS 단계의 투명도로 묶어, 단계마다 경로 하나로 한 번에 칠한다.
 * 녹기를 켜면 거의 모든 칸이 조금씩 녹는 중이라, 칸마다 따로 칠하지 않기 위해서다.
 */
function drawPack(context: CanvasRenderingContext2D, world: SnowWorld, stage: Stage): void {
  const { cols } = world.grid;
  const { cell } = stage;
  const paths = Array.from({ length: ALPHA_LEVELS }, () => new Path2D());
  world.depth.forEach((depth, index) => {
    if (depth <= 0) return;
    const level = Math.min(Math.ceil(depth * ALPHA_LEVELS), ALPHA_LEVELS) - 1;
    paths[level]?.rect((index % cols) * cell, Math.floor(index / cols) * cell, cell, cell);
  });
  context.fillStyle = SNOW;
  paths.forEach((path, level) => {
    context.globalAlpha = (level + 1) / ALPHA_LEVELS;
    context.fill(path);
  });
  context.globalAlpha = 1;
}

function drawChunks(context: CanvasRenderingContext2D, world: SnowWorld, cell: number): void {
  context.fillStyle = SNOW;
  for (const chunk of world.chunks) {
    context.globalAlpha = chunk.amount;
    context.fillRect(chunk.x * cell, chunk.y * cell, cell, cell);
  }
  context.globalAlpha = 1;
}

function drawFlakes(
  context: CanvasRenderingContext2D,
  world: SnowWorld,
  cell: number,
  opacity: number,
): void {
  context.fillStyle = SNOW;
  context.globalAlpha = opacity;
  for (const flake of world.flakes) {
    const size = FLAKE_MIN + flake.size * FLAKE_RANGE;
    context.fillRect(flake.x * cell, flake.y * cell, size, size);
  }
  context.globalAlpha = 1;
}
