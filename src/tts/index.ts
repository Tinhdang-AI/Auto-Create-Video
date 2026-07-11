import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import { CONFIG } from '../utils/config';
import { ensureDir } from '../utils/cleanup';

const execAsync = promisify(exec);

/**
 * Tạo file TTS mp3 cho một scene sử dụng edge-tts (Python)
 */
export async function generateTTS(sceneId: string, text: string, outputDir: string, retries = 2): Promise<string> {
  ensureDir(outputDir);
  const outputPath = path.join(outputDir, `${sceneId}.mp3`);
  const escaped = text.replace(/"/g, '\\"').replace(/\n/g, ' ');

  // Use CONFIG.ttsRate or fallback to +25%
  const rate = (CONFIG as any).ttsRate || '+25%';
  const cmd = `python -m edge_tts --text "${escaped}" --voice ${CONFIG.ttsVoice} --rate="${rate}" --write-media "${outputPath.replace(/\\/g, '/')}"`;

  let attempt = 0;
  while (attempt <= retries) {
    try {
      await execAsync(cmd, { timeout: 15000 });
      console.log(`[TTS] ✅ ${sceneId} → ${outputPath}`);
      return outputPath;
    } catch (error: any) {
      attempt++;
      console.warn(`[TTS] ⚠️ Lần ${attempt} scene "${sceneId}" thất bại, đang thử lại...`);
      if (attempt > retries) {
        const msg = error?.stderr?.toString() || String(error);
        throw new Error(`[TTS] ❌ scene "${sceneId}" thất bại sau ${retries + 1} lần thử: ${msg}`);
      }
      await new Promise(r => setTimeout(r, 1000));
    }
  }
  return outputPath;
}

/**
 * Tạo TTS cho tất cả scenes, trả về Map<sceneId, audioPath>
 */
export async function generateAllTTS(scenes: any[], tempDir: string): Promise<Map<string, string>> {
  const audioMap = new Map<string, string>();

  for (const scene of scenes) {
    if (scene.voiceText && scene.voiceText.trim()) {
      const audioPath = await generateTTS(scene.id, scene.voiceText, path.join(tempDir, 'audio'));
      audioMap.set(scene.id, audioPath);
    }
  }

  return audioMap;
}
