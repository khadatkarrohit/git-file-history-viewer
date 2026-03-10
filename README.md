# git-file-history-viewer

A CLI tool that reads a file's git history and narrates how it evolved — who changed it, when, and why — as a readable story.

## Usage

```bash
npx git-file-history-viewer ./src/api/auth.ts
npx git-file-history-viewer ./src/api/auth.ts --since "6 months"
npx git-file-history-viewer ./src/api/auth.ts --author "rohit"
npx git-file-history-viewer ./src/api/auth.ts --output html
npx git-file-history-viewer --repo
```

## Sample output

```
  The Story of src/api/auth.ts
  ────────────────────────────────────────────────────────────

  Born: 2022-03-14 by @alice
  "init: JWT authentication implementation"

  2022-06-10 — Major rewrite by @alice (892 lines changed)
  "refactor: migrate from JWT to session-based auth"

  2023-01-22 — Security fix by @charlie (2 lines changed)
  "fix: prevent timing attack in token comparison"

  ────────────────────────────────────────────────────────────
  Stats: 23 commits | 4 contributors | Last touched: 3 days ago
```

## Options

| Flag | Description |
|------|-------------|
| `--since <period>` | Show commits since a date or period (e.g. `"6 months"`, `"2023-01-01"`) |
| `--author <name>` | Filter commits by author name |
| `--output html` | Generate an HTML timeline report and open it in the browser |
| `--repo` | Show the most-changed files across the entire repo |

## Commit types

The tool automatically classifies each commit:

- **Born** — the first commit that created the file
- **Feature** — message starts with `feat`, `add`, `implement`
- **Refactor** — message contains `refactor`, `rename`, `restructure`
- **Major rewrite** — more than 200 lines changed
- **Security fix** — message contains `security`, `CVE`, `timing attack`, etc.
- **Fix** — message starts with `fix`, `bug`, `patch`

## HTML report

Run with `--output html` to generate a standalone `report.html` with a color-coded interactive timeline. It opens automatically in your default browser.

## Local development

```bash
git clone https://github.com/rohitkhadatkar/git-file-history-viewer
cd git-file-history-viewer
npm install
node --import tsx/esm src/index.ts ./src/index.ts
npm test
```
