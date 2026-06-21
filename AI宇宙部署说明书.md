# AI宇宙部署说明书

> MVP 验证版 · 静态网站 · 可直接分享给他人访问  
> 适用项目路径：`AIUniverse-Demo`

---

## 一、项目概况

AI宇宙是一个**纯前端静态网站**，无需后端、无需数据库。所有页面都在单个 `index.html` 中，通过 JavaScript 切换显示。

### 包含页面

| 页面 | 说明 |
|------|------|
| 首页 | 品牌入口，「开始探索」进入地图 |
| 学习地图 | 10 个单元蛇形节点，进度保存在浏览器 localStorage |
| 单元介绍 | 进入单元前的说明页 |
| 题目页 | 从 CSV 加载 200 题，按单元答题 |
| 结果页 | 单题答对/答错反馈 |
| 单元完成页 | 第 1–9 单元完成庆祝页 |
| AI 觉醒页 | 第 10 单元完成后的觉醒仪式页 |
| 腾讯问卷 | 觉醒页「完善我的觉醒者档案」外链 |

### 项目文件结构

```
AIUniverse-Demo/
├── index.html                          # 唯一 HTML 入口
├── css/
│   └── style.css                       # 全部样式
├── js/
│   ├── data.js                         # 常量、单元映射、问卷链接
│   ├── csv.js                          # CSV 解析
│   ├── questions.js                    # 题库加载与校验
│   └── app.js                          # 导航、答题、进度逻辑
├── data/
│   └── questions/
│       └── ai_universe_questions.csv   # 200 题题库（勿改）
├── .gitignore
├── README.md
└── AI宇宙部署说明书.md                  # 本文档
```

> **说明：** 项目当前**没有 `images/` 目录**。视觉元素使用 CSS 渐变、内联 SVG 数据 URI 和 emoji，不依赖外部图片文件。

---

## 二、资源路径检查报告

上线前已检查所有资源引用，均为**相对路径**（以 `./` 开头），部署到根域名或子路径均可正常加载。

### 路径清单

| 类型 | 路径 | 引用位置 | 状态 |
|------|------|----------|------|
| 样式 | `./css/style.css` | `index.html` | ✅ 相对路径 |
| 脚本 | `./js/data.js` | `index.html` | ✅ |
| 脚本 | `./js/csv.js` | `index.html` | ✅ |
| 脚本 | `./js/questions.js` | `index.html` | ✅ |
| 脚本 | `./js/app.js` | `index.html` | ✅ |
| 数据 | `./data/questions/ai_universe_questions.csv` | `js/data.js` → `fetch()` | ✅ |
| 问卷外链 | `https://wj.qq.com/s2/27088798/c5e6/` | `js/data.js` → 运行时写入按钮 | ✅ |
| 图片 | 无独立图片文件 | CSS 内联 SVG | ✅ 无 404 风险 |

### 本地验证命令

在项目根目录启动本地服务器后，确认以下地址均返回 **200**：

```bash
cd /path/to/AIUniverse-Demo
python3 -m http.server 8880
```

浏览器或 curl 访问：

- http://localhost:8880/
- http://localhost:8880/css/style.css
- http://localhost:8880/js/app.js
- http://localhost:8880/data/questions/ai_universe_questions.csv

> ⚠️ **不要用 `file://` 直接双击打开 `index.html`**。浏览器会拦截 `fetch()` 读取 CSV，题库无法加载。必须通过 HTTP/HTTPS 访问。

### 部署后必查项

1. 打开网站首页，控制台无红色报错
2. 控制台出现「题库加载成功：200 题，10 个单元」
3. 能正常进入地图并开始答题
4. 完成第 10 单元后能进入觉醒页，问卷按钮跳转到腾讯问卷

---

## 三、手机兼容性说明

项目已具备移动端基础适配，部署到 **HTTPS** 后可在主流环境正常使用。

### 已具备的适配

