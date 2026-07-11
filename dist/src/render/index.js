"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderVideo = renderVideo;
const puppeteer_1 = __importDefault(require("puppeteer"));
const path_1 = __importDefault(require("path"));
const templates_1 = require("./templates");
const ffmpeg_1 = require("./ffmpeg");
const index_1 = require("../tts/index");
const cleanup_1 = require("../utils/cleanup");
const config_1 = require("../utils/config");
/**
 * Render một scene HTML → ảnh PNG bằng Puppeteer (headless Chrome)
 */
async function renderSceneToPNG(scene, outputPath, channelName) {
    const browser = await puppeteer_1.default.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security'],
    });
    const page = await browser.newPage();
    await page.setViewport({ width: config_1.CONFIG.width, height: config_1.CONFIG.height, deviceScaleFactor: 1 });
    const html = (0, templates_1.renderHTMLForScene)(scene, channelName);
    await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 30000 });
    // Chờ Google Fonts load (nếu có kết nối mạng)
    await new Promise(r => setTimeout(r, 800));
    await page.screenshot({ path: outputPath, type: 'png' });
    await browser.close();
    console.log(`[Render] ✅ PNG: ${path_1.default.basename(outputPath)}`);
}
/**
 * Render toàn bộ script JSON thành video 9:16
 * @param script  - Object JSON đã parse (có version, metadata, scenes[])
 * @param options - channelName, quality, onProgress callback
 * @returns Đường dẫn tuyệt đối đến file video đầu ra
 */
async function renderVideo(script, options = {}) {
    const { channelName, onProgress } = options;
    const report = (pct, msg) => {
        console.log(`[Pipeline] ${pct}% - ${msg}`);
        onProgress?.(pct, msg);
    };
    const scenes = script.scenes ?? [];
    if (!scenes.length)
        throw new Error('Script không có scene nào!');
    function pickMotionForScene(scene, index) {
        if (scene?.kenBurns)
            return scene.kenBurns;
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
            case 'callout':
            default:
                return 'cinematic';
        }
    }
    // ─── Chuẩn bị thư mục ───────────────────────────────────────────────────
    const timestamp = Date.now();
    const tempDir = path_1.default.join(config_1.CONFIG.tempDir, `run_${timestamp}`);
    const imgDir = path_1.default.join(tempDir, 'images');
    const audioDir = path_1.default.join(tempDir, 'audio');
    const clipsDir = path_1.default.join(tempDir, 'clips');
    (0, cleanup_1.ensureDir)(config_1.CONFIG.outputDir);
    (0, cleanup_1.ensureDir)(imgDir);
    (0, cleanup_1.ensureDir)(audioDir);
    (0, cleanup_1.ensureDir)(clipsDir);
    report(5, 'Chuẩn bị thư mục...');
    // ─── Bước 1: TTS tất cả scene ───────────────────────────────────────────
    report(10, 'Đang tạo giọng đọc (TTS)...');
    const audioMap = await (0, index_1.generateAllTTS)(scenes, tempDir);
    report(30, 'Hoàn thành TTS');
    // ─── Bước 2: Render PNG + tạo clip từng scene ────────────────────────────
    const clips = [];
    const sceneStep = 50 / scenes.length; // 30% → 80%
    for (let i = 0; i < scenes.length; i++) {
        const scene = scenes[i];
        const basePct = 30 + Math.round(i * sceneStep);
        // 2a. Render ảnh PNG
        const imgPath = path_1.default.join(imgDir, `${scene.id}.png`);
        report(basePct, `Render ảnh scene "${scene.id}"...`);
        await renderSceneToPNG(scene, imgPath, channelName);
        // 2b. Lấy thời lượng audio
        const audioPath = audioMap.get(scene.id);
        if (!audioPath) {
            console.warn(`[Render] ⚠️  Không có audio cho scene "${scene.id}", bỏ qua.`);
            continue;
        }
        const duration = await (0, ffmpeg_1.getAudioDuration)(audioPath);
        // 2c. Tạo video clip (PNG + motion + audio)
        const clipPath = path_1.default.join(clipsDir, `${scene.id}.mp4`);
        report(basePct + Math.round(sceneStep / 2), `Render clip "${scene.id}" (${duration.toFixed(1)}s)...`);
        const motion = pickMotionForScene(scene, i);
        (0, ffmpeg_1.createVideoClip)(imgPath, audioPath, clipPath, motion, duration);
        clips.push({ path: clipPath, duration: duration + 0.5 });
    }
    // ─── Bước 3: Concat tất cả clip ─────────────────────────────────────────
    const title = (script.metadata?.title ?? 'video').replace(/[^a-zA-Z0-9\u00C0-\u024F\s]/g, '').trim().slice(0, 40);
    const safeTitle = title.replace(/\s+/g, '_');
    const outputPath = path_1.default.join(config_1.CONFIG.outputDir, `${safeTitle}_${timestamp}.mp4`);
    report(85, 'Ghép tất cả cảnh thành video cuối với chuyển cảnh mượt...');
    (0, ffmpeg_1.concatClipsWithTransitions)(clips, outputPath);
    // ─── Bước 4: Dọn dẹp temp ───────────────────────────────────────────────
    report(95, 'Dọn dẹp file tạm...');
    (0, cleanup_1.cleanupDir)(tempDir);
    report(100, `✅ Hoàn thành! Video: ${outputPath}`);
    return outputPath;
}
