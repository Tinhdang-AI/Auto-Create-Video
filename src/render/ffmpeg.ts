import { execFileSync, execSync } from 'child_process';
// @ts-ignore
import ffmpegStatic from 'ffmpeg-static';
import fs from 'fs';
import path from 'path';
import { CONFIG } from '../utils/config';

const FFMPEG = (ffmpegStatic as string) ?? 'ffmpeg';

/** Lấy thời lượng file audio (giây) */
export function getAudioDuration(audioPath: string): number {
  try {
    const out = execSync(
      `"${FFMPEG}" -i "${audioPath}" 2>&1`,
      { encoding: 'utf-8', stdio: 'pipe' }
    );
    const m = out.match(/Duration:\s*(\d+):(\d+):([\d.]+)/);
    if (!m) return 3;
    return parseInt(m[1]) * 3600 + parseInt(m[2]) * 60 + parseFloat(m[3]);
  } catch (e: any) {
    // ffmpeg -i luôn exit code ≠ 0 nhưng vẫn in metadata ra stderr
    const out: string = e.stdout ?? e.stderr ?? '';
    const m = out.match(/Duration:\s*(\d+):(\d+):([\d.]+)/);
    if (m) return parseInt(m[1]) * 3600 + parseInt(m[2]) * 60 + parseFloat(m[3]);
    return 3;
  }
}

/** Tạo video clip từ ảnh PNG + audio + hiệu ứng Ken Burns */
export function createVideoClip(
  imagePath: string,
  audioPath: string,
  outputPath: string,
  kenBurns: string,
  duration: number,
): void {
  const paddedDuration = duration + 0.5;
  const zoomFilter = buildKenBurnsFilter(kenBurns, paddedDuration);
  const d = paddedDuration.toFixed(3);
  const { width: w, height: h } = CONFIG;

  const args = [
    '-y',
    '-loop', '1',
    '-i', imagePath,
    '-i', audioPath,
    '-filter_complex', `[0:v]${zoomFilter},scale=${w}:${h}[v];[1:a]apad[a]`,
    '-map', '[v]',
    '-map', '[a]',
    '-t', d,
    '-c:v', 'libx264',
    '-preset', 'ultrafast',
    '-crf', '23',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    outputPath,
  ];

  execFileSync(FFMPEG, args, { stdio: 'pipe' });
  console.log(`[FFmpeg] ✅ Clip: ${path.basename(outputPath)}`);
}

export type ClipAsset = {
  path: string;
  duration: number;
};

/** Nối danh sách clip mp4 thành 1 video cuối có chuyển cảnh mượt */
export function concatClipsWithTransitions(
  clips: ClipAsset[],
  outputPath: string,
  transitionDuration = 0.35,
): void {
  if (!clips.length) {
    throw new Error('Không có clip nào để ghép video cuối.');
  }

  const args: string[] = ['-y'];
  for (const clip of clips) {
    args.push('-i', clip.path);
  }

  const filterParts: string[] = [];
  for (let i = 0; i < clips.length; i++) {
    filterParts.push(`[${i}:v]setpts=PTS-STARTPTS[v${i}]`);
    filterParts.push(`[${i}:a]asetpts=PTS-STARTPTS[a${i}]`);
  }

  let videoLabel = 'v0';
  let audioLabel = 'a0';
  let accumulatedDuration = clips[0].duration;

  for (let i = 1; i < clips.length; i++) {
    const offset = Math.max(accumulatedDuration - transitionDuration, 0);
    const nextVideoLabel = `v${i}`;
    const nextAudioLabel = `a${i}`;
    const outputVideoLabel = `vx${i}`;
    const outputAudioLabel = `ax${i}`;

    filterParts.push(
      `[${videoLabel}][${nextVideoLabel}]xfade=transition=slideleft:duration=${transitionDuration}:offset=${offset.toFixed(3)}[${outputVideoLabel}]`,
    );
    filterParts.push(`[${audioLabel}][${nextAudioLabel}]acrossfade=d=${transitionDuration}[${outputAudioLabel}]`);

    videoLabel = outputVideoLabel;
    audioLabel = outputAudioLabel;
    accumulatedDuration += clips[i].duration - transitionDuration;
  }

  const introDuration = Math.min(0.6, Math.max(accumulatedDuration / 6, 0.25));
  const outroDuration = Math.min(0.75, Math.max(accumulatedDuration / 5, 0.35));
  const outroStart = Math.max(accumulatedDuration - outroDuration, 0);
  const finalVideoLabel = 'vfinal';
  const finalAudioLabel = 'afinal';

  filterParts.push(
    `[${videoLabel}]fade=t=in:st=0:d=${introDuration.toFixed(3)},fade=t=out:st=${outroStart.toFixed(3)}:d=${outroDuration.toFixed(3)}[${finalVideoLabel}]`,
  );
  filterParts.push(
    `[${audioLabel}]afade=t=in:st=0:d=${introDuration.toFixed(3)},afade=t=out:st=${outroStart.toFixed(3)}:d=${outroDuration.toFixed(3)}[${finalAudioLabel}]`,
  );

  args.push(
    '-filter_complex',
    filterParts.join(';'),
    '-map', `[${finalVideoLabel}]`,
    '-map', `[${finalAudioLabel}]`,
    '-c:v', 'libx264',
    '-preset', 'ultrafast',
    '-crf', '23',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    outputPath,
  );

  execFileSync(FFMPEG, args, { stdio: 'pipe' });
  console.log(`[FFmpeg] ✅ Final video: ${path.basename(outputPath)}`);
}