| 项 | 实现 |
|----|------|
| 视口 | `viewport-fit=cover`，适配 iPhone 刘海屏 |
| 安全区 | CSS `env(safe-area-inset-*)` 处理底部 Home 条 |
| 布局 | 最大宽度 430px，居中手机屏体验 |
| 触控 | `touch-action: manipulation`、去除点击高亮 |
| 滚动 | `-webkit-overflow-scrolling: touch` |
| 字体 | `-webkit-text-size-adjust: 100%` 防止 iOS 自动放大 |

### 各环境预期

| 环境 | 预期 | 备注 |
|------|------|------|
| iPhone Safari | ✅ 正常 | 建议 iOS 15+ |
| Android Chrome | ✅ 正常 | |
| 微信内置浏览器 | ✅ 正常 | 需 HTTPS；问卷链接会在微信内打开腾讯问卷页 |
| 桌面 Chrome / Edge / Safari | ✅ 正常 | 可缩小窗口模拟手机 |

### 微信分享建议

- 分享 **HTTPS 公网链接**（不要用 localhost）
- 觉醒页问卷按钮使用 `target="_blank"`，会在新窗口/新页面打开腾讯问卷
- 学习进度存在用户浏览器 localStorage，换设备或清缓存会重置

---

## 四、上线前检查清单

- [ ] `js/data.js` 中 `DEV_UNLOCK_ALL = false`（关闭测试全解锁）
- [ ] `AWAKENING_SURVEY_URL` 为正式问卷地址
- [ ] 所有文件已提交到 Git 仓库
- [ ] 部署平台 Build 成功
- [ ] 公网 URL 打开后题库加载正常
- [ ] 手机 + 微信各测一遍完整流程

---

## 五、部署方案对比

| | 方案 A：Vercel ⭐ 推荐 | 方案 B：Netlify | 方案 C：GitHub Pages |
|--|------------------------|-----------------|----------------------|
| 难度 | 低 | 低 | 中 |
| HTTPS | 自动 | 自动 | 自动 |
| 自定义域名 | 支持 | 支持 | 支持 |
| 适合 | 快速 MVP 验证 | 快速 MVP 验证 | 已有 GitHub 仓库时 |
| 免费额度 | 充足 | 充足 | 公开仓库免费 |

**推荐顺序：** Vercel → Netlify → GitHub Pages

---

## 六、通用准备：初始化 Git 仓库

三种方案都需要先把项目放入 Git 仓库（若尚未初始化）：

```bash
cd /path/to/AIUniverse-Demo

# 1. 初始化仓库
git init

# 2. 添加全部文件
git add .

# 3. 首次提交
git commit -m "AI宇宙 MVP 静态站点上线准备"

# 4. 在 GitHub 创建空仓库（例如 ai-universe-demo），然后关联并推送
git branch -M main
git remote add origin https://github.com/你的用户名/ai-universe-demo.git
git push -u origin main
```

> 将 `你的用户名/ai-universe-demo` 替换为你的实际 GitHub 仓库地址。

---

## 七、方案 A：Vercel 部署（推荐）

### 从本地到公网网址

#### 第 1 步：注册 Vercel

1. 打开 https://vercel.com
2. 使用 GitHub 账号登录

#### 第 2 步：导入项目

1. 点击 **Add New → Project**
2. 选择刚推送的 `ai-universe-demo` 仓库
3. 框架预设选 **Other**（这是纯静态 HTML，不是 React/Vue）
4. 配置保持默认：
   - **Root Directory：** `./`（仓库根目录）
   - **Build Command：** 留空
   - **Output Directory：** 留空（Vercel 会自动识别 `index.html`）
5. 点击 **Deploy**

#### 第 3 步：等待部署完成

约 30 秒～1 分钟后，Vercel 会生成公网地址，例如：

```
https://ai-universe-demo.vercel.app
```

#### 第 4 步：验证

1. 用手机浏览器打开上述链接
2. 复制链接发到微信，在微信内打开测试
3. 走完：首页 → 地图 → 答题 → 觉醒页 → 问卷

#### 第 5 步：分享给测试用户

直接将 Vercel 提供的 HTTPS 链接发给他人即可。

#### 后续更新

```bash
# 本地修改后
git add .
git commit -m "更新说明"
git push
```

