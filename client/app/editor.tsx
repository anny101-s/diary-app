import { useMemo } from 'react';
import { useSafeRouter, useSafeSearchParams } from '@/hooks/useSafeRouter';
import EditorScreen from '@/screens/editor';
import { useDiary } from '@/contexts/DiaryContext';
import { DiaryEntry } from '@/types/diary';

export default function EditorPage() {
  const router = useSafeRouter();
  const params = useSafeSearchParams<{ entryId?: string; date?: string }>();
  const { entries } = useDiary();
  
  // 使用 useMemo 派生状态，而不是在 useEffect 中设置状态
  const editingEntry = useMemo(() => {
    if (params.entryId) {
      return entries.find((e: DiaryEntry) => e.id === params.entryId);
    }
    return undefined;
  }, [params.entryId, entries]);

  const handleSave = () => {
    router.back();
  };

  const handleCancel = () => {
    router.back();
  };

  return (
    <EditorScreen
      editingEntry={editingEntry}
      defaultDate={params.date}
      onSave={handleSave}
      onCancel={handleCancel}
    />
  );
}
