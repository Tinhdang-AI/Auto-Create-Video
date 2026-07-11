"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const path_1 = __importDefault(require("path"));
const pipeline_1 = require("../src/pipeline");
const app = (0, express_1.default)();
const DEFAULT_PORT = 3848;
const START_PORT = Number(process.env.PORT) || DEFAULT_PORT;
const MAX_PORT_TRIES = 10;
app.use(express_1.default.json({ limit: '2mb' }));
app.use(express_1.default.static(path_1.default.join(__dirname, 'public')));
/**
 * POST /api/create-video
 * Body: { channelName, quality, script: {...} }
 * Response: SSE stream với các event progress / done / error
 */
app.post('/api/create-video', async (req, res) => {
    const { channelName, quality, script } = req.body;
    if (!script || !script.scenes?.length) {
        return res.status(400).json({ error: 'script JSON không hợp lệ hoặc không có scene.' });
    }
    // Dùng Server-Sent Events để stream tiến trình về client
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();
    const send = (event, data) => {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };
    try {
        send('progress', { pct: 0, msg: 'Khởi động pipeline...' });
        const outputPath = await (0, pipeline_1.runPipeline)(script, {
            channelName,
            quality,
            onProgress: (pct, msg) => send('progress', { pct, msg }),
        });
        // Trả về đường dẫn file tương đối để frontend tải
        const fileName = path_1.default.basename(outputPath);
        send('done', { fileName, msg: 'Video hoàn thành!' });
    }
    catch (error) {
        console.error('[Server] ❌ Lỗi pipeline:', error);
        send('error', { msg: error?.message ?? 'Lỗi không xác định' });
    }
    finally {
        res.end();
    }
});
/**
 * GET /api/download/:filename
 * Force-download video từ thư mục output/
 */
app.get('/api/download/:filename', (req, res) => {
    const filePath = path_1.default.resolve('./output', req.params.filename);
    res.download(filePath, (err) => {
        // Chỉ gửi lỗi nếu headers chưa được gửi
        if (err && !res.headersSent) {
            console.error('[Download] ❌', err.message);
            res.status(404).json({ error: 'File không tìm thấy.' });
        }
    });
});
/**
 * GET /api/stream/:filename
 * Stream video để xem trực tiếp trên trình duyệt (video preview)
 */
app.get('/api/stream/:filename', (req, res) => {
    const filePath = path_1.default.resolve('./output', req.params.filename);
    const fs = require('fs');
    if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'File không tìm thấy.' });
    }
    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    const range = req.headers.range;
    if (range) {
        // Hỗ trợ range request (tua video)
        const parts = range.replace(/bytes=/, '').split('-');
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
        const chunkSize = end - start + 1;
        res.writeHead(206, {
            'Content-Range': `bytes ${start}-${end}/${fileSize}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': chunkSize,
            'Content-Type': 'video/mp4',
        });
        fs.createReadStream(filePath, { start, end }).pipe(res);
    }
    else {
        res.writeHead(200, {
            'Content-Length': fileSize,
            'Content-Type': 'video/mp4',
        });
        fs.createReadStream(filePath).pipe(res);
    }
});
// Fallback SPA
app.get('*', (_req, res) => {
    res.sendFile(path_1.default.join(__dirname, 'public', 'index.html'));
});
function startServer(port, attempt = 0) {
    const server = app.listen(port, () => {
        console.log(`✅ Server đang chạy tại http://localhost:${port}`);
    });
    server.on('error', (error) => {
        if (error?.code === 'EADDRINUSE' && attempt < MAX_PORT_TRIES) {
            const nextPort = port + 1;
            console.warn(`[Server] Cổng ${port} đang bận, thử cổng ${nextPort}...`);
            startServer(nextPort, attempt + 1);
            return;
        }
        console.error('[Server] ❌ Không thể khởi động server:', error);
        process.exit(1);
    });
}
startServer(START_PORT);
