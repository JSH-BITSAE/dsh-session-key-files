# 会话交付件（dsh-session-key-files）

> 非官方社区插件，由 JSH-BITSAE 独立开发维护，与 DeepSeek 官方无关。

DSH 会话视图插件：按轮次展示**本会话的目标与结果文件**及其 **Git 状态**，并把会话里出现的
文件路径变成可点击的链接。提供三个入口：

1. **顶部页签「交付件」**——与「对话 / 轨迹 / 上下文 / 编队」并列，点开覆盖整个会话正文；
2. **每轮输出末尾的交付卡片**——该轮结束时，在操作行上方列出本轮产出的结果文件；
3. **右侧栏「交付件」卡片**——窄栏版本，随时可开。

**每轮结束自动打开本轮交付件**：只要本轮有结果（交付件/文档），插件在轮末自动在右侧栏
**打开本轮的全部交付件**（`presented` 排在前面；文件缺失的跳过），而不是弹出面板；
无结果的轮次不打扰。只在页面打开期间、轮次结束 2 分钟内触发，刷新加载历史不会重复弹开。
配套的模型侧约定见全局 `AGENTS.md` 的「交付件声明」一节。

## 面板里有什么

- **目标**：会话最近一次 `goal/change` 的目标（单行，悬停看全文）+ 状态。
- **结果（按轮次）**：每轮产出的交付物与文档，按轮次倒序分组：
  - `present` 工具声明过的文件 → 标「已交付」，显示模型给的说明；
  - 文档类文件（docx/doc/pdf/md/tex/pptx/xlsx…）→ 结果；
  - 每行带 Git 状态徽标（已提交/未提交/已暂存/未跟踪/未纳入 Git/已删除/仓库外）与最后提交。
- **辅助文件（默认收起）**：脚本、配置、数据等中间文件，点标题展开；没有结果时自动展开并说明。
- **仓库条**：每个文件所属仓库的分支、HEAD、未提交数（支持嵌套仓库）。

## 数据来源（按优先级）

| 来源 | 能给出什么 | 覆盖不到什么 |
|---|---|---|
| `deliverables/presented`（`present` 工具） | 模型自己声明的交付物，**可在任意路径**，带说明与轮次 | 模型没调 `present` 时没有 |
| `workspace/changes` 摘要 | 每轮 git 工作区 diff、增删行数、非文档改动 | 被 `.gitignore` 忽略、仓库外的文件 |
| 文件工具调用 | 正在进行的本轮改动 | shell 生成的文件 |
| **轮末扫描账本**（`agent/turn-stopping`） | 每轮停止时扫描会话目录里的文档，与上一轮基线比较，**把变化精确记到该轮**；落盘到本机缓存，重启后仍有效 | 首轮只建基线；超大目录受预算限制 |
| **读时项目目录扫描** | 回填没有账本的历史会话：文档按 mtime 落入的轮次窗口归轮 | 图片/脚本不扫 |

