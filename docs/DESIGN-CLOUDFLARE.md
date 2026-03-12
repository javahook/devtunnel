# 方案设计：基于 Cloudflare Tunnel 的 DevTunnel

## 🎯 核心理念

**不造轮子，利用现有免费基础设施！**

Cloudflare 已经提供了成熟、免费、强大的隧道服务（cloudflared），我们的产品应该：
1. **包装 cloudflared**，提供更友好的 CLI 体验
2. **简化配置**，一条命令启动
3. **集成 Cloudflare API**，自动化域名和隧道管理

---

## 🏗️ 架构设计

### 架构图

```
┌─────────────────────────────────────────────────────────────┐
│                     DevTunnel CLI Tool                       │
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐   │
│  │  命令解析     │  │  配置管理     │  │  Cloudflare API  │   │
│  │  和交互      │  │  (JSON 文件)  │  │  控制器          │   │
│  └──────┬───────┘  └──────┬───────┘  └────────┬─────────┘   │
└─────────┼──────────────────┼──────────────────┼─────────────┘
          │                  │                  │
          ▼                  ▼                  ▼
┌─────────────────────────────────────────────────────────────┐
│                   cloudflared 代理                          │
│                  (Cloudflare 官方工具)                       │
│                  自动下载、安装、更新                        │
└─────────────────────────────┬───────────────────────────────┘
                              │ HTTPS (TLS 1.3)
                              │
                              ▼
                    ┌──────────────────┐
                    │   Cloudflare     │
                    │   隧道网络       │
                    │                  │
                    │  - CDN           │
                    │  - WAF           │
                    │  - DDoS 防护     │
                    └────────┬─────────┘
                             │
                             ▼
                    ┌──────────────────┐
                    │   外部用户       │
                    │   互联网访问     │
                    └──────────────────┘
```

---

## 📦 产品构成

### 1. CLI 客户端（用户直接使用）

**文件**: `cli.js`

**功能**:
- 命令行参数解析
- 命令路由（login, start, ls, stop）
- 交互式输出（彩色日志、进度条、统计信息）
- 配置文件读写

**核心命令**:
```bash
devtunnel login              # 登录 Cloudflare
devtunnel start --port 8080  # 启动隧道
devtunnel ls                 # 列出隧道
devtunnel stop <id>          # 停止隧道
devtunnel logs <id>          # 查看日志
```

### 2. Cloudflared 管理器

**文件**: `cloudflared-manager.js`

**功能**:
- 自动下载 cloudflared 二进制文件
- 安装到系统路径
- 版本检查和更新
- 进程管理（启动、停止、监控）

**下载地址**:
- Linux: `https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64`
- macOS: `https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-darwin-amd64`
- Windows: `https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe`

### 3. Cloudflare API 控制器

**文件**: `cloudflare-api.js`

**功能**:
- 获取和刷新 API Token
- 创建 Quick Tunnel（临时子域名）
- 创建 Named Tunnel（固定域名）
- 配置 DNS 记录
- 列出和删除隧道

**API 端点**:
- `GET /user/tokens` - 获取账户
- `POST /accounts/<id>/cfd_tunnel` - 创建隧道
- `GET /accounts/<id>/cfd_tunnel` - 列出隧道
- `DELETE /accounts/<id>/cfd_tunnel/<id>` - 删除隧道
- `POST /zones/<id>/dns_records` - 创建 DNS

### 4. 配置管理器

**文件**: `config.js`

**功能**:
- 读取 `~/.devtunnel/config.json`
- 验证配置格式
- 加密敏感信息（API Token）
- 默认配置生成

**配置文件**:
```json
{
  "version": "1.0.0",
  "cloudflare": {
    "accountId": "xxx",
    "apiToken": "加密的token",
    "email": "user@example.com"
  },
  "tunnels": [
    {
      "id": "uuid",
      "name": "myapp",
      "localPort": 8080,
      "domain": "myapp.example.com",
      "createdAt": "2024-02-19",
      "lastModified": "2024-02-19"
    }
  ],
  "preferences": {
    "autoUpdate": true,
    "logLevel": "info"
  }
}
```

