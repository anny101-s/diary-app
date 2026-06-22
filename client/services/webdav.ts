import * as FileSystem from 'expo-file-system/legacy';
import { AppData, DiaryEntry, Photo } from '../types/diary';

// EncodingType 常量
const EncodingType = {
  UTF8: 'utf8',
  Base64: 'base64',
} as const;
import {
  getAppData,
  saveAppData,
  getWebDAVConfig,
  updateLastSyncTime,
  getCurrentDate,
} from '../utils/storage';

const DATA_FILE = 'diary-data.json';
const PHOTOS_DIR = 'photos';

// WebDAV请求封装
async function webdavRequest(
  url: string,
  method: string,
  username: string,
  password: string,
  body?: string,
  headers?: Record<string, string>
): Promise<Response> {
  const auth = btoa(`${username}:${password}`);
  
  const response = await fetch(url, {
    method,
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/xml',
      ...headers,
    },
    body,
  });

  return response;
}

// 检查WebDAV连接
export async function testWebDAVConnection(
  serverUrl: string,
  username: string,
  password: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // 确保URL格式正确
    let baseUrl = serverUrl.trim();
    if (!baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
      baseUrl = `https://${baseUrl}`;
    }
    baseUrl = baseUrl.replace(/\/$/, '');

    // 尝试访问根目录
    const response = await webdavRequest(
      baseUrl,
      'PROPFIND',
      username,
      password,
      undefined,
      { Depth: '0' }
    );

    if (response.ok || response.status === 207) {
      return { success: true };
    }

    return { success: false, error: `服务器响应异常: ${response.status}` };
  } catch (error: any) {
    return { success: false, error: error.message || '连接失败' };
  }
}

// 确保目录存在
async function ensureDirectory(
  baseUrl: string,
  username: string,
  password: string,
  path: string
): Promise<boolean> {
  try {
    const dirUrl = `${baseUrl}/${path}`;
    const response = await webdavRequest(
      dirUrl,
      'MKCOL',
      username,
      password
    );

    // 201 = 创建成功, 405 = 目录已存在
    return response.ok || response.status === 405;
  } catch (error) {
    console.error('Error creating directory:', error);
    return false;
  }
}

// 上传文件
async function uploadFile(
  baseUrl: string,
  username: string,
  password: string,
  path: string,
  content: string | Blob,
  contentType: string = 'application/octet-stream'
): Promise<boolean> {
  try {
    const fileUrl = `${baseUrl}/${path}`;
    const auth = btoa(`${username}:${password}`);

    let body: BodyInit;
    if (typeof content === 'string') {
      body = content;
    } else {
      body = content;
    }

    const response = await fetch(fileUrl, {
      method: 'PUT',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': contentType,
      },
      body,
    });

    return response.ok;
  } catch (error) {
    console.error('Error uploading file:', error);
    return false;
  }
}

// 上传照片
async function uploadPhoto(
  baseUrl: string,
  username: string,
  password: string,
  date: string,
  photo: Photo
): Promise<string | null> {
  try {
    // 读取本地文件
    const fileInfo = await FileSystem.getInfoAsync(photo.localUri);
    if (!fileInfo.exists) {
      console.error('Photo file not found:', photo.localUri);
      return null;
    }

    const fileContent = await (FileSystem as any).readAsStringAsync(photo.localUri, {
      encoding: EncodingType.Base64,
    });

    // 转换为Blob
    const binaryString = atob(fileContent);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: 'image/jpeg' });

    // 上传路径
    const photoPath = `${PHOTOS_DIR}/${date}/${photo.id}.jpg`;
    const success = await uploadFile(baseUrl, username, password, photoPath, blob, 'image/jpeg');

    if (success) {
      return `${baseUrl}/${photoPath}`;
    }
    return null;
  } catch (error) {
    console.error('Error uploading photo:', error);
    return null;
  }
}

// 下载文件
async function downloadFile(
  url: string,
  username: string,
  password: string
): Promise<string | null> {
  try {
    const auth = btoa(`${username}:${password}`);
    const response = await fetch(url, {
      headers: {
        'Authorization': `Basic ${auth}`,
      },
    });

    if (!response.ok) {
      return null;
    }

    return await response.text();
  } catch (error) {
    console.error('Error downloading file:', error);
    return null;
  }
}

