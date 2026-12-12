/**
 * Session key files — host half.
 *
 * Answers one authenticated JSON route for one Session:
 *
 *   - what the Session actually produced, gathered per turn from the sources
 *     that can name a deliverable,
 *   - what Git makes of each file.
 *
 * Deliverable sources, strongest first:
 *   1. `deliverables/presented` — the model's own `present` declaration; the
 *      only source that can name a file anywhere on the machine.
 *   2. `workspace/changes` summaries — the recorder's per-turn git diff, which
 *      carries line counts and covers files edited by file tools and shell.
 *   3. the Session's file-tool calls — covers the turn that is still running.
 *   4. a bounded scan of the project directories the Session touched, for
 *      document files whose modification time falls inside a turn window. This
 *      is the only source for documents a shell command created outside Git
 *      (git-ignored or outside the repository).
 *
 * Git facts are read read-only with `git` through `subprocess`: the repository
 * holding each file (a workspace may contain several nested repositories), its
 * branch and HEAD, working-tree status, and the last commit touching the file.
 */

import { access, mkdir, opendir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { dirname, extname, isAbsolute, join, resolve, sep } from 'node:path'

/** Authenticated GET route; the browser half fetches it document-relatively. */
const ROUTE = '/api/session-keyfiles.summary'
/** Authenticated GET route resolving a prose path before the preview opens it. */
const RESOLVE_ROUTE = '/api/session-keyfiles.resolve'

/** Executable candidates tried after PATH resolution fails. */
const GIT_CANDIDATES = [
  'C:\\Program Files\\Git\\cmd\\git.exe',
  'C:\\Program Files (x86)\\Git\\cmd\\git.exe',
  '/usr/bin/git',
  '/usr/local/bin/git',
  '/opt/homebrew/bin/git',
]

const DEFAULTS = Object.freeze({
  maxFiles: 200,
  logLookupLimit: 200,
  cacheTtlMs: 15000,
  gitTimeoutMs: 8000,
  gitOutputMaxBytes: 8 * 1024 * 1024,
  requestTimeoutMs: 30000,
  logMaxEvents: 20000,
  scanDocuments: true,
  scanWindowMs: 24 * 60 * 60 * 1000,
  scanMaxFiles: 60,
  scanMaxDepth: 6,
  scanMaxEntries: 6000,
  scanBudgetMs: 1500,
  recordTurns: true,
  ledgerDir: '',
  ledgerMaxTurns: 200,
  promptSection: true,
})

/**
 * Model-facing contract for this plugin's surfaces. Registered through
 * `ctx.systemPrompt.section()` so it lives exactly as long as the plugin:
 * disabling the plugin removes both the UI and the instruction.
 */
const DELIVERABLE_PROMPT = [
  '## 交付件声明（插件「交付件」的契约）',
  '',
  '每轮只要有交付件，就在本轮结束前调用 present 声明它：路径写**绝对路径**，description 写一句人话',
  '（例：论文终稿 Word 版（13 页，含 6 图 4 表））。',
  '交付件指人读的文档（docx / pdf / pptx / xlsx / md / tex 等）；脚本、配置、中间帧属于辅助件，',
  '不要 present 成交付件。',
  'present 之后不要移动、改名或覆盖该文件——要改就改完再 present 最终版本；交付件放在持久位置',
  '（会话工作区内的项目目录，或明确的绝对路径），临时目录里生成后删除的文件不算。',
  '正文里提到文件路径时写成 Markdown 链接（例：[论文终稿.docx](论文成品/论文终稿.docx)）。',
  '本轮所有交付件文件由本插件在轮末自动打开（右侧栏预览），不需要提醒用户手动打开，',
  '也不要用 sidebar_open 去开它。',
].join('\n')


const NO_STORE = { 'cache-control': 'no-store' }

/** Mutating tools whose first string argument names the edited file. */
const PATH_ARGUMENT_TOOLS = new Set([
  'write',
  'edit',
  'notebook_edit',
  'str_replace_editor',
  'create_file',
])

/** Extensions that name a document (a result the user reads), not a helper. */
const DOCUMENT_EXTS = new Set([
  'docx', 'doc', 'pdf', 'md', 'markdown', 'tex', 'pptx', 'ppt',
  'xlsx', 'xls', 'odt', 'ods', 'rtf', 'epub', 'pages', 'key',
])

/** Extensions that name a helper or an intermediate artifact. */
const CODE_EXTS = new Set([
  'py', 'pyw', 'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'sh', 'bash', 'zsh',
  'ps1', 'psm1', 'bat', 'cmd', 'r', 'm', 'c', 'h', 'cpp', 'hpp', 'cc',
  'java', 'go', 'rs', 'rb', 'php', 'pl', 'lua', 'sql', 'css', 'scss',
  'json', 'jsonc', 'yaml', 'yml', 'toml', 'ini', 'cfg', 'conf', 'lock',
])

/** Directory names a document scan never descends into. */
const SCAN_SKIP_DIRS = new Set([
  'node_modules', '.git', '.svn', '.hg', '.venv', 'venv', '__pycache__',
  '.cache', 'cache', 'dist', 'build', 'out', 'coverage', '.next', '.nuxt',
  '.idea', '.vscode', 'site-packages', 'frames', 'frames2', 'crops', 'tmp',
  '.pytest_cache', '.mypy_cache', '.ruff_cache', 'target',
])

/**
 * Validate and default the row's config.
 * @param raw - the Loader row's `config`, if any.
 * @returns complete bounds.
 */
function normalizeConfig(raw) {
  const source = raw !== null && typeof raw === 'object' ? raw : {}
  const positive = (value, fallback) => (Number.isSafeInteger(value) && value > 0 ? value : fallback)
  return {
    gitExecutable: typeof source.gitExecutable === 'string' ? source.gitExecutable.trim() : '',
    maxFiles: positive(source.maxFiles, DEFAULTS.maxFiles),
    logLookupLimit: positive(source.logLookupLimit, DEFAULTS.logLookupLimit),
    cacheTtlMs: positive(source.cacheTtlMs, DEFAULTS.cacheTtlMs),
    gitTimeoutMs: positive(source.gitTimeoutMs, DEFAULTS.gitTimeoutMs),
    gitOutputMaxBytes: positive(source.gitOutputMaxBytes, DEFAULTS.gitOutputMaxBytes),
    requestTimeoutMs: positive(source.requestTimeoutMs, DEFAULTS.requestTimeoutMs),
    logMaxEvents: positive(source.logMaxEvents, DEFAULTS.logMaxEvents),
    scanDocuments: source.scanDocuments !== false,
    scanWindowMs: positive(source.scanWindowMs, DEFAULTS.scanWindowMs),
    scanMaxFiles: positive(source.scanMaxFiles, DEFAULTS.scanMaxFiles),
    scanMaxDepth: positive(source.scanMaxDepth, DEFAULTS.scanMaxDepth),
    scanMaxEntries: positive(source.scanMaxEntries, DEFAULTS.scanMaxEntries),
    scanBudgetMs: positive(source.scanBudgetMs, DEFAULTS.scanBudgetMs),
    recordTurns: source.recordTurns !== false,
    ledgerDir: typeof source.ledgerDir === 'string' ? source.ledgerDir.trim() : '',
    ledgerMaxTurns: positive(source.ledgerMaxTurns, DEFAULTS.ledgerMaxTurns),
    promptSection: source.promptSection !== false,
  }
}

/** Slash-separated form of a platform path. */
function toPosix(value) {
  return value.split(sep).join('/')
}

/** Whether a path is absolute in either spelling the Host accepts. */
function isAbsolutePath(value) {
  return isAbsolute(value) || /^[A-Za-z]:[\\/]/.test(value) || value.startsWith('\\\\')
}

/** Comparison key for a path: resolved, slash-separated, case-folded on Windows. */
function keyOf(value) {
  const posix = toPosix(resolve(value))
  return process.platform === 'win32' ? posix.toLowerCase() : posix
}

/** Absolute form of a path that may be workspace-relative. */
function absoluteOf(cwd, path) {
  if (isAbsolutePath(path)) return resolve(path)
  if (typeof cwd === 'string' && cwd !== '') return resolve(cwd, path)
  return resolve(path)
}

/**
 * The path relative to a root, in slash form, preserving the original spelling.
 * @returns the relative path, or null when the path is not under the root.
 */
function relativePosix(root, absolute) {
  const rootPosix = toPosix(resolve(root)).replace(/\/+$/, '')
  const absolutePosix = toPosix(resolve(absolute))
  const rootKey = process.platform === 'win32' ? rootPosix.toLowerCase() : rootPosix
  const absoluteKey = process.platform === 'win32' ? absolutePosix.toLowerCase() : absolutePosix
  if (absoluteKey === rootKey) return ''
  if (!absoluteKey.startsWith(rootKey + '/')) return null
  return absolutePosix.slice(rootPosix.length + 1)
}

/** A workspace-style display path for a file. */
function displayFor(cwd, absolute) {
  if (typeof cwd === 'string' && cwd !== '') {
    const relative = relativePosix(cwd, absolute)
    if (relative !== null) return relative === '' ? toPosix(absolute) : relative
  }
  return toPosix(absolute)
}

/** Comparison key for a git-reported path (always slash-separated). */
function gitKey(path) {
  const posix = path.split('\\').join('/')
  return process.platform === 'win32' ? posix.toLowerCase() : posix
}

/** Lowercase extension of a path, without the dot. */
function extensionOf(path) {
  const base = path.split(/[\\/]/).pop() ?? ''
  const dot = base.lastIndexOf('.')
  if (dot <= 0) return ''
  return base.slice(dot + 1).toLowerCase()
}

/** Whether a file name names a document a user would read. */
function isDocumentPath(path) {
  return DOCUMENT_EXTS.has(extensionOf(path))
}

/** Whether a file name is a helper script, configuration, or data plumbing. */
function isHelperPath(path) {
  return CODE_EXTS.has(extensionOf(path))
}

/** Deliverable category for one file. */
function categoryOf(presented, path) {
  if (presented) return 'deliverable'
  if (isDocumentPath(path)) return 'document'
  if (isHelperPath(path)) return 'intermediate'
  return 'other'
}

/** Rank used to keep results above helpers in the aggregate list. */
function categoryRank(category) {
  if (category === 'deliverable') return 0
  if (category === 'document') return 1
  if (category === 'other') return 2
  return 3
}

/** Whether a scanned name looks like a produced document rather than a preview. */
function isCandidateDocumentName(name) {
  if (name.startsWith('.') || name.startsWith('_')) return false
  const lower = name.toLowerCase()
  if (lower.startsWith('preview') || lower.startsWith('prev_')) return false
  if (lower.endsWith('.tmp')) return false
  return DOCUMENT_EXTS.has(extensionOf(name))
}

/**
 * The turn whose time window contains a timestamp, else the most recent turn
 * that had already started.
 * @param windows - turn windows in ascending order.
 * @param time - wall-clock milliseconds.
 * @returns the turn number, or null when no turn had started yet.
 */
function turnForTime(windows, time) {
  let found = null
  for (const window of windows) {
    if (time >= window.start && time <= window.end) return window.turn
    if (time >= window.start) found = window.turn
  }
  return found
}

/** A TTL cache of whole payloads, keyed by Session. */
class PayloadCache {
  constructor(ttlMs, limit) {
    this.ttlMs = ttlMs
    this.limit = limit
    this.entries = new Map()
  }

  get(key) {
    const entry = this.entries.get(key)
    if (entry === undefined) return undefined
    if (Date.now() - entry.at > this.ttlMs) {
      this.entries.delete(key)
      return undefined
    }
    return entry.value
  }

  set(key, value) {
    this.entries.delete(key)
    this.entries.set(key, { at: Date.now(), value })
    while (this.entries.size > this.limit) {
      const oldest = this.entries.keys().next()
      if (oldest.done === true) break
      this.entries.delete(oldest.value)
    }
  }

  clear() {
    this.entries.clear()
  }
}

/** A cache of the small derived view of one Session log, keyed by log shape. */
class DerivedCache {
  constructor(limit) {
    this.limit = limit
    this.entries = new Map()
  }

  get(sessionId, fingerprint) {
    const entry = this.entries.get(sessionId)
    if (entry === undefined || entry.fingerprint !== fingerprint) return undefined
    return entry.value
  }

  set(sessionId, fingerprint, value) {
    this.entries.delete(sessionId)
    this.entries.set(sessionId, { fingerprint, value })
    while (this.entries.size > this.limit) {
      const oldest = this.entries.keys().next()
      if (oldest.done === true) break
      this.entries.delete(oldest.value)
    }
  }

  clear() {
    this.entries.clear()
  }
}

/** Whether a path exists. */
async function fileExists(path) {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

/**
 * Find one file by exact basename under a directory, breadth-first.
 * @param root - directory to search.
 * @param name - basename to match (case-insensitively on Windows).
 * @param maxDepth - directory levels to descend.
 * @param maxEntries - directory entries to visit.
 * @returns the first match, or null.
 */
async function findByName(root, name, maxDepth, maxEntries) {
  const target = process.platform === 'win32' ? name.toLowerCase() : name
  const visited = { count: 0 }
  const walk = async (dir, depth) => {
    let handle
    try {
      handle = await opendir(dir)
    } catch {
      return null
    }
    const children = []
    for await (const entry of handle) {
      visited.count += 1
      if (visited.count > maxEntries) return null
      const full = resolve(dir, entry.name)
      if (entry.isFile()) {
        const key = process.platform === 'win32' ? entry.name.toLowerCase() : entry.name
        if (key === target) return full
        continue
      }
      if (entry.isDirectory() && depth < maxDepth && !SCAN_SKIP_DIRS.has(entry.name) && !entry.name.startsWith('.')) {
        children.push(full)
      }
    }
    for (const child of children) {
      const found = await walk(child, depth + 1)
      if (found !== null) return found
    }
    return null
  }
  return walk(root, 0)
}

/**
 * A presented file may have been moved after it was declared; follow the same
 * basename into its original parent's subdirectories before giving up.
 * @param absolute - the path the model presented.
 * @returns the existing path (possibly moved), or the original path.
 */
async function resolvePresentedPath(absolute) {
  if (await fileExists(absolute)) return absolute
  const base = absolute.split(/[\\/]/).pop()
  if (base === undefined || base === '') return absolute
  const found = await findByName(dirname(absolute), base, 3, 1500)
  return found ?? absolute
}

/**
 * Run one git command, collecting bounded output.
 * @returns exit facts plus collected text; `ok` is false for spawn or exit failures.
 */
async function runGit(ctx, executable, cwd, args, config, signal) {
  let handle
  try {
    handle = ctx.subprocess.spawn({
      argv: [executable, ...args],
      cwd,
      stdio: {
        stdin: 'ignore',
        stdout: { maxBytes: config.gitOutputMaxBytes },
        stderr: { maxBytes: 64 * 1024 },
      },
      graceMs: 1000,
      signal: AbortSignal.any([signal, AbortSignal.timeout(config.gitTimeoutMs)]),
    })
  } catch {
    return { ok: false, stdout: '', stderr: '' }
  }
  let outcome
  try {
    outcome = await handle.done
  } catch {
    return { ok: false, stdout: '', stderr: '' }
  }
  const stdout = handle.collected.stdout === undefined ? '' : handle.collected.stdout.readFrom(0).text
  const stderr = handle.collected.stderr === undefined ? '' : handle.collected.stderr.readFrom(0).text
  return { ok: outcome.exitCode === 0, stdout, stderr }
}

/**
 * Locate the git executable once per plugin lifetime.
 * @returns the executable path, or null when git is unavailable.
 */
async function detectGit(ctx, config, signal) {
  if (config.gitExecutable !== '') {
    try {
      return await ctx.subprocess.resolveExecutable(config.gitExecutable, undefined, signal)
    } catch {
      /* fall through to auto-detection */
    }
  }
  try {
    return await ctx.subprocess.resolveExecutable('git', undefined, signal)
  } catch {
    /* fall through to the known locations */
  }
  for (const candidate of GIT_CANDIDATES) {
    try {
      await access(candidate)
      return candidate
    } catch {
      /* keep looking */
    }
  }
  return null
}

/**
 * Parse `git status --porcelain=v1 -z` into a path → two-letter code map.
 * @param text - NUL-terminated porcelain output.
 * @returns normalized path keys with their status code.
 */
function parseStatus(text) {
  const entries = new Map()
  if (text === '') return entries
  const records = text.split('\0')
  for (let index = 0; index < records.length; index += 1) {
    const record = records[index]
    if (record === undefined || record === '') continue
    const code = record.slice(0, 2)
    const path = record.slice(3)
    if (code[0] === 'R' || code[0] === 'C') index += 1
    if (path === '') continue
    entries.set(gitKey(path), code)
  }
  return entries
}

/** Classify one porcelain status code. */
function stateOf(code) {
  if (code === '??') return 'untracked'
  if (code[0] === 'D' || code[1] === 'D') return 'deleted'
  if (code[0] !== ' ' && code[0] !== '!') return 'staged'
  if (code[1] !== ' ' && code[1] !== '!') return 'modified'
  return 'committed'
}

/** Paths named by an `apply_patch` argument blob. */
function applyPatchPaths(raw) {
  let text = raw
  try {
    const parsed = JSON.parse(raw)
    if (parsed !== null && typeof parsed === 'object') {
      for (const field of ['patch', 'input', 'diff', 'text']) {
        if (typeof parsed[field] === 'string') {
          text = parsed[field]
          break
        }
      }
    }
  } catch {
    /* not JSON: scan the raw text */
  }
  const paths = []
  const pattern = /^\*\*\* (?:Add|Update|Delete) File: (.+)$/gm
  let match
  while ((match = pattern.exec(text)) !== null) {
    const path = match[1].trim()
    if (path !== '') paths.push(path)
  }
  return paths
}

/**
 * Fold mutating tool calls out of a Session log.
 * @param events - complete Session event log.
 * @returns `{ path, turn }` in call order, one entry per call (duplicates kept).
 */
function collectToolCalls(events) {
  const calls = []
  for (const event of events) {
    if (event.type !== 'tool/call') continue
    const data = event.data
    if (data === null || typeof data !== 'object') continue
    const turn = Number.isSafeInteger(data.turn) ? data.turn : 0
    const name = typeof data.name === 'string' ? data.name : ''
    const raw = typeof data.arguments === 'string' ? data.arguments : ''
    if (name === 'apply_patch') {
      for (const path of applyPatchPaths(raw)) calls.push({ path, turn })
      continue
    }
    if (!PATH_ARGUMENT_TOOLS.has(name)) continue
    let args
    try {
      args = JSON.parse(raw)
    } catch {
      continue
    }
    if (args === null || typeof args !== 'object') continue
    const path = typeof args.file_path === 'string' && args.file_path.trim() !== ''
      ? args.file_path.trim()
      : typeof args.path === 'string' && args.path.trim() !== ''
        ? args.path.trim()
        : ''
    if (path !== '') calls.push({ path, turn })
  }
  return calls
}

/**
 * Read the parts of a Session log the summary needs and cannot take from the
 * recorder alone: the Session directory, presented deliverables, the latest
 * goal, per-turn time windows, and file-tool targets.
 *
 * A small derived cache keyed by the log's shape keeps a polling client from
 * re-reading a large log on every request.
 * @param ctx - host context.
 * @param config - validated bounds.
 * @param sessionId - Session to read.
 * @param records - the already-listed lightweight event records.
 * @returns the derived view; empty when the log is too large or unreadable.
 */
async function deriveSession(ctx, config, sessionId, records) {
  const derived = {
    cwd: undefined,
    presented: [],
    goal: null,
    windows: [],
    toolFiles: [],
  }
  if (records.length > config.logMaxEvents) return derived
  let snapshot
  try {
    snapshot = await ctx.sessionQuery.readSession(sessionId)
  } catch {
    return derived
  }
  derived.cwd = snapshot.session.cwd
  const turnStarts = new Map()
  const turnEnds = new Map()
  let lastTime = 0
  for (const event of snapshot.events) {
    if (typeof event.time === 'number' && event.time > lastTime) lastTime = event.time
    const type = event.type
    if (type === 'turn/start') {
      if (event.data !== null && typeof event.data === 'object' && Number.isSafeInteger(event.data.turn)) {
        turnStarts.set(event.data.turn, event.time)
      }
      continue
    }
    if (type === 'turn/end') {
      if (event.data !== null && typeof event.data === 'object' && Number.isSafeInteger(event.data.turn)) {
        turnEnds.set(event.data.turn, event.time)
      }
      continue
    }
    if (type === 'goal/change') {
      const data = event.data
      if (data === null || typeof data !== 'object') continue
      if (data.operation === 'clear') continue
      const goal = data.goal
      if (goal === null || typeof goal !== 'object') continue
      if (typeof goal.objective !== 'string' || goal.objective.trim() === '') continue
      derived.goal = {
        objective: goal.objective,
        phase: typeof goal.phase === 'string' ? goal.phase : '',
      }
      continue
    }
    if (type === 'deliverables/presented') {
      const data = event.data
      if (data === null || typeof data !== 'object' || !Array.isArray(data.files)) continue
      const turn = Number.isSafeInteger(data.turn) ? data.turn : null
      for (const file of data.files) {
        if (file === null || typeof file !== 'object') continue
        if (typeof file.path !== 'string' || file.path.trim() === '') continue
        derived.presented.push({
          path: file.path.trim(),
          description: typeof file.description === 'string' ? file.description : null,
          turn,
        })
      }
    }
  }
  const turns = [...turnStarts.keys()].sort((left, right) => left - right)
  derived.windows = turns.map((turn, index) => {
    const start = turnStarts.get(turn)
    const next = turns[index + 1]
    const end = turnEnds.has(turn)
      ? turnEnds.get(turn)
      : (next !== undefined ? turnStarts.get(next) : Math.max(lastTime, start) + 1)
    return { turn, start, end }
  })
  derived.toolFiles = collectToolCalls(snapshot.events)
  return derived
}

/**
 * Scan the project directories this Session touched for document files whose
 * modification time falls inside the requested window. This is how a document
 * produced by a shell command — and therefore absent from Git status and from
 * the recorder — still appears.
 * @param cwd - Session working directory.
 * @param seeds - absolute paths of files already attributed to the Session.
 * @param config - validated bounds.
 * @param since - earliest accepted modification time.
 * @param signal - cancellation.
 * @returns `{ absolute, modifiedAt }` for each candidate document.
 */
async function scanDocuments(cwd, seeds, config, since, signal) {
  const roots = new Map()
  for (const absolute of seeds) {
    const relative = relativePosix(cwd, absolute)
    if (relative === null || relative === '') continue
    const segments = relative.split('/')
    const root = segments.length > 1 ? resolve(cwd, segments[0]) : cwd
    roots.set(keyOf(root), root)
    if (roots.size >= 6) break
  }
  return scanRoots([...roots.values()], config, since, signal)
}

/**
 * Walk the given roots for candidate documents modified no earlier than `since`.
 * Shared by the request-time scan and the turn-end recorder.
 * @param roots - absolute directories to walk.
 * @param config - validated bounds.
 * @param since - earliest accepted modification time (0 accepts everything).
 * @param signal - cancellation.
 * @returns `{ absolute, modifiedAt }` for each candidate.
 */
async function scanRoots(roots, config, since, signal) {
  const found = []
  const state = { visited: 0 }
  const deadline = Date.now() + config.scanBudgetMs

  const walk = async (dir, depth) => {
    if (found.length >= config.scanMaxFiles || Date.now() > deadline || signal.aborted) return
    let handle
    try {
      handle = await opendir(dir)
    } catch {
      return
    }
    for await (const entry of handle) {
      state.visited += 1
      if (state.visited > config.scanMaxEntries || Date.now() > deadline || signal.aborted) return
      if (found.length >= config.scanMaxFiles) return
      const full = resolve(dir, entry.name)
      if (entry.isDirectory()) {
        if (depth < config.scanMaxDepth && !SCAN_SKIP_DIRS.has(entry.name) && !entry.name.startsWith('.')) {
          await walk(full, depth + 1)
        }
        continue
      }
      if (!entry.isFile() || !isCandidateDocumentName(entry.name)) continue
      let info
      try {
        info = await stat(full)
      } catch {
        continue
      }
      if (info.mtimeMs < since) continue
      found.push({ absolute: full, modifiedAt: info.mtimeMs })
    }
  }

  for (const root of roots) await walk(root, 0)
  return found
}

/** Where the per-Session turn ledgers live. */
function ledgerDirectory(config) {
  if (config.ledgerDir !== '') return config.ledgerDir
  const local = process.env.LOCALAPPDATA
  if (typeof local === 'string' && local !== '') return join(local, 'dsh-session-key-files')
  const xdg = process.env.XDG_CACHE_HOME
  if (typeof xdg === 'string' && xdg !== '') return join(xdg, 'dsh-session-key-files')
  return join(tmpdir(), 'dsh-session-key-files')
}

const SETTINGS_ROUTE = '/api/session-keyfiles.settings'

/** Feature switches owned by the plugin's own settings page. */
const SETTINGS_DEFAULTS = {
  view: true,
  card: true,
  sidebar: true,
  autoOpen: true,
  pathLinks: true,
  promptSection: true,
  recordTurns: true,
}

/** Path of the persisted switches (next to the turn ledgers). */
function settingsPath(config) {
  return join(ledgerDirectory(config), 'settings.json')
}


/**
 * Small durable settings store: read once on first use, patched from the
 * Settings page, and consulted by every gated feature (prompt section and
 * turn-end ledger on the Host, the rest on the Client).
 */
class PluginSettings {
  constructor(config) {
    this.config = config
    this.value = { ...SETTINGS_DEFAULTS }
    this.loaded = false
    this.loading = undefined
  }

  async ensureLoaded() {
    if (this.loaded) return this.value
    if (this.loading === undefined) {
      this.loading = (async () => {
        try {
          const parsed = JSON.parse(await readFile(settingsPath(this.config), 'utf8'))
          if (parsed !== null && typeof parsed === 'object') {
            for (const key of Object.keys(SETTINGS_DEFAULTS)) {
              if (typeof parsed[key] === 'boolean') this.value[key] = parsed[key]
            }
          }
        } catch {
          /* first run or unreadable: keep the defaults */
        }
        this.loaded = true
      })().finally(() => {
        this.loading = undefined
      })
    }
    await this.loading
    return this.value
  }

  async patch(patch) {
    await this.ensureLoaded()
    for (const key of Object.keys(SETTINGS_DEFAULTS)) {
      if (typeof patch[key] === 'boolean') this.value[key] = patch[key]
    }
    try {
      await mkdir(ledgerDirectory(this.config), { recursive: true })
      const target = settingsPath(this.config)
      const temporary = `${target}.${process.pid}.${Date.now()}.tmp`
      await writeFile(temporary, JSON.stringify(this.value, null, 2), 'utf8')
      await rename(temporary, target)
    } catch {
      /* persistence is best-effort; the in-memory value still applies */
    }
    return this.value
  }
}

/** Answer the settings read and patch route. */
function createSettingsHandler(settings) {
  return async (request) => {
    try {
      if (request.method === 'POST') {
        const body = await request.json()
        if (body === null || typeof body !== 'object') {
          return Response.json({ error: 'a JSON object is required' }, { status: 400, headers: NO_STORE })
        }
        return Response.json(await settings.patch(body), { headers: NO_STORE })
      }
      return Response.json(await settings.ensureLoaded(), { headers: NO_STORE })
    } catch (error) {
      return Response.json({ error: String(error) }, { status: 400, headers: NO_STORE })
    }
  }
}

/**
 * Durable per-Session record of the documents each turn produced, written when
 * the turn stops. A shell-created document has no durable turn attribution
 * anywhere else, so this ledger is what keeps "which turn delivered what" exact
 * across restarts.
 */
class TurnLedger {
  constructor(ctx, config, settings) {
    this.ctx = ctx
    this.config = config
    this.settings = settings
    this.sessions = new Map()
  }

  entry(sessionId) {
    let entry = this.sessions.get(sessionId)
    if (entry === undefined) {
      entry = { turns: new Map(), baseline: new Map(), loaded: false, loading: undefined }
      this.sessions.set(sessionId, entry)
    }
    return entry
  }

  pathOf(sessionId) {
    return join(ledgerDirectory(this.config), `${sessionId}.json`)
  }

  async ensureLoaded(sessionId) {
    const entry = this.entry(sessionId)
    if (entry.loaded) return entry
    if (entry.loading === undefined) {
      entry.loading = (async () => {
        try {
          const text = await readFile(this.pathOf(sessionId), 'utf8')
          const parsed = JSON.parse(text)
          if (parsed !== null && typeof parsed === 'object' && Array.isArray(parsed.turns)) {
            for (const record of parsed.turns) {
              if (record === null || typeof record !== 'object') continue
              if (!Number.isSafeInteger(record.turn) || !Array.isArray(record.paths)) continue
              entry.turns.set(record.turn, {
                at: Number.isSafeInteger(record.at) ? record.at : null,
                paths: record.paths.filter((path) => typeof path === 'string' && path !== ''),
              })
            }
          }
        } catch {
          /* no ledger yet, or unreadable: start empty */
        }
        entry.loaded = true
      })().finally(() => {
        entry.loading = undefined
      })
    }
    await entry.loading
    return entry
  }

  async save(sessionId) {
    const entry = await this.ensureLoaded(sessionId)
    const turns = [...entry.turns.entries()]
      .sort((left, right) => right[0] - left[0])
      .slice(0, this.config.ledgerMaxTurns)
      .map(([turn, record]) => ({ turn, at: record.at, paths: record.paths }))
    try {
      await mkdir(ledgerDirectory(this.config), { recursive: true })
      const target = this.pathOf(sessionId)
      const temporary = `${target}.tmp`
      await writeFile(temporary, JSON.stringify({ version: 1, sessionId, turns }), 'utf8')
      await rename(temporary, target)
    } catch {
      /* a cache write failure never blocks the turn */
    }
  }

  /**
   * Capture one stopped turn: diff the document set against the previous turn's
   * baseline and record the changed paths under this turn. The first capture
   * only seeds the baseline, so a plugin loaded mid-session cannot mislabel
   * every pre-existing document.
   * @param agent - the stopping Agent.
   * @param turn - the turn number.
   * @param signal - turn-stopping cancellation.
   */
  async capture(agent, turn, signal) {
    const session = agent.session
    const sessionId = session.header.id
    const cwd = session.header.cwd
    if (typeof cwd !== 'string' || cwd === '') return
    if (session.header.origin === 'subagent' || (session.header.delegationDepth ?? 0) > 0) return
    await this.settings.ensureLoaded()
    if (this.settings.value.recordTurns === false) return
    const entry = await this.ensureLoaded(sessionId)
    const documents = await scanRoots([cwd], this.config, 0, signal)
    const next = new Map()
    for (const document of documents) {
      next.set(keyOf(document.absolute), { absolute: document.absolute, modifiedAt: document.modifiedAt })
    }
    const changed = []
    if (entry.baseline.size > 0) {
      for (const [key, document] of next) {
        const before = entry.baseline.get(key)
        if (before === undefined || document.modifiedAt > before) changed.push(document.absolute)
      }
    }
    entry.baseline = next
    if (changed.length === 0) return
    entry.turns.set(turn, { at: Date.now(), paths: changed })
    await this.save(sessionId)
  }

  /** The recorded turns, loading the Session's ledger file on first use. */
  async turnsOf(sessionId) {
    if (!this.config.recordTurns) return new Map()
    const entry = await this.ensureLoaded(sessionId)
    return entry.turns
  }
}

/**
 * Resolve a path written in prose: absolute, relative to the Session workspace,
 * relative to a presented file's folder, or a unique basename under one of them.
 * @returns the absolute path, or null when no candidate exists.
 */
async function resolveProsePath(ctx, config, sessionId, rawPath, signal) {
  let value = typeof rawPath === 'string' ? rawPath.trim() : ''
  if (value === '' || value.length > 400) return null
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    value = value.slice(1, -1).trim()
  }
  if (value === '' || value.includes('://') || value.startsWith('#')) return null
  if (isAbsolutePath(value)) {
    const candidate = resolve(value)
    if (await fileExists(candidate)) return candidate
  }
  let snapshot
  try {
    snapshot = await ctx.sessionQuery.readSession(sessionId)
  } catch {
    snapshot = undefined
  }
  const roots = []
  const cwd = snapshot === undefined ? undefined : snapshot.session.cwd
  if (typeof cwd === 'string' && cwd !== '') roots.push(cwd)
  if (snapshot !== undefined) {
    for (const event of snapshot.events) {
      if (event.type !== 'deliverables/presented') continue
      const data = event.data
      if (data === null || typeof data !== 'object' || !Array.isArray(data.files)) continue
      for (const file of data.files) {
        if (file === null || typeof file !== 'object' || typeof file.path !== 'string') continue
        roots.push(dirname(absoluteOf(cwd, file.path)))
      }
    }
  }
  const seen = new Set()
  const unique = []
  for (const root of roots) {
    const key = keyOf(root)
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(root)
    if (unique.length >= 8) break
  }
  if (!isAbsolutePath(value)) {
    for (const root of unique) {
      const candidate = resolve(root, value)
      if (await fileExists(candidate)) return candidate
    }
  }
  const base = value.split(/[\\/]/).pop()
  if (base !== undefined && base !== '') {
    for (const root of unique) {
      const found = await findByName(root, base, 3, 1500)
      if (found !== null) return found
    }
  }
  return null
}

/**
 * Build the complete payload for one Session.
 * @param ctx - host context with the query, recorder, and subprocess capabilities.
 * @param config - validated bounds.
 * @param derivedCache - small per-Session derived-view cache.
 * @param sessionId - the Session to describe.
 * @param signal - request + lifetime cancellation.
 * @param executable - resolved git executable, or null.
 * @returns the JSON payload the browser half renders.
 */
async function compute(ctx, config, derivedCache, ledger, sessionId, signal, executable) {
  signal.throwIfAborted()
  const records = await ctx.sessionQuery.listEvents(sessionId)
  const fingerprint = `${records.length}|${records.length === 0 ? -1 : records[records.length - 1].seq}`
  let derived = derivedCache.get(sessionId, fingerprint)
  if (derived === undefined) {
    derived = await deriveSession(ctx, config, sessionId, records)
    derivedCache.set(sessionId, fingerprint, derived)
  }

  const summaries = []
  for (const record of records) {
    if (record.type !== 'workspace/changes') continue
    const summary = ctx.workspaceChanges.summary(sessionId, record.seq)
    if (summary !== undefined) summaries.push(summary)
  }

  let cwd = summaries.length > 0 ? summaries[summaries.length - 1].cwd : derived.cwd
  if (cwd === undefined) {
    try {
      cwd = (await ctx.sessionQuery.readSession(sessionId)).session.cwd
    } catch {
      cwd = undefined
    }
  }

  /** @type {Map<string, object>} */
  const files = new Map()
  const remember = (absolute) => {
    const key = keyOf(absolute)
    let entry = files.get(key)
    if (entry === undefined) {
      entry = {
        absolute,
        path: '',
        display: '',
        added: 0,
        deleted: 0,
        binary: false,
        oversized: false,
        lastTurn: null,
        turns: new Set(),
        presented: false,
        presentedTurns: new Set(),
        description: null,
        modifiedAt: null,
      }
      files.set(key, entry)
    }
    return entry
  }

  for (const summary of summaries) {
    for (const file of summary.files) {
      if (typeof file.path !== 'string' || file.path === '') continue
      const absolute = absoluteOf(summary.cwd, file.path)
      const entry = remember(absolute)
      if (entry.path === '') entry.path = file.path
      entry.display = typeof file.display === 'string' && file.display !== ''
        ? file.display
        : displayFor(summary.cwd, absolute)
      entry.added += Number.isSafeInteger(file.added) ? file.added : 0
      entry.deleted += Number.isSafeInteger(file.deleted) ? file.deleted : 0
      entry.binary = entry.binary || file.binary === true
      entry.oversized = entry.oversized || file.oversized === true
      entry.lastTurn = entry.lastTurn === null ? summary.turn : Math.max(entry.lastTurn, summary.turn)
      entry.turns.add(summary.turn)
    }
  }

  const resolvedPresented = new Map()
  for (const presentedFile of derived.presented) {
    const declared = absoluteOf(cwd, presentedFile.path)
    const declaredKey = keyOf(declared)
    let resolved = resolvedPresented.get(declaredKey)
    if (resolved === undefined) {
      resolved = await resolvePresentedPath(declared)
      resolvedPresented.set(declaredKey, resolved)
    }
    const entry = remember(resolved)
    entry.presented = true
    if (presentedFile.description !== null) entry.description = presentedFile.description
    if (entry.path === '') {
      entry.path = displayFor(cwd, resolved)
      entry.display = entry.path
    }
    if (presentedFile.turn !== null) {
      entry.turns.add(presentedFile.turn)
      entry.presentedTurns.add(presentedFile.turn)
      entry.lastTurn = entry.lastTurn === null
        ? presentedFile.turn
        : Math.max(entry.lastTurn, presentedFile.turn)
    }
  }

  for (const call of derived.toolFiles) {
    const absolute = absoluteOf(cwd, call.path)
    const entry = remember(absolute)
    if (entry.path === '') {
      entry.path = call.path
      entry.display = displayFor(cwd, absolute)
    }
    if (call.turn > 0) {
      entry.turns.add(call.turn)
      entry.lastTurn = entry.lastTurn === null ? call.turn : Math.max(entry.lastTurn, call.turn)
    }
  }

  const recordedTurns = config.recordTurns && ledger !== undefined
    ? await ledger.turnsOf(sessionId).catch(() => new Map())
    : new Map()
  const recordedByPath = new Map()
  for (const [turn, record] of recordedTurns) {
    for (const path of record.paths) {
      const key = keyOf(path)
      let slot = recordedByPath.get(key)
      if (slot === undefined) {
        slot = { absolute: path, turns: new Set() }
        recordedByPath.set(key, slot)
      }
      slot.turns.add(turn)
    }
  }

  if (config.scanDocuments && cwd !== undefined) {
    const firstStart = derived.windows.length > 0
      ? derived.windows[0].start
      : Date.now() - config.scanWindowMs
    const since = Math.max(firstStart - 60000, Date.now() - config.scanWindowMs)
    const seeds = [...files.values()].map((entry) => entry.absolute)
    const found = await scanDocuments(cwd, seeds, config, since, signal)
    for (const document of found) {
      const entry = remember(document.absolute)
      if (entry.path === '') {
        entry.path = displayFor(cwd, document.absolute)
        entry.display = entry.path
      }
      entry.modifiedAt = document.modifiedAt
      const recorded = recordedByPath.get(keyOf(document.absolute))
      if (recorded !== undefined) {
        for (const turn of recorded.turns) {
          entry.turns.add(turn)
          entry.lastTurn = entry.lastTurn === null ? turn : Math.max(entry.lastTurn, turn)
        }
        continue
      }
      const turn = turnForTime(derived.windows, document.modifiedAt)
      if (turn !== null) {
        entry.turns.add(turn)
        entry.lastTurn = entry.lastTurn === null ? turn : Math.max(entry.lastTurn, turn)
      }
    }
  }

  for (const slot of recordedByPath.values()) {
    const entry = remember(slot.absolute)
    if (entry.path === '') {
      entry.path = displayFor(cwd, slot.absolute)
      entry.display = entry.path
    }
    for (const turn of slot.turns) {
      entry.turns.add(turn)
      entry.lastTurn = entry.lastTurn === null ? turn : Math.max(entry.lastTurn, turn)
    }
  }

  // A turn that declared its own deliverables keeps only what it declared: build
  // intermediates written in the same window (raw_/tmp_/base_/prev_ copies) must
  // not join that turn's results. A presented file likewise counts only in the
  // turns that actually declared it (a later read/edit must not re-list it).
  const presentedTurns = new Set(
    derived.presented.filter((file) => file.turn !== null).map((file) => file.turn),
  )
  for (const entry of files.values()) {
    if (entry.turns.size === 0) continue
    if (entry.presented) {
      for (const turn of [...entry.turns]) {
        if (!entry.presentedTurns.has(turn)) entry.turns.delete(turn)
      }
    } else if (presentedTurns.size > 0) {
      for (const turn of [...entry.turns]) {
        if (presentedTurns.has(turn)) entry.turns.delete(turn)
      }
    }
    if (entry.turns.size === 0) {
      entry.demoted = true
      entry.lastTurn = null
    } else {
      entry.lastTurn = Math.max(...entry.turns)
    }
  }

  /** The category a remembered file is shown under (demoted guesses become helpers). */
  const categoryFor = (entry) => (entry.demoted === true ? 'other' : categoryOf(entry.presented, entry.path))

  const sorted = [...files.values()].sort((left, right) => {
    const rank = categoryRank(categoryFor(left)) - categoryRank(categoryFor(right))
    if (rank !== 0) return rank
    const leftTurn = left.lastTurn === null ? 0 : left.lastTurn
    const rightTurn = right.lastTurn === null ? 0 : right.lastTurn
    if (leftTurn !== rightTurn) return rightTurn - leftTurn
    const leftTime = left.modifiedAt === null ? 0 : left.modifiedAt
    const rightTime = right.modifiedAt === null ? 0 : right.modifiedAt
    if (leftTime !== rightTime) return rightTime - leftTime
    return (left.display || left.path).localeCompare(right.display || right.path)
  })
  const listed = sorted.slice(0, config.maxFiles)

  const repositories = new Map()
  const directories = new Map()

  const repositoryOf = async (absolute) => {
    if (executable === null) return null
    const directory = dirname(absolute)
    const key = keyOf(directory)
    if (directories.has(key)) return directories.get(key)
    const result = await runGit(ctx, executable, directory, ['rev-parse', '--show-toplevel'], config, signal)
    let root = null
    if (result.ok) {
      const line = result.stdout.trim().split(/\r?\n/)[0]
      if (typeof line === 'string' && line !== '') root = resolve(line)
    }
    directories.set(key, root)
    return root
  }

  const repositoryInfo = async (root) => {
    const key = keyOf(root)
    const known = repositories.get(key)
    if (known !== undefined) return known
    const info = {
      root,
      branch: null,
      head: null,
      dirty: 0,
      status: new Map(),
      tracked: null,
    }
    repositories.set(key, info)
    const branch = await runGit(ctx, executable, root, ['rev-parse', '--abbrev-ref', 'HEAD'], config, signal)
    if (branch.ok && branch.stdout.trim() !== '') info.branch = branch.stdout.trim().split(/\r?\n/)[0]
    const head = await runGit(ctx, executable, root, ['rev-parse', '--short', 'HEAD'], config, signal)
    if (head.ok && head.stdout.trim() !== '') info.head = head.stdout.trim().split(/\r?\n/)[0]
    const status = await runGit(
      ctx,
      executable,
      root,
      ['status', '--porcelain=v1', '-z', '--untracked-files=normal'],
      config,
      signal,
    )
    if (status.ok) {
      info.status = parseStatus(status.stdout)
      info.dirty = info.status.size
    }
    const tracked = await runGit(ctx, executable, root, ['ls-files', '-z'], config, signal)
    if (tracked.ok) {
      info.tracked = new Set(tracked.stdout.split('\0').filter((path) => path !== '').map(gitKey))
    }
    return info
  }

  /**
   * Last commit touching each of these paths, from one bounded history walk.
   * @param root - repository root.
   * @param relatives - repository-relative paths of the listed files.
   * @returns the first (most recent) commit seen for each touched path.
   */
  const lastCommitsOf = async (root, relatives) => {
    const commits = new Map()
    if (relatives.length === 0) return commits
    const result = await runGit(
      ctx,
      executable,
      root,
      ['log', '-n', String(config.logLookupLimit), '--format=%x1e%h%x1f%ct%x1f%s', '--name-only', '--', ...relatives],
      config,
      signal,
    )
    if (!result.ok || result.stdout === '') return commits
    for (const block of result.stdout.split('\x1e')) {
      if (block === '') continue
      const lines = block.split(/\r?\n/)
      const [short, stamp, subject] = (lines[0] === undefined ? '' : lines[0]).split('\x1f')
      if (short === undefined || short === '') continue
      const at = Number(stamp)
      const commit = {
        short,
        subject: typeof subject === 'string' ? subject : '',
        at: Number.isFinite(at) ? at * 1000 : null,
      }
      for (const line of lines.slice(1)) {
        const path = line.trim()
        if (path === '') continue
        const key = gitKey(path)
        if (!commits.has(key)) commits.set(key, commit)
      }
    }
    return commits
  }

  const placement = new Map()
  const byRepository = new Map()
  for (const entry of listed) {
    const root = executable === null ? null : await repositoryOf(entry.absolute)
    placement.set(entry, root)
    if (root === null) continue
    const relative = relativePosix(root, entry.absolute)
    if (relative === null || relative === '') continue
    const key = keyOf(root)
    let bucket = byRepository.get(key)
    if (bucket === undefined) {
      bucket = { root, relatives: new Set() }
      byRepository.set(key, bucket)
    }
    bucket.relatives.add(relative)
  }

  const repositoryFacts = new Map()
  for (const [key, bucket] of byRepository) {
    const info = await repositoryInfo(bucket.root)
    const commits = await lastCommitsOf(bucket.root, [...bucket.relatives])
    repositoryFacts.set(key, { info, commits })
  }

  const filesPayload = []
  let results = 0
  let auxiliary = 0
  for (const entry of listed) {
    const category = categoryFor(entry)
    if (category === 'deliverable' || category === 'document') results += 1
    else auxiliary += 1
    const item = {
      path: entry.path,
      display: entry.display,
      absolute: toPosix(entry.absolute),
      added: entry.added,
      deleted: entry.deleted,
      binary: entry.binary,
      oversized: entry.oversized,
      lastTurn: entry.lastTurn,
      turns: [...entry.turns].sort((left, right) => left - right),
      modifiedAt: entry.modifiedAt,
      category,
      presented: entry.presented,
      description: entry.description,
      tracked: false,
      state: executable === null ? 'unknown' : 'outside',
      staged: false,
      repo: null,
      lastCommit: null,
    }
    const root = placement.get(entry)
    if (root !== null && root !== undefined) {
      const relative = relativePosix(root, entry.absolute)
      const facts = repositoryFacts.get(keyOf(root))
      if (relative !== null && relative !== '' && facts !== undefined) {
        const key = gitKey(relative)
        const info = facts.info
        const code = info.status.get(key)
        const tracked = info.tracked === null ? undefined : info.tracked.has(key)
        item.repo = toPosix(root)
        item.tracked = tracked === true
        item.staged = code !== undefined && code[0] !== ' ' && code[0] !== '?'
        if (code !== undefined) item.state = stateOf(code)
        else if (tracked === true) item.state = 'committed'
        else if (tracked === false) item.state = (await fileExists(entry.absolute)) ? 'ignored' : 'deleted'
        else item.state = 'unknown'
        if (item.state !== 'untracked' && item.state !== 'ignored' && item.state !== 'deleted') {
          item.lastCommit = facts.commits.get(key) ?? null
        }
      }
    }
    if ((item.state === 'outside' || item.state === 'unknown') && !(await fileExists(entry.absolute))) {
      item.state = 'deleted'
    }
    filesPayload.push(item)
  }

  const atByTurn = new Map()
  for (const window of derived.windows) atByTurn.set(window.turn, window.start)
  for (const [turn, record] of recordedTurns) {
    if (!atByTurn.has(turn) && Number.isSafeInteger(record.at)) atByTurn.set(turn, record.at)
  }
  const resultTurns = new Set()
  for (const item of filesPayload) {
    if (item.category !== 'deliverable' && item.category !== 'document') continue
    for (const turn of item.turns) resultTurns.add(turn)
  }
  const turnsPayload = [...resultTurns]
    .sort((left, right) => right - left)
    .map((turn) => ({ turn, at: atByTurn.get(turn) ?? null }))

  const repositoriesPayload = [...repositories.values()].map((info) => ({
    root: toPosix(info.root),
    branch: info.branch,
    head: info.head,
    dirty: info.dirty,
  }))

  let currentTurn = null
  const considerTurn = (turn) => {
    if (!Number.isSafeInteger(turn)) return
    if (currentTurn === null || turn > currentTurn) currentTurn = turn
  }
  for (const window of derived.windows) considerTurn(window.turn)
  for (const summary of summaries) considerTurn(summary.turn)
  for (const turn of recordedTurns.keys()) considerTurn(turn)

  return {
    sessionId,
    cwd: typeof cwd === 'string' ? toPosix(cwd) : null,
    generatedAt: Date.now(),
    gitAvailable: executable !== null,
    goal: derived.goal,
    currentTurn,
    files: filesPayload,
    results,
    auxiliary,
    turns: turnsPayload,
    total: files.size,
    truncated: files.size > listed.length,
    repositories: repositoriesPayload,
  }
}

/**
 * Answer one summary request.
 * @param request - authenticated browser request.
 * @returns the JSON payload, or a refusal.
 */
function createHandler(ctx, config, cache, derivedCache, ledger, lifetimeSignal) {
  let executablePromise
  const executable = () => {
    if (executablePromise === undefined) {
      const signal = AbortSignal.any([lifetimeSignal, AbortSignal.timeout(5000)])
      executablePromise = detectGit(ctx, config, signal).catch(() => null)
    }
    return executablePromise
  }

  return async (request) => {
    const sessionId = new URL(request.url).searchParams.get('sessionId')
    if (typeof sessionId !== 'string' || sessionId === '') {
      return Response.json({ error: 'sessionId is required' }, { status: 400, headers: NO_STORE })
    }
    const cached = cache.get(sessionId)
    if (cached !== undefined) return Response.json(cached, { headers: NO_STORE })
    const signal = AbortSignal.any([
      request.signal,
      lifetimeSignal,
      AbortSignal.timeout(config.requestTimeoutMs),
    ])
    try {
      const payload = await compute(ctx, config, derivedCache, ledger, sessionId, signal, await executable())
      cache.set(sessionId, payload)
      return Response.json(payload, { headers: NO_STORE })
    } catch (error) {
      if (signal.aborted) {
        return Response.json({ error: 'request aborted' }, { status: 503, headers: NO_STORE })
      }
      const message = error instanceof Error ? error.message : String(error)
      return Response.json({ error: message }, { status: 500, headers: NO_STORE })
    }
  }
}

/**
 * Answer one prose-path resolution request.
 * @param request - authenticated browser request carrying `sessionId` and `path`.
 * @returns `{ path }` for an existing file, or a refusal.
 */
function createResolveHandler(ctx, config, lifetimeSignal) {
  return async (request) => {
    const query = new URL(request.url).searchParams
    const sessionId = query.get('sessionId')
    const path = query.get('path')
    if (typeof sessionId !== 'string' || sessionId === '') {
      return Response.json({ error: 'sessionId is required' }, { status: 400, headers: NO_STORE })
    }
    if (typeof path !== 'string' || path.trim() === '') {
      return Response.json({ error: 'path is required' }, { status: 400, headers: NO_STORE })
    }
    const signal = AbortSignal.any([
      request.signal,
      lifetimeSignal,
      AbortSignal.timeout(config.requestTimeoutMs),
    ])
    try {
      const resolved = await resolveProsePath(ctx, config, sessionId, path, signal)
      if (resolved === null) {
        return Response.json({ error: 'file not found' }, { status: 404, headers: NO_STORE })
      }
      return Response.json({ path: toPosix(resolved) }, { headers: NO_STORE })
    } catch (error) {
      if (signal.aborted) {
        return Response.json({ error: 'request aborted' }, { status: 503, headers: NO_STORE })
      }
      return Response.json({ error: String(error) }, { status: 500, headers: NO_STORE })
    }
  }
}

/**
 * Register the summary route, the prose-path resolver, and the turn-end
 * recorder for this profile.
 * @param ctx - host context.
 * @param rawConfig - the Loader row's config.
 */
function apply(ctx, rawConfig) {
  const config = normalizeConfig(rawConfig)
  const cache = new PayloadCache(config.cacheTtlMs, 24)
  const derivedCache = new DerivedCache(12)
  const settings = new PluginSettings(config)
  void settings.ensureLoaded()
  const ledger = new TurnLedger(ctx, config, settings)
  const lifetime = new AbortController()
  ctx.effect(() => () => {
    lifetime.abort()
    cache.clear()
    derivedCache.clear()
  })
  ctx.effect(() => ctx.connection.fetch.register({
    path: ROUTE,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: createHandler(ctx, config, cache, derivedCache, ledger, lifetime.signal),
  }))
  ctx.effect(() => ctx.connection.fetch.register({
    path: RESOLVE_ROUTE,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: createResolveHandler(ctx, config, lifetime.signal),
  }))
  ctx.effect(() => ctx.connection.fetch.register({
    path: SETTINGS_ROUTE,
    methods: ['GET', 'POST'],
    requestBody: 'buffered',
    fetch: createSettingsHandler(settings),
  }))
  ctx.effect(() => ctx.on('agent/turn-stopping', async (payload) => {
    try {
      await ledger.capture(payload.agent, payload.turn, payload.signal)
      cache.clear()
    } catch (error) {
      /* the ledger is best-effort; a failure never blocks the turn */
    }
  }), 'session-key-files: turn-end recorder')
  if (config.promptSection) {
    ctx.effect(() => ctx.systemPrompt.section({
      name: 'session-key-files:deliverables',
      order: 8900,
      text: () => (settings.value.promptSection ? DELIVERABLE_PROMPT : ''),
    }), 'session-key-files: deliverable contract')
  }
}

/** Services the route and the prompt contract need. */
const inject = ['connection', 'sessionQuery', 'workspaceChanges', 'subprocess', 'systemPrompt']

export { apply, inject }
