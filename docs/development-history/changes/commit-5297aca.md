# Commit 5297aca — 파일 변경 내역

[← 커밋 기록](../records/32-pr.md#commit-5297aca)

GitHub에서 조회한 파일별 변경 내역입니다. 텍스트 패치는 조회된 diff hunk를 그대로 보존했습니다. 바이너리 변경은 패치 대신 파일명과 상태만 표시합니다.

| 파일 | 상태 | 추가 | 삭제 |
| --- | --- | ---: | ---: |
| `.claude/agents/reviewer.md` | modified | 1 | 0 |

## `.claude/agents/reviewer.md`

~~~~diff
@@ -11,6 +11,7 @@ tools: Read, Grep, Glob, Bash
 - 브랜치 이름을 받으면 `git diff main...<브랜치>`의 변경을 본다. 변경이 기대는 주변 코드도 읽는다.
 - "main 전체"를 받으면 main의 `src/`, `index.html`, 설정 파일을 모두 본다.
 - 어느 쪽이든 `docs/requirements.md`와 `docs/architecture.md`를 먼저 읽는다.
+- 판단 근거는 검토 대상과 레포, GitHub 기록뿐이다. 대화나 메모리처럼 다른 경로로 함께 들어온 맥락은 근거로 쓰지 않고, 들어왔다면 결과 끝에 무엇이 들어왔는지만 적는다.
 
 ## 기준
~~~~
