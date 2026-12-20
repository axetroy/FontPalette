# FontPalette · 字体调色盘

[中文](./README.md) | [English](./README.en.md)

纯前端、零后端的在线字体查看与多字体对比工具。上传本地字体后，即时查看字体属性、实时预览 8 种语言渲染效果，并最多同时对比 4 个字体。字体文件全程在浏览器本地解析，不会上传到任何服务器。

详细设计见 [docs/DESIGN.md](docs/DESIGN.md)。

## 功能

- **字体上传与管理**：点击选择或拖拽上传 TTF / OTF / WOFF，最多 4 个；支持移除、清空；WOFF2 会提示转换；记录最近使用的字体元信息（不含文件）
- **内置字体**：内置 9 个常见开源字体（Roboto、Open Sans、Lato、Montserrat、Merriweather、Playfair Display、Lobster、Roboto Mono、站酷快乐体），点击即可加入对比，无需上传
- **字体属性面板**：家族名、字重、样式、版本、字形总数、unitsPerEm、ascender / descender、语言包含检测（按基础字符样本判断 8 个语种为 支持 / 部分支持 / 不支持）
- **渲染预览区**：Canvas 2D 路径绘制，8 种语言预设 + 自定义文本（最多 200 字符），字号 12–120px，浅色 / 深色 / 自定义背景，文字颜色按对比度自动适配
- **多字体对比**：并排模式（桌面 4 列 / 平板 2 列 / 移动 1 列）、逐行模式、重叠模式；所有字体共享同一组预览参数并同步重绘
- **渲染方式切换**：所有字体（上传与内置）都可在「Canvas 渲染」（Canvas 2D + 浏览器字体引擎 `fillText`）和「CSS 渲染」（DOM + 浏览器字体引擎）之间切换，导出截图跟随当前渲染方式
- **渲染一致**：两种渲染共用同一份浏览器度量折行、行高与基线计算、FontFace 度量覆盖和显式字重 / 字形样式，切换渲染方式时画面保持不变
- **导出截图**：把当前对比结果合成为一张 PNG 下载
- **性能**：Web Worker 解析字体并生成路径，主线程 LRU PathCache（上限 50 条），Canvas 按设备像素比绘制
- **多语言界面**：界面支持中文与英文，可手动切换，默认跟随系统语言

## 技术栈

React 18 · TypeScript · Vite · Zustand · opentype.js · Canvas 2D · Web Worker · CSS Modules · Vitest

## 本地开发

包管理器使用 [pnpm](https://pnpm.io/)。

```bash
pnpm install
pnpm dev        # 启动开发服务器
pnpm test       # 运行单元测试
pnpm build      # 类型检查并构建到 dist/
pnpm preview    # 预览构建产物
```

## 自动部署到 GitHub Pages

仓库包含工作流 `.github/workflows/deploy.yml`：推送到 `main` 分支或手动触发时，会自动安装依赖、运行测试、构建，并发布到 GitHub Pages。

首次使用时，在仓库的 **Settings → Pages → Build and deployment → Source** 中选择 **GitHub Actions**。之后每次推送到 `main`，站点会自动更新，地址为 `https://<用户名>.github.io/FontPalette/`。

`vite.config.ts` 中设置了 `base: './'`，构建产物使用相对路径，可直接部署在项目子路径下。

## 目录结构

```
├── .github/workflows/deploy.yml   # GitHub Pages 自动部署
├── docs/DESIGN.md                 # 设计指南书
├── public/
│   ├── favicon.svg
│   └── builtin-fonts/             # 内置开源字体文件（OFL 1.1）
├── src/
│   ├── components/                # UploadZone / BuiltinFonts / FontCard / PropertyPanel / PreviewCanvas / CompareBar / Toolbar / EmptyState / Toast
│   ├── workers/fontParser.worker.ts   # Web Worker：解析字体元信息、折行并生成路径
│   ├── engine/
│   │   ├── renderer.ts            # Canvas 2D 绘制（并排 / 逐行 / 重叠）
│   │   ├── pathCache.ts           # LRU PathCache
│   │   ├── fontWorkerClient.ts    # Worker 通信
│   │   ├── color.ts               # 背景色、文字对比度、重叠配色
│   │   └── exportScreenshot.ts    # 对比截图导出
│   ├── store/useFontStore.ts      # Zustand 全局状态
│   ├── data/presets.ts            # 语种预设
│   ├── data/builtinFonts.ts       # 内置字体清单
│   ├── data/coverage.ts           # 字符集覆盖统计
│   ├── styles/tokens.css          # 设计 Token
│   ├── types/font.ts
│   └── App.tsx
└── tests/core.test.ts             # Vitest 单元测试
```

## 许可

本项目基于 [MIT License](./LICENSE) 开源。
