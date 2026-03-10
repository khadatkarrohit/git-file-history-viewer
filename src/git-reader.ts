import { simpleGit } from 'simple-git';

export interface Commit {
  hash: string;
  author: string;
  date: string;
  message: string;
  linesAdded: number;
  linesRemoved: number;
  totalChanged: number;
}

export interface FileStats {
  file: string;
  commitCount: number;
  totalLinesChanged: number;
  lastAuthor: string;
  lastDate: string;
}

interface GitLogOptions {
  since?: string;
  author?: string;
}

// Separator is placed BEFORE each commit's fields so that numstat lines
// (which git appends after the format block) stay in the same block.
const SEPARATOR = '==COMMIT_START==';

export async function getFileHistory(
  filePath: string,
  repoPath: string,
  opts: GitLogOptions = {}
): Promise<Commit[]> {
  const git = simpleGit(repoPath);

  const logArgs: string[] = [
    '--follow',
    '--numstat',
    `--format=${SEPARATOR}%n%H%n%an%n%ai%n%s`,
  ];

  if (opts.since) logArgs.push(`--since=${opts.since}`);
  if (opts.author) logArgs.push(`--author=${opts.author}`);

  logArgs.push('--', filePath);

  const raw = await git.raw(['log', ...logArgs]);

  return parseGitLog(raw);
}

function parseGitLog(raw: string): Commit[] {
  const commits: Commit[] = [];
  // Split on separator — each piece is one commit: header lines + numstat lines
  const blocks = raw.split(`${SEPARATOR}\n`).map((b) => b.trim()).filter(Boolean);

  for (const block of blocks) {
    const lines = block.split('\n').filter(Boolean);
    if (lines.length < 4) continue;

    const hash = lines[0];
    const author = lines[1];
    const date = lines[2];
    const message = lines[3];

    let linesAdded = 0;
    let linesRemoved = 0;

    for (let i = 4; i < lines.length; i++) {
      const match = lines[i].match(/^(\d+)\s+(\d+)\s+/);
      if (match) {
        linesAdded += parseInt(match[1], 10);
        linesRemoved += parseInt(match[2], 10);
      }
    }

    commits.push({
      hash,
      author,
      date: date.slice(0, 10),
      message,
      linesAdded,
      linesRemoved,
      totalChanged: linesAdded + linesRemoved,
    });
  }

  return commits;
}

export async function getRepoStats(repoPath: string): Promise<{ mostChanged: FileStats[] }> {
  const git = simpleGit(repoPath);

  const raw = await git.raw([
    'log',
    '--numstat',
    `--format=${SEPARATOR}%n%an%n%ai`,
  ]);

  const fileMap = new Map<string, { commits: number; lines: number; author: string; date: string }>();

  const blocks = raw.split(`${SEPARATOR}\n`).map((b) => b.trim()).filter(Boolean);

  for (const block of blocks) {
    const lines = block.split('\n').filter(Boolean);
    if (lines.length < 2) continue;

    const author = lines[0];
    const date = lines[1].slice(0, 10);

    for (let i = 2; i < lines.length; i++) {
      const match = lines[i].match(/^(\d+)\s+(\d+)\s+(.+)$/);
      if (!match) continue;

      const added = parseInt(match[1], 10);
      const removed = parseInt(match[2], 10);
      const file = match[3];

      const existing = fileMap.get(file) ?? { commits: 0, lines: 0, author, date };
      existing.commits += 1;
      existing.lines += added + removed;
      existing.author = author;
      existing.date = date;
      fileMap.set(file, existing);
    }
  }

  const mostChanged: FileStats[] = Array.from(fileMap.entries())
    .map(([file, stats]) => ({
      file,
      commitCount: stats.commits,
      totalLinesChanged: stats.lines,
      lastAuthor: stats.author,
      lastDate: stats.date,
    }))
    .sort((a, b) => b.commitCount - a.commitCount)
    .slice(0, 20);

  return { mostChanged };
}
