const support = globalThis.document.querySelector('#support');
const save = globalThis.document.querySelector('#save');
const result = globalThis.document.querySelector('#result');

const pickFile = globalThis.showSaveFilePicker;
support.textContent = `저장 선택창 API: ${typeof pickFile === 'function' ? '있음' : '없음'}`;
save.disabled = typeof pickFile !== 'function';

save.addEventListener('click', async () => {
  result.textContent = '저장 선택창을 여는 중…';
  save.disabled = true;

  try {
    const handle = await globalThis.showSaveFilePicker({
      suggestedName: 'snow-on-me-save-test.txt',
      types: [{ description: '텍스트 파일', accept: { 'text/plain': ['.txt'] } }],
    });
    result.textContent = '파일을 쓰는 중…';
    const writable = await handle.createWritable();
    await writable.write('snow on me save picker test\n');
    await writable.close();
    result.textContent = '저장 요청 완료. 파일 앱에서 snow-on-me-save-test.txt를 확인해 주세요.';
  } catch (error) {
    result.textContent =
      error instanceof Error
        ? `저장 실패: ${error.name} — ${error.message}`
        : `저장 실패: ${String(error)}`;
  } finally {
    save.disabled = false;
  }
});
