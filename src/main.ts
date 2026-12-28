import './ui/style.css';
import { inject } from '@vercel/analytics';
import { BrowserExit } from './ui/browser-exit';
import { cameraPolicy } from './ui/camera-policy';
import { CaptureSheet } from './ui/capture-sheet';
import { renderControls } from './ui/controls';
import { find } from './ui/dom';
import { exportRoute } from './ui/export-route';
import { deviceStore, HelpGuide } from './ui/help-guide';
import { chainRotateTip } from './ui/rotate-tip';
import { FlipButton } from './ui/flip-button';
import { IDLE_MS, IdleWatch } from './ui/idle';
import { Inputs } from './ui/inputs';
import { ModelLoader } from './ui/model';
import { canTurnToLandscape } from './ui/orientation';
import { Player } from './ui/player';
import { RecordButton } from './ui/record-button';
import { Scene } from './ui/scene';
import { animate, fitToScreen } from './ui/screen';
import { listenShareLink } from './ui/share-link';
import { StatusBoard } from './ui/status';
import { Toast } from './ui/toast';

if (import.meta.env.PROD) {
  inject({
    beforeSend: (event) => {
      const url = new URL(event.url);
      url.search = '';
      url.hash = '';
      return { ...event, url: url.toString() };
    },
  });
}

const canvas = find(document, 'stage', HTMLCanvasElement);
const context = canvas.getContext('2d');
if (context === null) throw new Error('캔버스를 만들 수 없습니다.');

// 권한 안내 문구는 index.html 의 첫 화면에 이미 있다. 권한을 묻기 전에 그려져 있도록 하기 위해서다.
const toast = new Toast(find(document, 'toast', HTMLElement));
listenShareLink(find(document, 'share-link', HTMLButtonElement), toast);
const retry = find(document, 'retry', HTMLButtonElement);
const board = new StatusBoard(
  {
    line: find(document, 'status', HTMLElement),
    text: find(document, 'status-text', HTMLElement),
    retry,
  },
  toast,
);
// 처음 온 기기라면 도움말을 띄우기 전부터 안내 토스트를 미뤄야 하므로, 입력과 모델보다 먼저 만든다.
const helpGuide = new HelpGuide({
  help: find(document, 'help', HTMLElement),
  hints: board,
  store: deviceStore(),
});
if (helpGuide.first) chainRotateTip(board, toast, canTurnToLandscape);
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
const flip = new FlipButton(find(document, 'flip-camera', HTMLButtonElement));
const policy = cameraPolicy(navigator.userAgent);
const inputs = new Inputs(
  { player, board, toast, flip, idle: new IdleWatch(window, IDLE_MS), policy },
  {
    file: find(document, 'file', HTMLInputElement),
    cameraButton,
    // 카메라가 화면에 올라 Camera 버튼이나 전환 버튼이 숨으면, 잃은 키보드 초점은 가까운 녹화 버튼으로 옮긴다.
    focusFallback: recordButton,
  },
);
// 보이는 입력이 바뀔 때마다 알린다. 카메라 권한을 정했는지는 helpGuide 가 판단한다.
inputs.addEventListener('shown', () => {
  helpGuide.welcome(inputs.shown);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) inputs.leave();
  else inputs.comeBack();
});
window.addEventListener('pagehide', () => {
  inputs.leave();
});

const exit = new BrowserExit(toast, {
  leaving: () => {
    inputs.handOver();
  },
  stay: () => {
    if (!document.hidden && inputs.shown === null) inputs.start();
  },
});

const sheet = new CaptureSheet({
  dialog: find(document, 'capture-sheet', HTMLDialogElement),
  preview: find(document, 'capture-preview', HTMLElement),
  status: find(document, 'capture-status', HTMLElement),
  save: find(document, 'capture-save', HTMLButtonElement),
  download: find(document, 'capture-download', HTMLButtonElement),
  close: find(document, 'capture-close', HTMLButtonElement),
});

const route = exportRoute(canvas);
find(document, 'export-note', HTMLElement).hidden = route !== 'unsupported';
// 옮겨 갈 브라우저가 카메라를 쓸 수 있게, 안내를 띄울 때는 카메라를 켜지 않는다.
if (route === 'leave') {
  inputs.wait();
  exit.show();
} else {
  inputs.start();
}
new RecordButton(
  {
    button: recordButton,
    time: find(document, 'record-time', HTMLElement),
    canvas,
    sheet,
    toast,
    exit,
  },
  { inputs, scene },
);
