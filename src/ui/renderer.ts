import type { SnowWorld } from '../domain/world';
import type { Stage } from './stage';

/** 눈은 모두 흰색이고, 진하기는 globalAlpha 로 준다. 칸마다 색 문자열을 만들지 않기 위해서다. */
const SNOW = '#fff';
/** 눈송이의 가장 작은 크기와, 크기 차이의 폭(CSS px) */
const FLAKE_MIN = 1;
const FLAKE_RANGE = 1.8;
/** 눈송이 진하기의 기본값(0~1) */
export const DEFAULT_FLAKE_OPACITY = 0.9;

/** 한 프레임을 그린다. mirrored 면 거울처럼 좌우를 뒤집는다. */
export function drawScene(
  context: CanvasRenderingContext2D,
  source: CanvasImageSource,
  world: SnowWorld,
  view: { readonly stage: Stage; readonly mirrored: boolean; readonly flakeOpacity: number },
): void {
  const { stage, mirrored } = view;
  context.save();
  if (mirrored) {
    context.translate(stage.width, 0);
    context.scale(-1, 1);
  }
  context.drawImage(source, 0, 0, stage.width, stage.height);
  drawPack(context, world, stage);
  drawChunks(context, world, stage.cell);
  drawFlakes(context, world, stage.cell, view.flakeOpacity);
  context.restore();
}

/**
 * 쌓인 눈. 대부분인 가득 찬 칸은 경로 하나로 모아 한 번에 칠하고,
 * 녹는 중인 칸만 남은 양만큼 옅게 따로 칠한다.
 */
function drawPack(context: CanvasRenderingContext2D, world: SnowWorld, stage: Stage): void {
  const { cols } = world.grid;
  const { cell } = stage;
  context.fillStyle = SNOW;
  const at = (index: number): [number, number] => [
    (index % cols) * cell,
    Math.floor(index / cols) * cell,
  ];
  context.beginPath();
  world.depth.forEach((depth, index) => {
    if (depth <= 0) return;
    const [x, y] = at(index);
    if (depth >= 1) {
      context.rect(x, y, cell, cell);
      return;
    }
    context.globalAlpha = depth;
    context.fillRect(x, y, cell, cell);
  });
  context.globalAlpha = 1;
  context.fill();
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
