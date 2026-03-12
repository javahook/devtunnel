#!/usr/bin/env node

/**
 * DevTunnel - Cloudflare Tunnel CLI
 *
 * 零配置内网穿透工具，基于 Cloudflare 免费隧道服务
 *
 * Usage:
 *   devtunnel start --port 8080
 *   devtunnel start --port 3000 --domain myapp.yourdomain.com
 *   devtunnel login
 */

const { spawn, exec } = require('child_process');
const { promisify } = require('util');
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('https');
const execAsync = promisify(exec);

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
  red: '\x1b[31m',
  bold: '\x1b[1m'
};

function log(type, ...args) {
  const timestamp = new Date().toLocaleTimeString();
  const color =
    type === 'info' ? colors.blue :
    type === 'success' ? colors.green :
    type === 'warn' ? colors.yellow :
    type === 'error' ? colors.red : colors.reset;

  process.stdout.write(`${color}[${timestamp}]${colors.reset} ${args.join(' ')}\n`);
}

function printHeader() {
  console.log(`
╔════════════════════════════════════════╗
║        ${colors.cyan}DevTunnel${colors.reset} - Cloudflare Tunnel     ║
║        ${colors.gray}内网穿透工具${colors.reset}                       ║
╚════════════════════════════════════════╝
  `);
}

/**
 * 获取 Cloudflared 可执行文件路径
 */
function getCloudflaredPath() {
  const platform = os.platform();
  const arch = os.arch();

  let filename;
  if (platform === 'linux' && arch === 'x64') {
    filename = 'cloudflared-linux-amd64';
  } else if (platform === 'darwin' && arch === 'x64') {
    filename = 'cloudflared-darwin-amd64';
  } else if (platform === 'darwin' && arch === 'arm64') {
    filename = 'cloudflared-darwin-arm64';
  } else if (platform === 'win32') {
    filename = 'cloudflared-windows-amd64.exe';
  } else {
    throw new Error(`Unsupported platform: ${platform}/${arch}`);
  }

  return path.join(__dirname, 'bin', filename);
}

/**
 * 检查 Cloudflared 是否已安装
 */
async function checkCloudflared() {
  const cloudflaredPath = getCloudflaredPath();

  if (fs.existsSync(cloudflaredPath)) {
    return cloudflaredPath;
  }

  log('warn', 'Cloudflared not found. Downloading...');

  try {
    await downloadCloudflared(cloudflaredPath);
    log('success', 'Cloudflared installed successfully!');
    return cloudflaredPath;
  } catch (err) {
    log('error', 'Failed to download cloudflared:', err.message);
    log('info', 'Please download manually from: https://github.com/cloudflare/cloudflared/releases');
    throw err;
  }
}

/**
 * 下载 Cloudflared
 */
async function downloadCloudflared(targetPath) {
  const version = await getLatestCloudflaredVersion();
  const platform = os.platform();
  const arch = os.arch();

  let filename;
  if (platform === 'linux' && arch === 'x64') {
    filename = `cloudflared-linux-amd64`;
  } else if (platform === 'darwin' && arch === 'x64') {
    filename = `cloudflared-darwin-amd64`;
  } else if (platform === 'darwin' && arch === 'arm64') {
    filename = `cloudflared-darwin-arm64`;
  } else if (platform === 'win32') {
    filename = `cloudflared-windows-amd64.exe`;
  } else {
    throw new Error(`Unsupported platform: ${platform}/${arch}`);
  }

  const url = `https://github.com/cloudflare/cloudflared/releases/latest/download/${filename}`;
  const binDir = path.dirname(targetPath);

  // 创建 bin 目录
  if (!fs.existsSync(binDir)) {
    fs.mkdirSync(binDir, { recursive: true });
  }

  log('info', `Downloading from: ${url}`);

  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(targetPath);
    https.get(url, (response) => {
      if (response.statusCode === 302 || response.statusCode === 301) {
        https.get(response.headers.location, (res) => {
          res.pipe(file);
          file.on('finish', () => {
            fs.chmodSync(targetPath, '755');
            file.close();
            resolve();
          });
        }).on('error', (err) => {
          fs.unlinkSync(targetPath);
          reject(err);
        });
      } else {
        reject(new Error(`Download failed with status: ${response.statusCode}`));
      }
    }).on('error', (err) => {
      reject(err);
    });
  });
}

/**
 * 获取 Cloudflared 最新版本
 */
async function getLatestCloudflaredVersion() {
  try {
    const { stdout } = await execAsync(
      'curl -s https://api.github.com/repos/cloudflare/cloudflared/releases/latest | grep tag_name'
    );
    const match = stdout.match(/"tag_name":\s*"([^"]+)"/);
    return match ? match[1] : 'latest';
  } catch (err) {
    return 'latest';
  }
}

/**
 * 启动隧道
 */
