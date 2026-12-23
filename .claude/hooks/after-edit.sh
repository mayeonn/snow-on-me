#!/usr/bin/env bash
# 고친 파일을 포맷하고, 린트 위반이 있으면 Claude에게 돌려준다.
set -uo pipefail

file=$(node -e 'let s="";process.stdin.on("data",(d)=>(s+=d)).on("end",()=>{try{process.stdout.write(JSON.parse(s).tool_input?.file_path??"")}catch{}})')
if [ -z "$file" ] || [ ! -f "$file" ]; then exit 0; fi

cd "$CLAUDE_PROJECT_DIR" || exit 0
npx prettier --write --ignore-unknown "$file" >/dev/null 2>&1

case "$file" in
  *.ts | *.js)
    if ! out=$(npx eslint --max-warnings 0 --no-warn-ignored "$file" 2>&1); then
      echo "$out" >&2
      exit 2
    fi
    ;;
esac
exit 0
