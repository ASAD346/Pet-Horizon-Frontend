import { useAuth } from '@/hooks/useAuth';

export function useAppThemeColor() {
  const { user } = useAuth();
  const isPremium = user?.premiumStatus === 'premium';
  
  const accentColor = '#2D9D6E';
  const accentBg = '#D9F2E6';
  const gradientColors = ['#2D9D6E', '#2D9D6E'] as const;

  return {
    isPremium,
    accentColor,
    accentBg,
    gradientColors,
  };
}
