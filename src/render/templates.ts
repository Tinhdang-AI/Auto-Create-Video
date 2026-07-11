/**
 * HTML templates cho từng loại scene (1080x1920 - 9:16)
 * Render bởi Puppeteer → PNG → FFmpeg
 */

const BASE_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1080px;
    height: 1920px;
    font-family: 'Inter', sans-serif;
    background: radial-gradient(ellipse at 20% 20%, #0f2340 0%, #080e1a 60%, #000 100%);
    color: #e2e8f0;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    position: relative;
  }
  body::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at 80% 80%, rgba(56,189,248,0.08) 0%, transparent 60%);
  }
  .container {
    width: 100%;
    max-width: 860px;
    padding: 60px 0;
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 40px;
    word-break: break-word;
  }
`;

// ─── COLOR MAP (dùng chung) ────────────────────────────────────────────────────
const COLOR_MAP: Record<string, string> = {
  blue: '#38bdf8', purple: '#818cf8', green: '#4ade80',
  red: '#f87171', orange: '#fb923c', yellow: '#facc15',
};

function safeColor(colorName: string | undefined, fallback = '#38bdf8'): string {
  if (!colorName) return fallback;
  return COLOR_MAP[colorName.toLowerCase()] ?? fallback;
}

// ─── HOOK ───────────────────────────────────────────────────────────────────
export function hookTemplate(data: { headline?: string; subhead?: string; channelName?: string }): string {
  const headline = data?.headline ?? '...';
  const subhead  = data?.subhead  ?? '';
  return `<!DOCTYPE html><html><head><meta charset="UTF-8">
  <style>${BASE_STYLE}
    .tag {
      background: rgba(56,189,248,0.15);
      border: 1px solid rgba(56,189,248,0.4);
      color: #38bdf8;
      padding: 12px 32px;
      border-radius: 40px;
      font-size: 36px;
      font-weight: 600;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }
    .headline {
      font-size: 84px;
      font-weight: 900;
      line-height: 1.2;
      color: #fff;
      text-shadow: 0 4px 30px rgba(56,189,248,0.4);
    }
    .subhead {
      font-size: 48px;
      font-weight: 500;
      color: #94a3b8;
      line-height: 1.4;
    }
    .accent-line {
      width: 120px;
      height: 6px;
      background: linear-gradient(90deg, #38bdf8, #818cf8);
      border-radius: 3px;
    }
  </style></head><body>
  <div class="container">
    ${data.channelName ? `<div class="tag">${data.channelName}</div>` : ''}
    <div class="headline">${headline}</div>
    <div class="accent-line"></div>
    <div class="subhead">${subhead}</div>
  </div>
  </body></html>`;
}

// ─── STAT HERO ───────────────────────────────────────────────────────────────
export function statHeroTemplate(data: { value?: string; label?: string; context?: string; icon?: string }): string {
  const value   = data?.value   ?? '—';
  const label   = data?.label   ?? '';
  const context = data?.context ?? '';
  return `<!DOCTYPE html><html><head><meta charset="UTF-8">
  <style>${BASE_STYLE}
    .icon-wrap {
      width: 160px; height: 160px;
      background: rgba(56,189,248,0.1);
      border: 2px solid rgba(56,189,248,0.3);
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-size: 72px;
    }
    .value {
      font-size: 130px;
      font-weight: 900;
      color: #38bdf8;
      line-height: 1.1;
      text-shadow: 0 0 60px rgba(56,189,248,0.6);
      width: 100%;
    }
    .label {
      font-size: 52px;
      font-weight: 700;
      color: #fff;
      line-height: 1.3;
    }
    .context {
      font-size: 40px;
      color: #64748b;
      max-width: 900px;
      line-height: 1.4;
    }
    .divider {
      width: 200px; height: 4px;
      background: linear-gradient(90deg, transparent, #38bdf8, transparent);
    }
  </style></head><body>
  <div class="container">
    ${data.icon ? `<div class="icon-wrap">${iconEmoji(data.icon)}</div>` : ''}
    <div class="value">${value}</div>
    <div class="divider"></div>
    <div class="label">${label}</div>
    <div class="context">${context}</div>
  </div>
  </body></html>`;
}

// ─── FEATURE LIST ────────────────────────────────────────────────────────────
export function featureListTemplate(data: { title?: string; bullets?: string[] }): string {
  const title   = data?.title   ?? '';
  const bullets = data?.bullets ?? [];
  const bulletItems = bullets.map(b => `
    <div class="bullet">
      <span class="dot">◆</span>
      <span>${b}</span>
    </div>
  `).join('');

  return `<!DOCTYPE html><html><head><meta charset="UTF-8">
  <style>${BASE_STYLE}
    .title {
      font-size: 72px;
      font-weight: 800;
      color: #fff;
      line-height: 1.2;
    }
    .bullets {
      display: flex;
      flex-direction: column;
      gap: 32px;
      width: 100%;
      text-align: left;
    }
    .bullet {
      display: flex;
      align-items: flex-start;
      gap: 28px;
      background: rgba(255,255,255,0.04);
      border: 1px solid rgba(255,255,255,0.08);
      padding: 32px 40px;
      border-radius: 20px;
      font-size: 46px;
      line-height: 1.3;
      color: #e2e8f0;
    }
    .dot { color: #38bdf8; flex-shrink: 0; font-size: 32px; margin-top: 6px; }
  </style></head><body>
  <div class="container">
    <div class="title">${title}</div>
    <div class="bullets">${bulletItems}</div>
  </div>
  </body></html>`;
}

// ─── COMPARISON ──────────────────────────────────────────────────────────────
export function comparisonTemplate(data: {
  left?:  { label?: string; value?: string; color?: string };
  right?: { label?: string; value?: string; color?: string; winner?: boolean };
}): string {
  // Safe-guard: nếu thiếu left/right thì dùng giá trị mặc định
  const left  = data?.left  ?? {};
  const right = data?.right ?? {};

  const lc = safeColor(left.color,  '#38bdf8');
  const rc = safeColor(right.color, '#818cf8');

  const lLabel = left.label  ?? '';
  const lValue = left.value  ?? '—';
  const rLabel = right.label ?? '';
  const rValue = right.value ?? '—';
  const winner = right.winner ?? false;

  return `<!DOCTYPE html><html><head><meta charset="UTF-8">
  <style>${BASE_STYLE}
    .vs-row {
      display: flex;
      align-items: center;
      gap: 20px;
      width: 100%;
    }
    .card {
      flex: 1;
      padding: 50px 20px;
      border-radius: 28px;
      text-align: center;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .left-card { background: rgba(56,189,248,0.08); border: 2px solid ${lc}40; }
    .right-card { background: rgba(129,140,248,0.08); border: 2px solid ${rc}40;
      ${winner ? `box-shadow: 0 0 40px ${rc}30;` : ''}
    }
    .cv { font-size: 72px; font-weight: 900; line-height: 1.1; word-break: break-word; }
    .lv { color: ${lc}; }
    .rv { color: ${rc}; }
    .cl { font-size: 36px; color: #94a3b8; line-height: 1.3; }
    .vs-badge {
      background: #1e293b;
      border: 2px solid #334155;
      width: 90px; height: 90px;
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-size: 36px; font-weight: 700; color: #64748b;
      flex-shrink: 0;
    }
    .winner-badge {
      background: ${rc}22;
      border: 1px solid ${rc}66;
      color: ${rc};
      padding: 8px 24px;
      border-radius: 20px;
      font-size: 32px;
      font-weight: 600;
    }
  </style></head><body>
  <div class="container">
    <div class="vs-row">
      <div class="card left-card">
        <div class="cv lv">${lValue}</div>
        <div class="cl">${lLabel}</div>
      </div>
      <div class="vs-badge">VS</div>
      <div class="card right-card">
        <div class="cv rv">${rValue}</div>
        <div class="cl">${rLabel}</div>
        ${winner ? `<div class="winner-badge">✦ Thắng</div>` : ''}
      </div>
    </div>
  </div>
  </body></html>`;
}

// ─── CALLOUT ─────────────────────────────────────────────────────────────────
export function calloutTemplate(data: { statement?: string; tag?: string }): string {
  const statement = data?.statement ?? '';
  const tag       = data?.tag       ?? '';
  return `<!DOCTYPE html><html><head><meta charset="UTF-8">
  <style>${BASE_STYLE}
    .quote-mark { font-size: 200px; color: #38bdf8; line-height: 0.5; opacity: 0.4; }
    .statement {
      font-size: 72px;
      font-weight: 700;
      color: #fff;
      line-height: 1.35;
      max-width: 900px;
    }
    .tag {
      background: rgba(56,189,248,0.1);
      border: 1px solid rgba(56,189,248,0.3);
      color: #38bdf8;
      padding: 16px 40px;
      border-radius: 40px;
      font-size: 40px;
      font-weight: 600;
    }
  </style></head><body>
  <div class="container">
    <div class="quote-mark">"</div>
    <div class="statement">${statement}</div>
    ${tag ? `<div class="tag">${tag}</div>` : ''}
  </div>
  </body></html>`;
}

// ─── TIMELINE (template mới) ─────────────────────────────────────────────────
export function timelineTemplate(data: {
  title?: string;
  events?: Array<{ year?: string; label?: string; highlight?: boolean }>;
}): string {
  const title  = data?.title  ?? '';
  const events = data?.events ?? [];

  const eventItems = events.map((e, i) => {
    const isHighlight = e.highlight ?? false;
    const dotColor    = isHighlight ? '#38bdf8' : '#334155';
    const lineColor   = i < events.length - 1 ? '#1e293b' : 'transparent';
    return `
    <div class="tl-item ${isHighlight ? 'tl-highlight' : ''}">
      <div class="tl-left">
        <div class="tl-dot" style="background:${dotColor};box-shadow:${isHighlight ? `0 0 20px ${dotColor}99` : 'none'};"></div>
        ${i < events.length - 1 ? `<div class="tl-line" style="background:${lineColor};"></div>` : ''}
      </div>
      <div class="tl-content">
        <div class="tl-year" style="color:${isHighlight ? '#38bdf8' : '#64748b'}">${e.year ?? ''}</div>
        <div class="tl-label">${e.label ?? ''}</div>
      </div>
    </div>`;
  }).join('');

  return `<!DOCTYPE html><html><head><meta charset="UTF-8">
  <style>${BASE_STYLE}
    .tl-title {
      font-size: 68px;
      font-weight: 800;
      color: #fff;
      line-height: 1.2;
      margin-bottom: 20px;
    }
    .timeline {
      display: flex;
      flex-direction: column;
      gap: 0;
      width: 100%;
      text-align: left;
    }
    .tl-item {
      display: flex;
      gap: 36px;
      align-items: flex-start;
    }
    .tl-left {
      display: flex;
      flex-direction: column;
      align-items: center;
      flex-shrink: 0;
      width: 40px;
    }
    .tl-dot {
      width: 36px; height: 36px;
      border-radius: 50%;
      flex-shrink: 0;
      margin-top: 8px;
    }
    .tl-line {
      width: 3px;
      flex: 1;
      min-height: 48px;
      background: #1e293b;
    }
    .tl-content {
      padding-bottom: 48px;
    }
    .tl-year {
      font-size: 36px;
      font-weight: 700;
      letter-spacing: 0.05em;
    }
    .tl-label {
      font-size: 44px;
      font-weight: 500;
      color: #e2e8f0;
      line-height: 1.3;
    }
    .tl-highlight .tl-label {
      color: #fff;
      font-weight: 700;
    }
  </style></head><body>
  <div class="container">
    <div class="tl-title">${title}</div>
    <div class="timeline">${eventItems}</div>
  </div>
  </body></html>`;
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function iconEmoji(icon: string): string {
  const map: Record<string, string> = {
    spark: '⚡', cash: '💰', alert: '🚨', ai: '🤖', chart: '📈',
    globe: '🌏', lock: '🔒', fire: '🔥', star: '⭐', rocket: '🚀',
    clock: '⏰', people: '👥', brain: '🧠', code: '💻',
  };
  return map[icon.toLowerCase()] || '💡';
}

// ─── CTA (Call To Action) ────────────────────────────────────────────────────
export function ctaTemplate(data: { headline?: string; ctaText?: string; icon?: string }): string {
  const headline = data?.headline ?? 'Bạn muốn tìm hiểu thêm?';
  const ctaText  = data?.ctaText  ?? '👉 Nhấn vào link ở phần bình luận';
  const icon     = data?.icon     ?? 'star';

  return `<!DOCTYPE html><html><head><meta charset="UTF-8">
  <style>${BASE_STYLE}
    .cta-container {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 60px;
      height: 100%;
    }
    .icon-big {
      font-size: 180px;
      text-shadow: 0 0 80px rgba(56,189,248,0.6);
    }
    .cta-headline {
      font-size: 72px;
      font-weight: 800;
      color: #fff;
      line-height: 1.3;
      text-align: center;
      max-width: 900px;
      text-shadow: 0 4px 20px rgba(0,0,0,0.5);
    }
    .cta-button {
      background: linear-gradient(135deg, #38bdf8, #818cf8);
      padding: 40px 60px;
      border-radius: 80px;
      font-size: 56px;
      font-weight: 800;
      color: #fff;
      box-shadow: 0 20px 60px rgba(56,189,248,0.5);
      border: 4px solid rgba(255,255,255,0.3);
      text-align: center;
      line-height: 1.2;
    }
  </style></head><body>
  <div class="container cta-container">
    <div class="icon-big">\${iconEmoji(icon)}</div>
    <div class="cta-headline">\${headline}</div>
    <div class="cta-button">\${ctaText}</div>
  </div>
  </body></html>`;
}

// ─── FACTORY ─────────────────────────────────────────────────────────────────
export function renderHTMLForScene(scene: any, channelName?: string): string {
  // Nếu scene không có templateData thì fallback về callout
  const td = scene?.templateData ?? {};
  const template = td?.template ?? 'callout';

  switch (template) {
    case 'hook':
      return hookTemplate({ ...td, channelName });
    case 'stat-hero':
      return statHeroTemplate(td);
    case 'feature-list':
      return featureListTemplate(td);
    case 'comparison':
      return comparisonTemplate(td);
    case 'callout':
      return calloutTemplate(td);
    case 'timeline':
      return timelineTemplate(td);
    case 'cta':
      return ctaTemplate(td);
    default:
      return calloutTemplate({ statement: scene?.voiceText ?? '...', tag: '' });
  }
}
