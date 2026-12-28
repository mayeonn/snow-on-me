import { fallsBackAfter } from './share';

type Picker = (options: {
  suggestedName: string;
  types: { description: string; accept: Record<string, string[]> }[];
}) => Promise<FileSystemFileHandle>;

function picker(): Picker | undefined {
  return (window as Window & { showSaveFilePicker?: Picker }).showSaveFilePicker;
}

/** 저장 위치를 고르게 할 수 있는지. 함수가 있어도 앱이 저장창을 막을 수 있다. */
export function canPickFile(): boolean {
  return typeof picker() === 'function';
}

/**
 * 고른 위치에 저장한 결과.
 * - saved: 다시 읽어 크기가 같은 것을 확인했다. unverified: 썼지만 다시 읽지 못했다. mismatch: 크기가 다르다.
 * - unwritten: 고른 파일에 쓰지 못했다.
 * - cancelled: 사용자가 저장창을 닫았거나 앱이 막았다(둘은 구분할 수 없다). blocked: 저장창을 열지 못했다.
 */
export type SaveResult =
  | { readonly kind: 'saved'; readonly name: string }
  | { readonly kind: 'unverified' | 'mismatch' | 'unwritten' | 'cancelled' | 'blocked' };

/** 저장 위치를 고르게 하고 file 을 쓴다. 고르면 쓰기 전에 onPicked 를 부른다. 실패는 던지지 않고 결과로 돌려준다. */
export async function saveToPicked(file: File, onPicked: () => void): Promise<SaveResult> {
  let handle: FileSystemFileHandle | undefined;
  try {
    handle = await picker()?.call(window, pickerOptions(file));
  } catch (error) {
    return { kind: fallsBackAfter(error) ? 'blocked' : 'cancelled' };
  }
  if (handle === undefined) return { kind: 'blocked' };
  onPicked();
  return (await write(handle, file)) ? verify(handle, file) : { kind: 'unwritten' };
}

function pickerOptions(file: File): Parameters<Picker>[0] {
  const extension = file.name.slice(file.name.lastIndexOf('.'));
  return {
    suggestedName: file.name,
    types: [{ description: '동영상', accept: { [file.type]: [extension] } }],
  };
}

async function write(handle: FileSystemFileHandle, file: File): Promise<boolean> {
  let writable: FileSystemWritableFileStream | null = null;
  try {
    writable = await handle.createWritable();
    await writable.write(file);
    await writable.close();
    return true;
  } catch {
    await writable?.abort().catch(() => undefined);
    return false;
  }
}

async function verify(handle: FileSystemFileHandle, file: File): Promise<SaveResult> {
  try {
    const { size } = await handle.getFile();
    return size === file.size ? { kind: 'saved', name: handle.name } : { kind: 'mismatch' };
  } catch {
    return { kind: 'unverified' };
  }
}