// 同步单个条目
async function syncEntry(
  baseUrl: string,
  username: string,
  password: string,
  entry: DiaryEntry
): Promise<DiaryEntry> {
  const syncedPhotos: Photo[] = [];

  // 上传照片
  for (const photo of entry.photos) {
    if (photo.remoteUrl) {
      // 已经同步过
      syncedPhotos.push(photo);
    } else {
      // 需要上传
      const remoteUrl = await uploadPhoto(baseUrl, username, password, entry.date, photo);
      if (remoteUrl) {
        syncedPhotos.push({ ...photo, remoteUrl });
      } else {
        // 上传失败，保留本地路径
        syncedPhotos.push(photo);
      }
    }
  }

  return {
    ...entry,
    photos: syncedPhotos,
    syncStatus: 'synced',
    updatedAt: Date.now(),
  };
}

// 执行同步
export async function performSync(): Promise<{ success: boolean; error?: string; syncedCount?: number }> {
  try {
    const config = await getWebDAVConfig();
    if (!config) {
      return { success: false, error: '请先配置WebDAV' };
    }

    let baseUrl = config.serverUrl.replace(/\/$/, '');
    if (!baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
      baseUrl = `https://${baseUrl}`;
    }

    // 确保目录存在
    await ensureDirectory(baseUrl, config.username, config.password, PHOTOS_DIR);

    // 获取本地数据
    const appData = await getAppData();
    if (!appData) {
      return { success: false, error: '本地数据为空' };
    }

    // 找出待同步的条目
    const pendingEntries = appData.entries.filter(
      e => e.syncStatus === 'pending' || e.syncStatus === 'error'
    );

    if (pendingEntries.length === 0) {
      await updateLastSyncTime();
      return { success: true, syncedCount: 0 };
    }

    // 同步每个条目
    let syncedCount = 0;
    const updatedEntries = [...appData.entries];
    for (const entry of pendingEntries) {
      const syncedEntry = await syncEntry(baseUrl, config.username, config.password, entry);
      
      // 更新本地数据
      const entryIndex = updatedEntries.findIndex(e => e.id === entry.id);
      if (entryIndex >= 0) {
        updatedEntries[entryIndex] = syncedEntry;
      }
      syncedCount++;
    }
    appData.entries = updatedEntries;

    // 上传数据文件
    const dataJson = JSON.stringify(appData, null, 2);
    const dataUploaded = await uploadFile(baseUrl, config.username, config.password, DATA_FILE, dataJson, 'application/json');

    if (!dataUploaded) {
      return { success: false, error: '数据文件上传失败' };
    }

    // 保存更新后的数据
    await saveAppData(appData);
    await updateLastSyncTime();

    return { success: true, syncedCount };
  } catch (error: any) {
    console.error('Sync error:', error);
    return { success: false, error: error.message || '同步失败' };
  }
}

// 从WebDAV恢复数据
export async function restoreFromWebDAV(): Promise<{ success: boolean; error?: string }> {
  try {
    const config = await getWebDAVConfig();
    if (!config) {
      return { success: false, error: '请先配置WebDAV' };
    }

    let baseUrl = config.serverUrl.replace(/\/$/, '');
    if (!baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
      baseUrl = `https://${baseUrl}`;
    }

    // 下载数据文件
    const dataUrl = `${baseUrl}/${DATA_FILE}`;
    const dataJson = await downloadFile(dataUrl, config.username, config.password);

    if (!dataJson) {
      return { success: false, error: '无法下载数据文件' };
    }

    const remoteData = JSON.parse(dataJson) as AppData;

    // 与本地数据合并（远程优先）
    const localData = await getAppData();
    if (!localData) {
      await saveAppData(remoteData);
      return { success: true };
    }

    // 合并策略：以远程数据为准，保留本地未上传的条目
    const localOnlyEntries = localData.entries.filter(
      e => e.syncStatus === 'pending'
    );

    const mergedEntries = [...remoteData.entries];
    for (const localEntry of localOnlyEntries) {
      const exists = mergedEntries.some(e => e.id === localEntry.id);
      if (!exists) {
        mergedEntries.push(localEntry);
      }
    }

    await saveAppData({
      ...remoteData,
      entries: mergedEntries,
    });

    return { success: true };
  } catch (error: any) {
    console.error('Restore error:', error);
    return { success: false, error: error.message || '恢复失败' };
  }
}

// 获取同步状态摘要
export function getSyncStatusSummary(entries: DiaryEntry[]): {
  total: number;
  synced: number;
  pending: number;
  error: number;
} {
  return {
    total: entries.length,
    synced: entries.filter(e => e.syncStatus === 'synced').length,
    pending: entries.filter(e => e.syncStatus === 'pending').length,
    error: entries.filter(e => e.syncStatus === 'error').length,
  };
}
