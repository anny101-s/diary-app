// 日记条目
export interface Photo {
  id: string;
  localUri: string;
  remoteUrl?: string;
  width?: number;
  height?: number;
}

export type SyncStatus = 'pending' | 'synced' | 'error';

export interface DiaryEntry {
  id: string;
  date: string; // YYYY-MM-DD
  createdAt: number;
  updatedAt: number;
  photos: Photo[];
  content: string;
  tags: string[]; // 标签ID列表
  syncStatus: SyncStatus;
}

// 标签
export interface Tag {
  id: string;
  name: string;
  color: string;
  icon?: string;
  createdAt: number;
}

// WebDAV配置
export interface WebDAVConfig {
  serverUrl: string;
  username: string;
  passwordEncrypted: string;
}

// 应用数据
export interface AppData {
  entries: DiaryEntry[];
  tags: Tag[];
  webdavConfig?: WebDAVConfig;
  lastSyncTime?: number;
}

// 默认标签
export const DEFAULT_TAGS: Omit<Tag, 'id' | 'createdAt'>[] = [
  { name: '美食', color: '#FF6584', icon: 'restaurant' },
  { name: '旅行', color: '#6C63FF', icon: 'airplane' },
  { name: '工作', color: '#00B894', icon: 'briefcase' },
  { name: '生活', color: '#FDCB6E', icon: 'heart' },
  { name: '学习', color: '#00CEC9', icon: 'book' },
  { name: '运动', color: '#E17055', icon: 'run' },
];
