# 英语口语与单词练习 (Oral Practice PWA)

离线优先（Offline-first）的英语口语、认读与单词拼写练习应用，基于原生 Web ES Modules + SQLite WASM (`sql.js`) + IndexedDB 构建，无需构建步骤即可直接部署到任何静态托管服务（如 GitHub Pages）。

## 目录结构

```text
oral-practice/
├── index.html                  # 纯净语义化 HTML 入口
├── manifest.json               # PWA 清单
├── sw.js                       # Service Worker 离线资源预缓存
├── sql-wasm.js / sql-wasm.wasm # SQLite WASM 引擎
├── styles/
│   ├── tokens.css              # 设计变量（颜色、阴影）
│   ├── base.css                # 全局基础样式与导航栏
│   ├── components.css          # 通用组件（卡片、按钮、键盘、徽章）
│   └── pages.css               # 各练习页面的专属样式与响应式布局
├── src/
│   ├── main.js                 # 应用启动入口与模块装配
│   ├── config/
│   │   └── constants.js        # 表名白名单、常量配置、键盘布局
│   ├── domain/                 # 纯业务逻辑（零 DOM 依赖，可独立单测）
│   │   ├── batchParser.js      # "内容 | 备注" 批量文本解析
│   │   ├── practicePicker.js   # 防连续重复随机抽取
│   │   ├── spellingCycle.js    # 周五~下周四新词周期计算与过滤
│   │   └── spellingSession.js  # 简单/困难拼写状态机与校验
│   ├── db/                     # 数据持久化与仓储层
│   │   ├── idbStore.js         # IndexedDB 二进制读写封装
│   │   ├── sqlLoader.js        # sql.js 本地优先 + CDN 备用加载
│   │   ├── schema.js           # SQLite 表结构与自动迁移
│   │   ├── database.js         # DatabaseService（生命周期、序列化持久化、备份校验）
│   │   └── repositories.js     # PracticeRepository（CRUD 与随机抽题查询）
│   ├── state/
│   │   └── appStore.js         # 集中式应用状态管理
│   ├── services/
│   │   └── swRegister.js       # Service Worker 注册
│   └── ui/                     # 视图控制器与组件
│       ├── dom.js              # 安全 DOM 工具函数
│       ├── components/
│       │   └── virtualKeyboard.js
│       └── pages/
│           ├── sentencePage.js
│           ├── twentyWordsPage.js
│           ├── spellingPage.js
│           └── managePage.js
└── tests/                      # 基于 node:test 的单元测试与 SQLite 集成测试
```

## 本地运行与测试

需要 Node.js >= 20（测试使用内置 `node --test`）或 Python 3：

```bash
# 运行全部单元测试与 SQLite 集成测试
npm test

# 启动本地静态开发服务器（访问 http://localhost:8080）
npm run dev
```

## 架构特点

- **零构建直接部署**：采用原生浏览器 ES Modules（`<script type="module">`），根目录可直接通过 GitHub Pages 或任意静态服务器提供服务，保留与旧版完全兼容的 IndexedDB (`OralPracticeSqliteIDB`) 和 `.sqlite` 备份格式。
- **清晰分层**：`domain`（纯业务规则）与 `db`（SQLite + IndexedDB 持久化）完全解耦，所有核心逻辑均有自动化测试覆盖。
- **离线一致性保障**：`tests/swAssets.test.js` 自动校验 `styles/` 与 `src/` 下所有文件均已纳入 `sw.js` 的 `CORE_ASSETS` 离线缓存清单。
