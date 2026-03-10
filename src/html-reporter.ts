import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { AnalyzedCommit } from './analyzer.ts';

const TYPE_COLORS: Record<string, string> = {
  initial: '#22c55e',
  'minor-fix': '#eab308',
  feature: '#06b6d4',
  'major-rewrite': '#a855f7',
  refactor: '#3b82f6',
  security: '#ef4444',
};

export function generateHtmlReport(filePath: string, commits: AnalyzedCommit[]): string {
  const sorted = [...commits].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const items = sorted.map((c) => buildTimelineItem(c)).join('\n');
  const outputPath = resolve('report.html');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>History: ${escHtml(filePath)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #e2e8f0; padding: 2rem; }
    h1 { font-size: 1.4rem; margin-bottom: 0.25rem; color: #f8fafc; }
    .subtitle { color: #64748b; font-size: 0.9rem; margin-bottom: 2.5rem; }
    .timeline { position: relative; padding-left: 2rem; }
    .timeline::before {
      content: '';
      position: absolute;
      left: 0.55rem;
      top: 0;
      bottom: 0;
      width: 2px;
      background: #1e293b;
    }
    .item { position: relative; margin-bottom: 1.5rem; cursor: pointer; }
    .dot {
      position: absolute;
      left: -2rem;
      top: 0.3rem;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      border: 2px solid #0f172a;
    }
    .card {
      background: #1e293b;
      border-radius: 8px;
      padding: 0.9rem 1.1rem;
      border-left: 3px solid var(--type-color);
      transition: background 0.15s;
    }
    .card:hover { background: #273549; }
    .card-header { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; }
    .badge {
      font-size: 0.7rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--type-color);
      background: color-mix(in srgb, var(--type-color) 15%, transparent);
      padding: 0.15rem 0.5rem;
      border-radius: 4px;
    }
    .author { font-weight: 600; font-size: 0.88rem; }
    .date { color: #64748b; font-size: 0.82rem; margin-left: auto; }
    .message { margin-top: 0.5rem; color: #94a3b8; font-size: 0.88rem; font-style: italic; }
    .stats { margin-top: 0.4rem; font-size: 0.78rem; color: #475569; }
  </style>
</head>
<body>
  <h1>The Story of <code>${escHtml(filePath)}</code></h1>
  <p class="subtitle">${sorted.length} commits &bull; ${new Set(sorted.map((c) => c.author)).size} contributors</p>
  <div class="timeline">
    ${items}
  </div>
</body>
</html>`;

  writeFileSync(outputPath, html, 'utf8');
  return outputPath;
}

function buildTimelineItem(c: AnalyzedCommit): string {
  const color = TYPE_COLORS[c.type] ?? '#94a3b8';
  const label = c.type.replace('-', ' ');

  return `
    <div class="item" style="--type-color: ${color}">
      <div class="dot" style="background: ${color}"></div>
      <div class="card">
        <div class="card-header">
          <span class="badge">${label}</span>
          <span class="author">@${escHtml(c.author)}</span>
          <span class="date">${escHtml(c.date)}</span>
        </div>
        <div class="message">"${escHtml(c.message)}"</div>
        ${c.totalChanged > 0 ? `<div class="stats">+${c.linesAdded} / -${c.linesRemoved} lines</div>` : ''}
      </div>
    </div>`;
}

function escHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function openInBrowser(path: string): void {
  const platform = process.platform;
  try {
    if (platform === 'darwin') execSync(`open "${path}"`);
    else if (platform === 'win32') execSync(`start "${path}"`);
    else execSync(`xdg-open "${path}"`);
  } catch {
    // silently ignore if browser can't be opened
  }
}
