import express from 'express';
import path from 'path';
import { runPipeline } from '../src/pipeline';

const app = express();
const PORT = process.env.PORT || 3848;

app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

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

  const send = (event: string, data: object) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    send('progress', { pct: 0, msg: 'Khởi động pipeline...' });

    const outputPath = await runPipeline(script, {
      channelName,
      quality,
      onProgress: (pct, msg) => send('progress', { pct, msg }),
    });

    // Trả về đường dẫn file tương đối để frontend tải
    const fileName = path.basename(outputPath);
    send('done', { fileName, msg: 'Video hoàn thành!' });
  } catch (error: any) {
    console.error('[Server] ❌ Lỗi pipeline:', error);
    send('error', { msg: error?.message ?? 'Lỗi không xác định' });
  } finally {
    res.end();
  }
});

/**
 * GET /api/download/:filename
 * Force-download video từ thư mục output/
 */
app.get('/api/download/:filename', (req, res) => {
  const filePath = path.resolve('./output', req.params.filename);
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
  const filePath = path.resolve('./output', req.params.filename);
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
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': 'video/mp4',
    });
    fs.createReadStream(filePath).pipe(res);
  }
});


// Fallback SPA
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`✅ Server đang chạy tại http://localhost:${PORT}`);
});
