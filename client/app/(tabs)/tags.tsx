import { useState } from 'react';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import TagsScreen from '@/screens/tags';

export default function TagsPage() {
  const router = useSafeRouter();
  const [filterTagId, setFilterTagId] = useState<string | null>(null);

  const handleFilterChange = (tagId: string | null) => {
    setFilterTagId(tagId);
    if (tagId) {
      // 筛选模式下可以导航到首页显示筛选结果
    }
  };

  return (
    <TagsScreen
      filterTagId={filterTagId || undefined}
      onFilterChange={handleFilterChange}
    />
  );
}
