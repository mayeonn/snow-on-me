import { ImageSource } from './image-source';
import type { Source } from './source';
import { offscreenVideo, VideoSource } from './video-source';

async function openVideo(file: File): Promise<Source | null> {
  const url = URL.createObjectURL(file);
  const clip = offscreenVideo();
  clip.src = url;
  clip.loop = true;
  const release = (): void => {
    clip.pause();
    clip.remove();
    URL.revokeObjectURL(url);
  };
  // 재생할 수 없는 영상이면 play() 가 거부된다.
  const playable = await clip.play().then(
    () => true,
    () => false,
  );
  if (playable) return new VideoSource(clip, false, release);
  release();
  return null;
}

async function openImage(file: File): Promise<Source | null> {
  const url = URL.createObjectURL(file);
  const picture = new Image();
  picture.src = url;
  const release = (): void => {
    URL.revokeObjectURL(url);
  };
  // 읽을 수 없는 그림이면 decode() 가 거부된다.
  const decoded = await picture.decode().then(
    () => true,
    () => false,
  );
  if (decoded) return new ImageSource(picture, release);
  release();
  return null;
}

/** 사용자가 고른 영상이나 사진 파일을 입력으로 연다. 열 수 없는 파일이면 null. */
export async function openFile(file: File): Promise<Source | null> {
  if (file.type.startsWith('video/')) return openVideo(file);
  if (file.type.startsWith('image/')) return openImage(file);
  // 종류를 알려 주지 않는 파일 선택기도 있어, 사진으로 열어 보고 안 되면 영상으로 열어 본다.
  return (await openImage(file)) ?? openVideo(file);
}
