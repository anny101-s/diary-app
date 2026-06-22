import { useCallback } from 'react';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import HomeScreen from '@/screens/home';
import { DiaryEntry } from '@/types/diary';

export default function HomePage() {
  const router = useSafeRouter();

  const handleAddEntry = useCallback(() => {
    router.push('/editor', {});
  }, [router]);

  const handleViewEntry = useCallback((entry: DiaryEntry) => {
    router.push('/editor', { entryId: entry.id });
  }, [router]);

  return (
    <HomeScreen
      onAddEntry={handleAddEntry}
      onViewEntry={handleViewEntry}
    />
  );
}
