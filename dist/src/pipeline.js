"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runPipeline = runPipeline;
const index_1 = require("./render/index");
/**
 * Pipeline chính — gọi từ server.ts
 */
async function runPipeline(script, options = {}) {
    console.log('[Pipeline] 🚀 Bắt đầu xử lý script:', script?.metadata?.title ?? '(không tiêu đề)');
    const outputPath = await (0, index_1.renderVideo)(script, options);
    console.log('[Pipeline] 🎬 Video sẵn sàng tại:', outputPath);
    return outputPath;
}
