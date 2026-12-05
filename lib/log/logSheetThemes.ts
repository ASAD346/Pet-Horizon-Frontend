import type { ComponentProps } from 'react';
import type { MaterialCommunityIcons } from '@expo/vector-icons';

type MciIcon = ComponentProps<typeof MaterialCommunityIcons>['name'];

export interface LogSheetTheme {
  color: string;
  bg: string;
  icon: MciIcon;
  gradient: readonly [string, string, ...string[]];
}

export const LOG_SHEET_THEMES = {
  food: { color: '#2D9D6E', bg: '#D9F2E6', icon: 'silverware-fork-knife', gradient: ['#2D9D6E', '#25855D'] as const },
  walk: { color: '#2D9D6E', bg: '#D9F2E6', icon: 'paw', gradient: ['#2D9D6E', '#25855D'] as const },
  medicine: { color: '#2D9D6E', bg: '#D9F2E6', icon: 'pill', gradient: ['#2D9D6E', '#25855D'] as const },
  grooming: { color: '#2D9D6E', bg: '#D9F2E6', icon: 'content-cut', gradient: ['#2D9D6E', '#25855D'] as const },
  vaccination: { color: '#2D9D6E', bg: '#D9F2E6', icon: 'needle', gradient: ['#2D9D6E', '#25855D'] as const },
} as const satisfies Record<string, LogSheetTheme>;