被移动的交付物会按同名文件在原目录下递归找回（例如从桌面根移到 `论文成品\`）；
找不到的文件标「已删除」且不可点。

## 路径变成链接

`present` 之外的正文路径也处理：本插件包装了 `chatFileMentions`（补全而非替换原有解析），
把闭合轮次最终回复里的**内联代码路径**（如 `论文成品\xxx.docx`）变成可点击链接。
点击时 Host 端 `/api/session-keyfiles.resolve` 依次在「会话目录、presented 文件所在目录」下
解析绝对/相对路径或唯一文件名，找到后再在右侧预览打开——所以仓库外的文件也能点开。

## 模型侧契约（系统提示注入）

插件的**所有规则都在插件里**：Host 通过 `ctx.systemPrompt.section()` 注册一段「交付件声明」，
order 8900（紧挨官方的 `DELIVERABLE_FILE_REFERENCES`），随插件启停——装则有、卸则无。
它要求模型：本轮有交付件就在结束前 `present` 绝对路径 + 一句 description；交付件只算人读文档；
`present` 后别移动/改名/覆盖；正文路径写成 Markdown 链接；本轮所有交付件文件由插件自动打开。

AGENTS.md 里只留一行**指针**（告诉你/模型这套规则归插件管），不重复规则本身。
不想让插件注入这段提示时，把 `promptSection` 设为 `false`。

## 设置页（插件自带）

设置对话框左侧列表里有一项**「交付件」**（与「插件市场 / Web 扩展」并列），里面逐项开关：

| 开关 | 作用 |
|---|---|
| 顶部会话视图 | 顶部「交付件」页签 |
| 每轮交付卡片 | 轮末的「本轮交付件」卡片 |
| 右侧栏交付件页签 | 右侧栏面板 |
| 轮末自动打开交付件 | 轮末在右侧栏打开本轮全部交付件文件 |
| 正文路径链接 | 闭合轮次回复里的路径变可点击链接 |
| 系统提示约定 | 向模型注入「交付件声明」系统提示段 |
| 轮末扫描账本 | 轮末扫描会话目录、按轮精确归轮 |

改动即时生效（客户端注册项按开关注册/注销；提示段与账本在 Host 端即时读取），
并写入本机 `<ledgerDir>\settings.json`（默认 `%LOCALAPPDATA%\dsh-session-key-files\settings.json`）。

## 配置（可选）

| 字段 | 默认 | 说明 |
|---|---|---|
| `gitExecutable` | 空 = 自动 | 明确的 git 路径；自动模式依次尝试 PATH、Git for Windows 默认安装路径、常见位置 |
| `maxFiles` | 200 | 最多列出的文件数 |
| `logLookupLimit` | 200 | 单次最多回溯多少条提交来定位最后提交 |
| `cacheTtlMs` | 15000 | Host 侧摘要缓存时长 |
| `gitTimeoutMs` | 8000 | 单条 git 命令超时 |
| `requestTimeoutMs` | 30000 | 单次请求整体上限 |
| `logMaxEvents` | 20000 | 超过则不读整份日志 |
| `scanDocuments` | true | 是否扫描项目目录里的文档 |
| `scanWindowMs` | 86400000 | 读时扫描只接受最近多久内修改过的文档 |
| `scanMaxFiles` | 60 | 单次扫描最多收多少文档 |
| `scanMaxDepth` | 6 | 扫描目录深度 |
| `scanMaxEntries` | 6000 | 单次扫描最多访问的目录项 |
| `scanBudgetMs` | 1500 | 单次扫描时间预算 |
| `recordTurns` | true | 是否启用轮末扫描账本 |
| `ledgerDir` | 空 = 本机缓存 | 账本目录；默认 `%LOCALAPPDATA%\dsh-session-key-files`（或 `$XDG_CACHE_HOME` / 临时目录） |
| `ledgerMaxTurns` | 200 | 每个会话保留多少轮的账本 |
| `promptSection` | true | 是否向模型注入「交付件声明」系统提示段 |

## 已知边界

- **一轮只要 `present` 过文件，该轮结果就只取 presented**：同轮窗口内写出的其它文档
  （`raw_`/`tmp_`/`base_`/`prev_` 这类构建中间产物）降为辅助件，不再进卡片与结果列表；
  没有 `present` 的轮次才退回「按 mtime 归轮的文档」。
- **presented 文件只属于它被声明的那些轮次**：之后再被读取/复制/改动，不会在后续轮次的卡片里
  重复出现（第 20 轮曾因此多出 1 个文件，已修）。
- 提示段只在本 profile 且插件启用时存在；其他 profile、或插件停用后，由 AGENTS.md 的一行指针兜底。
- 轮末账本第一次扫描只建立基线（避免把已有文档误记到安装后的第一轮）；之后的轮次精确记录。
- 正文路径链接只作用于**闭合轮次的最终回复**（Chat 的 `chatFileMentions` 只对 closing assistant 生效）。
- 路径解析在点击时进行；解析失败时兜底按原样打开，预览会提示「文件不存在」。
- 被 `.gitignore` 忽略的交付物会如实显示「未纳入 Git」——这正好对应全局 AGENTS.md 的约定。
- 辅助文件只收起、不丢弃，随时可以展开。

## 文件

| 文件 | 作用 |
|---|---|
| `index.js` | Host：摘要/路径解析路由、轮末账本、文档扫描、git 查询 |
| `client.js` | Client：顶部会话视图、右栏页签、轮末卡片、内联路径链接 |
| `cordis.patch.yml` | 插件行插入 |
| `locale/*.json` | 插件管理页标题/描述 |
| `icon.svg` | 插件图标 |

## 安装

要求：DSH 0.2.2-rc.5（Web profile）。

**在 DSH Web 里装**：**Plugins** → 安装插件，填入 `github:JSH-BITSAE/dsh-session-key-files`，安装后启用本 bundle，再刷新页面（Ctrl+Shift+R）。

**命令行**：

```bash
dsh plugin --profile web add "github:JSH-BITSAE/dsh-session-key-files"
```

装完在 Plugins 页确认已启用。顶部页签会出现「交付件」，每轮末尾出现「本轮交付件」卡片。

**本地开发**：克隆本仓库后安装本地目录：

```bash
dsh plugin --profile web add "link:<本仓库路径>"
```

再在 `$DSH_HOME/profiles/web/cordis.patch.yml` 追加：

```yaml
- insert:
    - id: session-key-files
      name: '@JSH-BITSAE/dsh-session-key-files'
      config: {}
```

`rev` 没有业务含义，改大即可让 loader 重新加载 Host 半；Client 半改动刷新页面即可。

**卸载**：`dsh plugin --profile web remove "@JSH-BITSAE/dsh-session-key-files"`，再删掉 patch 里对应的 `insert` 段。

## 许可

MIT，见 [LICENSE](LICENSE)。
