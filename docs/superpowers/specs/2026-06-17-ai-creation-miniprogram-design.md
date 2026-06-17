# AI 创作工具微信小程序 — 设计文档

## 考试要求对应

| 要求 | 实现 |
|------|------|
| 数据库 + 服务端 | MySQL 新建 4 张业务表（copyworks / imageworks / favorites / conversations）+ Express API |
| 调用第三方接口 | DeepSeek API（文案生成 + AI 聊天 + 每日推荐） |
| 调用 AI 大模型 | DeepSeek 大模型（同一 API 同时满足要求 2 和 3） |
| 附加 | 本地 SD WebUI 做 AI 图片生成 |

---

## 前端页面结构

```
小程序
├── Tab 导航栏
│   ├── 🏠 首页 (pages/home)     — 每日推荐 + 快捷入口卡片 + 最近作品
│   ├── ✨ 创作 (pages/create)   — 文案生成 / 图片生成 Tab 切换
│   └── 👤 我的 (pages/my)       — 个人中心 + 入口列表
├── 独立页面
│   ├── pages/index              ✅ 登录（已完成）
│   ├── pages/register           ✅ 注册（已完成）
│   ├── pages/chat                — AI 聊天
│   ├── pages/works               — 我的作品列表
│   ├── pages/favorites           — 我的收藏
│   └── pages/chat-history        — AI 对话历史
```

### 首页 (home)
- 每日推荐卡片：AI 生成的每日一句文案，点击可刷新
- 快捷入口：4 个按钮跳转到（创作文案 / 生成图片 / AI 聊天 / 查看作品）
- 最近 3 条作品预览

### 创作页 (create)
- Tab 切换：文案生成 / 图片生成
- 文案模式：选择类型（朋友圈文案/广告语/诗歌/自定义）→ 输入关键词 → 生成 → 显示结果 → [收藏] [复制] [保存]
- 图片模式：输入描述词 → 生成 → 显示图片 → [收藏] [保存]

### 我的 (my)
- 用户信息展示
- 作品列表入口 → pages/works
- 收藏入口 → pages/favorites
- 对话历史入口 → pages/chat-history
- 使用统计（文案/图片/对话次数）
- 退出登录

### AI 聊天 (chat)
- 对话式界面，多轮对话
- 消息气泡样式（用户右侧绿色，AI 左侧白色）
- 输入框固定在底部，发送按钮

### 作品列表 (works)
- Tab 切换：文案 / 图片
- 列表展示，每条可查看详情、删除

### 收藏 (favorites)
- Tab 切换：收藏的文案 / 收藏的图片
- 可取消收藏

### 对话历史 (chat-history)
- 按 conversation_id 分组的历史列表
- 点击进入详情查看完整对话

---

## 数据库设计（新增 4 张表）

### copyworks — 文案作品表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT AUTO_INCREMENT PK | 主键 |
| user_id | INT NOT NULL | 用户ID |
| style | VARCHAR(50) | 文案类型 |
| prompt | VARCHAR(500) | 用户输入关键词 |
| content | TEXT | AI 生成内容 |
| created_at | DATETIME DEFAULT NOW() | 创建时间 |

### imageworks — 图片作品表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT AUTO_INCREMENT PK | 主键 |
| user_id | INT NOT NULL | 用户ID |
| prompt | VARCHAR(1000) | 正向描述词 |
| negative_prompt | VARCHAR(500) | 负面描述词 |
| image_url | VARCHAR(500) | 图片路径 |
| created_at | DATETIME DEFAULT NOW() | 创建时间 |

### favorites — 收藏表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT AUTO_INCREMENT PK | 主键 |
| user_id | INT NOT NULL | 用户ID |
| work_type | ENUM('copy','image') | 作品类型 |
| work_id | INT NOT NULL | 对应作品ID |
| created_at | DATETIME DEFAULT NOW() | 收藏时间 |

### conversations — AI 对话记录表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT AUTO_INCREMENT PK | 主键 |
| user_id | INT NOT NULL | 用户ID |
| role | ENUM('user','assistant') | 消息角色 |
| content | TEXT | 消息内容 |
| conversation_id | VARCHAR(50) | 会话ID |
| created_at | DATETIME DEFAULT NOW() | 发送时间 |

---

## API 设计

### AI 模块（DeepSeek）

| 方法 | 路径 | 说明 | 参数 |
|------|------|------|------|
| POST | `/ai/copy` | 生成文案 | { style, prompt } |
| POST | `/ai/chat` | AI 对话 | { messages[], conversation_id? } |
| GET | `/ai/daily` | 每日推荐 | 无 |

### 作品模块

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/works/copy` | 保存文案作品 |
| GET | `/works/copy` | 文案历史列表（?page=&size=） |
| DELETE | `/works/copy/:id` | 删除文案 |
| POST | `/works/image` | 生成图片并保存 |
| GET | `/works/image` | 图片历史列表 |
| DELETE | `/works/image/:id` | 删除图片 |

### 收藏模块

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/favorites` | 添加收藏 |
| DELETE | `/favorites/:id` | 取消收藏 |
| GET | `/favorites` | 收藏列表（?type=copy\|image） |

### 对话历史 / 统计

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/conversations` | 对话历史列表 |
| GET | `/conversations/:id` | 会话详情 |
| GET | `/stats` | 使用统计 |

### 已有接口（保留不动）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/login` | 登录 |
| GET | `/register` | 注册 |
| GET | `/checkUsername` | 检查用户名 |
| POST | `/sd/txt2img` | SD 文生图 |
| GET | `/sd/health` | SD 健康检查 |

---

## 服务端文件结构

```
server/
├── server.js           — 入口，注册所有路由
├── db.js               ✅ 数据库连接池
├── login.js            ✅ 登录路由
├── register.js         ✅ 注册路由
├── sd.js               ✅ SD 文生图路由
├── ai.js               🔨 DeepSeek 文案/聊天/每日推荐
├── works.js            🔨 作品保存/查询/删除
├── favorites.js        🔨 收藏管理
├── conversations.js    🔨 对话历史
└── stats.js            🔨 使用统计
```

### util 文件

```
server/
└── deepseek.js         🔨 DeepSeek API 封装函数
```

---

## 技术要点

### DeepSeek API 调用方式
- 接口地址：`https://api.deepseek.com/v1/chat/completions`
- 认证：Bearer Token（从 DeepSeek 平台获取 API Key）
- 格式兼容 OpenAI Chat Completions API
- 模型：`deepseek-chat`

### SD 图片生成流程
1. 前端调用 POST `/works/image`（传入 prompt + user_id）
2. 服务端内部调用 POST `/sd/txt2img` 逻辑生成图片
3. 将图片信息写入 imageworks 表
4. 返回图片 URL 和作品信息

### 用户身份
- 小程序端使用 `wx.getStorageSync('userId')` 存储登录后的用户 ID
- 每次请求带上 user_id 参数
- 后续可改为 token + 中间件方式