---

## 🔄 工作流程

### 场景 1: 首次使用（临时子域名）

```bash
# 用户执行
devtunnel start --port 8080

# 内部流程
1. 检查是否已登录 cloudflared
   └─ 否 → 提示运行 `devtunnel login`

2. 检查 cloudflared 是否安装
   └─ 否 → 自动下载并安装

3. 检查 cloudflared 是否有权限
   └─ 使用 cloudflared token login 打开浏览器授权

4. 创建 Quick Tunnel
   ├─ 执行: cloudflared tunnel --url http://localhost:8080
   ├─ Cloudflare 返回临时 URL: https://abc123.trycloudflare.com
   └─ 保存 URL 信息到配置文件

5. 显示成功信息
   ╔════════════════════════════════════════╗
   ║        🎉 Tunnel Established!         ║
   ╚════════════════════════════════════════╝
   🔗 Tunnel URL: https://abc123.trycloudflare.com
   📍 Local Target: localhost:8080
```

### 场景 2: 使用自己的域名

```bash
# 用户执行
devtunnel start --port 8080 --domain myapp.example.com

# 内部流程
1. 检查登录和 token
2. 检查 cloudflared 安装
3. 创建 Named Tunnel
   ├─ API: POST /accounts/<id>/cfd_tunnel → 返回 tunnelId
4. 配置隧道
   ├─ 生成配置: ~/.cloudflared/<tunnelId>.yml
   └─ 配置 ingress: hostname: myapp.example.com
5. 创建 DNS 记录
   ├─ API: POST /zones/<id>/dns_records
   ├─ name: myapp, content: <tunnelId>.cfargotunnel.com
   └─ type: CNAME
6. 启动 cloudflared
   └─ cloudflared tunnel --config ~/.cloudflared/<tunnelId>.yml run
7. 显示成功信息
   ╔════════════════════════════════════════╗
   ║        🎉 Tunnel Established!         ║
   ╚════════════════════════════════════════╝
   🔗 Tunnel URL: https://myapp.example.com
   📍 Local Target: localhost:8080
   ✨ Permanent URL - 可分享给任何人！
```

### 场景 3: 管理隧道

```bash
# 列出隧道
devtunnel ls

┌──────────────────────────────────────────┐
│  Active Tunnels                          │
└──────────────────────────────────────────┘
  🏷️  myapp  →  https://myapp.example.com
  🏷️  demo   →  https://xyz123.trycloudflare.com

# 停止隧道
devtunnel stop myapp

✓ Tunnel 'myapp' stopped

# 删除隧道
devtunnel remove myapp

✓ Tunnel 'myapp' removed
✓ DNS record deleted
```

---

## 💻 实现计划

### 阶段 1: MVP（最小可行产品）

**目标**: 让用户能快速启动隧道

**功能**:
- ✅ `devtunnel start --port 8080` - 启动临时隧道
- ✅ 自动安装 cloudflared
- ✅ `cloudflared tunnel --url` 集成
- ✅ 彩色输出和统计信息

**文件**:
- `cli.js` - 基本命令处理
- `cloudflared-manager.js` - 下载和安装 cloudflared
- `utils.js` - 通用工具（颜色、日志等）

**估计时间**: 1-2 天

### 阶段 2: Named Tunnel

**目标**: 支持固定域名

**功能**:
- ✅ `devtunnel login` - 登录 Cloudflare
- ✅ `devtunnel start --port 8080 --domain xxx.com` - 固定域名
- ✅ Cloudflare API 集成（创建隧道、配置 DNS）
- ✅ 配置文件管理

**文件**:
- `cloudflare-api.js` - API 控制器
- `config.js` - 配置管理器
- `tunnel.js` - 隧道管理逻辑

**估计时间**: 2-3 天

### 阶段 3: 高级功能

**目标**: 完整的隧道管理

