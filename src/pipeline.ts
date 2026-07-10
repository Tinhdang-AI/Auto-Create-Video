import { renderVideo } from './render/index';

/**
 * Pipeline chính — gọi từ server.ts
 */
export async function runPipeline(
  script: any,
  options: {
    channelName?: string;
    quality?: string;
    onProgress?: (pct: number, msg: string) => void;
  } = {},
): Promise<string> {
  console.log('[Pipeline] 🚀 Bắt đầu xử lý script:', script?.metadata?.title ?? '(không tiêu đề)');
  const outputPath = await renderVideo(script, options);
  console.log('[Pipeline] 🎬 Video sẵn sàng tại:', outputPath);
  return outputPath;
}
