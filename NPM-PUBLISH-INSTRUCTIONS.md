# NPM 发布指引

## 当前状态

✅ **包名确认**: `devtunnel` 在 NPM 上可用
✅ **package.json 配置**: 已配置正确
⚠️ **NPM 登录**: 需要认证

## 发布步骤

### 步骤 1: 登录 NPM

```bash
cd /home/clawd/devtunnel

# 登录 NPM（需要账号）
npm login
```

**如果没有 NPM 账号**:
1. 访问 https://www.npmjs.com/signup
2. 注册账号
3. 验证邮箱
4. 返回终端执行 `npm login`

### 步骤 2: 测试发布（可选但推荐）

```bash
# 测试发布（不会真正上传）
npm publish --dry-run
```

检查输出是否有错误。

### 步骤 3: 正式发布

```bash
# 发布到 NPM
npm publish --access public
```

### 步骤 4: 验证发布

```bash
# 查看包信息
npm view devtunnel

# 访问网页验证
# https://www.npmjs.com/package/devtunnel

# 测试安装
npm install -g devtunnel
devtunnel --version
```

---

## 常见问题

### Q: 包名已被占用？
**A**: 当前 `devtunnel` 可用，如被占用可改用：
- `devtunnel-cli`
- `openclaw-devtunnel`
- `devtunnel-cf`

### Q: 发布失败 - 权限错误？
**A**: 确认已登录：`npm whoami`

### Q: 需要更新版本？
**A**: 修改 package.json 中的 version 字段：
```json
{
  "version": "1.0.1"  // 小更新
  // 或
  "version": "1.1.0"  // 新功能
  // 或
  "version": "2.0.0"  // 重大更新
}
```

---

## 发布后更新 README

发布成功后，更新以下文件中的包名引用：
- README.md
- 使用文档
- 示例代码

将 `devtunnel-cli` 改为 `devtunnel`。

---

**创建时间**: 2026-03-18
**状态**: 等待 NPM 登录
