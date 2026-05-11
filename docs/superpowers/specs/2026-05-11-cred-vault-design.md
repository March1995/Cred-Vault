# Cred-Vault — 卡片证照管理平台设计文档

## 概述

Cred-Vault 是一个基于 uni-app (Vue 3 + TypeScript) 的卡片证照管理平台。用户可管理银行卡、会员卡、身份证照等各类卡片和证照信息。纯前端实现，数据加密存储在本地，支持未来移植到微信小程序和原生 APP。

存储敏感信息时提供警告提醒，但不做硬性限制。

## 技术栈

- **框架**: uni-app + Vue 3 + TypeScript
- **状态管理**: Pinia
- **存储**: Dexie.js (IndexedDB 封装)，通过适配层支持多端
- **加密**: AES-256-GCM + PBKDF2 密钥派生
- **OCR**: Tesseract.js (本地) + 第三方 API (云端)，双引擎可切换
- **UI**: uni-app 内置组件 + 自定义组件

## 整体架构

```
┌─────────────────────────────────────────┐
│              uni-app (Vue 3 + TS)        │
├─────────────────────────────────────────┤
│  页面层                                  │
│  ├─ 解锁页（主密码 / WebAuthn）          │
│  ├─ 首页仪表盘（统计概览 + 到期提醒）     │
│  ├─ 卡片列表页（搜索、筛选、标签）        │
│  ├─ 卡片详情/编辑页（含 OCR）            │
│  └─ 设置页（导入导出、安全设置）          │
├─────────────────────────────────────────┤
│  业务逻辑层                              │
│  ├─ 加密服务（AES-GCM 加解密）           │
│  ├─ OCR 服务（Tesseract.js / API 适配）  │
│  ├─ 敏感字段检测与提醒                   │
│  └─ 到期提醒调度                         │
├─────────────────────────────────────────┤
│  数据存储层（平台适配）                   │
│  ├─ Web: IndexedDB (Dexie.js)           │
│  ├─ 小程序: wx.storage / 小程序数据库    │
│  └─ APP: 原生存储                        │
└─────────────────────────────────────────┘
```

核心原则：
- 三层分离：页面层、业务逻辑层、数据存储层相互独立
- 平台适配：业务逻辑和页面通过 uni-app 跨端复用，存储层按平台适配
- 加密下沉：加密/解密发生在数据存储层，业务层只处理明文数据

## 数据模型

### Card（卡片/证照）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | UUID |
| type | enum | 卡片类型（见下方枚举） |
| name | string | 卡片名称 |
| issuer | string | 发卡机构 |
| number | string | 卡号/编号 |
| expiryDate | string? | 到期日期 |
| tags | string[] | 分类标签 |
| sensitiveFields | string[] | 标记哪些字段含敏感信息 |
| customFields | CustomField[] | 灵活扩展字段 |
| images | Image[] | 卡片照片 |
| createdAt | timestamp | 创建时间 |
| updatedAt | timestamp | 更新时间 |
| isDeleted | boolean | 软删除标记 |

### CardType 枚举

`BANK_CARD | MEMBER_CARD | ID_CARD | PASSPORT | DRIVER_LICENSE | HEALTH_INS | SOCIAL_SECURITY | ACCESS | TRANSIT | OTHER`

### CustomField

| 字段 | 类型 | 说明 |
|------|------|------|
| key | string | 字段名 |
| value | string | 字段值 |
| isSensitive | boolean | 是否为敏感字段 |

### Image

| 字段 | 类型 | 说明 |
|------|------|------|
| id | string | 图片 ID |
| data | Blob/base64 | 原图数据 |
| thumbnail | Blob/base64 | 缩略图 |
| createdAt | timestamp | 创建时间 |

## 安全与加密

### 加密流程

```
用户设置主密码
       ↓
PBKDF2 派生加密密钥（salt 随机生成）
       ↓
AES-256-GCM 加密所有数据
       ↓
密文 + salt + IV 存入 IndexedDB
```

### 解锁方式

| 方式 | 流程 | 存储位置 |
|------|------|----------|
| 主密码 | 输入密码 → PBKDF2 派生密钥 → 解密验证 | salt 存 IndexedDB |
| WebAuthn | 注册时生成公私钥对 → 私钥存设备 → 解锁时签名验证 | 设备安全芯片 |

主密码不以明文存储，仅存 PBKDF2 验证哈希。WebAuthn 在小程序端不可用时降级为仅主密码。

### 敏感信息提醒机制

1. **预设敏感字段模板**：每种 cardType 预置哪些字段属于敏感（如银行卡的 CVV、查询密码）
2. **用户输入时实时检测**：当用户在敏感字段中输入内容时，弹出警告提示
3. **列表展示时脱敏**：敏感字段默认显示为 `***`，点击可展开
4. **导出时可选排除**：导出数据时可选择排除所有敏感字段

