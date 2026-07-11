import puppeteer from 'puppeteer';
import path from 'path';
import { renderHTMLForScene } from './templates';
import { getAudioDuration, createVideoClip, concatClipsWithTransitions, ClipAsset } from './ffmpeg';
import { generateAllTTS } from '../tts/index';
import { ensureDir, cleanupDir } from '../utils/cleanup';
import { CONFIG } from '../utils/config';

/**
 * Render một scene HTML → ảnh PNG bằng Puppeteer (headless Chrome)
 */
async function renderSceneToPNG(
  scene: any,
  outputPath: string,
  channelName?: string,
): Promise<void> {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: CONFIG.width, height: CONFIG.height, deviceScaleFactor: 1 });

  const html = renderHTMLForScene(scene, channelName);
  await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 30000 });

  // Chờ Google Fonts load (nếu có kết nối mạng)
  await new Promise(r => setTimeout(r, 800));

  await page.screenshot({ path: outputPath as `${string}.png`, type: 'png' });
  await browser.close();
  console.log(`[Render] ✅ PNG: ${path.basename(outputPath)}`);
}

/**
 * Render toàn bộ script JSON thành video 9:16
 * @param script  - Object JSON đã parse (có version, metadata, scenes[])
 * @param options - channelName, quality, onProgress callback
 * @returns Đường dẫn tuyệt đối đến file video đầu ra
 */
export async function renderVideo(
  script: any,
  options: {
    channelName?: string;
    quality?: string;
    onProgress?: (pct: number, msg: string) => void;
  } = {},
): Promise<string> {
  const { channelName, onProgress } = options;
  const report = (pct: number, msg: string) => {
    console.log(`[Pipeline] ${pct}% - ${msg}`);
    onProgress?.(pct, msg);
  };

  const scenes: any[] = script.scenes ?? [];
  if (!scenes.length) throw new Error('Script không có scene nào!');

  function pickMotionForScene(scene: any, index: number): string {
    if (scene?.kenBurns) return scene.kenBurns;

    const template = scene?.templateData?.template ?? 'callout';
    switch (template) {
      case 'hook':
        return 'cinematic';
      case 'stat-hero':
        return index % 2 === 0 ? 'zoom-in' : 'zoom-out';
      case 'feature-list':
        return 'pan-up';
      case 'comparison':
        return index % 2 === 0 ? 'pan-left' : 'pan-right';
      case 'timeline':
        return 'pan-down';
      case 'cta':
        return 'zoom-in';
      case 'callout':
      default:
        return 'cinematic';
    }
  }

  // ─── Chuẩn bị thư mục ───────────────────────────────────────────────────
  const timestamp = Date.now();
  const tempDir = path.join(CONFIG.tempDir, `run_${timestamp}`);
  const imgDir  = path.join(tempDir, 'images');
  const audioDir = path.join(tempDir, 'audio');
  const clipsDir = path.join(tempDir, 'clips');
  ensureDir(CONFIG.outputDir);
  ensureDir(imgDir);
  ensureDir(audioDir);
  ensureDir(clipsDir);

  report(5, 'Chuẩn bị thư mục...');

  // ─── Bước 1: TTS tất cả scene ───────────────────────────────────────────
  report(10, 'Đang tạo giọng đọc (TTS)...');
  const audioMap = await generateAllTTS(scenes, tempDir);
  report(30, 'Hoàn thành TTS');

  // ─── Bước 2: Render PNG + tạo clip từng scene ────────────────────────────
  const clips: ClipAsset[] = [];
  const sceneStep = 50 / scenes.length; // 30% → 80%

  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const basePct = 30 + Math.round(i * sceneStep);

    // 2a. Render ảnh PNG
    const imgPath = path.join(imgDir, `${scene.id}.png`);
    report(basePct, `Render ảnh scene "${scene.id}"...`);
    await renderSceneToPNG(scene, imgPath, channelName);

    // 2b. Lấy thời lượng audio
    const audioPath = audioMap.get(scene.id);
    if (!audioPath) {
      console.warn(`[Render] ⚠️  Không có audio cho scene "${scene.id}", bỏ qua.`);
      continue;
    }
    const duration = await getAudioDuration(audioPath);

    // 2c. Tạo video clip (PNG + motion + audio)
    const clipPath = path.join(clipsDir, `${scene.id}.mp4`);
    report(basePct + Math.round(sceneStep / 2), `Render clip "${scene.id}" (${duration.toFixed(1)}s)...`);
    const motion = pickMotionForScene(scene, i);
    createVideoClip(imgPath, audioPath, clipPath, motion, duration);
    clips.push({ path: clipPath, duration: duration + 0.5 });
  }

  // ─── Bước 3: Concat tất cả clip ─────────────────────────────────────────
  const title = (script.metadata?.title ?? 'video').replace(/[^a-zA-Z0-9\u00C0-\u024F\s]/g, '').trim().slice(0, 40);
  const safeTitle = title.replace(/\s+/g, '_');
  const outputPath = path.join(CONFIG.outputDir, `${safeTitle}_${timestamp}.mp4`);

  report(85, 'Ghép tất cả cảnh thành video cuối với chuyển cảnh mượt...');
  concatClipsWithTransitions(clips, outputPath);

  // ─── Bước 4: Dọn dẹp temp ───────────────────────────────────────────────
  report(95, 'Dọn dẹp file tạm...');
  cleanupDir(tempDir);

  report(100, `✅ Hoàn thành! Video: ${outputPath}`);
  return outputPath;
}