/** Nối danh sách clip mp4 thành 1 video cuối */
export function concatClips(clipPaths: string[], outputPath: string): void {
  const listFile = outputPath.replace('.mp4', '_concat_list.txt');
  const listContent = clipPaths
    .map(p => `file '${p.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`)
    .join('\n');
  fs.writeFileSync(listFile, listContent, 'utf-8');

  const args = [
    '-y',
    '-f', 'concat',
    '-safe', '0',
    '-i', listFile,
    '-c', 'copy',
    outputPath,
  ];

  try {
    execFileSync(FFMPEG, args, { stdio: 'pipe' });
    console.log(`[FFmpeg] ✅ Final video: ${path.basename(outputPath)}`);
  } finally {
    if (fs.existsSync(listFile)) fs.unlinkSync(listFile);
  }
}

// ─── KEN BURNS FILTER ────────────────────────────────────────────────────────
function buildKenBurnsFilter(kenBurns: string, duration: number): string {
  const frames = Math.ceil(duration * CONFIG.fps);
  const { width: w, height: h, fps } = CONFIG;
  const travelFrames = Math.max(frames - 1, 1);
  const zoomInStart = 1.05;
  const zoomInEnd = 1.35;
  const zoomOutStart = 1.35;
  const zoomOutEnd = 1.05;
  const driftX = 50;
  const driftY = 60;

  switch (kenBurns) {
    case 'zoom-in':
      return `zoompan=z='min(${zoomInStart} + 0.0015*on, ${zoomInEnd})':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)/2':d=${frames}:s=${w}x${h}:fps=${fps}`;
    case 'zoom-out':
      return `zoompan=z='max(${zoomOutStart} - 0.0015*on, ${zoomOutEnd})':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)/2':d=${frames}:s=${w}x${h}:fps=${fps}`;
    case 'pan-left':
      return `zoompan=z='1.15':x='(iw-iw/zoom) - ((iw-iw/zoom) * on/${travelFrames})':y='(ih-ih/zoom)/2':d=${frames}:s=${w}x${h}:fps=${fps}`;
    case 'pan-right':
      return `zoompan=z='1.15':x='((iw-iw/zoom) * on/${travelFrames})':y='(ih-ih/zoom)/2':d=${frames}:s=${w}x${h}:fps=${fps}`;
    case 'pan-up':
      return `zoompan=z='1.15':x='(iw-iw/zoom)/2':y='(ih-ih/zoom) - ((ih-ih/zoom) * on/${travelFrames})':d=${frames}:s=${w}x${h}:fps=${fps}`;
    case 'pan-down':
      return `zoompan=z='1.15':x='(iw-iw/zoom)/2':y='((ih-ih/zoom) * on/${travelFrames})':d=${frames}:s=${w}x${h}:fps=${fps}`;
    case 'cinematic':
    default:
      return `zoompan=z='min(1.15 + 0.0015*on, 1.35)':x='(iw-iw/zoom)/2 + sin(on/14)*${driftX}':y='(ih-ih/zoom)/2 + cos(on/16)*${driftY}':d=${frames}:s=${w}x${h}:fps=${fps}`;
  }
}
