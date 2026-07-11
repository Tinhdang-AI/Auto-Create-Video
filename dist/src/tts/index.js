"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateTTS = generateTTS;
exports.generateAllTTS = generateAllTTS;
const child_process_1 = require("child_process");
const path_1 = __importDefault(require("path"));
const config_1 = require("../utils/config");
const cleanup_1 = require("../utils/cleanup");
/**
 * Tạo file TTS mp3 cho một scene sử dụng edge-tts (Python)
 */
async function generateTTS(sceneId, text, outputDir) {
    (0, cleanup_1.ensureDir)(outputDir);
    const outputPath = path_1.default.join(outputDir, `${sceneId}.mp3`);
    const escaped = text.replace(/"/g, '\\"').replace(/\n/g, ' ');
    const cmd = `python -m edge_tts --text "${escaped}" --voice ${config_1.CONFIG.ttsVoice} --rate="${config_1.CONFIG.ttsRate}" --write-media "${outputPath.replace(/\\/g, '/')}"`;
    try {
        (0, child_process_1.execSync)(cmd, { stdio: 'pipe' });
        console.log(`[TTS] ✅ ${sceneId} → ${outputPath}`);
        return outputPath;
    }
    catch (error) {
        const msg = error?.stderr?.toString() || String(error);
        throw new Error(`[TTS] ❌ scene "${sceneId}" thất bại: ${msg}`);
    }
}
/**
 * Tạo TTS cho tất cả scenes, trả về Map<sceneId, audioPath>
 */
async function generateAllTTS(scenes, tempDir) {
    const audioMap = new Map();
    for (const scene of scenes) {
        if (scene.voiceText && scene.voiceText.trim()) {
            const audioPath = await generateTTS(scene.id, scene.voiceText, path_1.default.join(tempDir, 'audio'));
            audioMap.set(scene.id, audioPath);
        }
    }
    return audioMap;
}
