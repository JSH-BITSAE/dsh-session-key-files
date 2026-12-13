window.__ModuleLoader__.load({
  id: '@JSH-BITSAE/dsh-session-key-files',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** This implementation's identity in the tab system (also the body seat's key). */
    const ID = '@JSH-BITSAE/dsh-session-key-files'
    /** Sidebar tab type discriminator. */
    const KIND = 'key-files'
    /** Conversation View id; also the tab label's locale namespace. */
    const VIEW_ID = 'key-files'
    /** Locale namespace. */
    const NS = 'sessionKeyFiles'
    /** Document-relative summary route (no leading slash: the GUI may be mounted under a prefix). */
    const ROUTE = 'api/session-keyfiles.summary'
    /** Document-relative prose-path resolver. */
    const RESOLVE_ROUTE = 'api/session-keyfiles.resolve'
    /** Document-relative feature-switch route. */
    const SETTINGS_ROUTE = 'api/session-keyfiles.settings'
    /** Feature switches the settings page owns; every key defaults to on. */
    const SETTINGS_DEFAULTS = {
      view: true,
      card: true,
      sidebar: true,
      autoOpen: true,
      pathLinks: true,
      promptSection: true,
      recordTurns: true,
    }
    /** How long one summary answer is reused before a background refresh. */
    const SUMMARY_TTL = 15000
    /** How often a visible panel re-reads the summary. */
    const POLL_MS = 15000

    const ZH = {
      title: '交付件',
      guide: '本会话每轮的目标与交付件，以及它们的 Git 状态',
      refresh: '刷新',
      loading: '读取会话记录…',
      error: '无法读取会话记录',
      retry: '重试',
      goal: '目标',
      phaseActive: '进行中',
      phasePaused: '已暂停',
      phaseComplete: '已完成',
      phaseBlocked: '受阻',
      'repo.dirty': '{n} 个未提交',
      'repo.clean': '干净',
      noGit: '未找到 git',
      summaryCounts: '{turns} 轮 · 结果 {results} · 辅助 {auxiliary}',
      summaryEmpty: '暂无结果',
      turn: '第 {n} 轮',
      sessionGroup: '本会话工作区',
      auxiliary: '辅助文件 {n}',
      showAuxiliary: '显示',
      hideAuxiliary: '收起',
      noResults: '本会话没有记录到文档类结果，下面只有辅助文件。',
      presented: '已交付',
      binary: '二进制',
      oversized: '文件过大',
      'commit.none': '尚无提交',
      'commit.untracked': '尚未纳入 Git',
      'commit.line': '{short} · {subject}',
      'state.committed': '已提交',
      'state.modified': '未提交',
      'state.staged': '已暂存',
      'state.untracked': '未跟踪',
      'state.deleted': '已删除',
      'state.ignored': '未纳入 Git',
      'state.outside': '仓库外',
      'state.unknown': '未知',
      'empty.title': '本会话还没有记录到文件',
      'empty.body': '结果来自 present 交付、改动记录、轮末扫描与项目目录文档扫描；辅助文件（脚本、配置等）单独收起。',
      'truncated': '仅显示前 {n} 个文件',
      'footer': '结果按轮次归集 · 辅助文件默认收起 · 点击行在预览中打开',
      'row.title': '在预览中打开 {path}',
      'row.titleDeleted': '{path}（已删除，无法打开）',
      'card.title': '本轮交付件',
      'card.more': '另有 {n} 个结果',
      'card.hint': '交付件',
      'link.failed': '找不到该文件',
      'settings.title': '交付件',
      'settings.intro': '单独控制本插件的每个功能；改动立即生效并保存到本机。',
      'settings.view': '顶部会话视图',
      'settings.viewHint': '在「对话 / 轨迹 / 上下文 / 编队」旁增加「交付件」页签。',
      'settings.card': '每轮交付卡片',
      'settings.cardHint': '每轮结束时在操作行上方列出本轮交付件。',
      'settings.sidebar': '右侧栏交付件页签',
      'settings.sidebarHint': '在右侧栏提供完整的交付件面板。',
      'settings.autoOpen': '轮末自动打开交付件',
      'settings.autoOpenHint': '每轮结束时在右侧栏打开本轮的全部交付件文件。',
      'settings.pathLinks': '正文路径链接',
      'settings.pathLinksHint': '把闭合轮次回复里的文件路径变成可点击链接。',
      'settings.prompt': '系统提示约定',
      'settings.promptHint': '向模型注入「交付件声明」规则（present 绝对路径、文档才算交付件等）。',
      'settings.ledger': '轮末扫描账本',
      'settings.ledgerHint': '轮末扫描会话目录，把文档变化精确记到该轮；关闭后只保留 present 与改动记录。',
    }

    const EN = {
      title: 'Deliverables',
      guide: 'Goal and deliverable files of every turn in this session, with their Git state',
      refresh: 'Refresh',
      loading: 'Reading session record…',
      error: 'Cannot read the session record',
      retry: 'Retry',
      goal: 'Goal',
      phaseActive: 'active',
      phasePaused: 'paused',
      phaseComplete: 'complete',
      phaseBlocked: 'blocked',
      'repo.dirty': '{n} uncommitted',
      'repo.clean': 'clean',
      noGit: 'git not found',
      summaryCounts: '{turns} turns · {results} results · {auxiliary} helpers',
      summaryEmpty: 'No results yet',
      turn: 'Turn {n}',
      sessionGroup: 'Session workspace',
      auxiliary: 'Helper files {n}',
      showAuxiliary: 'Show',
      hideAuxiliary: 'Hide',
      noResults: 'No document result was recorded for this session; only helper files are listed below.',
      presented: 'presented',
      binary: 'binary',
      oversized: 'too large',
      'commit.none': 'no commits yet',
      'commit.untracked': 'not in Git',
      'commit.line': '{short} · {subject}',
      'state.committed': 'committed',
      'state.modified': 'uncommitted',
      'state.staged': 'staged',
      'state.untracked': 'untracked',
      'state.deleted': 'deleted',
      'state.ignored': 'not in Git',
      'state.outside': 'outside repo',
      'state.unknown': 'unknown',
      'empty.title': 'No files recorded yet',
      'empty.body': 'Results come from present declarations, the change record, the turn-end scan, and a document scan of the project directories; helper files (scripts, configuration) are collapsed separately.',
      'truncated': 'Showing the first {n} files',
      'footer': 'Results grouped by turn · helpers collapsed · click a row to open it',
      'row.title': 'Open {path} in the preview',
      'row.titleDeleted': '{path} (deleted, cannot open)',
      'card.title': 'Turn deliverables',
      'card.more': '{n} more results',
      'card.hint': 'Deliverables',
      'link.failed': 'File not found',
      'settings.title': 'Deliverables',
      'settings.intro': 'Switch each feature of this plugin on or off; changes apply immediately and are saved on this machine.',
      'settings.view': 'Conversation tab',
      'settings.viewHint': 'Add a Deliverables tab beside Chat, Trajectory, Context, and Fleet.',
      'settings.card': 'Per-turn card',
      'settings.cardHint': 'List the turn deliverables above its action row.',
      'settings.sidebar': 'Sidebar tab',
      'settings.sidebarHint': 'Offer the full deliverables panel in the right sidebar.',
      'settings.autoOpen': 'Open deliverables at turn end',
      'settings.autoOpenHint': 'Open every deliverable file of the turn in the right sidebar when it ends.',
      'settings.pathLinks': 'Path links in replies',
      'settings.pathLinksHint': 'Turn file paths in a closed turn’s reply into clickable links.',
      'settings.prompt': 'Prompt contract',
      'settings.promptHint': 'Inject the deliverable declaration rules into the model prompt (absolute present path, documents only, …).',
      'settings.ledger': 'Turn-end scan ledger',
      'settings.ledgerHint': 'Scan the session directory at turn end to attribute changed documents to that turn; off keeps only present and change records.',
    }

    const CSS = [
      '.skf-root{display:flex;flex-direction:column;height:100%;min-height:0;box-sizing:border-box;font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary);background:var(--dsw-specific-sidebar-fill)}',
      '.skf-root[data-mode="page"]{background:var(--dsw-alias-bg-base)}',
      '.skf-shell{display:flex;flex-direction:column;height:100%;min-height:0;width:100%;box-sizing:border-box}',
      '.skf-root[data-mode="page"] .skf-shell{max-width:980px;margin:0 auto;padding:0 24px}',
      '.skf-head{flex:none;display:flex;flex-direction:column;gap:6px;padding:10px 12px 8px;border-bottom:.5px solid var(--dsw-alias-border-l1)}',
      '.skf-root[data-mode="page"] .skf-head{padding:18px 0 12px}',
      '.skf-headRow{display:flex;align-items:center;gap:6px;min-width:0}',
      '.skf-glyph{flex:none;display:inline-flex;color:var(--dsw-alias-brand-primary)}',
      '.skf-title{font-size:13px;font-weight:600;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.skf-root[data-mode="page"] .skf-title{font-size:16px}',
      '.skf-spacer{flex:1}',
      '.skf-iconBtn{flex:none;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}',
      '.skf-iconBtn:hover{background:color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);color:var(--dsw-alias-label-primary)}',
      '.skf-iconBtn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.skf-spin{display:inline-flex;animation:skf-spin .9s linear infinite}',
      '@keyframes skf-spin{to{transform:rotate(360deg)}}',
      '.skf-goal{display:flex;align-items:center;gap:6px;min-width:0;padding:5px 7px;border:.5px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);font-size:11px;color:var(--dsw-alias-label-secondary)}',
      '.skf-goalLabel{flex:none;font-weight:600;color:var(--dsw-alias-brand-primary)}',
      '.skf-goalText{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.skf-goalPhase{flex:none;font-size:10px;color:var(--dsw-alias-state-success-primary)}',
      '.skf-chips{display:flex;flex-wrap:wrap;gap:4px;min-width:0}',
      '.skf-chip{display:inline-flex;align-items:center;gap:5px;max-width:100%;height:20px;padding:0 7px;border:.5px solid var(--dsw-alias-border-l1);border-radius:999px;font-size:11px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1)}',
      '.skf-chip[data-dirty="true"]{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, transparent)}',
      '.skf-branch{max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-brand-primary)}',
      '.skf-hash{font-family:var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);font-size:10px}',
      '.skf-meta{display:flex;align-items:center;gap:8px;min-width:0;font-size:11px;color:var(--dsw-alias-label-secondary)}',
      '.skf-metaText{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.skf-add{color:var(--dsw-alias-state-success-primary)}',
      '.skf-del{color:var(--dsw-alias-state-error-primary)}',
      '.skf-scroll{flex:1;min-height:0;overflow:auto;padding:2px 6px 8px}',
      '.skf-root[data-mode="page"] .skf-scroll{padding:0 0 16px}',
      '.skf-group{margin-top:4px}',
      '.skf-groupHead{display:flex;align-items:center;gap:8px;box-sizing:border-box;width:100%;padding:4px 6px;border:0;border-radius:6px;background:var(--dsw-specific-sidebar-fill);color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;text-align:left;position:sticky;top:0;z-index:1}',
      '.skf-root[data-mode="page"] .skf-groupHead{background:var(--dsw-alias-bg-base);padding:6px 4px;font-size:12px}',
      'button.skf-groupHead{cursor:pointer}',
      'button.skf-groupHead:hover{background:color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent)}',
      'button.skf-groupHead:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}',
      '.skf-turn{font-weight:600;color:var(--dsw-alias-label-primary);white-space:nowrap}',
      '.skf-groupTime{margin-left:auto;white-space:nowrap}',
      '.skf-toggle{flex:none;color:var(--dsw-alias-brand-primary)}',
      '.skf-notice{padding:6px 8px;margin:6px 0 2px;border:.5px solid var(--dsw-alias-border-l1);border-radius:8px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1)}',
      '.skf-row{display:flex;flex-direction:column;gap:1px;box-sizing:border-box;width:100%;padding:6px 8px;border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}',
      '.skf-row:hover:not(:disabled){background:color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent)}',
      '.skf-row:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}',
      '.skf-row:disabled{cursor:default;opacity:.72}',
      '.skf-line{display:flex;align-items:center;gap:6px;min-width:0}',
      '.skf-name{flex:0 1 auto;max-width:58%;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.skf-dir{flex:1 1 auto;min-width:0;color:var(--dsw-alias-label-secondary);font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.skf-pill{flex:none;padding:0 6px;border:.5px solid currentColor;border-radius:999px;font-size:10px;line-height:16px;color:var(--dsw-alias-label-secondary)}',
      '.skf-pill[data-state="committed"]{color:var(--dsw-alias-state-success-primary)}',
      '.skf-pill[data-state="modified"],.skf-pill[data-state="staged"]{color:var(--dsw-alias-state-warn-primary)}',
      '.skf-pill[data-state="deleted"]{color:var(--dsw-alias-state-error-primary)}',
      '.skf-pill[data-state="untracked"]{color:var(--dsw-alias-label-secondary)}',
      '.skf-pill[data-state="ignored"]{color:var(--dsw-alias-state-idle-primary)}',
      '.skf-badge{flex:none;padding:0 6px;border:.5px solid currentColor;border-radius:999px;font-size:10px;line-height:16px;color:var(--dsw-alias-brand-primary)}',
      '.skf-counts{flex:none;display:inline-flex;gap:6px;font-family:var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);font-size:11px;color:var(--dsw-alias-label-secondary)}',
      '.skf-sub{flex:1;min-width:0;font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left}',
      '.skf-footer{flex:none;padding:6px 12px 8px;border-top:.5px solid var(--dsw-alias-border-l1);font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.skf-root[data-mode="page"] .skf-footer{padding:10px 0 14px}',
      '.skf-status{display:flex;flex:1;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:32px 24px;text-align:center;color:var(--dsw-alias-label-secondary)}',
      '.skf-statusTitle{margin:0;font-size:13px;color:var(--dsw-alias-label-primary)}',
      '.skf-statusBody{margin:0;max-width:270px;font-size:11px;line-height:17px}',
      '.skf-statusGlyph{color:var(--dsw-alias-label-secondary);opacity:.8}',
      '.skf-retry{height:26px;padding:0 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:6px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer}',
      '.skf-retry:hover{background:color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent)}',
      '.skf-retry:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.skf-card{margin:8px 0 2px;border:.5px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1);overflow:hidden}',
      '.skf-cardHead{display:flex;align-items:center;gap:8px;padding:7px 10px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 6%, transparent);font-size:11px;color:var(--dsw-alias-label-secondary)}',
      '.skf-cardTitle{font-weight:600;color:var(--dsw-alias-label-primary)}',
      '.skf-cardHint{margin-left:auto;font-size:10px}',
      '.skf-cardBody{padding:4px 4px 6px}',
      '.skf-cardRow{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;padding:5px 8px;border:0;border-radius:6px;background:transparent;color:inherit;font:inherit;font-size:12px;text-align:left;cursor:pointer}',
      '.skf-cardRow:hover{background:color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent)}',
      '.skf-cardRow:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}',
      '.skf-cardName{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.skf-cardMore{padding:2px 10px 0;font-size:11px;color:var(--dsw-alias-label-secondary)}',
      '.skf-link{cursor:pointer;text-decoration:underline;text-decoration-color:color-mix(in srgb, currentColor 40%, transparent);text-underline-offset:2px}',
      '.skf-settings{display:flex;flex-direction:column}',
      '.skf-settingsIntro{margin:0 0 8px;font-size:12px;font-weight:400;line-height:18px;color:var(--dsw-alias-label-secondary)}',
      '.skf-settingRow{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 0;border-top:.5px solid var(--dsw-alias-border-l1)}',
      '.skf-settingRow:first-of-type{border-top:none}',
      '.skf-settingText{display:flex;flex-direction:column;gap:3px;min-width:0;padding-right:24px}',
      '.skf-settingTitle{font-size:14px;line-height:22px;color:var(--dsw-alias-label-primary)}',
      '.skf-settingDesc{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}',
      '.skf-switch{position:relative;flex:none;width:40px;height:22px;padding:0;border:0;border-radius:999px;background:color-mix(in srgb, var(--dsw-alias-label-primary) 14%, transparent);cursor:pointer;transition:background-color .16s}',
      '.skf-switch[aria-checked="true"]{background:var(--dsw-alias-label-primary)}',
      '.skf-switch::after{content:"";position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:var(--dsw-alias-bg-base);box-shadow:0 1px 2px rgba(0,0,0,.18);transition:transform .16s}',
      '.skf-switch[aria-checked="true"]::after{transform:translateX(18px)}',
      '.skf-switch:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
    ].join('')

    /** Fill `{name}` placeholders. */
    function interpolate(template, params) {
      if (typeof template !== 'string') return ''
      if (params === undefined || params === null) return template
      return template.replace(/\{(\w+)\}/g, (match, name) => (
        Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match
      ))
    }

    /** Prefer the locale-bound translator, then the plugin's own dictionaries. */
    function translatorOf(props) {
      const bound = typeof props.t === 'function' ? props.t : null
      const injected = typeof props.skfTranslate === 'function' ? props.skfTranslate : null
      return (key, params) => {
        let value
        if (bound !== null) value = bound(key, params)
        if ((value === undefined || value === null || value === key) && injected !== null) value = injected(key, params)
        if (value === undefined || value === null || value === key) value = ZH[key] !== undefined ? ZH[key] : EN[key]
        return interpolate(value === undefined ? key : value, params)
      }
    }

    function formatTime(milliseconds) {
      if (typeof milliseconds !== 'number' || !Number.isFinite(milliseconds)) return ''
      try {
        return new Date(milliseconds).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
      } catch {
        return ''
      }
    }

    /** The `dsh-resource://file/…` address grammar (mirrors the sidebar's own builder). */
    function encodeSegment(segment) {
      return encodeURIComponent(segment).replace(/%3A/gi, ':')
    }

    function encodePath(path) {
      return path.split('/').map(encodeSegment).join('/')
    }

    function sessionFileAddress(sessionId, path) {
      const normalized = path.replace(/\\/g, '/').replace(/^(?:\.\/)+/, '')
      return `dsh-resource://file/session/${encodeSegment(sessionId)}/${encodePath(normalized)}`
    }

    function isAbsolutePath(path) {
      return path.startsWith('/') || /^[A-Za-z]:[/\\]/.test(path) || path.startsWith('\\\\')
    }

    function fileAddressFor(sessionId, cwd, path) {
      const normalized = path.replace(/\\/g, '/')
      if (!isAbsolutePath(normalized)) return sessionFileAddress(sessionId, normalized)
      const root = typeof cwd === 'string' ? cwd.replace(/\\/g, '/').replace(/\/+$/, '') : ''
      if (root !== '' && normalized === root) return sessionFileAddress(sessionId, '')
      if (root !== '' && normalized.startsWith(root + '/')) {
        return sessionFileAddress(sessionId, normalized.slice(root.length + 1))
      }
      return sessionFileAddress(sessionId, normalized)
    }

    /** The built-in `deliver-doc` glyph (document with two lines in an open tray). */
    function DeliverableGlyph({ size }) {
      const dimension = size === undefined ? 14 : size
      return h('svg', {
        width: dimension, height: dimension, viewBox: '0 0 16 16', fill: 'none',
        'aria-hidden': true, focusable: false,
      },
      h('g', { stroke: 'currentColor', strokeWidth: 1.2 },
        h('path', { d: 'M6.15479 4.91687H9.84543' }),
        h('path', { d: 'M11.8798 9.55347V2.71525C11.8798 2.37416 11.564 2.09766 11.1744 2.09766H4.82577C4.43618 2.09766 4.12036 2.37416 4.12036 2.71525V9.55347' }),
        h('path', { d: 'M2.28735 13.8022V8.84792C2.28735 8.77514 2.36262 8.72673 2.42884 8.75693L13.2936 13.7112C13.3914 13.7558 13.3596 13.9022 13.2521 13.9022H2.38735C2.33213 13.9022 2.28735 13.8575 2.28735 13.8022Z' }),
        h('path', { d: 'M7.46929 10.979L13.5783 8.7416C13.6435 8.7177 13.7126 8.76601 13.7126 8.83551L13.7125 13.8022C13.7125 13.8574 13.6678 13.9022 13.6125 13.9022H7.99999' }),
        h('path', { d: 'M6.15479 7.2395H9.05644' })))
    }

    function RefreshGlyph({ size }) {
      const dimension = size === undefined ? 15 : size
      return h('svg', {
        width: dimension, height: dimension, viewBox: '0 0 16 16', fill: 'none',
        'aria-hidden': true, focusable: false,
      },
      h('path', { d: 'M13 8a5 5 0 1 1-1.6-3.7', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }),
      h('path', { d: 'M13.1 2.4v3h-3', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' }))
    }

    function DocumentGlyph({ size }) {
      const dimension = size === undefined ? 28 : size
      return h('svg', {
        width: dimension, height: dimension, viewBox: '0 0 24 24', fill: 'none',
        'aria-hidden': true, focusable: false,
      },
      h('path', { d: 'M6.5 3.5h7l4 4v13h-11z', stroke: 'currentColor', strokeWidth: 1.3, strokeLinejoin: 'round' }),
      h('path', { d: 'M13.2 3.6v4.2h4.1', stroke: 'currentColor', strokeWidth: 1.3, strokeLinejoin: 'round' }),
      h('path', { d: 'M9.2 12.4h5.6M9.2 15.4h5.6', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round' }))
    }

    function shiftCount(value) {
      const rounded = Math.round(value)
      if (rounded >= 10000) return `${(rounded / 1000).toFixed(1)}k`
      return String(rounded)
    }

    /** Approximate display width in half-width units (CJK counts double). */
    function textWidth(text) {
      let width = 0
      for (const character of text) width += character.codePointAt(0) > 0x2e80 ? 2 : 1
      return width
    }

    /** Keep both ends of a long name so its distinguishing suffix stays visible. */
    function middleEllipsis(text, budget) {
      if (textWidth(text) <= budget) return text
      const characters = [...text]
      const tail = []
      let tailUsed = 0
      const tailBudget = Math.floor(budget * 0.45)
      for (let index = characters.length - 1; index >= 0 && tailUsed < tailBudget; index -= 1) {
        tail.unshift(characters[index])
        tailUsed += textWidth(characters[index])
      }
      const head = []
      let headUsed = 0
      const headBudget = budget - tailUsed - 1
      for (const character of characters) {
        const width = textWidth(character)
        if (headUsed + width > headBudget) break
        head.push(character)
        headUsed += width
      }
      return `${head.join('')}…${tail.join('')}`
    }

    /** Split a display path into a middle-truncated name and a short directory label. */
    function nameParts(file) {
      const display = file.display === '' ? file.path : file.display
      const normalized = display.replace(/\\/g, '/')
      const absolute = isAbsolutePath(normalized)
      const slash = normalized.lastIndexOf('/')
      let directory = slash < 0 ? '' : normalized.slice(0, slash)
      let base = slash < 0 ? normalized : normalized.slice(slash + 1)
      if (absolute) {
        const parent = directory.slice(directory.lastIndexOf('/') + 1)
        directory = parent === '' ? '…' : `…/${parent}`
      }
      base = middleEllipsis(base, 30)
      return { base, directory }
    }

    /** Result rows are deliverables and documents; everything else is a helper. */
    function isResult(file) {
      return file.category === 'deliverable' || file.category === 'document'
    }

    function phaseLabel(tr, phase) {
      if (phase === 'active') return tr('phaseActive')
      if (phase === 'paused') return tr('phasePaused')
      if (phase === 'complete') return tr('phaseComplete')
      if (phase === 'blocked') return tr('phaseBlocked')
      return ''
    }

    // ---- Shared summary store -------------------------------------------------

    const summaryCache = new Map()

    function summaryEntry(sessionId) {
      let entry = summaryCache.get(sessionId)
      if (entry === undefined) {
        entry = { data: undefined, error: null, at: 0, promise: undefined, listeners: new Set() }
        summaryCache.set(sessionId, entry)
      }
      return entry
    }

    function publish(entry) {
      for (const listener of [...entry.listeners]) listener()
    }

    async function loadSummary(sessionId, force) {
      const entry = summaryEntry(sessionId)
      if (entry.promise !== undefined) return
      if (!force && entry.data !== undefined && Date.now() - entry.at < SUMMARY_TTL) return
      entry.error = null
      entry.promise = (async () => {
        try {
          const response = await fetch(`${ROUTE}?sessionId=${encodeURIComponent(sessionId)}`, {
            cache: 'no-store',
            headers: { accept: 'application/json' },
          })
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          entry.data = await response.json()
          entry.at = Date.now()
        } catch (error) {
          entry.error = error instanceof Error ? error.message : String(error)
        } finally {
          entry.promise = undefined
          publish(entry)
        }
      })()
    }

    /** Subscribe to the summary of one Session, loading it on first use. */
    function useSummary(sessionId) {
      const valid = typeof sessionId === 'string' && sessionId !== ''
      const entry = valid ? summaryEntry(sessionId) : undefined
      const [, bump] = React.useReducer((value) => value + 1, 0)
      React.useEffect(() => {
        if (entry === undefined) return undefined
        entry.listeners.add(bump)
        void loadSummary(sessionId, false)
        bump()
        return () => {
          entry.listeners.delete(bump)
        }
      }, [entry, sessionId, bump])
      return entry
    }

    // ---- Shared settings store ------------------------------------------------

    /** The live switches, mirrored from the Host settings file. */
    const settings = { ...SETTINGS_DEFAULTS }
    const settingsListeners = new Set()

    function notifySettings() {
      for (const listener of [...settingsListeners]) {
        try {
          listener()
        } catch {
          /* ignore */
        }
      }
    }

    /** Subscribe a component to settings changes. */
    function useSettings() {
      const [, bump] = React.useReducer((value) => value + 1, 0)
      React.useEffect(() => {
        settingsListeners.add(bump)
        return () => {
          settingsListeners.delete(bump)
        }
      }, [])
      return settings
    }

    /** Read the persisted switches once per page load. */
    async function loadSettings() {
      try {
        const response = await fetch(SETTINGS_ROUTE, { cache: 'no-store', headers: { accept: 'application/json' } })
        if (!response.ok) return
        const data = await response.json()
        if (data === null || typeof data !== 'object') return
        for (const key of Object.keys(SETTINGS_DEFAULTS)) {
          if (typeof data[key] === 'boolean') settings[key] = data[key]
        }
        notifySettings()
      } catch {
        /* keep the defaults */
      }
    }

    /** Flip one switch: optimistic locally, persisted on the Host, rolled back on failure. */
    async function setSetting(key, on) {
      const previous = settings[key]
      settings[key] = on
      notifySettings()
      try {
        const response = await fetch(SETTINGS_ROUTE, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ [key]: on }),
        })
        if (!response.ok) throw new Error(String(response.status))
        const data = await response.json()
        for (const name of Object.keys(SETTINGS_DEFAULTS)) {
          if (typeof data[name] === 'boolean') settings[name] = data[name]
        }
        notifySettings()
      } catch {
        settings[key] = previous
        notifySettings()
      }
    }

    /**
     * Run `setup` (returning a disposer) while a switch is on, and tear it down
     * again when the switch goes off, so every surface follows its own toggle.
     */
    function whenEnabled(ctx, flag, setup) {
      let dispose = null
      const sync = () => {
        const want = settings[flag] !== false
        if (want && dispose === null) {
          dispose = setup()
        } else if (!want && dispose !== null) {
          try {
            dispose()
          } catch {
            /* already gone */
          }
          dispose = null
        }
      }
      settingsListeners.add(sync)
      ctx.effect(() => () => {
        settingsListeners.delete(sync)
      })
      sync()
    }

    // ---- Path mention extension ----------------------------------------------

    /** Whether an inline code span plausibly names a local file path. */
    function looksLikePath(value) {
      if (typeof value !== 'string') return undefined
      let text = value.trim()
      if (text.length < 3 || text.length > 400) return undefined
      if ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'"))) {
        text = text.slice(1, -1).trim()
      }
      if (text === '' || text.includes('://') || text.startsWith('#')) return undefined
      if (!text.includes('/') && !text.includes('\\')) return undefined
      const base = text.split(/[\\/]/).pop()
      if (base === undefined || base === '') return undefined
      const dot = base.lastIndexOf('.')
      if (dot <= 0 || dot === base.length - 1) return undefined
      return text
    }

    /**
     * Extend the existing `chatFileMentions` provider so inline-code paths that
     * the shipped resolver does not know become clickable too. The shipped
     * provider stays authoritative for what it resolves; this wrapper only fills
     * the gaps, and restores the original method on unload.
     */
    function installPathMentions(ctx) {
      let applied = null
      let timer = null
      const attempt = () => {
        const service = ctx.get('chatFileMentions')
        if (service === null || typeof service !== 'object' || typeof service.forClosing !== 'function') return false
        if (service.__sessionKeyFiles === true) return true
        const original = service.forClosing
        service.forClosing = function (owner, sessionId, getFileTriggerProps) {
          const inner = original.call(this, owner, sessionId, getFileTriggerProps)
          return {
            resolve(value) {
              const resolved = inner === undefined ? undefined : inner.resolve(value)
              if (resolved !== undefined) return resolved
              const path = looksLikePath(value)
              if (path === undefined) return undefined
              const contextMenuProps = typeof getFileTriggerProps === 'function' ? getFileTriggerProps(path) : undefined
              return {
                open: () => {
                  void openResolvedPath(ctx, sessionId, path)
                },
                label: path,
                title: path,
                ...contextMenuProps === undefined ? {} : { contextMenuProps },
              }
            },
          }
        }
        Object.defineProperty(service, '__sessionKeyFiles', { value: true, configurable: true, enumerable: false })
        applied = { service, original }
        console.info('[dsh-session-key-files] inline path links: patched chatFileMentions')
        return true
      }
      if (!attempt()) {
        // The deliverables provider may activate after this plugin; retry briefly
        // rather than assuming load order.
        let attempts = 0
        timer = setInterval(() => {
          attempts += 1
          if (attempt()) {
            clearInterval(timer)
            timer = null
          } else if (attempts >= 40) {
            clearInterval(timer)
            timer = null
            console.warn('[dsh-session-key-files] chatFileMentions never appeared; inline paths stay plain')
          }
        }, 100)
      }
      return () => {
        if (timer !== null) {
          clearInterval(timer)
          timer = null
        }
        if (applied !== null) {
          applied.service.forClosing = applied.original
          try {
            delete applied.service.__sessionKeyFiles
          } catch {
            /* ignore */
          }
          applied = null
        }
      }
    }

    /** Resolve a prose path through the Host, then open it in the preview. */
    async function openResolvedPath(ctx, sessionId, value) {
      let target = value
      try {
        const response = await fetch(
          `${RESOLVE_ROUTE}?sessionId=${encodeURIComponent(sessionId)}&path=${encodeURIComponent(value)}`,
          { cache: 'no-store', headers: { accept: 'application/json' } },
        )
        if (response.ok) {
          const payload = await response.json()
          if (payload !== null && typeof payload === 'object' && typeof payload.path === 'string') {
            target = payload.path
          }
        }
      } catch {
        /* fall through to the path as written */
      }
      ctx.sidebarRight.openResource(fileAddressFor(sessionId, undefined, target))
    }

    // ---- UI ------------------------------------------------------------------

    function FileRow({ file, tr, onOpen }) {
      const { base, directory } = nameParts(file)
      const deleted = file.state === 'deleted'
      const shownState = !(file.presented && file.repo === null && file.state !== 'deleted')
      const counts = file.binary
        ? h('span', { className: 'skf-counts' }, tr('binary'))
        : file.oversized
          ? h('span', { className: 'skf-counts' }, tr('oversized'))
          : (file.added > 0 || file.deleted > 0)
            ? h('span', { className: 'skf-counts' },
              file.added > 0 ? h('span', { className: 'skf-add' }, '+' + shiftCount(file.added)) : null,
              file.deleted > 0 ? h('span', { className: 'skf-del' }, '−' + shiftCount(file.deleted)) : null)
            : null
      const subtitle = file.presented && file.description !== null && file.description !== ''
        ? file.description
        : file.lastCommit === null || file.lastCommit === undefined
          ? (file.tracked ? tr('commit.none') : tr('commit.untracked'))
          : tr('commit.line', { short: file.lastCommit.short, subject: file.lastCommit.subject })
      return h('button', {
        type: 'button',
        className: 'skf-row',
        'data-state': file.state,
        disabled: deleted,
        title: tr(deleted ? 'row.titleDeleted' : 'row.title', { path: file.absolute }),
        onClick: () => onOpen(file),
      },
      h('span', { className: 'skf-line' },
        h('span', { className: 'skf-name' }, base),
        directory === '' ? null : h('span', { className: 'skf-dir' }, directory),
        file.presented ? h('span', { className: 'skf-badge' }, tr('presented')) : null,
        shownState ? h('span', { className: 'skf-pill', 'data-state': file.state }, tr('state.' + file.state)) : null),
      h('span', { className: 'skf-line' },
        counts,
        h('span', { className: 'skf-sub' }, subtitle)))
    }

    function Group({ title, time, files, tr, onOpen }) {
      return h('div', { className: 'skf-group' },
        h('div', { className: 'skf-groupHead' },
          h('span', { className: 'skf-turn' }, title),
          h('span', { className: 'skf-groupTime' }, time)),
        files.map((file) => h(FileRow, {
          key: `${file.absolute}#${file.turns.join(',')}`,
          file,
          tr,
          onOpen,
        })))
    }

    function Head({ tr, data, loading, refreshing, onReload }) {
      const repositories = data === undefined || data.repositories === undefined ? [] : data.repositories
      const chips = repositories.map((repository, index) => h('span', {
        key: String(index),
        className: 'skf-chip',
        'data-dirty': repository.dirty > 0 ? 'true' : 'false',
        title: repository.root,
      },
      h('span', { className: 'skf-branch' }, repository.branch === null ? 'HEAD' : repository.branch),
      repository.head === null ? null : h('span', { className: 'skf-hash' }, repository.head),
      h('span', null, repository.dirty > 0 ? tr('repo.dirty', { n: repository.dirty }) : tr('repo.clean'))))
      const goal = data === undefined || data.goal === null || data.goal === undefined ? null : data.goal
      return h('div', { className: 'skf-head' },
        h('div', { className: 'skf-headRow' },
          h('span', { className: 'skf-glyph' }, h(DeliverableGlyph, { size: 15 })),
          h('span', { className: 'skf-title' }, tr('title')),
          h('span', { className: 'skf-spacer' }),
          h('button', {
            type: 'button',
            className: 'skf-iconBtn',
            onClick: onReload,
            title: tr('refresh'),
            'aria-label': tr('refresh'),
          }, h('span', { className: refreshing ? 'skf-spin' : undefined }, h(RefreshGlyph, { size: 15 })))),
        goal === null ? null : h('div', { className: 'skf-goal', title: goal.objective },
          h('span', { className: 'skf-goalLabel' }, tr('goal')),
          h('span', { className: 'skf-goalText' }, goal.objective),
          h('span', { className: 'skf-goalPhase' }, phaseLabel(tr, goal.phase))),
        chips.length > 0 ? h('div', { className: 'skf-chips' }, chips) : null,
        data !== undefined && data.gitAvailable === false
          ? h('div', { className: 'skf-chips' }, h('span', { className: 'skf-chip' }, tr('noGit')))
          : null,
        h('div', { className: 'skf-meta' },
          data === undefined
            ? h('span', { className: 'skf-metaText' }, loading ? tr('loading') : '')
            : h('span', { className: 'skf-metaText' }, data.files.length === 0
              ? tr('summaryEmpty')
              : tr('summaryCounts', {
                turns: data.turns.length,
                results: data.results,
                auxiliary: data.auxiliary,
              }))))
    }

    /**
     * The shared panel, rendered both as a right-sidebar tab and as a
     * conversation View that covers the transcript.
     */
    function KeyFilesPanel({ sessionId, tr, openFile, visible, mode }) {
      const entry = useSummary(sessionId)
      const data = entry === undefined ? undefined : entry.data
      const error = entry === undefined ? null : entry.error
      const [auxOpen, setAuxOpen] = React.useState(null)
      const rootRef = React.useRef(null)

      React.useEffect(() => {
        if (mode !== 'page') return
        let node = rootRef.current
        while (node !== null && node !== document.body) {
          const style = window.getComputedStyle(node)
          if ((style.overflowY === 'auto' || style.overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 1) {
            node.scrollTop = 0
            break
          }
          node = node.parentElement
        }
      }, [mode])

      const reload = React.useCallback(() => {
        if (typeof sessionId === 'string' && sessionId !== '') void loadSummary(sessionId, true)
      }, [sessionId])

      React.useEffect(() => {
        if (visible !== true) return undefined
        const timer = setInterval(reload, POLL_MS)
        const onFocus = () => reload()
        window.addEventListener('focus', onFocus)
        return () => {
          clearInterval(timer)
          window.removeEventListener('focus', onFocus)
        }
      }, [visible, reload])

      const groups = React.useMemo(() => {
        if (data === undefined) return { turns: [], loose: [], auxiliary: [] }
        const byTurn = new Map()
        const turns = []
        for (const turn of data.turns) {
          const group = { turn: turn.turn, at: turn.at, files: [] }
          turns.push(group)
          byTurn.set(turn.turn, group)
        }
        const loose = []
        const auxiliary = []
        for (const file of data.files) {
          if (!isResult(file)) {
            auxiliary.push(file)
            continue
          }
          let placed = false
          for (const turn of file.turns) {
            const group = byTurn.get(turn)
            if (group !== undefined) {
              group.files.push(file)
              placed = true
            }
          }
          if (!placed) loose.push(file)
        }
        return { turns: turns.filter((group) => group.files.length > 0), loose, auxiliary }
      }, [data])

      const resultCount = data === undefined ? 0 : data.results
      const auxiliaryVisible = auxOpen === null ? resultCount === 0 : auxOpen
      const loading = data === undefined && error === null
      const refreshing = entry !== undefined && entry.promise !== undefined && data !== undefined

      let content
      if (error !== null && data === undefined) {
        content = h('div', { className: 'skf-status', role: 'status' },
          h('span', { className: 'skf-statusGlyph' }, h(DocumentGlyph, { size: 28 })),
          h('p', { className: 'skf-statusTitle' }, tr('error')),
          h('p', { className: 'skf-statusBody' }, error),
          h('button', { type: 'button', className: 'skf-retry', onClick: reload }, tr('retry')))
      } else if (data === undefined) {
        content = h('div', { className: 'skf-status', role: 'status' },
          h('p', { className: 'skf-statusBody' }, tr('loading')))
      } else if (data.files.length === 0) {
        content = h('div', { className: 'skf-status', role: 'status' },
          h('span', { className: 'skf-statusGlyph' }, h(DocumentGlyph, { size: 28 })),
          h('p', { className: 'skf-statusTitle' }, tr('empty.title')),
          h('p', { className: 'skf-statusBody' }, tr('empty.body')))
      } else {
        content = h('div', { className: 'skf-scroll' },
          resultCount === 0 && groups.auxiliary.length > 0
            ? h('p', { className: 'skf-notice' }, tr('noResults'))
            : null,
          groups.turns.map((group) => h(Group, {
            key: `turn-${group.turn}`,
            title: tr('turn', { n: group.turn }),
            time: formatTime(group.at),
            files: group.files,
            tr,
            onOpen: openFile,
          })),
          groups.loose.length > 0
            ? h(Group, {
              key: 'session-group',
              title: tr('sessionGroup'),
              time: '',
              files: groups.loose,
              tr,
              onOpen: openFile,
            })
            : null,
          groups.auxiliary.length === 0
            ? null
            : h('div', { className: 'skf-group' },
              h('button', {
                type: 'button',
                className: 'skf-groupHead',
                'aria-expanded': auxiliaryVisible ? 'true' : 'false',
                onClick: () => setAuxOpen(auxiliaryVisible === true ? false : true),
              },
              h('span', { className: 'skf-turn' }, tr('auxiliary', { n: groups.auxiliary.length })),
              h('span', { className: 'skf-groupTime' }, auxiliaryVisible ? tr('hideAuxiliary') : tr('showAuxiliary'))),
              auxiliaryVisible
                ? groups.auxiliary.map((file) => h(FileRow, {
                  key: `${file.absolute}#helpers`,
                  file,
                  tr,
                  onOpen: openFile,
                }))
                : null),
          data.truncated === true ? h('p', { className: 'skf-notice' }, tr('truncated', { n: data.files.length })) : null)
      }

      return h('div', { ref: rootRef, className: 'skf-root', 'data-mode': mode === undefined ? 'sidebar' : mode, 'data-session-key-files': true },
        h('div', { className: 'skf-shell' },
          h(Head, { tr, data, loading, refreshing, onReload: reload }),
          content,
          h('div', { className: 'skf-footer' }, tr('footer'))))
    }

    /** Right-Sidebar tab body. */
    function KeyFilesBody(props) {
      const tr = translatorOf(props)
      const sessionId = props.sessionId
      const tabInfo = props.useTabInfo()
      const tab = tabInfo.tab
      const panel = tabInfo.panel
      const openFile = React.useCallback((file) => {
        if (typeof sessionId !== 'string' || sessionId === '' || file.state === 'deleted') return
        const cwd = summaryEntry(sessionId).data === undefined ? undefined : summaryEntry(sessionId).data.cwd
        const address = fileAddressFor(sessionId, cwd, file.path)
        if (panel.isFloating === true) tab.actions.openResource(address)
        else tab.actions.openResource(address, { paneId: panel.id })
      }, [sessionId, tab, panel])
      return h(KeyFilesPanel, {
        sessionId,
        tr,
        openFile,
        visible: tab.visible,
        mode: 'sidebar',
      })
    }

    /** Conversation View that covers the transcript. */
    function KeyFilesView(props) {
      const tr = translatorOf(props)
      const openPath = props.openPath
      const openFile = React.useCallback((file) => {
        if (file.state === 'deleted') return
        openPath(file)
      }, [openPath])
      return h(KeyFilesPanel, {
        sessionId: props.sessionId,
        tr,
        openFile,
        visible: true,
        mode: 'page',
      })
    }

    /** Turns whose deliverables were already auto-opened in this page session. */
    const autoOpenedTurns = new Set()

    /**
     * Open every deliverable of one turn in the right-Sidebar preview, expanding
     * the column first when it is collapsed. Opens are staggered so the loader
     * can mount the surface; each address that fails is retried once.
     * @param sidebar - the right-Sidebar controller.
     * @param sessionId - the Session the file addresses are read in.
     * @param cwd - that Session's workspace root.
     * @param files - the file items to open, in ranking order.
     */
    function openTurnDeliverables(sidebar, sessionId, cwd, files) {
      if (sidebar === undefined || sidebar === null || files.length === 0) return
      try {
        if (typeof sidebar.isExpanded === 'function' && sidebar.isExpanded() === false) {
          sidebar.toggleExpanded()
        }
      } catch {
        /* ignore */
      }
      const addresses = []
      const seen = new Set()
      for (const file of files) {
        const address = fileAddressFor(sessionId, cwd, file.path)
        if (seen.has(address)) continue
        seen.add(address)
        addresses.push(address)
      }
      const open = (address, retry) => {
        try {
          sidebar.openResource(address)
        } catch {
          /* the surface is not mounted yet: retry once, later */
          if (retry) setTimeout(() => open(address, false), 320)
        }
      }
      addresses.forEach((address, index) => {
        setTimeout(() => open(address, true), 60 + index * 160)
      })
    }

    /** Per-turn deliverables card at the end of a completed turn. */
    function KeyFilesTurnCard(props) {
      const { turn, openFile, skfOpenDeliverables } = props
      const validTurn = turn !== null && turn !== undefined && typeof turn.turn === 'number'
      const tr = translatorOf(props)
      const entry = useSummary(validTurn ? props.sessionId : undefined)
      const data = entry === undefined ? undefined : entry.data
      const files = validTurn && data !== undefined
        ? data.files.filter((file) => isResult(file) && file.turns.includes(turn.turn))
        : []
      const turnEndedAt = validTurn && turn.end !== null && turn.end !== undefined && typeof turn.end.time === 'number'
        ? turn.end.time
        : null
      const targets = files.filter((file) => file.state !== 'deleted')

      React.useEffect(() => {
        if (settings.autoOpen === false) return
        if (!validTurn || targets.length === 0 || typeof skfOpenDeliverables !== 'function') return
        if (data === undefined || data.currentTurn !== turn.turn) return
        if (turnEndedAt === null || Date.now() - turnEndedAt > 120000) return
        const key = `${props.sessionId}#${turn.turn}`
        if (autoOpenedTurns.has(key)) return
        autoOpenedTurns.add(key)
        skfOpenDeliverables(targets)
      }, [validTurn, targets, data, turn, turnEndedAt, skfOpenDeliverables, props.sessionId])

      if (!validTurn || files.length === 0) return null
      const shown = files.slice(0, 4)
      const rest = files.length - shown.length
      return h('section', {
        className: 'skf-card',
        'data-key-files-card': true,
        'aria-label': tr('card.title'),
      },
      h('div', { className: 'skf-cardHead' },
        h('span', { className: 'skf-glyph' }, h(DeliverableGlyph, { size: 13 })),
        h('span', { className: 'skf-cardTitle' }, tr('card.title')),
        h('span', { className: 'skf-cardHint' }, tr('card.hint'))),
      h('div', { className: 'skf-cardBody' }, shown.map((file) => {
        const { base, directory } = nameParts(file)
        return h('button', {
          key: file.absolute,
          type: 'button',
          className: 'skf-cardRow',
          disabled: file.state === 'deleted',
          title: file.absolute,
          onClick: () => openFile(file.path),
        },
        h('span', { className: 'skf-cardName' }, base),
        h('span', { className: 'skf-dir' }, directory),
        h('span', { className: 'skf-pill', 'data-state': file.state }, tr('state.' + file.state)))
      })),
      rest > 0 ? h('div', { className: 'skf-cardMore' }, tr('card.more', { n: rest })) : null)
    }

    /** The plugin's own page inside the Settings dialog. */
    function KeyFilesSettingsSection(props) {
      const tr = translatorOf(props)
      const current = useSettings()
      const rows = [
        ['view', 'settings.view', 'settings.viewHint'],
        ['card', 'settings.card', 'settings.cardHint'],
        ['sidebar', 'settings.sidebar', 'settings.sidebarHint'],
        ['autoOpen', 'settings.autoOpen', 'settings.autoOpenHint'],
        ['pathLinks', 'settings.pathLinks', 'settings.pathLinksHint'],
        ['promptSection', 'settings.prompt', 'settings.promptHint'],
        ['recordTurns', 'settings.ledger', 'settings.ledgerHint'],
      ]
      return h('section', { className: 'skf-settings' },
        h('p', { className: 'skf-settingsIntro' }, tr('settings.intro')),
        rows.map(([key, title, hint]) => h('div', { className: 'skf-settingRow', key },
          h('div', { className: 'skf-settingText' },
            h('div', { className: 'skf-settingTitle' }, tr(title)),
            h('div', { className: 'skf-settingDesc' }, tr(hint))),
          h('button', {
            type: 'button',
            role: 'switch',
            'aria-checked': current[key] ? 'true' : 'false',
            'aria-label': tr(title),
            className: 'skf-switch',
            onClick: () => {
              void props.skfSetSetting(key, !current[key])
            },
          }))))
    }

    /** The tab chip's glyph and text. */
    function KeyFilesTitle({ useTabInfo }) {
      const tab = useTabInfo().tab
      return h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '5px', minWidth: 0 } },
        h('span', { className: 'skf-glyph', style: { display: 'inline-flex' } }, h(DeliverableGlyph, { size: 14 })),
        h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis' } }, tab.title))
    }

    return {
      inject: ['slots', 'locale', 'sidebarRightTabs', 'sidebarRight'],
      apply(ctx) {
        /** Translate a namespace key in the active language. */
        const t = ctx.locale.bind(NS)
        ctx.effect(() => {
          const tag = document.createElement('style')
          tag.dataset.plugin = ID
          tag.textContent = CSS
          document.head.appendChild(tag)
          return () => {
            tag.remove()
          }
        }, 'session-key-files: styles')
        ctx.effect(() => ctx.locale.register(NS, {
          zh: ZH,
          en: EN,
          ja: EN,
          es: EN,
          fr: EN,
          de: EN,
          pt: EN,
          ru: EN,
        }), 'session-key-files: dictionaries')
        void loadSettings()

        // Right-Sidebar tab type and body, live with the `sidebar` switch.
        whenEnabled(ctx, 'sidebar', () => {
          const disposeType = ctx.sidebarRightTabs.register({
            id: ID,
            kind: KIND,
            priority: 'extension',
            title: () => t('title'),
            guide: [{
              id: KIND,
              order: 48,
              title: () => t('title'),
              description: () => t('guide'),
              icon: DeliverableGlyph,
            }],
          })
          const disposeBody = ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
            name: 'sidebar.right.pane.tab',
            key: ID,
            locale: NS,
            inject: () => ({ skfTranslate: t }),
          }, KeyFilesBody))
          const disposeTitle = ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
            name: 'sidebar.right.pane.tab.title',
            key: ID,
          }, KeyFilesTitle))
          return () => {
            disposeTitle()
            disposeBody()
            disposeType()
          }
        })

        // Conversation View tab beside 对话/轨迹/上下文/编队, live with `view`.
        whenEnabled(ctx, 'view', () => ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view',
          id: VIEW_ID,
          order: 40,
          locale: NS,
          label: () => t('title'),
          inject: (sessionId) => ({
            openPath: (file) => {
              if (typeof sessionId !== 'string' || sessionId === '') return
              const cwd = summaryEntry(sessionId).data === undefined ? undefined : summaryEntry(sessionId).data.cwd
              ctx.sidebarRight.openResource(fileAddressFor(sessionId, cwd, file.path))
            },
          }),
        }, KeyFilesView)))

        // Per-turn deliverables card in the transcript tail, live with `card`.
        whenEnabled(ctx, 'card', () => ctx.slots.inject('conversation.chat.turnTail', () => ctx.slots.register({
          name: 'conversation.chat.turnTail',
          id: 'key-files',
          order: 80,
          locale: NS,
          inject: (sessionId) => ({
            skfOpenDeliverables: (list) => {
              const entry = summaryEntry(sessionId)
              openTurnDeliverables(
                ctx.sidebarRight,
                sessionId,
                entry.data === undefined ? undefined : entry.data.cwd,
                list,
              )
            },
          }),
        }, KeyFilesTurnCard)))

        // Inline-code paths become clickable links, live with `pathLinks`.
        whenEnabled(ctx, 'pathLinks', () => installPathMentions(ctx))

        // The plugin's own settings page in the Settings dialog.
        ctx.effect(() => ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'session-key-files',
          order: 120,
          label: () => t('settings.title'),
          locale: NS,
          inject: () => ({ skfSetSetting: setSetting }),
        }, KeyFilesSettingsSection)), 'session-key-files: settings section')
      },
    }
  },
})
