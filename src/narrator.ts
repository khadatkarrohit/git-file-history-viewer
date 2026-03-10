import pc from 'picocolors';
import type { AnalyzedCommit } from './analyzer.ts';

const TYPE_LABELS: Record<string, string> = {
  initial: 'Born',
  'minor-fix': 'Fix',
  feature: 'Feature',
  'major-rewrite': 'Major rewrite',
  refactor: 'Refactor',
  security: 'Security fix',
};

const TYPE_COLORS: Record<string, (s: string) => string> = {
  initial: pc.green,
  'minor-fix': pc.yellow,
  feature: pc.cyan,
  'major-rewrite': pc.magenta,
  refactor: pc.blue,
  security: pc.red,
};

export function buildNarrative(filePath: string, commits: AnalyzedCommit[]): string {
  if (commits.length === 0) {
    return pc.yellow(`No commits found for ${filePath}`);
  }

  const lines: string[] = [];

  lines.push('');
  lines.push(pc.bold(`  The Story of ${pc.cyan(filePath)}`));
  lines.push(pc.dim('  ' + '─'.repeat(60)));
  lines.push('');

  const sorted = [...commits].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  for (const commit of sorted) {
    const label = TYPE_LABELS[commit.type] ?? commit.type;
    const colorFn = TYPE_COLORS[commit.type] ?? pc.white;
    const linesInfo =
      commit.totalChanged > 0
        ? pc.dim(` (${commit.totalChanged} lines changed)`)
        : '';

    if (commit.isFirst) {
      lines.push(
        `  ${colorFn(pc.bold(label))}: ${pc.dim(commit.date)} by ${pc.bold('@' + commit.author)}`
      );
      lines.push(`  ${pc.dim('"' + commit.message + '"')}`);
    } else {
      lines.push(
        `  ${pc.dim(commit.date)} — ${colorFn(label)} by ${pc.bold('@' + commit.author)}${linesInfo}`
      );
      lines.push(`  ${pc.dim('"' + commit.message + '"')}`);
    }

    lines.push('');
  }

  lines.push(pc.dim('  ' + '─'.repeat(60)));
  lines.push(buildFooter(sorted));
  lines.push('');

  return lines.join('\n');
}

function buildFooter(commits: AnalyzedCommit[]): string {
  const totalCommits = commits.length;
  const contributors = new Set(commits.map((c) => c.author)).size;
  const last = commits[commits.length - 1];
  const daysSince = Math.floor(
    (Date.now() - new Date(last.date).getTime()) / (1000 * 60 * 60 * 24)
  );
  const lastTouched =
    daysSince === 0 ? 'today' : daysSince === 1 ? '1 day ago' : `${daysSince} days ago`;

  return (
    `  ${pc.dim('Stats:')} ` +
    pc.bold(`${totalCommits} commits`) +
    pc.dim(' | ') +
    pc.bold(`${contributors} contributor${contributors !== 1 ? 's' : ''}`) +
    pc.dim(' | Last touched: ') +
    pc.bold(lastTouched)
  );
}
