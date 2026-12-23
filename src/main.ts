import './ui/style.css';
import { CaptureSheet } from './ui/capture-sheet';
import { renderControls } from './ui/controls';
import { find } from './ui/dom';
import { FlipButton } from './ui/flip-button';
import { IDLE_MS, IdleWatch } from './ui/idle';
import { showHelpHint } from './ui/help-hint';
import { Inputs } from './ui/inputs';
import { ModelLoader } from './ui/model';
import { Player } from './ui/player';
import { RecordButton } from './ui/record-button';
import { Scene } from './ui/scene';
import { animate, fitToScreen } from './ui/screen';
import { listenShareLink } from './ui/share-link';
import { StatusBoard } from './ui/status';
import { Toast } from './ui/toast';

const canvas = find(document, 'stage', HTMLCanvasElement);
const context = canvas.getContext('2d');
if (context === null) throw new Error('캔버스를 만들 수 없습니다.');

// 권한 안내 문구는 index.html 의 첫 화면에 이미 있다. 권한을 묻기 전에 그려져 있도록 하기 위해서다.
const toast = new Toast(find(document, 'toast', HTMLElement));
listenShareLink(find(document, 'share-link', HTMLButtonElement), toast);
showHelpHint(find(document, 'help-button', HTMLButtonElement), find(document, 'help', HTMLElement));
const retry = find(document, 'retry', HTMLButtonElement);
const board = new StatusBoard(
  {
    line: find(document, 'status', HTMLElement),
    text: find(document, 'status-text', HTMLElement),
    retry,
  },
  toast,
);
const loader = new ModelLoader(board);
retry.addEventListener('click', () => {
  loader.retry();
});
void loader.load();

const scene = new Scene(canvas, context);
fitToScreen(canvas, scene);
const player = new Player(scene, find(document, 'viewer', HTMLElement), loader);

// 카메라 권한을 기다리는 동안에도 파일을 불러오고 조절할 수 있게, 도구를 먼저 보여 준다.
renderControls(find(document, 'sliders', HTMLElement), scene);
find(document, 'controls', HTMLElement).hidden = false;
find(document, 'shake', HTMLButtonElement).addEventListener('click', () => {
  scene.shake();
});
animate((dt, now) => {
  player.draw(dt, now);
});

const recordButton = find(document, 'record', HTMLButtonElement);
const cameraButton = find(document, 'use-camera', HTMLButtonElement);
// 카메라가 돌아왔는데 전환 버튼이 보이지 않으면, 잃은 키보드 초점은 가까운 녹화 버튼으로 옮긴다.
const flip = new FlipButton(find(document, 'flip-camera', HTMLButtonElement), recordButton);
const inputs = new Inputs(
  { player, board, toast, flip, idle: new IdleWatch(window, IDLE_MS) },
  {
    file: find(document, 'file', HTMLInputElement),
    cameraButton,
  },
);
inputs.start();

const sheet = new CaptureSheet({
  dialog: find(document, 'capture-sheet', HTMLDialogElement),
  preview: find(document, 'capture-preview', HTMLElement),
  save: find(document, 'capture-save', HTMLButtonElement),
  download: find(document, 'capture-download', HTMLButtonElement),
  close: find(document, 'capture-close', HTMLButtonElement),
});
new RecordButton(
  {
    button: recordButton,
    time: find(document, 'record-time', HTMLElement),
    canvas,
    sheet,
    toast,
  },
  { inputs, scene },
);
