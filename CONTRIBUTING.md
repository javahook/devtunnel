# Contributing to DevTunnel

Thank you for your interest in contributing to DevTunnel! We welcome contributions from everyone.

## 📋 How to Contribute

### Reporting Issues

Found a bug? Have a feature request? Please:

1. Check [existing issues](https://github.com/openclaw/devtunnel/issues) first
2. Create a new issue with:
   - Clear title
   - Detailed description
   - Steps to reproduce (for bugs)
   - Your environment (OS, Node.js version)
   - Screenshots if applicable

### Submitting Pull Requests

1. **Fork** the repository
2. **Clone** your fork locally
3. **Create** a feature branch:
   ```bash
   git checkout -b feature/your-feature-name
   ```
4. **Make** your changes
5. **Test** thoroughly:
   ```bash
   npm install
   npm test
   ```
6. **Commit** with clear messages:
   ```bash
   git commit -m "feat: add XYZ feature"
   ```
7. **Push** to your fork:
   ```bash
   git push origin feature/your-feature-name
   ```
8. **Open** a Pull Request

### Coding Standards

- Use **2 spaces** for indentation
- Follow **ESLint** rules
- Write **clear comments** for complex logic
- Add **tests** for new features
- Update **documentation** as needed

## 🏗️ Development Setup

```bash
# Clone repository
git clone https://github.com/openclaw/devtunnel.git
cd devtunnel

# Install dependencies
npm install

# Run development server
npm run dev

# Run CLI client
npm run tunnel -- --port 8080

# Run relay server
npm run relay
```

## 📁 Project Structure

```
devtunnel/
├── cli-client.js       # CLI 客户端
├── relay-server.js     # 中继服务器
├── demo-server.js      # 演示服务器
├── server/             # Web 服务端（GUI）
├── client/             # Web 客户端
├── docs/               # 设计文档
└── examples/           # 使用示例
```

## 🎯 Good First Issues

Look for issues labeled `good first issue` - these are great for newcomers!

## 📚 Documentation

- **Quick Start**: See [QUICKSTART.md](QUICKSTART.md)
- **Cloudflare Version**: [README-CLOUDFLARE.md](README-CLOUDFLARE.md)
- **Design Doc**: [DESIGN-CLOUDFLARE.md](DESIGN-CLOUDFLARE.md)
- **Implementation**: [P0-IMPLEMENTATION.md](P0-IMPLEMENTATION.md)

## 💬 Communication

- GitHub Issues: For bugs and features
- GitHub Discussions: For questions and ideas
- Discord: [Join our Discord](#) (coming soon)

## 📝 Code Review Process

1. All PRs require at least **one approval** from maintainers
2. CI tests must pass
3. Changes must not break existing functionality
4. Documentation updates if needed

## 🎨 Style Guide

- **JavaScript**: Follow [Airbnb Style Guide](https://github.com/airbnb/javascript)
- **Commit messages**: Use [Conventional Commits](https://www.conventionalcommits.org/)
  - `feat:` New feature
  - `fix:` Bug fix
  - `docs:` Documentation changes
  - `style:` Code style changes
  - `refactor:` Code refactoring
  - `test:` Adding tests
  - `chore:` Maintaining

## 🤝 Getting Help

Stuck? Feel free to:

- Ask in GitHub Discussions
- Open an issue with `question` label
- Contact maintainers directly

## 📜 License

By contributing, you agree that your contributions will be licensed under the **MIT License**.

---

Thank you for contributing! 🎉