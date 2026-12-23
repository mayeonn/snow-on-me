/** 이 기기에서 도움말을 한 번이라도 열었는지 기억하는 키 */
const SEEN_KEY = 'snow-on-me:help-seen';

/**
 * 도움말을 아직 열어 보지 않았으면 도움말 버튼을 몇 초마다 살짝 흔든다(hint 클래스).
 * 한 번 열면 효과를 거두고, 이 기기에서는 다시 보이지 않는다.
 * 저장소를 쓸 수 없는 브라우저(사생활 보호 모드 등)에서는 기억하지 못해 다음 방문에 다시 보인다.
 */
export function showHelpHint(button: HTMLElement, help: HTMLElement): void {
  if (readSeen()) return;
  button.classList.add('hint');
  help.addEventListener(
    'toggle',
    () => {
      button.classList.remove('hint');
      writeSeen();
    },
    { once: true },
  );
}

function readSeen(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) !== null;
  } catch {
    return false;
  }
}

function writeSeen(): void {
  try {
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    // 기억하지 못해도 이번 방문에서는 효과를 거뒀으므로 그대로 둔다.
  }
}