async function startTunnel(options) {
  printHeader();

  const { port = 8080, host = 'localhost', domain } = options;

  log('info', `Starting tunnel: localhost:${port}`);

  try {
    const cloudflaredPath = await checkCloudflared();

    // 使用 Quick Tunnel 或 Named Tunnel
    const args = ['tunnel', '--url', `http://${host}:${port}`];

    // 如果指定了域名，需要使用 Named Tunnel（需要登录）
    if (domain) {
      log('info', `Using domain: ${domain}`);
      log('warn', 'Named Tunnel requires login. Run "devtunnel login" first.');
      log('info', 'For now, using Quick Tunnel...');

      // TODO: 实现 Named Tunnel
      // args = ['tunnel', 'run', '--config', configPath];
    }

    const cloudflared = spawn(cloudflaredPath, args);

    cloudflared.stdout.on('data', (data) => {
      const output = data.toString();

      // 提取 URL
      const urlMatch = output.match(/https:\/\/[a-zA-Z0-9\-]+\.trycloudflare\.com/);
      if (urlMatch) {
        console.log(`
${colors.green}${colors.bold}✅ Tunnel Established!${colors.reset}

${colors.cyan}🔗 Tunnel URL:${colors.reset}     ${colors.underline}${urlMatch[0]}${colors.reset}
${colors.cyan}📍 Local Target:${colors.reset}  ${colors.cyan}localhost${colors.reset}:${port}

${colors.green}You can now share this URL with anyone!${colors.reset}

${colors.gray}Press Ctrl+C to stop${colors.reset}
        `);
      }

      process.stdout.write(data);
    });

    cloudflared.stderr.on('data', (data) => {
      const output = data.toString();

      // 提取 URL（有时在 stderr）
      const urlMatch = output.match(/https:\/\/[a-zA-Z0-9\-]+\.trycloudflare\.com/);
      if (urlMatch && !output.includes('error') && !output.includes('warn')) {
        console.log(`
${colors.green}${colors.bold}✅ Tunnel Established!${colors.reset}

${colors.cyan}🔗 Tunnel URL:${colors.reset}     ${colors.underline}${urlMatch[0]}${colors.reset}
${colors.cyan}📍 Local Target:${colors.reset}  ${colors.cyan}localhost${colors.reset}:${port}

${colors.green}You can now share this URL with anyone!${colors.reset}

${colors.gray}Press Ctrl+C to stop${colors.reset}
        `);
      }

      process.stderr.write(data);
    });

    cloudflared.on('close', (code) => {
      log('info', `Cloudflared exited with code ${code}`);
    });

    // 处理 Ctrl+C
    process.on('SIGINT', () => {
      log('info', '\n\nStopping tunnel...');
      cloudflared.kill();
      process.exit(0);
    });

  } catch (err) {
    log('error', 'Failed to start tunnel:', err.message);
    process.exit(1);
  }
}

/**
 * 登录 Cloudflare
 */
async function login() {
  const cloudflaredPath = await checkCloudflared();

  log('info', 'Opening browser for Cloudflare authentication...');

  const cloudflared = spawn(cloudflaredPath, ['tunnel', 'login'], {
    stdio: 'inherit'
  });

  cloudflared.on('close', (code) => {
    if (code === 0) {
      log('success', 'Logged in successfully!');
      log('info', 'You can now use Named Tunnels with your own domain.');
    } else {
      log('error', 'Login failed. Please try again.');
    }
  });
}

/**
 * 显示帮助
 */
function showHelp() {
  printHeader();
  console.log(`
${colors.bold}Usage:${colors.reset}
  devtunnel <command> [options]

${colors.bold}Commands:${colors.reset}
  start              Start a tunnel (default)
  login              Login to Cloudflare
  logout             Logout from Cloudflare
  ls                 List active tunnels
  help               Show this help

${colors.bold}Options:${colors.reset}
  -p, --port <port>       Local service port (default: 8080)
  -h, --host <host>       Local service address (default: localhost)
  -d, --domain <domain>   Use your own domain (requires login)

${colors.bold}Examples:${colors.reset}
  # Quick tunnel (random URL)
  devtunnel start --port 8080

  # With custom domain
  devtunnel login
  devtunnel start --port 8080 --domain myapp.example.com

  # Access local network service
  devtunnel start --port 8080 --host 192.168.1.100

${colors.bold}Documentation:${colors.reset}
  https://github.com/openclaw/devtunnel
  `);
}

/**
 * 主函数
 */
async function main() {
  const args = process.argv.slice(2);
  const command = args[0] || 'start';

  if (command === 'help' || command === '--help' || command === '-h') {
    showHelp();
    return;
  }

  if (command === 'start') {
    const options = {
      port: 8080,
      host: 'localhost',
      domain: null
    };

    for (let i = 1; i < args.length; i++) {
      const arg = args[i];

      if (arg === '--port' || arg === '-p') {
        options.port = parseInt(args[++i], 10);
      } else if (arg === '--host' || arg === '-h') {
        options.host = args[++i];
      } else if (arg === '--domain' || arg === '-d') {
        options.domain = args[++i];
      }
    }

    await startTunnel(options);
  } else if (command === 'login') {
    await login();
  } else if (command === 'logout') {
    const cloudflaredPath = await checkCloudflared();
    spawn(cloudflaredPath, ['tunnel', 'logout'], { stdio: 'inherit' });
  } else if (command === 'ls') {
    const cloudflaredPath = await checkCloudflared();
    spawn(cloudflaredPath, ['tunnel', 'list'], { stdio: 'inherit' });
  } else {
    log('error', `Unknown command: ${command}`);
    showHelp();
    process.exit(1);
  }
}

// 运行
main().catch(err => {
  log('error', err.message);
  process.exit(1);
});