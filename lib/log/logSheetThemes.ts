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
  food: { color: '#1E4D35', bg: '#E3ECE5', icon: 'silverware-fork-knife', gradient: ['#1E4D35', '#2E6B4B'] as const },
  walk: { color: '#1E4D35', bg: '#E3ECE5', icon: 'paw', gradient: ['#1E4D35', '#2E6B4B'] as const },
  medicine: { color: '#1E4D35', bg: '#E3ECE5', icon: 'pill', gradient: ['#1E4D35', '#2E6B4B'] as const },
  grooming: { color: '#1E4D35', bg: '#E3ECE5', icon: 'content-cut', gradient: ['#1E4D35', '#2E6B4B'] as const },
  vaccination: { color: '#1E4D35', bg: '#E3ECE5', icon: 'needle', gradient: ['#1E4D35', '#2E6B4B'] as const },
} as const satisfies Record<string, LogSheetTheme>;
