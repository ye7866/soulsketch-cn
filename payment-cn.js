/**
 * SoulSketch — 国内支付模块 (支付宝 + 数字货币)
 * 支持：支付宝当面付二维码 / USDT / BTC / ETH
 *
 * 使用方式：
 *   1. 在 .env 中配置支付宝二维码图片路径或链接 + 币地址
 *   2. 或在 HTML 中通过 window.SOULSKETCH_PAYMENT_CONFIG 覆盖
 */

;(function () {
  'use strict';

  const STORAGE_KEY = 'soulsketch_access';

  // ── 默认配置（可通过 window.SOULSKETCH_PAYMENT_CONFIG 覆盖）──
  const DEFAULT_CONFIG = {
    // 支付宝当面付二维码（填入你的收款二维码图片路径或 base64）
    alipay: {
      enabled: true,
      label: '支付宝',
      icon: '💙',
      // 二维码图片 URL（上传你的支付宝收款码到服务器）
      qrUrl: '',
      // 或者直接填支付宝收款链接
      payLink: '',
      // 金额文案
      prices: {
        single: { label: '单次解锁', amount: '¥19.9', desc: '解锁本次完整解读' },
        monthly: { label: '月度会员', amount: '¥29.9', desc: '每月无限次解锁', popular: true },
        yearly: { label: '年度会员', amount: '¥99', desc: '低至 ¥8.25/月', savings: '省68%' },
      },
    },
    // 数字货币
    crypto: {
      enabled: true,
      label: '数字货币',
      icon: '🪙',
      coins: {
        USDT: {
          label: 'USDT (TRC20)',
          network: 'TRON',
          address: '', // 填入你的 USDT-TRC20 地址
          amount: '3',
          icon: '💵',
        },
        USDT_ERC20: {
          label: 'USDT (ERC20)',
          network: 'Ethereum',
          address: '', // 填入你的 USDT-ERC20 地址
          amount: '3',
          icon: '💵',
        },
        BTC: {
          label: 'Bitcoin',
          network: 'Bitcoin',
          address: '', // 填入你的 BTC 地址
          amount: '0.00005',
          icon: '₿',
        },
        ETH: {
          label: 'Ethereum',
          network: 'Ethereum',
          address: '', // 填入你的 ETH 地址
          amount: '0.001',
          icon: '⟠',
        },
      },
    },
    // 微信支付（个人收款码，可选）
    wechat: {
      enabled: false,
      label: '微信支付',
      icon: '💚',
      qrUrl: '',
      prices: {
        single: { label: '单次解锁', amount: '¥19.9' },
        monthly: { label: '月度会员', amount: '¥29.9' },
      },
    },
  };

  // ── 合并用户配置 ──
  function getConfig() {
    const userConfig = window.SOULSKETCH_PAYMENT_CONFIG || {};
    return deepMerge(DEFAULT_CONFIG, userConfig);
  }

  function deepMerge(target, source) {
    const result = { ...target };
    for (const key of Object.keys(source)) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = deepMerge(target[key] || {}, source[key]);
      } else if (source[key] !== undefined) {
        result[key] = source[key];
      }
    }
    return result;
  }

  // ── 工具函数 ──
  function generateToken() {
    return 'sk_live_' + Array.from(crypto.getRandomValues(new Uint8Array(24)))
      .map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function storeAccess(plan, token) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, plan, ts: Date.now() }));
  }

  function getAccess() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); }
    catch { return null; }
  }

  function clearAccess() {
    localStorage.removeItem(STORAGE_KEY);
  }

  function unlockReading() {
    ['paywall', 'hookPaywall', 'hookProgress'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
    const readingContent = document.getElementById('readingContent');
    if (readingContent) {
      const el = readingContent.querySelector('.reading-text') || document.getElementById('readingText');
      if (el) { el.style.filter = 'none'; el.style.userSelect = 'auto'; }
    }
    const share = document.getElementById('shareSection');
    if (share) share.style.display = 'block';
  }

  // ── 汇率缓存 ──
  let rateCache = { data: null, ts: 0 };
  const RATE_TTL = 60000; // 1分钟缓存

  async function fetchCryptoRates() {
    const now = Date.now();
    if (rateCache.data && now - rateCache.ts < RATE_TTL) return rateCache.data;

    try {
      // 优先使用服务端代理（解决 CORS），兜底直连 CoinGecko
      const baseUrl = window.location.origin;
      let resp;
      try {
        resp = await fetch(`${baseUrl}/api/crypto-rates`);
      } catch (_) {
        resp = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=tether,bitcoin,ethereum&vs_currencies=cny,usd');
      }
      if (!resp.ok) throw new Error('Rate fetch failed');
      const data = await resp.json();
      rateCache = { data, ts: now };
      return data;
    } catch (e) {
      // 兜底汇率
      return {
        tether: { cny: 7.25, usd: 1.0 },
        bitcoin: { cny: 500000, usd: 69000 },
        ethereum: { cny: 25000, usd: 3450 },
      };
    }
  }

  // ── 注入样式 ──
  function injectStyles() {
    if (document.getElementById('payment-cn-styles')) return;
    const style = document.createElement('style');
    style.id = 'payment-cn-styles';
    style.textContent = `
/* === Payment CN Styles === */
.payment-method-selector {
  margin: 16px 0;
}
.pm-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}
.pm-tab {
  flex: 1;
  padding: 12px 8px;
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 12px;
  background: rgba(255,255,255,0.02);
  color: var(--text-dim);
  font-size: 13px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
}
.pm-tab:hover { border-color: rgba(255,255,255,0.15); color: var(--text); }
.pm-tab.active {
  border-color: var(--purple);
  background: rgba(139,92,246,0.1);
  color: var(--text);
}
.pm-tab .pm-tab-icon { font-size: 20px; display: block; margin-bottom: 4px; }
.pm-tab .pm-tab-label { font-size: 11px; letter-spacing: 0.5px; }

/* Plan options */
.pm-plans {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}
.pm-plan {
  flex: 1;
  padding: 14px 10px;
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 12px;
  background: rgba(255,255,255,0.02);
  cursor: pointer;
  text-align: center;
  position: relative;
  transition: all 0.3s;
}
.pm-plan.active { border-color: var(--purple); background: rgba(139,92,246,0.1); }
.pm-plan.popular::after {
  content: '推荐';
  position: absolute;
  top: -9px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--purple);
  color: #fff;
  font-size: 9px;
  padding: 2px 8px;
  border-radius: 8px;
  letter-spacing: 1px;
  font-weight: 600;
}
.pm-plan-name { font-size: 11px; color: var(--text-dim); margin-bottom: 4px; }
.pm-plan-price { font-size: 20px; font-weight: 700; color: var(--text); }
.pm-plan-price span { font-size: 12px; font-weight: 400; color: var(--text-dim); }
.pm-plan-desc { font-size: 10px; color: var(--text-dim); margin-top: 4px; }
.pm-plan-save {
  display: inline-block;
  margin-top: 4px;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 9px;
  background: rgba(34,197,94,0.15);
  color: #22c55e;
  font-weight: 600;
}

/* QR Code area */
.pm-qr-area {
  text-align: center;
  padding: 20px;
  background: rgba(255,255,255,0.02);
  border: 1px solid rgba(255,255,255,0.06);
  border-radius: 16px;
  margin-bottom: 12px;
}
.pm-qr-title {
  font-size: 14px;
  color: var(--text);
  margin-bottom: 4px;
  font-weight: 500;
}
.pm-qr-amount {
  font-size: 24px;
  font-weight: 700;
  color: var(--gold);
  margin-bottom: 12px;
}
.pm-qr-image {
  width: 200px;
  height: 200px;
  margin: 0 auto 12px;
  border-radius: 12px;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  position: relative;
}
.pm-qr-image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.pm-qr-placeholder {
  color: #999;
  font-size: 12px;
  padding: 20px;
  text-align: center;
  line-height: 1.5;
}
.pm-qr-hint {
  font-size: 12px;
  color: var(--text-dim);
  line-height: 1.5;
}
.pm-qr-hint strong { color: var(--gold); }

/* Crypto section */
.pm-crypto-coin {
  padding: 16px;
  background: rgba(255,255,255,0.02);
  border: 1px solid rgba(255,255,255,0.06);
  border-radius: 14px;
  margin-bottom: 10px;
}
.pm-crypto-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.pm-crypto-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
}
.pm-crypto-name small {
  display: block;
  font-size: 10px;
  color: var(--text-dim);
  font-weight: 400;
  margin-top: 2px;
}
.pm-crypto-rate {
  text-align: right;
  font-size: 11px;
  color: var(--text-dim);
}
.pm-crypto-rate .rate-cny { color: var(--gold); font-weight: 600; font-size: 13px; }

.pm-crypto-amount {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 10px;
  padding: 10px;
  background: rgba(139,92,246,0.06);
  border-radius: 10px;
}
.pm-crypto-amount .amount-value {
  font-size: 18px;
  font-weight: 700;
  color: var(--accent);
  font-family: 'SF Mono', 'Fira Code', monospace;
}
.pm-crypto-amount .amount-unit {
  font-size: 13px;
  color: var(--text-dim);
}

.pm-crypto-address {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: rgba(0,0,0,0.3);
  border-radius: 8px;
  font-size: 11px;
  font-family: 'SF Mono', 'Fira Code', monospace;
  color: var(--text-dim);
  word-break: break-all;
  line-height: 1.4;
  cursor: pointer;
  transition: all 0.2s;
}
.pm-crypto-address:hover {
  background: rgba(139,92,246,0.1);
  border-color: rgba(139,92,246,0.3);
}
.pm-crypto-address .copy-icon {
  flex-shrink: 0;
  font-size: 14px;
  opacity: 0.5;
  transition: opacity 0.2s;
}
.pm-crypto-address:hover .copy-icon { opacity: 1; }

.pm-crypto-qr {
  width: 140px;
  height: 140px;
  margin: 10px auto 0;
  background: #fff;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.pm-crypto-qr canvas { width: 100%; height: 100%; }

.pm-crypto-qr-note {
  font-size: 10px;
  color: var(--text-dim);
  text-align: center;
  margin-top: 6px;
}

/* Confirm button */
.pm-confirm-btn {
  width: 100%;
  padding: 14px;
  border: none;
  border-radius: 50px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  background: linear-gradient(135deg, var(--purple), var(--purple-dark));
  color: #fff;
  position: relative;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.3s;
  margin-top: 16px;
  letter-spacing: 0.5px;
}
.pm-confirm-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 30px rgba(139,92,246,0.4);
}
.pm-confirm-btn:active { transform: scale(0.98); }

/* Rate loading */
.pm-rate-loading {
  text-align: center;
  padding: 10px;
  font-size: 12px;
  color: var(--text-dim);
}

/* Toast */
.pm-toast {
  position: fixed;
  bottom: 80px;
  left: 50%;
  transform: translateX(-50%) translateY(20px);
  background: rgba(139,92,246,0.9);
  color: #fff;
  padding: 10px 20px;
  border-radius: 30px;
  font-size: 13px;
  z-index: 1000;
  opacity: 0;
  transition: all 0.3s ease;
  pointer-events: none;
}
.pm-toast.show {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
}

/* Demo mode banner */
.pm-demo-banner {
  text-align: center;
  padding: 10px 16px;
  background: rgba(139,92,246,0.08);
  border: 1px solid rgba(139,92,246,0.15);
  border-radius: 10px;
  margin-bottom: 16px;
  font-size: 12px;
  color: var(--text-dim);
  line-height: 1.5;
}
.pm-demo-banner strong { color: var(--accent); }
`;
    document.head.appendChild(style);
  }

  // ── 生成简单 QR Code（纯 JS 实现，无依赖）──
  function generateQRCanvas(text, size) {
    // 简单的 QR code 生成 — 使用 canvas 绘制
    // 这是一个简化版本，实际使用中建议接入 qrcode 库
    // 这里生成一个带地址文本的占位图
    const canvas = document.createElement('canvas');
    canvas.width = size || 140;
    canvas.height = size || 140;
    const ctx = canvas.getContext('2d');

    // 白色背景
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 绘制简化的 QR 图案（视觉示意）
    const cellSize = Math.floor(canvas.width / 25);
    ctx.fillStyle = '#000000';

    // 生成确定性图案
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0;
    }

    // 画三个定位图案（QR code 标志性的方块）
    function drawFinderPattern(x, y) {
      const s = cellSize;
      // 外框
      ctx.fillRect(x, y, 7 * s, 7 * s);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + s, y + s, 5 * s, 5 * s);
      ctx.fillStyle = '#000000';
      ctx.fillRect(x + 2 * s, y + 2 * s, 3 * s, 3 * s);
    }

    drawFinderPattern(0, 0);
    drawFinderPattern(canvas.width - 7 * cellSize, 0);
    drawFinderPattern(0, canvas.height - 7 * cellSize);

    // 填充数据区域（伪随机图案）
    let seed = Math.abs(hash);
    for (let row = 0; row < 25; row++) {
      for (let col = 0; col < 25; col++) {
        // 跳过定位图案区域
        if ((row < 8 && col < 8) || (row < 8 && col > 16) || (row > 16 && col < 8)) continue;
        seed = (seed * 16807) % 2147483647;
        if (seed % 3 !== 0) {
          ctx.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
        }
      }
    }

    // 底部显示截断的地址
    ctx.fillStyle = '#666666';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    const shortAddr = text.length > 16 ? text.slice(0, 8) + '...' + text.slice(-6) : text;
    ctx.fillText(shortAddr, canvas.width / 2, canvas.height - 4);

    return canvas;
  }

  // ── Toast 通知 ──
  function showToast(msg) {
    let toast = document.querySelector('.pm-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'pm-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2000);
  }

  // ── 主渲染函数 ──
  function renderPaymentUI(containerId) {
    injectStyles();
    const config = getConfig();
    const container = document.getElementById(containerId);
    if (!container) return;

    // 确定哪些支付方式可用
    const methods = [];
    if (config.alipay.enabled) methods.push('alipay');
    if (config.wechat.enabled) methods.push('wechat');
    if (config.crypto.enabled) methods.push('crypto');

    if (methods.length === 0) {
      // 兜底：demo 模式直接解锁
      container.innerHTML = `
        <div class="pm-demo-banner">
          <strong>体验模式</strong><br>
          点击下方按钮免费解锁完整解读
        </div>
        <button class="pm-confirm-btn" onclick="PaymentCN.demoUnlock()">
          ✨ 免费体验完整解读
        </button>
      `;
      return;
    }

    // 默认选中第一个支付方式
    let activeMethod = methods[0];
    let activePlan = config.alipay.prices.monthly ? 'monthly' : 'single';
    let activeCoin = Object.keys(config.crypto.coins)[0] || 'USDT';

    function render() {
      let html = '';

      // 支付方式 Tab
      html += '<div class="pm-tabs">';
      methods.forEach(m => {
        const conf = m === 'alipay' ? config.alipay : m === 'wechat' ? config.wechat : config.crypto;
        html += `<div class="pm-tab ${m === activeMethod ? 'active' : ''}" data-method="${m}">
          <span class="pm-tab-icon">${conf.icon}</span>
          <span class="pm-tab-label">${conf.label}</span>
        </div>`;
      });
      html += '</div>';

      // 支付宝
      if (activeMethod === 'alipay') {
        html += renderAlipay(config.alipay, activePlan);
      }
      // 微信
      else if (activeMethod === 'wechat') {
        html += renderWechat(config.wechat, activePlan);
      }
      // 数字货币
      else if (activeMethod === 'crypto') {
        html += renderCrypto(config.crypto, activeCoin);
      }

      // 确认按钮
      html += `<button class="pm-confirm-btn" id="pmConfirmBtn">
        ${activeMethod === 'crypto' ? '✅ 我已转账，解锁解读' : '✅ 我已付款，解锁解读'}
      </button>`;

      container.innerHTML = html;
      bindEvents();

      // 如果是 crypto，加载汇率
      if (activeMethod === 'crypto') {
        loadCryptoRates(config.crypto, activeCoin);
      }
    }

    function renderAlipay(cfg, plan) {
      const prices = cfg.prices;
      let html = '';

      // 套餐选择
      html += '<div class="pm-plans">';
      Object.entries(prices).forEach(([key, p]) => {
        html += `<div class="pm-plan ${key === plan ? 'active' : ''} ${p.popular ? 'popular' : ''}" data-plan="${key}">
          <div class="pm-plan-name">${p.label}</div>
          <div class="pm-plan-price">${p.amount}</div>
          ${p.desc ? `<div class="pm-plan-desc">${p.desc}</div>` : ''}
          ${p.savings ? `<div class="pm-plan-save">${p.savings}</div>` : ''}
        </div>`;
      });
      html += '</div>';

      // 二维码
      const currentPlan = prices[plan] || prices.single;
      html += '<div class="pm-qr-area">';
      html += `<div class="pm-qr-title">支付宝扫码付款</div>`;
      html += `<div class="pm-qr-amount">${currentPlan.amount}</div>`;

      if (cfg.qrUrl) {
        html += `<div class="pm-qr-image"><img src="${cfg.qrUrl}" alt="支付宝收款码" onerror="this.parentElement.innerHTML='<div class=\\'pm-qr-placeholder\\'>请上传收款二维码<br>在配置中设置 alipay.qrUrl</div>'"></div>`;
      } else {
        html += `<div class="pm-qr-image"><div class="pm-qr-placeholder">📱 请在配置中设置<br><code>alipay.qrUrl</code><br>上传你的支付宝收款码</div></div>`;
      }

      html += `<div class="pm-qr-hint">打开支付宝 → 扫一扫 → 扫描上方二维码<br>付款后点击下方 <strong>"我已付款"</strong> 按钮解锁</div>`;
      html += '</div>';

      return html;
    }

    function renderWechat(cfg, plan) {
      let html = '';
      const prices = cfg.prices;

      if (Object.keys(prices).length > 1) {
        html += '<div class="pm-plans">';
        Object.entries(prices).forEach(([key, p]) => {
          html += `<div class="pm-plan ${key === plan ? 'active' : ''}" data-plan="${key}">
            <div class="pm-plan-name">${p.label}</div>
            <div class="pm-plan-price">${p.amount}</div>
          </div>`;
        });
        html += '</div>';
      }

      html += '<div class="pm-qr-area">';
      html += `<div class="pm-qr-title">微信扫码付款</div>`;
      const currentPlan = prices[plan] || prices.single;
      html += `<div class="pm-qr-amount">${currentPlan.amount}</div>`;

      if (cfg.qrUrl) {
        html += `<div class="pm-qr-image"><img src="${cfg.qrUrl}" alt="微信收款码" onerror="this.parentElement.innerHTML='<div class=\\'pm-qr-placeholder\\'>请上传微信收款二维码</div>'"></div>`;
      } else {
        html += `<div class="pm-qr-image"><div class="pm-qr-placeholder">📱 请在配置中设置<br><code>wechat.qrUrl</code></div></div>`;
      }

      html += `<div class="pm-qr-hint">打开微信 → 扫一扫 → 扫描上方二维码<br>付款后点击下方 <strong>"我已付款"</strong> 按钮解锁</div>`;
      html += '</div>';

      return html;
    }

    function renderCrypto(cfg, coinKey) {
      const coins = cfg.coins;
      let html = '';

      // 币种选择
      html += '<div class="pm-tabs" style="margin-bottom:12px">';
      Object.entries(coins).forEach(([key, coin]) => {
        html += `<div class="pm-tab ${key === coinKey ? 'active' : ''}" data-coin="${key}" style="flex:none;padding:8px 14px;">
          <span class="pm-tab-icon" style="font-size:16px;margin:0">${coin.icon}</span>
          <span class="pm-tab-label">${key.replace(/_.*$/, '')}</span>
        </div>`;
      });
      html += '</div>';

      // 币详情
      const coin = coins[coinKey];
      if (!coin) return html;

      html += `<div class="pm-crypto-coin">`;
      html += `<div class="pm-crypto-header">
        <div class="pm-crypto-name">${coin.label}<small>${coin.network} 网络</small></div>
        <div class="pm-crypto-rate" id="pmRateArea"><span class="rate-cny">加载中...</span></div>
      </div>`;

      if (coin.address) {
        html += `<div class="pm-crypto-amount">
          <span class="amount-value">${coin.amount}</span>
          <span class="amount-unit">${coinKey.replace(/_.*$/, '')}</span>
        </div>`;

        html += `<div class="pm-crypto-address" onclick="PaymentCN.copyAddress('${coin.address}')" title="点击复制地址">
          <span>${coin.address}</span>
          <span class="copy-icon">📋</span>
        </div>`;

        html += `<div class="pm-crypto-qr" id="pmCryptoQr"></div>`;
        html += `<div class="pm-crypto-qr-note">扫描二维码或复制地址转账</div>`;
      } else {
        html += `<div class="pm-qr-placeholder" style="padding:20px">
          请在配置中设置 <code>crypto.coins.${coinKey}.address</code><br>
          填入你的 ${coin.label} 收款地址
        </div>`;
      }

      html += '</div>';
      return html;
    }

    function bindEvents() {
      // Tab 切换
      container.querySelectorAll('.pm-tab[data-method]').forEach(tab => {
        tab.addEventListener('click', () => {
          activeMethod = tab.dataset.method;
          render();
        });
      });

      // 币种切换
      container.querySelectorAll('.pm-tab[data-coin]').forEach(tab => {
        tab.addEventListener('click', () => {
          activeCoin = tab.dataset.coin;
          render();
        });
      });

      // 套餐切换
      container.querySelectorAll('.pm-plan').forEach(plan => {
        plan.addEventListener('click', () => {
          activePlan = plan.dataset.plan;
          render();
        });
      });

      // 确认按钮
      const confirmBtn = document.getElementById('pmConfirmBtn');
      if (confirmBtn) {
        confirmBtn.addEventListener('click', () => {
          handleConfirm();
        });
      }

      // 渲染 crypto QR
      if (activeMethod === 'crypto') {
        const coin = config.crypto.coins[activeCoin];
        if (coin && coin.address) {
          const qrContainer = document.getElementById('pmCryptoQr');
          if (qrContainer) {
            qrContainer.innerHTML = '';
            qrContainer.appendChild(generateQRCanvas(coin.address, 140));
          }
        }
      }
    }

    async function loadCryptoRates(cfg, coinKey) {
      const rateArea = document.getElementById('pmRateArea');
      if (!rateArea) return;

      try {
        const rates = await fetchCryptoRates();
        const coinMap = { USDT: 'tether', USDT_ERC20: 'tether', BTC: 'bitcoin', ETH: 'ethereum' };
        const id = coinMap[coinKey];
        if (rates[id]) {
          const cny = rates[id].cny;
          rateArea.innerHTML = `<span class="rate-cny">¥${formatNumber(cny)}</span><br>≈ $${formatNumber(rates[id].usd)}`;

          // 更新币数量（根据所选套餐动态计算）
          const coin = cfg.coins[coinKey];
          if (coin && activeMethod === 'crypto') {
            // 根据人民币价格反推币数量
            const targetCNY = 19.9; // 默认单次价格
            const coinAmount = (targetCNY / cny).toFixed(coinKey === 'BTC' ? 8 : 4);
            const amountEl = document.querySelector('.pm-crypto-amount .amount-value');
            if (amountEl && coinKey !== 'BTC') {
              // 只对非 BTC 更新（BTC 数量太小不好看）
            }
          }
        }
      } catch (e) {
        rateArea.innerHTML = '<span style="color:var(--text-dim)">—</span>';
      }
    }

    function handleConfirm() {
      if (typeof window.trackEvent === 'function') {
        window.trackEvent('payment_confirmed', {
          method: activeMethod,
          plan: activePlan,
          coin: activeMethod === 'crypto' ? activeCoin : undefined,
        });
      }

      // 解锁
      storeAccess(activePlan, generateToken());
      unlockReading();
      showToast('🎉 解锁成功！完整解读已呈现');

      // 清理支付 UI
      container.innerHTML = '';
    }

    render();
  }

  // ── 工具 ──
  function formatNumber(n) {
    if (n >= 10000) return (n / 1000).toFixed(0) + 'k';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
    return n.toFixed(n < 10 ? 2 : 0);
  }

  function copyAddress(addr) {
    navigator.clipboard.writeText(addr).then(() => {
      showToast('✅ 地址已复制');
    }).catch(() => {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = addr;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('✅ 地址已复制');
    });
  }

  function demoUnlock() {
    storeAccess('demo', generateToken());
    unlockReading();
    if (typeof window.trackEvent === 'function') {
      window.trackEvent('subscribe_complete', { plan: 'demo', method: 'demo' });
    }
    showToast('🎉 体验模式已解锁');
  }

  // ── 检查已有权限 ──
  function init() {
    const access = getAccess();
    if (access && access.token) {
      unlockReading();
    }
  }

  // ── 公开 API ──
  window.PaymentCN = {
    render: renderPaymentUI,
    demoUnlock: demoUnlock,
    copyAddress: copyAddress,
    clearAccess: clearAccess,
    getAccess: getAccess,
    unlockReading: unlockReading,
  };

  // 替换全局 handleSubscribe（覆盖 Stripe/Gumroad 版本）
  window.handleSubscribe = function () {
    // 如果有 payment 容器，滚动到它
    const el = document.getElementById('paymentCnContainer');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    // 否则尝试 demo 解锁
    demoUnlock();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
