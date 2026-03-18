# GitHub Release 创建指引

## 当前状态
✅ Tag v1.0.0 已创建并推送到 GitHub

## 手动创建 Release 步骤

### 方式 1: 通过 GitHub 网页（推荐）

1. 访问：https://github.com/javahook/devtunnel/releases/new

2. 填写信息：
   - **Tag version**: 选择 `v1.0.0` (已存在)
   - **Release title**: `v1.0.0 - Zero-configuration tunneling tool`
   - **Description**: 复制下方内容

3. 点击 **"Publish release"**

### Release 描述内容

```markdown
## 🎯 核心特性

### Cloudflare Tunnel 版本（推荐）⭐
✅ 零配置、零成本的内网穿透
✅ 基于官方 Cloudflare 隧道服务
✅ 一行命令启动，无需注册
✅ 自动 HTTPS，无需配置 SSL
✅ 全球 CDN 加速
✅ DDoS 防护

### 自建中继版本
✅ 完全控制的中继服务器
✅ 支持自定义子域名
✅ WebSocket 连接
✅ 实时请求日志

## 🚀 快速开始

```bash
# 安装
npm install -g devtunnel

# 启动隧道
devtunnel start --port 8080

# 输出:
# 🔗 Tunnel URL: https://abc123.trycloudflare.com
```

## 💡 使用场景

- 微信/支付宝支付回调测试
- GitHub Webhook 调试
- 前端项目演示
- API 联调

## 🔗 链接

- **GitHub 仓库**: https://github.com/javahook/devtunnel
- **NPM 包**: https://www.npmjs.com/package/devtunnel
- **问题反馈**: https://github.com/javahook/devtunnel/issues

## 📄 许可证

MIT License
```

---

## 方式 2: 使用 GitHub CLI（需要认证）

```bash
# 安装 gh CLI (如果未安装)
# Ubuntu/Debian:
sudo apt install gh

# 或使用 npm:
npm install -g gh

# 登录 GitHub
gh auth login

# 创建 Release
cd /home/clawd/devtunnel
gh release create v1.0.0 \
  --title "v1.0.0 - Zero-configuration tunneling tool" \
  --notes-file /home/clawd/.openclaw/workspace/devtunnel-release-notes.md
```

---

## 验证 Release 创建成功

访问：https://github.com/javahook/devtunnel/releases/tag/v1.0.0

---

**创建时间**: 2026-03-18
**状态**: 等待手动执行
