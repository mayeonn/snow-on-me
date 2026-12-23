#!/usr/bin/env bash
# 작업을 끝내기 전에 npm run check를 돌리고, 실패하면 끝내지 못하게 한다.
set -uo pipefail

active=$(node -e 'let s="";process.stdin.on("data",(d)=>(s+=d)).on("end",()=>{try{process.stdout.write(String(JSON.parse(s).stop_hook_active??false))}catch{}})')
# 같은 실패로 무한히 반복하지 않도록 두 번째 시도는 통과시킨다. 최종 게이트는 CI다.
if [ "$active" = "true" ]; then exit 0; fi

cd "$CLAUDE_PROJECT_DIR" || exit 0
# 바뀐 파일이 없거나 의존성이 설치되지 않았으면 검사할 것이 없다.
if [ -z "$(git status --porcelain)" ] || [ ! -d node_modules ]; then exit 0; fi

if ! out=$(npm run --silent check 2>&1); then
  echo "npm run check 실패:" >&2
  echo "$out" | tail -40 >&2
  exit 2
fi
exit 0
