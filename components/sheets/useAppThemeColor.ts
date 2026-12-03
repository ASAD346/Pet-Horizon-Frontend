import { useAuth } from '@/hooks/useAuth';

export function useAppThemeColor() {
  const { user } = useAuth();
  const isPremium = user?.premiumStatus === 'premium';
  
  const accentColor = '#1E4D35';
  const accentBg = '#E3EFE6';
  const gradientColors = ['#1E4D35', '#1E4D35'] as const;

  return {
    isPremium,
    accentColor,
    accentBg,
    gradientColors,
  };
}
