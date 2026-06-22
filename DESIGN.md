# 日记应用设计文档

## 产品定位

**日记本** —— 一款温馨的个人日记记录应用，让用户每天记录生活点滴，用照片和文字留存珍贵记忆。

## 设计风格

### 整体风格：柔和卡片风 (Soft Card UI)
- **感觉**：温暖、柔和、治愈、生活感
- **适用**：日记、记录、习惯养成类应用

### 视觉策略
- 新拟态双层阴影，营造柔和质感
- 暖灰白统一底色，卡片与背景同色靠阴影区分
- 大圆角设计，胶囊感按钮
- 渐变按钮增加层次感

### 配色方案

| 用途 | 色值 | 说明 |
|------|------|------|
| 主色 | #6C63FF | 薰衣草紫，代表温暖与回忆 |
| 主色渐变 | #896BFF | 按钮渐变终点 |
| 辅色 | #FF6584 | 珊瑚粉，用于强调 |
| 背景色 | #F0F0F3 | 暖灰白 |
| 凹陷面 | #E8E8EB | 输入框背景 |
| 文字主 | #2D3436 | 深灰，清晰易读 |
| 文字次 | #636E72 | 中灰，辅助信息 |
| 成功色 | #00B894 | 绿色，同步成功 |
| 警告色 | #FDCB6E | 黄色，待同步 |
| 错误色 | #FF6B6B | 红色，错误提示 |

### 字体排版
- 页面大标题：28px, Bold, #2D3436
- 页面副标题：14px, Regular, #636E72
- 卡片标题：16px, Bold, #2D3436
- 卡片描述：13px, Regular, #636E72
- 按钮文字：16px, Bold, #FFFFFF

### 动效
- 按压反馈：scale 1→0.97，duration 100ms
- 激活状态：scale 0→1.15→1.0，duration 300ms

## 页面结构

### 1. 首页（Today）
- 顶部：当前日期 + 星期 + 天气图标
- 日历视图：月度日历，可点击日期查看记录
- 今日记录列表：当天所有日记条目
- FAB：添加新记录按钮

### 2. 日记记录页
- 照片选择区：相机拍照 / 相册选择
- 文字输入区：多行文本输入
- 标签选择区：预设标签 + 自定义标签
- 保存按钮

### 3. 日历回顾页
- 全屏日历视图
- 标记有记录的日期
- 点击日期查看当天所有记录

### 4. 标签管理页
- 所有标签列表
- 添加/编辑/删除标签
- 按标签筛选记录

### 5. 设置页
- WebDAV配置
- 同步状态显示
- 手动同步按钮
- 清除本地数据
- 关于我们

## 数据结构

### 日记条目 (DiaryEntry)
```typescript
interface DiaryEntry {
  id: string;              // UUID
  date: string;            // YYYY-MM-DD
  createdAt: number;        // 时间戳
  updatedAt: number;        // 时间戳
  photos: Photo[];          // 照片列表
  content: string;          // 文字内容
  tags: string[];           // 标签ID列表
  syncStatus: 'pending' | 'synced' | 'error';
}

interface Photo {
  id: string;              // UUID
  localUri: string;         // 本地路径
  remoteUrl?: string;       // 同步后远程URL
  width?: number;
  height?: number;
}
```

### 标签 (Tag)
```typescript
interface Tag {
  id: string;
  name: string;
  color: string;           // 十六进制颜色
  icon?: string;           // 图标名称
  createdAt: number;
}
```

### WebDAV配置
```typescript
interface WebDAVConfig {
  serverUrl: string;       // 服务器地址
  username: string;
  passwordEncrypted: string; // AES加密后的密码
}
```

## 技术方案

### 前端
- Expo 54 + React Native
- Expo Router 路由
- react-native-calendars 日历组件
- expo-image-picker 拍照/相册
- AsyncStorage 本地存储
- expo-crypto 密码加密

### 后端
- Express.js API（可选，轻量后端）
- 主要数据存储在本地，通过WebDAV同步

### 离线优先策略
1. 所有操作先写入本地存储
2. 标记 syncStatus 为 'pending'
3. 联网后自动同步到WebDAV
4. 同步成功后更新状态为 'synced'

### WebDAV同步
- 数据文件：diary-data.json
- 图片目录：photos/{date}/{photoId}.jpg
- 冲突处理：本地优先，时间戳对比
