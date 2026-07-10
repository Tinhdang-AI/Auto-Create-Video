import { execSync } from 'child_process';
import path from 'path';
import { CONFIG } from '../utils/config';
import { ensureDir } from '../utils/cleanup';

/**
 * Tạo file TTS mp3 cho một scene sử dụng edge-tts (Python)
 */
export async function generateTTS(sceneId: string, text: string, outputDir: string): Promise<string> {
  ensureDir(outputDir);
  const outputPath = path.join(outputDir, `${sceneId}.mp3`);
  const escaped = text.replace(/"/g, '\\"').replace(/\n/g, ' ');

  const cmd = `python -m edge_tts --text "${escaped}" --voice ${CONFIG.ttsVoice} --rate=-10% --write-media "${outputPath.replace(/\\/g, '/')}"`;

  try {
    execSync(cmd, { stdio: 'pipe' });
    console.log(`[TTS] ✅ ${sceneId} → ${outputPath}`);
    return outputPath;
  } catch (error: any) {
    const msg = error?.stderr?.toString() || String(error);
    throw new Error(`[TTS] ❌ scene "${sceneId}" thất bại: ${msg}`);
  }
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
