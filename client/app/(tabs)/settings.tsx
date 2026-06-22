import { useSafeRouter } from '@/hooks/useSafeRouter';
import SettingsScreen from '@/screens/settings';

export default function SettingsPage() {
  const router = useSafeRouter();

  const handleNavigateToTags = () => {
    router.navigate('/(tabs)/tags', {});
  };

  return (
    <SettingsScreen onNavigateToTags={handleNavigateToTags} />
  );
}
