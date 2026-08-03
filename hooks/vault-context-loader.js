#!/usr/bin/env node
/**
 * SessionStart hook — inject vault context at the start of every Claude Code session.
 *
 * Prints (to stdout, which Claude Code injects into context):
 *   - the last session log for the current project, with its Summary excerpt
 *   - recent session logs for this project (5) and across all projects (10)
 *   - all known topic-note names
 *   - a reminder to search the vault before external research
 *
 * Reads the vault location from ~/.claude/second-brain.json:
 *   { "vaultPath": "C:/Users/you/ClaudeBrain" }   // forward slashes on every OS
 *
 * Fails OPEN: any error (missing config, missing vault, unreadable file)
 * exits 0 with no output. A broken hook must never wedge a session.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

function readVaultPath() {
  const cfg = path.join(os.homedir(), '.claude', 'second-brain.json');
  const vaultPath = JSON.parse(fs.readFileSync(cfg, 'utf8')).vaultPath;
  if (!vaultPath || !fs.existsSync(vaultPath)) return null;
  return vaultPath;
}

// List .md files in a directory, newest first (mtime), excluding stub files.
function listByMtime(dir) {
  let names;
  try {
    names = fs.readdirSync(dir);
  } catch {
    return [];
  }
  return names
    .filter((f) => f.endsWith('.md') && !f.includes('session-stub'))
    .map((f) => {
      try {
        return { f, m: fs.statSync(path.join(dir, f)).mtimeMs };
      } catch {
        return { f, m: 0 };
      }
    })
    .sort((a, b) => b.m - a.m)
    .map((x) => x.f);
}

// First 5 lines of the "## Summary" section of a session log.
function summaryExcerpt(file) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    return '';
  }
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => l.startsWith('## Summary'));
  if (start === -1) return '';
  const out = [lines[start]];
  for (let i = start + 1; i < lines.length && !lines[i].startsWith('## '); i++) {
    out.push(lines[i]);
  }
  return out.slice(0, 5).join('\n');
}

function main() {
  let input = '';
  try {
    input = fs.readFileSync(0, 'utf8');
  } catch {
    /* no stdin */
  }
  let cwd = '';
  try {
    cwd = JSON.parse(input).cwd || '';
  } catch {
    /* fall through to process.cwd() */
  }

  const vaultPath = readVaultPath();
  if (!vaultPath) return;

  const project = path.basename(cwd || process.cwd());
  const sessionsDir = path.join(vaultPath, 'Sessions');
  const topicsDir = path.join(vaultPath, 'Topics');

  const all = listByMtime(sessionsDir);
  const escaped = project.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const projRe = new RegExp(`\\b${escaped}\\b`, 'i');
  const forProject = all.filter((f) => projRe.test(f));

  let lastLogName = '';
  let lastLogSummary = '';
  if (forProject.length) {
    lastLogName = forProject[0].replace(/\.md$/, '');
    lastLogSummary = summaryExcerpt(path.join(sessionsDir, forProject[0]));
  }

  const recentProject = forProject.slice(0, 5).map((f) => f.replace(/\.md$/, ''));
  const recentAll = all.slice(0, 10).map((f) => f.replace(/\.md$/, ''));

  let topics = [];
  try {
    topics = fs
      .readdirSync(topicsDir)
      .filter((f) => f.endsWith('.md'))
      .map((f) => f.replace(/\.md$/, ''));
  } catch {
    /* no topics yet */
  }

  process.stdout.write(`VAULT CONTEXT (auto-loaded):
Last session: ${lastLogName}
${lastLogSummary}
Recent sessions (this project): ${recentProject.join('\n')}
Recent sessions (all projects): ${recentAll.join('\n')}
Known topics: ${topics.join(',')}

REMINDER: Your Obsidian vault at ${vaultPath} has session logs, topic notes, and conversation exports for most projects. ALWAYS search the vault BEFORE cloning repos, exploring codebases, or doing web research. Use mcp__obsidian__search_notes to find answers fast.
`);
}

try {
  main();
} catch {
  process.exit(0);
}
