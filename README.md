# SoulSketch — 灵魂伴侣配对 Web App（国内版）

AI 驱动的灵魂伴侣匹配应用，面向国内市场。

## 功能

- ⭐ 西方星座 + 中国生肖 双维度配对
- 🧠 AI 解读（OpenAI + 本地模板引擎）
- 💳 支付宝二维码 + 数字货币（USDT/BTC/ETH）
- 📊 UTM 追踪 & 事件分析
- 🔗 深度链接（微信 / 微博 / 小红书）
- 🧪 A/B 测试（CTA / 定价 / 社交证明）
- 📱 移动端优先响应式设计

## 快速开始

```bash
# 纯前端（无需后端）
open index.html

# 完整后端模式
cp .env.example .env
# 在 .env 中填写 API Key
npm install
node server.js
# 访问 http://localhost:3000
```

## 页面

| 页面 | URL | 说明 |
|---|---|---|
| 主应用 | `/index.html` | 灵魂伴侣匹配流程 |
| 后台管理 | `/admin.html` | 支付配置（上传收款码、填地址） |
| 数据分析 | `/analytics-dashboard.html` | 事件追踪面板 |
| A/B 结果 | `/ab-results.html` | A/B 测试结果 |

## 支付配置

访问 `/admin.html` 后台页面：

1. 上传支付宝收款码图片
2. 填入数字货币钱包地址（USDT/BTC/ETH）
3. 设置套餐价格
4. 点击保存

## 调试

```
http://localhost:3000/?debug=1

强制 A/B 变体：
http://localhost:3000/?ab_force=cta_text:B,pricing:C
```

## 环境变量

```env
OPENAI_API_KEY=sk-your-key-here      # 可选，AI 解读用
GUMROAD_WEBHOOK_SECRET=              # 可选，海外支付
BASE_URL=http://localhost:3000
PORT=3000
```

## 技术栈

- 纯 HTML/CSS/JS（零前端依赖）
- Node.js + Express（唯一后端依赖）
- SVG 肖像引擎
- 本地 AI 模板引擎

## 许可证

Proprietary — All rights reserved.
