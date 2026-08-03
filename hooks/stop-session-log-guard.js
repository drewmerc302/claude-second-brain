#!/usr/bin/env node
/**
 * Stop hook — enforce that a SUBSTANTIVE session produces a session log.
 *
 * The Stop hook fires at the end of EVERY assistant turn, not at session end
 * (there is no reliable "session ending" event the model can act on). So this:
 *
 *   1. Loop-guards on stop_hook_active (never re-block a continuation).
 *   2. Fires AT MOST ONCE per session (a marker file keyed by session_id),
 *      so a long session gets a single nudge, not per-turn spam.
 *   3. Only nudges when the session looks substantive AND no log exists yet.
 *   4. Blocks softly: the model can write the log OR say it'll log later and
 *      stop again (stop_hook_active=true -> no re-block). One bounded interruption.
 *
 * Reads the vault location from ~/.claude/second-brain.json:
 *   { "vaultPath": "C:/Users/you/ClaudeBrain" }   // forward slashes on every OS
 *
 * Fails OPEN on any error (a buggy Stop hook must never wedge a session).
 */

'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

// ── Tunables ──────────────────────────────────────────────────────────────
// A session counts as "substantive" if EITHER threshold is crossed.
// Raise these if the nudge fires on sessions too trivial to deserve a log;
// lower them if real work sessions are ending unlogged.
const PROMPT_THRESHOLD = 4; // genuine user prompts (excludes tool_result turns)
const TOOLUSE_THRESHOLD = 8; // total tool calls
// ──────────────────────────────────────────────────────────────────────────

const MARKER_DIR = path.join(os.tmpdir(), 'claude-stop-guard');

function readVaultPath() {
  const cfg = path.join(os.homedir(), '.claude', 'second-brain.json');
  return JSON.parse(fs.readFileSync(cfg, 'utf8')).vaultPath || null;
}

// Scan the session transcript (JSONL). Returns {prompts, tools, logWritten}.
function scan(transcriptPath, vaultName) {
  let prompts = 0;
  let tools = 0;
  let logWritten = false;

  // Matches the Sessions dir under the vault regardless of path separator.
  const sessionsMarker = new RegExp(
    `${vaultName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[/\\\\]Sessions[/\\\\]`
  );

  const lines = fs.readFileSync(transcriptPath, 'utf8').split('\n');
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    let evt;
    try {
      evt = JSON.parse(line);
    } catch {
      continue;
    }
    const msg = evt.message || {};
    const role = msg.role || evt.type;
    let content = msg.content;
    if (typeof content === 'string') content = [{ type: 'text', text: content }];
    if (!Array.isArray(content)) continue;

    for (const block of content) {
      if (!block || typeof block !== 'object') continue;
      if (role === 'user' && block.type === 'text') {
        prompts += 1;
      } else if (block.type === 'tool_use') {
        tools += 1;
        const name = block.name || '';
        const inp = block.input || {};
        const p = inp.file_path || inp.path || '';
        const isSessionPath =
          sessionsMarker.test(p) || (/Sessions[/\\]/.test(p) && name.includes('obsidian'));
        if (isSessionPath && p.endsWith('.md')) {
          // written via Write/Edit or any obsidian *_note tool
          if (name === 'Write' || name === 'Edit' || name.includes('obsidian')) {
            logWritten = true;
          }
        }
      }
    }
  }
  return { prompts, tools, logWritten };
}

function main() {
  let raw = '';
  try {
    raw = fs.readFileSync(0, 'utf8');
  } catch {
    /* no stdin */
  }
  let data = {};
  try {
    data = raw.trim() ? JSON.parse(raw) : {};
  } catch {
    data = {};
  }

  // 1. Loop guard.
  if (data.stop_hook_active) return;

  const transcriptPath = data.transcript_path || '';
  const sessionId = data.session_id || '';
  if (!transcriptPath || !fs.existsSync(transcriptPath)) return;

  const vaultPath = readVaultPath();
  if (!vaultPath) return;
  const vaultName = path.basename(vaultPath);

  const { prompts, tools, logWritten } = scan(transcriptPath, vaultName);

  // 3a. Already logged -> nothing to do.
  if (logWritten) return;

  // 3b. Not substantive -> no nag (trivial Q&A doesn't earn a log).
  const substantive = prompts >= PROMPT_THRESHOLD || tools >= TOOLUSE_THRESHOLD;
  if (!substantive) return;

  // 2. Once-per-session marker.
  const marker = path.join(MARKER_DIR, `${sessionId || 'nosid'}.nagged`);
  try {
    fs.mkdirSync(MARKER_DIR, { recursive: true });
    if (fs.existsSync(marker)) return; // already nudged this session
    fs.writeFileSync(marker, '');
  } catch {
    // If we can't write the marker we'd risk per-turn spam -> stay silent.
    return;
  }

  const reason =
    `This session looks substantive (${prompts} prompts, ${tools} tool calls) ` +
    `but no session log has been written to ${vaultPath}/Sessions/ yet. ` +
    'If the work is done, write one now (pattern: ' +
    "YYYY-MM-DD-<project>-<slug>.md). If you're mid-session, reply that " +
    "you'll log at the end and stop — you won't be asked again this session.";
  process.stdout.write(JSON.stringify({ decision: 'block', reason }) + '\n');
}

try {
  main();
} catch {
  process.exit(0);
}
