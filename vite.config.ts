import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { ASKING_TEXT } from './src/ui/messages';

function read(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8');
}

/** 배포 환경과 같은 보안 헤더. 기준은 vercel.json 하나다. */
const securityHeaders = Object.fromEntries(
  (
    JSON.parse(read('vercel.json')) as {
      headers: { headers: { key: string; value: string }[] }[];
    }
  ).headers.flatMap((rule) => rule.headers.map(({ key, value }) => [key, value])),
);

/** 스크립트가 돌기 전 첫 화면에도 권한 안내가 보이도록 index.html 에 문구를 넣는다. */
function askingText(): Plugin {
  return {
    name: 'asking-text',
    transformIndexHtml: (html) => html.replace('%ASKING_TEXT%', ASKING_TEXT),
  };
}

/** 사이트와 함께 배포하는 서드파티 코드, 글꼴, 모델과 그 라이선스 파일(레포 루트 기준 경로) */
const THIRD_PARTY: Record<string, readonly string[]> = {
  '@mediapipe/tasks-vision': [
    'node_modules/@mediapipe/tasks-vision/LICENSE',
    'node_modules/@mediapipe/tasks-vision/NOTICE',
  ],
  '@vercel/analytics': ['node_modules/@vercel/analytics/LICENSE'],
  pretendard: ['node_modules/pretendard/dist/LICENSE.txt'],
  'selfie_segmenter.tflite': ['src/vision/selfie_segmenter.LICENSE'],
};

/** 함께 배포하는 서드파티의 라이선스 원문을 사이트에 싣는다. */
function thirdPartyNotices(): Plugin {
  const text = Object.entries(THIRD_PARTY)
    .flatMap(([name, files]) => [name, ...files.map((file) => read(file))])
    .join('\n\n');
  return {
    name: 'third-party-notices',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'third-party-notices.txt',
        source: text,
      });
    },
  };
}

export default defineConfig({
  plugins: [askingText(), thirdPartyNotices()],
  // 화면 배치 경계를 @custom-media 로 한 번만 정의하고 이름으로 쓰기 위해 Lightning CSS 로 CSS 를 처리한다.
  css: { transformer: 'lightningcss', lightningcss: { drafts: { customMedia: true } } },
  // 개발 서버는 스타일을 인라인으로 넣어서 이 헤더를 쓰면 화면이 깨진다. 빌드 결과를 띄우는 preview 에만 쓴다.
  preview: { headers: securityHeaders },
  test: {
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/domain/**/*.ts'],
      exclude: ['**/*.test.ts'],
      thresholds: { lines: 90, functions: 90, branches: 90, statements: 90 },
    },
  },
});
