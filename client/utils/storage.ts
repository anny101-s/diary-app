import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppData, DiaryEntry, Tag } from '../types/diary';
import * as FileSystem from 'expo-file-system/legacy';

const ENTRIES_KEY = 'diary_entries';
const TAGS_KEY = 'diary_tags';
const PENDING_SYNC_KEY = 'pending_sync_entries';
const LAST_SYNC_KEY = 'last_sync_time';

// ============ Default Tags ============

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

function getDefaultTags(): Tag[] {
  const now = Date.now();
  return [
    { id: 'food', name: '美食', color: '#FF6B6B', createdAt: now },
    { id: 'travel', name: '旅行', color: '#4ECDC4', createdAt: now },
    { id: 'work', name: '工作', color: '#45B7D1', createdAt: now },
    { id: 'life', name: '生活', color: '#96CEB4', createdAt: now },
    { id: 'study', name: '学习', color: '#FFEAA7', createdAt: now },
    { id: 'exercise', name: '运动', color: '#DDA0DD', createdAt: now },
    { id: 'entertainment', name: '娱乐', color: '#98D8C8', createdAt: now },
    { id: 'other', name: '其他', color: '#B8B8B8', createdAt: now },
  ];
}

// ============ App Data Operations ============

export async function initAppData(): Promise<AppData | null> {
  try {
    const entriesJson = await AsyncStorage.getItem(ENTRIES_KEY);
    const tagsJson = await AsyncStorage.getItem(TAGS_KEY);
    
    let entries: DiaryEntry[] = [];
    let tags: Tag[] = getDefaultTags();
    
    if (entriesJson) {
      entries = JSON.parse(entriesJson) as DiaryEntry[];
    }
    
    if (tagsJson) {
      tags = JSON.parse(tagsJson) as Tag[];
    }
    
    return { entries, tags };
  } catch (error) {
    console.error('Failed to init app data:', error);
    return null;
  }
}

export async function getAppData(): Promise<AppData | null> {
  return initAppData();
}

// ============ Entry Operations ============

export async function saveEntry(entry: DiaryEntry): Promise<void> {
  try {
    const entries = await loadEntries();
    const existingIndex = entries.findIndex((e: DiaryEntry) => e.id === entry.id);
    
    if (existingIndex >= 0) {
      entries[existingIndex] = entry;
    } else {
      entries.push(entry);
    }
    
    await saveEntries(entries);
    
    // 标记为待同步
    await addPendingSync(entry.id);
  } catch (error) {
    console.error('Failed to save entry:', error);
    throw error;
  }
}

export async function deleteEntry(entryId: string): Promise<void> {
  try {
    const entries = await loadEntries();
    const filtered = entries.filter((e: DiaryEntry) => e.id !== entryId);
    await saveEntries(filtered);
    await removePendingSync(entryId);
  } catch (error) {
    console.error('Failed to delete entry:', error);
    throw error;
  }
}

export async function saveEntries(entries: DiaryEntry[]): Promise<void> {
  try {
    const json = JSON.stringify(entries);
    await AsyncStorage.setItem(ENTRIES_KEY, json);
  } catch (error) {
    console.error('Failed to save entries:', error);
    throw error;
  }
}

export async function loadEntries(): Promise<DiaryEntry[]> {
  try {
    const json = await AsyncStorage.getItem(ENTRIES_KEY);
    if (!json) return [];
    return JSON.parse(json) as DiaryEntry[];
  } catch (error) {
    console.error('Failed to load entries:', error);
    return [];
  }
}

// ============ Tag Operations ============

export async function saveTag(tag: Tag): Promise<void> {
  try {
    const tags = await loadTags();
    const existingIndex = tags.findIndex((t: Tag) => t.id === tag.id);
    
    if (existingIndex >= 0) {
      tags[existingIndex] = tag;
    } else {
      tags.push(tag);
    }
    
    await saveTags(tags);
  } catch (error) {
    console.error('Failed to save tag:', error);
    throw error;
  }
}

export async function deleteTag(tagId: string): Promise<void> {
  try {
    const tags = await loadTags();
    const filtered = tags.filter((t: Tag) => t.id !== tagId);
    await saveTags(filtered);
  } catch (error) {
    console.error('Failed to delete tag:', error);
    throw error;
  }
}

export async function saveTags(tags: Tag[]): Promise<void> {
  try {
    const json = JSON.stringify(tags);
    await AsyncStorage.setItem(TAGS_KEY, json);
  } catch (error) {
    console.error('Failed to save tags:', error);
    throw error;
  }
}

export async function loadTags(): Promise<Tag[]> {
  try {
    const json = await AsyncStorage.getItem(TAGS_KEY);
    if (!json) return getDefaultTags();
    return JSON.parse(json) as Tag[];
  } catch (error) {
    console.error('Failed to load tags:', error);
    return getDefaultTags();
  }
}

// ============ Date Operations ============