Vercel 会自动重新部署，同一链接即时更新。

#### 可选：绑定自定义域名

Vercel 项目 → **Settings → Domains** → 添加你的域名并按提示配置 DNS。

---

## 八、方案 B：Netlify 部署

### 从本地到公网网址

#### 第 1 步：注册 Netlify

1. 打开 https://www.netlify.com
2. 使用 GitHub 账号登录

#### 第 2 步：导入项目

1. 点击 **Add new site → Import an existing project**
2. 选择 **GitHub**，授权并选中 `ai-universe-demo` 仓库
3. 构建设置：
   - **Branch to deploy：** `main`
   - **Build command：** 留空
   - **Publish directory：** `.` 或留空（发布整个仓库根目录）
4. 点击 **Deploy site**

#### 第 3 步：获取公网地址

部署完成后获得地址，例如：

```
https://ai-universe-demo.netlify.app
```

可在 **Site settings → Change site name** 修改子域名。

#### 第 4 步：验证与分享

同 Vercel：手机、微信、桌面各测一遍，确认题库加载与问卷跳转正常。

#### 后续更新

推送到 `main` 分支后 Netlify 自动重新部署。

---

## 九、方案 C：GitHub Pages 部署

### 从本地到公网网址

#### 第 1 步：确保代码已在 GitHub

参考「第六节」完成 `git push`。

#### 第 2 步：开启 GitHub Pages

1. 打开 GitHub 仓库 → **Settings**
2. 左侧 **Pages**
3. **Source** 选择 **Deploy from a branch**
4. **Branch** 选 `main`，文件夹选 **`/ (root)`**
5. 点击 **Save**

#### 第 3 步：等待发布

约 1～3 分钟后，Pages 地址为：

```
https://你的用户名.github.io/ai-universe-demo/
```

> 注意 URL 末尾的 `/`。分享链接时请带完整路径。

#### 第 4 步：验证

访问上述地址，确认 CSS、JS、CSV 均能加载（本项目已使用 `./` 相对路径，子路径部署兼容）。

#### 后续更新

```bash
git push
```

GitHub Pages 会在数分钟内自动更新。

---

## 十、常见问题

### Q1：打开页面弹出「题库加载失败」

**原因：** 未通过 HTTP/HTTPS 访问，或 CSV 路径 404。

**处理：**
- 确认使用公网 HTTPS 链接，而非 `file://`
- 在浏览器直接访问：`你的域名/data/questions/ai_universe_questions.csv`，应能下载或看到 CSV 内容

### Q2：微信里样式正常但题库不加载

**原因：** 多为网络或缓存问题。

**处理：**
- 确认域名是 HTTPS
- 让用户清除微信缓存后重试，或复制链接到系统浏览器打开

### Q3：进度丢失了

**原因：** localStorage 按浏览器/设备隔离；清缓存会清空。

**说明：** MVP 阶段设计如此，无需服务器即可运行。

### Q4：想临时解锁全部单元做演示

修改 `js/data.js` 中 `DEV_UNLOCK_ALL = true`，部署前**务必改回 `false`**。

---

## 十一、分享用一句话说明

部署完成后，你可以这样介绍：

> **AI宇宙 MVP 体验链接：** https://你的公网地址  
> 用手机或微信打开即可，无需安装。从第 1 单元开始探索，完成全部 10 单元可进入 AI 觉醒仪式。

---

## 十二、本次上线准备摘要

| 项 | 结论 |
|----|------|
| 静态网站 | ✅ 已是纯静态，可直接部署 |
| 资源路径 | ✅ 全部相对路径，已统一 `./` 前缀 |
| images 目录 | ✅ 无外部图片依赖，不存在路径失效 |
| 手机兼容 | ✅ viewport + safe-area + 触控优化已具备 |
| 问卷链接 | ✅ `https://wj.qq.com/s2/27088798/c5e6/` |
| 测试权限 | ✅ `DEV_UNLOCK_ALL = false` |
| UI / 题库 / 功能 | ✅ 未改动 |

---

*文档版本：MVP 验证阶段 · 与当前代码一致*
