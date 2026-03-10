#!/usr/bin/env node
import { dirname, resolve } from 'node:path';
import { Command } from 'commander';
import pc from 'picocolors';
import { simpleGit } from 'simple-git';
import { analyzeCommits } from './analyzer.ts';
import { getFileHistory, getRepoStats } from './git-reader.ts';
import { generateHtmlReport, openInBrowser } from './html-reporter.ts';
import { buildNarrative } from './narrator.ts';

async function findRepoRoot(fromPath: string): Promise<string> {
  const git = simpleGit(fromPath);
  const root = await git.revparse(['--show-toplevel']);
  return root.trim();
}

const program = new Command();

program
  .name('git-file-history-viewer')
  .description("Read a file's git history and see how it evolved over time")
  .version('1.0.0')
  .argument('[file]', 'path to the file to inspect')
  .option('--since <period>', 'show commits since a date or period (e.g. "6 months", "2023-01-01")')
  .option('--author <name>', 'filter commits by author name')
  .option('--output <format>', 'output format: text (default) or html', 'text')
  .option('--repo', 'show repo-wide most-changed files')
  .action(
    async (
      file: string | undefined,
      opts: {
        since?: string;
        author?: string;
        output: string;
        repo?: boolean;
      }
    ) => {
      if (opts.repo) {
        const repoPath = await findRepoRoot(resolve('.'));
        await showRepoStats(repoPath);
        return;
      }

      if (!file) {
        console.error(pc.red('Error: provide a file path or use --repo flag'));
        console.error(pc.dim('  Example: git-file-history-viewer ./src/api/auth.ts'));
        process.exit(1);
      }

      const filePath = resolve(file);
      const repoPath = await findRepoRoot(dirname(filePath));

      try {
        const commits = await getFileHistory(filePath, repoPath, {
          since: opts.since,
          author: opts.author,
        });

        if (commits.length === 0) {
          console.log(pc.yellow(`No commits found for ${file}`));
          process.exit(0);
        }

        const analyzed = analyzeCommits(commits);

        if (opts.output === 'html') {
          const reportPath = generateHtmlReport(file, analyzed);
          console.log(pc.green(`Report saved to: ${reportPath}`));
          openInBrowser(reportPath);
        } else {
          console.log(buildNarrative(file, analyzed));
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(pc.red(`Error: ${message}`));
        process.exit(1);
      }
    }
  );

async function showRepoStats(repoPath: string): Promise<void> {
  try {
    console.log('');
    console.log(pc.bold('  Most changed files in this repo'));
    console.log(pc.dim('  ' + '─'.repeat(60)));
    console.log('');

    const { mostChanged } = await getRepoStats(repoPath);

    if (mostChanged.length === 0) {
      console.log(pc.yellow('  No data found.'));
      return;
    }

    const maxCommits = mostChanged[0].commitCount;

    for (const stat of mostChanged) {
      const bar = '█'.repeat(Math.round((stat.commitCount / maxCommits) * 20));
      console.log(
        `  ${pc.cyan(stat.file.padEnd(50))} ${pc.dim(bar)} ${pc.bold(String(stat.commitCount))} commits`
      );
    }

    console.log('');
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(pc.red(`Error: ${message}`));
    process.exit(1);
  }
}

program.parse();
