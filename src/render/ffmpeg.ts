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
    '-preset', 'fast',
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

  switch (kenBurns) {
    case 'zoom-in':
    case 'zoom-out':
    case 'pan-left':
    case 'pan-right':
    default:
      return `zoompan=z=1.0:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${w}x${h}:fps=${fps}`;
  }
}