## OCR 识别

### 双引擎架构

```
用户上传/拍照图片
       ↓
OCR 服务接口（统一抽象）
   ├─ 本地引擎: Tesseract.js
   └─ 云端引擎: 第三方 API
       ↓
返回识别结果 → 自动填充表单字段
       ↓
用户确认/修改后保存
```

### 关键设计

- **统一接口抽象**：定义 `OCREngine` 接口，本地和云端引擎实现同一接口
- **引擎选择策略**：默认使用本地引擎（离线可用），用户可配置 API Key 启用云端引擎，识别失败时可切换引擎重试
- **按卡片类型优化**：不同 cardType 预设识别模板，识别后自动映射到对应字段
- **置信度展示**：识别结果标注置信度，低置信度字段高亮提示用户手动确认

### 跨端 OCR 适配

| 平台 | OCR 方案 |
|------|----------|
| Web | Tesseract.js + 第三方 API |
| 微信小程序 | 微信 OCR API |
| APP | 原生相机 + 插件 |

## 功能模块

### 首页仪表盘

- 各类型卡片数量统计（饼图/数字卡片）
- 即将到期的卡片提醒列表（30/60/90天内）
- 最近添加/修改的卡片
- 快速添加入口

### 卡片列表

- 支持视图切换：列表视图 / 网格视图
- 搜索：按名称、发卡机构、卡号模糊搜索
- 筛选：按类型、标签、到期状态
- 排序：按添加时间、名称、到期时间
- 下拉刷新、上拉加载（移动端适配）

### 卡片编辑

- 基础信息表单（根据 cardType 动态生成字段）
- 自定义字段添加（key-value 形式）
- 图片上传（拍照/相册），支持多张
- OCR 识别按钮，识别结果填入表单
- 敏感字段输入时实时警告
- 表单验证（卡号格式、日期格式等）

### 到期提醒

- 本地通知调度（Web 端用 Notification API，小程序端用模板消息）
- 提前 30 天、7 天、1 天三级提醒
- 用户可自定义提醒时间

### 设置页

- 修改主密码
- WebAuthn 生物识别管理（注册/删除）
- OCR 引擎选择与 API Key 配置
- 数据导出（全量 JSON / 排除敏感信息）
- 数据导入（JSON 文件）
- 数据清除（需主密码确认）

## 项目结构

```
cred-vault/
├─ src/
│  ├─ pages/                  ← uni-app 页面
│  │  ├─ unlock/
│  │  ├─ home/
│  │  ├─ card-list/
│  │  ├─ card-detail/
│  │  ├─ card-edit/
│  │  └─ settings/
│  ├─ components/             ← 公共组件
│  │  ├─ CardItem.vue
│  │  ├─ SensitiveField.vue
│  │  ├─ SearchBar.vue
│  │  └─ ImageUploader.vue
│  ├─ composables/            ← Vue 3 组合式函数
│  │  ├─ useCrypto.ts
│  │  ├─ useAuth.ts
│  │  ├─ useCards.ts
│  │  ├─ useOCR.ts
│  │  └─ useReminder.ts
│  ├─ services/               ← 业务服务
│  │  ├─ crypto/              ← AES-256-GCM 加密
│  │  ├─ ocr/                 ← OCR 引擎抽象
│  │  │  ├─ types.ts
│  │  │  ├─ tesseract.ts
│  │  │  └─ cloud.ts
│  │  └─ sensitive.ts         ← 敏感字段检测
│  ├─ store/                  ← Pinia 状态
│  │  ├─ auth.ts
│  │  └─ cards.ts
│  ├─ storage/                ← 存储适配层
│  │  ├─ interface.ts
│  │  ├─ web.ts               ← IndexedDB (Dexie.js)
│  │  ├─ mp.ts                ← 小程序适配
│  │  └─ app.ts               ← APP 适配
│  ├─ models/                 ← 数据模型定义
│  │  └─ card.ts
│  ├─ config/                 ← 卡片类型配置
│  │  └─ card-schemas.ts      ← 各类型字段模板+敏感标记
│  └─ utils/
├─ static/
├─ pages.json
├─ manifest.json
└─ package.json
```

## 跨端编译目标

| 目标平台 | 存储适配 | 认证适配 | OCR 适配 |
|----------|----------|----------|----------|
| Web (H5) | IndexedDB | 主密码 + WebAuthn | Tesseract.js + API |
| 微信小程序 | wx.storage | 主密码 | 微信 OCR API |
| APP (iOS/Android) | 原生存储 | 主密码 + 生物识别 | 原生相机 + API |

## 部署方式

- **Web**：构建为静态文件，部署到任意 CDN（Vercel / Cloudflare Pages 等）
- **小程序**：通过 HBuilderX 发布到微信开发者工具
- **APP**：通过 HBuilderX 云打包
