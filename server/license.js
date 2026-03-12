/**
 * DevTunnel 许可证管理系统
 * 简单、省事的收费方案
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// 许可证验证模式
const LICENSE_MODES = {
  FREE: 'free',
  TRIAL: 'trial',
  PRO: 'pro'
};

// 许可证限制配置
const LICENSE_LIMITS = {
  [LICENSE_MODES.FREE]: {
    maxTunnels: 1,
    max dailyRequests: 100,
    feature: ['basic', 'auth']
  },
  [LICENSE_MODES.TRIAL]: {
    maxTunnels: 5,
    maxDailyRequests: 1000,
    durationDays: 30,
    feature: ['basic', 'auth', 'proxy']
  },
  [LICENSE_MODES.PRO]: {
    maxTunnels: Infinity,
    maxDailyRequests: Infinity,
    feature: ['basic', 'auth', 'proxy', 'config', 'subdomain']
  }
};

// 许可证存储路径
const LICENSE_FILE = path.join(__dirname, '../license.data');
const USAGE_FILE = path.join(__dirname, '../usage.data');

// 许可证管理类
class LicenseManager {
  constructor() {
    this.license = this.loadLicense();
    this.usage = this.loadUsage();
  }

  /**
   * 生成许可证密钥
   * @param {string} mode - 许可证模式
   * @param {object} options - 额外选项
   */
  static generateLicenseKey(mode, options = {}) {
    const data = {
      mode,
      expDate: options.expDate,
      username: options.username || 'user',
      timestamp: Date.now()
    };

    const jsonStr = JSON.stringify(data);
    const signature = crypto
      .createHmac('sha256', 'devtunnel-secret-key-2024')
      .update(jsonStr)
      .digest('hex');

    return Buffer.from(jsonStr).toString('base64') + '.' + signature;
  }

  /**
   * 验证许可证密钥
   */
  static verifyLicenseKey(licenseKey) {
    try {
      const [encoded, signature] = licenseKey.split('.');

      // 验证签名
      const jsonStr = Buffer.from(encoded, 'base64').toString();
      const expectedSignature = crypto
        .createHmac('sha256', 'devtunnel-secret-key-2024')
        .update(jsonStr)
        .digest('hex');

      if (signature !== expectedSignature) {
        return { valid: false, error: 'Invalid signature' };
      }

      const data = JSON.parse(jsonStr);

      // 检查过期时间
      if (data.expDate && new Date(data.expDate) < new Date()) {
        return { valid: false, error: 'License expired' };
      }

      return { valid: true, data };
    } catch (err) {
      return { valid: false, error: 'Malformed license key' };
    }
  }

  /**
   * 加载许可证
   */
  loadLicense() {
    try {
      if (fs.existsSync(LICENSE_FILE)) {
        const data = fs.readFileSync(LICENSE_FILE, 'utf8');
        return this.verifyLicense(data);
      }
    } catch (err) {
      console.error('Failed to load license:', err.message);
    }
    return null;
  }

  /**
   * 验证许可证
   */
  verifyLicense(licenseKey) {
    const result = LicenseManager.verifyLicenseKey(licenseKey);
    if (!result.valid) {
      return null;
    }
    return result.data;
  }

  /**
   * 保存许可证
   */
  saveLicense(licenseKey) {
    const result = this.verifyLicense(licenseKey);
    if (!result) {
      throw new Error('Invalid license key');
    }

    fs.writeFileSync(LICENSE_FILE, licenseKey, 'utf8');
    this.license = result;
    return true;
  }

  /**
   * 加载使用统计
   */
  loadUsage() {
    try {
      if (fs.existsSync(USAGE_FILE)) {
        const data = fs.readFileSync(USAGE_FILE, 'utf8');
        return JSON.parse(data);
      }
    } catch (err) {
      console.error('Failed to load usage:', err.message);
    }
    return {
      today: new Date().toISOString().split('T')[0],
      requestCount: 0,
      activeTunnels: 0,
      lastUpdated: Date.now()
    };
  }

  /**
   * 保存使用统计
   */
  saveUsage() {
    this.usage.lastUpdated = Date.now();
    fs.writeFileSync(USAGE_FILE, JSON.stringify(this.usage, null, 2));
  }

  /**
   * 重置每日统计
   */
  resetDailyUsage() {
    const today = new Date().toISOString().split('T')[0];
    if (this.usage.today !== today) {
      this.usage.today = today;
      this.usage.requestCount = 0;
      this.usage.activeTunnels = 0;
      this.saveUsage();
    }
  }

  /**
   * 获取当前许可证模式
   */
  getLicenseMode() {
    if (!this.license) {
      return LICENSE_MODES.FREE;
    }
    return this.license.mode;
  }

  /**
   * 获取许可证限制
   */
  getLimits() {
    const mode = this.getLicenseMode();
    return LICENSE_LIMITS[mode] || LICENSE_LIMITS[LICENSE_MODES.FREE];
  }

  /**
   * 检查是否允许创建隧道
   */
  canCreateTunnel(activeTunnels) {
    this.resetDailyUsage();
    const limits = this.getLimits();

    if (limits.maxTunnels === Infinity) {
      return { allowed: true };
    }

    if (activeTunnels >= limits.maxTunnels) {
      return {
        allowed: false,
        reason: `License limit reached: maximum ${limits.maxTunnels} tunnel(s)`,
        current: activeTunnels,
        limit: limits.maxTunnels,
        mode: this.getLicenseMode()
      };
    }

    return { allowed: true };
  }

  /**
   * 检查是否允许处理请求
   */
  canProcessRequest() {
    this.resetDailyUsage();
    const limits = this.getLimits();

    if (limits.maxDailyRequests === Infinity) {
      return { allowed: true };
    }

    if (this.usage.requestCount >= limits.maxDailyRequests) {
      return {
        allowed: false,
        reason: `Daily quota exceeded: ${limits.maxDailyRequests} requests per day`,
        used: this.usage.requestCount,
        limit: limits.maxDailyRequests,
        mode: this.getLicenseMode()
      };
    }

    this.usage.requestCount++;
    this.saveUsage();
    return { allowed: true };
  }

  /**
   * 检查功能是否可用
   */
  hasFeature(feature) {
    const limits = this.getLimits();
    return limits.feature.includes(feature);
  }

  /**
   * 获取许可证信息
   */
  getLicenseInfo() {
    return {
      mode: this.getLicenseMode(),
      limits: this.getLimits(),
      usage: {
        today: this.usage.today,
        requests: this.usage.requestCount,
        activeTunnels: this.usage.activeTunnels
      },
      features: this.hasFeature('config') ? ['full'] : ['basic']
    };
  }

  /**
   * 生成试用许可证（30天）
   */
  static generateTrialLicense() {
    const expDate = new Date();
    expDate.setDate(expDate.getDate() + 30);
    return this.generateLicenseKey(LICENSE_MODES.TRIAL, { expDate });
  }

  /**
   * 生成专业版许可证（1年）
   */
  static generateProLicense(username) {
    const expDate = new Date();
    expDate.setFullYear(expDate.getFullYear() + 1);
    return this.generateLicenseKey(LICENSE_MODES.PRO, { expDate, username });
  }
}

// 导出
module.exports = {
  LicenseManager,
  LICENSE_MODES
};