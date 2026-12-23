# 개발 기록

이 문서는 최초 공개 이전에 작성된 PR·이슈·댓글과 코드 변경 내역을 정리한 아카이브입니다. 현재 저장소에서 과거 PR을 다시 생성하거나 작업 시각을 재현한 기록이 아닙니다. 원본의 번호·제목·작성 주체·기술적 논의·상태·조회된 이벤트 순서를 보존했습니다.

원본 `main`과 공개 이식 커밋의 대응 및 공개를 위해 달라진 파일은 [공개 이식 기록](../publication-migration.md)에 정리했습니다.

- PR 19건 (머지 18건, 미머지 종료 1건), 일반 이슈 15건 (미해결 4건)
- PR 내부 커밋 125건, [main 커밋 19건](main-commits.md)
- GitHub 계정에 게시된 일반 댓글 15건 (Vercel 자동 배포 봇 18건은 본문 생략)
- PR 파일 변경 기록 295건 중 텍스트 패치 290건, 바이너리 변경 5건
- 본문·댓글에서 참조한 커밋 12건의 상세 파일 변경 내역

원본 활동 시각, 개인 이메일, 비공개 Claude 세션 링크는 생략했습니다. 과거 README 변경 패치 중 활동 날짜가 포함된 한 곳도 생략 표시를 남겼습니다. 원본의 Claude Code 표기는 유지했고 이슈·커밋 참조는 아카이브 내 링크로 연결했습니다. 본문과 댓글은 조회 시점의 최종 버전입니다. 전체 본문 수정 이력과 force push로 사라진 커밋의 전체 내용은 포함하지 않으며, 조회 가능한 force push 이벤트는 타임라인에 표시했습니다. 원본 해시는 참고용 식별자로 현재 Git 이력과는 별개입니다.

## 기록 목록

| 번호 | 종류 | 제목 | 원본 상태 |
| ---: | --- | --- | --- |
| 1 | PR | [feat: 눈 시뮬레이션](records/01-pr.md) | 머지 완료 |
| 2 | PR | [feat: 카메라 위에 눈 쌓기](records/02-pr.md) | 머지 완료 |
| 3 | PR | [feat: 화면과 조절 UI](records/03-pr.md) | 머지 완료 |
| 4 | PR | [feat: 영상·사진 열기와 예시 실루엣](records/04-pr.md) | 머지 완료 |
| 5 | Issue | [코드 리뷰: main 전체](records/05-issue.md) | 종료 |
| 6 | PR | [refactor: 코드 리뷰 반영](records/06-pr.md) | 머지 완료 |
| 7 | Issue | [카메라 전환과 화면 방향 버튼](records/07-issue.md) | 종료 |
| 8 | Issue | [조절값 기본값과 단계 조정](records/08-issue.md) | 종료 |
| 9 | PR | [fix: 카메라를 못 쓰게 되면 보던 것을 지키거나 예시로 바꾸기](records/09-pr.md) | 머지 완료 |
| 10 | PR | [feat: 녹는 속도 기본값과 블록 크기 단계 조정](records/10-pr.md) | 머지 완료 |
| 11 | PR | [feat: 카메라 전환과 화면 방향 버튼](records/11-pr.md) | 머지 완료 |
| 12 | PR | [feat: 녹화 버튼으로 영상 찍기](records/12-pr.md) | 머지 완료 |
| 13 | Issue | [촬영 방향이 화면 방향을 따르게](records/13-issue.md) | 종료 |
| 14 | Issue | [링크 공유 버튼, 하단 깃헙 링크, 눈 털기 버튼 스타일](records/14-issue.md) | 종료 |
| 15 | PR | [feat: 찍는 방향이 화면 방향을 따르게](records/15-pr.md) | 머지 완료 |
| 16 | PR | [docs: 구현 전 요구사항 확인과 push 뒤 이력 보존](records/16-pr.md) | 머지 완료 |
| 17 | PR | [feat: 링크 공유, 하단 깃헙 링크, 도움말 버튼 흔들기](records/17-pr.md) | 머지 완료 |
| 18 | Issue | [녹화 화질과 발열](records/18-issue.md) | 종료 |
| 19 | PR | [fix: 녹화 화질과 발열](records/19-pr.md) | 미머지 종료 |
| 20 | Issue | [조작이 없으면 카메라 끄기](records/20-issue.md) | 종료 |
| 21 | PR | [fix: 녹화 화질과 발열](records/21-pr.md) | 머지 완료 |
| 22 | PR | [feat: 조작이 없으면 카메라 끄기](records/22-pr.md) | 머지 완료 |
| 23 | Issue | [화면 다듬기 다시 적용, 카메라 끄기 후속, 탭 아이콘](records/23-issue.md) | 종료 |
| 24 | PR | [feat: 화면 다듬기 다시 적용, 카메라 끄기 후속, 탭 아이콘](records/24-pr.md) | 머지 완료 |
| 25 | Issue | [구조 정리: 설정 쓰기, 기본값 계산, 입력 알림 시점, 초점 대상, 도움말 상태, 토스트 잇기](records/25-issue.md) | 종료 |
| 26 | PR | [refactor: 설정 쓰기, 기본값 계산, 입력 알림 시점, 도움말 상태, 토스트 잇기 정리](records/26-pr.md) | 머지 완료 |
| 27 | Issue | [README: AI 협업 기록을 시각적으로 보여 주기](records/27-issue.md) | 미해결 |
| 28 | Issue | [얼굴 인식 모델 추가: 겨울 액세서리, 콧물](records/28-issue.md) | 미해결 |
| 29 | Issue | [날리는 콧물 달기](records/29-issue.md) | 종료 |
| 30 | Issue | [녹화에 소리 담기](records/30-issue.md) | 미해결 |
| 31 | Issue | [루프 효과: 바람 소리, 바람 모양](records/31-issue.md) | 미해결 |
| 32 | PR | [docs: README를 AI 활용 기준과 사례 중심으로 작성](records/32-pr.md) | 머지 완료 |
| 33 | Issue | [docs: README 사실 오류 수정과 인식 모델 라이선스 고지](records/33-issue.md) | 종료 |
| 34 | PR | [docs: README 사실 오류 수정과 인식 모델 라이선스 고지](records/34-pr.md) | 머지 완료 |