export async function getDatesWithEntries(): Promise<string[]> {
  try {
    const entries = await loadEntries();
    const dateSet = new Set<string>();
    
    entries.forEach((entry: DiaryEntry) => {
      const date = entry.date.split('T')[0];
      dateSet.add(date);
    });
    
    return Array.from(dateSet).sort().reverse();
  } catch (error) {
    console.error('Failed to get dates with entries:', error);
    return [];
  }
}

// ============ Sync Operations ============

export async function addPendingSync(entryId: string): Promise<void> {
  try {
    const pending = await getPendingSyncEntries();
    if (!pending.includes(entryId)) {
      pending.push(entryId);
      await AsyncStorage.setItem(PENDING_SYNC_KEY, JSON.stringify(pending));
    }
  } catch (error) {
    console.error('Failed to add pending sync:', error);
  }
}

export async function getPendingSyncEntries(): Promise<string[]> {
  try {
    const json = await AsyncStorage.getItem(PENDING_SYNC_KEY);
    if (!json) return [];
    return JSON.parse(json) as string[];
  } catch (error) {
    console.error('Failed to get pending sync:', error);
    return [];
  }
}

export async function removePendingSync(entryId: string): Promise<void> {
  try {
    const pending = await getPendingSyncEntries();
    const filtered = pending.filter((id: string) => id !== entryId);
    await AsyncStorage.setItem(PENDING_SYNC_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error('Failed to remove pending sync:', error);
  }
}

export async function clearPendingSync(): Promise<void> {
  try {
    await AsyncStorage.removeItem(PENDING_SYNC_KEY);
  } catch (error) {
    console.error('Failed to clear pending sync:', error);
  }
}

export async function setLastSyncTime(time: number): Promise<void> {
  try {
    await AsyncStorage.setItem(LAST_SYNC_KEY, time.toString());
  } catch (error) {
    console.error('Failed to set last sync time:', error);
  }
}

export async function getLastSyncTime(): Promise<number> {
  try {
    const time = await AsyncStorage.getItem(LAST_SYNC_KEY);
    return time ? parseInt(time, 10) : 0;
  } catch (error) {
    console.error('Failed to get last sync time:', error);
    return 0;
  }
}

export async function getCurrentDate(): Promise<string> {
  const now = new Date();
  return now.toISOString().split('T')[0];
}

export async function saveAppData(data: AppData): Promise<void> {
  await saveEntries(data.entries);
  await saveTags(data.tags);
}

export async function updateLastSyncTime(): Promise<void> {
  await setLastSyncTime(Date.now());
}

// ============ WebDAV Config Operations ============

export interface WebDAVConfig {
  serverUrl: string;
  username: string;
  password: string;
}

const WEBDAV_CONFIG_KEY = 'webdav_config';

export async function getWebDAVConfig(): Promise<WebDAVConfig | null> {
  try {
    const json = await AsyncStorage.getItem(WEBDAV_CONFIG_KEY);
    if (!json) return null;
    return JSON.parse(json) as WebDAVConfig;
  } catch (error) {
    console.error('Failed to get WebDAV config:', error);
    return null;
  }
}

export async function saveWebDAVConfig(config: WebDAVConfig): Promise<void> {
  try {
    await AsyncStorage.setItem(WEBDAV_CONFIG_KEY, JSON.stringify(config));
  } catch (error) {
    console.error('Failed to save WebDAV config:', error);
    throw error;
  }
}

export async function clearWebDAVConfig(): Promise<void> {
  try {
    await AsyncStorage.removeItem(WEBDAV_CONFIG_KEY);
  } catch (error) {
    console.error('Failed to clear WebDAV config:', error);
  }
}

// ============ Image Storage ============

export function getImageDir(): string {
  const base = (FileSystem as any).documentDirectory || '';
  return `${base}diary_images/`;
}

export async function ensureImageDir(): Promise<void> {
  try {
    const dir = getImageDir();
    const info = await (FileSystem as any).getInfoAsync(dir);
    if (!info.exists) {
      await (FileSystem as any).makeDirectoryAsync(dir, { intermediates: true });
    }
  } catch (error) {
    console.error('Failed to ensure image dir:', error);
  }
}

export async function saveImageLocally(uri: string, filename: string): Promise<string> {
  try {
    await ensureImageDir();
    const dest = getImageDir() + filename;
    await (FileSystem as any).copyAsync({ from: uri, to: dest });
    return dest;
  } catch (error) {
    console.error('Failed to save image locally:', error);
    throw error;
  }
}

export async function deleteLocalImage(path: string): Promise<void> {
  try {
    await (FileSystem as any).deleteAsync(path, { idempotent: true });
  } catch (error) {
    console.error('Failed to delete local image:', error);
  }
}

export async function clearAllData(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([ENTRIES_KEY, TAGS_KEY, PENDING_SYNC_KEY, LAST_SYNC_KEY]);
  } catch (error) {
    console.error('Failed to clear all data:', error);
    throw error;
  }
}