**功能**:
- ✅ `devtunnel ls / stop / remove` - 隧道管理
- ✅ `devtunnel logs` - 查看日志
- ✅ 多隧道支持
- ✅ 配置文件编辑

**文件**:
- 完善 `cli.js` 的所有命令
- 新增 `tunnel-manager.js` - 队列和进程管理

**估计时间**: 2-3 天

---

## 🛠 技术细节

### Cloudflared 安装

**检测平台**:
```javascript
const { platform, arch } = require('os');
const platformMap = {
  'linux': 'cloudflared-linux-amd64',
  'darwin': 'cloudflared-darwin-amd64',
  'win32': 'cloudflared-windows-amd64.exe'
};
```

**下载流程**:
1. 检查本地是否已经安装
2. 下载最新版本（从 GitHub Releases）
3. 添加执行权限（Linux/macOS）
4. 添加到 PATH 或复制到固定位置

**存储位置**:
- Linux/macOS: `~/.devtunnel/bin/cloudflared`
- Windows: `%USERPROFILE%\.devtunnel\bin\cloudflared.exe`

### Cloudflare API 认证

**方式 1: OAuth Token（推荐）**
```bash
# 使用 cloudflared 内置的登录
cloudflared tunnel login

# 会：
1. 生成随机认证 URL
2. 打开浏览器，用户授权
3. 生成 cert.pem 保存在 ~/.cloudflared/
4. 之后的 API 请求都使用这个证书
```

**方式 2: API Token（高级）**
```bash
# 用户在 Cloudflare Dashboard 生成 API Token
# 然后配置到 devtunnel
devtunnel config --token <api-token>
```

### Tunnel 类型

**Quick Tunnel**（临时、免费）
- URL: `https://xxxxx.trycloudflare.com`
- 每次启动 URL 不同
- 无需 API Token
- 适合临时测试

**Named Tunnel**（永久、免费）
- URL: `https://yourdomain.com`
- 需要自己的域名
- 需要登录/配置
- 每次启动 URL 相同
- 适合长期使用

---

## 🎯 相比自建方案的优势

| 方面 | 自建中继 | Cloudflare Tunnel |
|------|---------|-------------------|
| 服务器成本 | 需要购买 VPS | ✅ 完全免费 |
| 运维成本 | 需要维护 | ✅ 零运维 |
| 网络质量 | 单点，带宽有限 | ✅ 全球 CDN |
| 安全性 | 自己负责 | ✅ Cloudflare 防护 |
| SSL 证书 | 需要申请和续期 | ✅ 自动 HTTPS |
| 并发上限 | 受服务器限制 | ✅ 无限制 |
| 开发时间 | 需要开发 | ✅ 复用现有 |

---

## 📝 下一步行动

1. **实现阶段 1（MVP）**:
   - 创建 `cli.js`
   - 实现 `cloudflared-manager.js`
   - 测试 `cloudflared tunnel --url`

2. **验证 Cloudflare 功能**:
   - 确认 Quick Tunnel 免费额度
   - 确认 Named Tunnel 限制
   - 测试 API 端点

3. **收集用户反馈**:
   - MVP 发布给测试用户
   - 收集使用场景和问题
   - 迭代优化

4. **实现阶段 2 和 3**:
   - 添加 Named Tunnel 支持
   - 完善隧道管理功能

---

## 💡 关键决策点

1. **是否支持 Named Tunnel？**
   - 需要 Cloudflare 账号
   - 需要自己的域名
   - 但更实用

   **建议**: 两种都支持，用户可以选

2. **是否需要 Web UI？**
   - P0 不需要，CLI 足够
   - 后续可以加

   **建议**: 先 CLI，后期可选加 Web

3. **是否需要账户体系？**
   - 不需要，使用 Cloudflare 账号
   - 我们只是工具，不是服务

   **建议**: 不做账户体系

---

这个方案的好处：
- ✅ 零服务器成本
- ✅ 利用成熟、稳定的 Cloudflare 服务
- ✅ 开发周期短
- ✅ 维护成本低
- ✅ 用户体验好（快速、稳定、免费）

要开始实现吗？