import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { AppData, DiaryEntry, Tag } from '../types/diary';
import {
  initAppData,
  getAppData,
  saveEntry,
  deleteEntry as deleteEntryFromStorage,
  saveTag,
  deleteTag as deleteTagFromStorage,
  getDatesWithEntries,
} from '../utils/storage';
import { performSync, getSyncStatusSummary } from '../services/webdav';

interface DiaryContextType {
  // 数据状态
  entries: DiaryEntry[];
  tags: Tag[];
  datesWithEntries: string[];
  isLoading: boolean;
  
  // 同步状态
  isSyncing: boolean;
  syncStatus: {
    total: number;
    synced: number;
    pending: number;
    error: number;
  };
  
  // 操作方法
  addEntry: (entry: DiaryEntry) => Promise<void>;
  updateEntry: (entry: DiaryEntry) => Promise<void>;
  removeEntry: (entryId: string) => Promise<void>;
  addTag: (tag: Tag) => Promise<void>;
  updateTag: (tag: Tag) => Promise<void>;
  removeTag: (tagId: string) => Promise<void>;
  refreshData: () => Promise<void>;
  sync: () => Promise<{ success: boolean; error?: string; syncedCount?: number }>;
}

const DiaryContext = createContext<DiaryContextType | undefined>(undefined);

interface DiaryProviderProps {
  children: ReactNode;
}

export function DiaryProvider({ children }: DiaryProviderProps) {
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [datesWithEntries, setDatesWithEntries] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState({
    total: 0,
    synced: 0,
    pending: 0,
    error: 0,
  });

  // 加载数据
  const refreshData = useCallback(async () => {
    try {
      const data = await initAppData();
      if (data) {
        setEntries(data.entries);
        setTags(data.tags);
        setSyncStatus(getSyncStatusSummary(data.entries));
      }
      
      const dates = await getDatesWithEntries();
      setDatesWithEntries(dates);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 初始化
  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // 添加条目
  const addEntry = useCallback(async (entry: DiaryEntry) => {
    await saveEntry(entry);
    await refreshData();
  }, [refreshData]);

  // 更新条目
  const updateEntry = useCallback(async (entry: DiaryEntry) => {
    await saveEntry(entry);
    await refreshData();
  }, [refreshData]);

  // 删除条目
  const removeEntry = useCallback(async (entryId: string) => {
    await deleteEntryFromStorage(entryId);
    await refreshData();
  }, [refreshData]);

  // 添加标签
  const addTag = useCallback(async (tag: Tag) => {
    await saveTag(tag);
    await refreshData();
  }, [refreshData]);

  // 更新标签
  const updateTag = useCallback(async (tag: Tag) => {
    await saveTag(tag);
    await refreshData();
  }, [refreshData]);

  // 删除标签
  const removeTag = useCallback(async (tagId: string) => {
    await deleteTagFromStorage(tagId);
    await refreshData();
  }, [refreshData]);

  // 执行同步
  const sync = useCallback(async () => {
    setIsSyncing(true);
    try {
      const result = await performSync();
      if (result.success) {
        await refreshData();
      }
      return result;
    } finally {
      setIsSyncing(false);
    }
  }, [refreshData]);

  const value: DiaryContextType = {
    entries,
    tags,
    datesWithEntries,
    isLoading,
    isSyncing,
    syncStatus,
    addEntry,
    updateEntry,
    removeEntry,
    addTag,
    updateTag,
    removeTag,
    refreshData,
    sync,
  };

  return (
    <DiaryContext.Provider value={value}>
      {children}
    </DiaryContext.Provider>
  );
}

export function useDiary(): DiaryContextType {
  const context = useContext(DiaryContext);
  if (!context) {
    throw new Error('useDiary must be used within a DiaryProvider');
  }
  return context;
}
