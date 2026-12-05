import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { SafeModal } from '@/components/ui/SafeModal';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { Radius, Spacing } from '@/constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FormSheetColors } from '@/components/sheets/formSheetStyles';

interface ProfileModalShellProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  titleIcon?: React.ComponentProps<typeof Ionicons>['name'];
  children: React.ReactNode;
}

const GREEN = '#2D9D6E';
const GREEN_MUTED = 'rgba(46,125,50,0.08)';

export function ProfileModalShell({
  visible,
  onClose,
  title,
  titleIcon,
  children,
}: ProfileModalShellProps) {
  const insets = useSafeAreaInsets();

  return (
    <SafeModal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.handleRow}>
            <View style={styles.handle} />
          </View>

          <View style={styles.headerBlock}>
            <View style={styles.header}>
              {titleIcon ? (
                <View style={styles.titleIconBadge}>
                  <Ionicons name={titleIcon} size={18} color={GREEN} />
                </View>
              ) : null}

              <AppText
                variant="h3"
                weight="700"
                color="#2B2A28"
                style={[styles.title, titleIcon ? { marginLeft: 8 } : null]}
                numberOfLines={1}
              >
                {title}
              </AppText>

              <Pressable
                onPress={onClose}
                hitSlop={12}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={22} color="#8A8178" />
              </Pressable>
            </View>

            <View style={styles.headerDivider} />
          </View>

          <View style={styles.contentContainer}>
            {children}
          </View>
        </View>
      </View>
    </SafeModal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: FormSheetColors.overlay,
  },
  sheet: {
    backgroundColor: FormSheetColors.sheetBg,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: '92%',
    width: '100%',
  },
  handleRow: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 4,
    backgroundColor: FormSheetColors.sheetBg,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: FormSheetColors.handle,
  },
  headerBlock: {
    paddingBottom: 0,
    backgroundColor: FormSheetColors.sheetBg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: 10,
    paddingBottom: 14,
  },
  titleIconBadge: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  title: {
    flex: 1,
    fontSize: 18,
  },
  closeBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginLeft: Spacing.sm,
  },
  headerDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: FormSheetColors.divider,
    marginHorizontal: Spacing.lg,
    marginBottom: 4,
  },
  contentContainer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 16,
    paddingTop: 12,
  },
});
