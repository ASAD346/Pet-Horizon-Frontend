import React from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText } from '../ui/AppText';
import { Spacing } from '../../constants/theme';
import { SafeModal } from '../ui/SafeModal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type SheetOption = {
  value: string;
  label: string;
  subtitle?: string;
  /** MaterialCommunityIcons name */
  mciIcon?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  /** Ionicons name */
  ionIcon?: React.ComponentProps<typeof Ionicons>['name'];
  /** Icon accent color */
  color?: string;
  /** Icon background color */
  bg?: string;
};

interface SheetOptionPickerProps {
  visible: boolean;
  title: string;
  options: SheetOption[];
  selectedValue: string;
  onClose: () => void;
  onSelect: (value: string) => void;
  useNativeModal?: boolean;
}

export function SheetOptionPicker({
  visible,
  title,
  options,
  selectedValue,
  onClose,
  onSelect,
}: SheetOptionPickerProps) {
  const insets = useSafeAreaInsets();

  const titleParts = (title || '').split(' ');
  const firstRow = titleParts[0] || '';
  const secondRow = titleParts.slice(1).join(' ') || '';
  const hasRichOptions = options.some((o) => o.mciIcon || o.ionIcon || o.color);

  const content = (
    <Pressable style={styles.overlay} onPress={onClose}>
      <Pressable 
        style={[
          styles.sheet, 
          { paddingBottom: Math.max(insets.bottom, 16) }
        ]} 
        onPress={(e) => e.stopPropagation()}
      >
        {/* Handle bar */}
        <View style={styles.handleBar} />

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <AppText variant="h3" weight="700" color="#2B2A28" style={styles.selectText}>
              {firstRow}
            </AppText>
            {secondRow ? (
              <AppText variant="caption" weight="500" color="#8A8178" style={styles.categoryText}>
                {secondRow}
              </AppText>
            ) : null}
          </View>
          <TouchableOpacity onPress={onClose} hitSlop={12} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color="#8A8178" />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.list}
          contentContainerStyle={hasRichOptions ? styles.richListContent : styles.simpleListContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {hasRichOptions ? (
            /* Rich vertical row layout */
            <View style={styles.richList}>
              {options.map((option) => {
                const selected = option.value === selectedValue;
                const accentColor = option.color ?? '#1E4D35';
                const bgColor = option.bg ?? '#E3EFE6';
                return (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.richRow,
                      selected && styles.richRowSelected,
                    ]}
                    activeOpacity={0.7}
                    onPress={() => {
                      onSelect(option.value);
                      onClose();
                    }}
                  >
                    {/* Left: Icon badge */}
                    <View style={[styles.richIconBadge, { backgroundColor: bgColor }]}>
                      {option.mciIcon ? (
                        <MaterialCommunityIcons
                          name={option.mciIcon}
                          size={20}
                          color={accentColor}
                        />
                      ) : option.ionIcon ? (
                        <Ionicons
                          name={option.ionIcon}
                          size={20}
                          color={accentColor}
                        />
                      ) : null}
                    </View>

                    {/* Middle: Labels */}
                    <View style={styles.richTextCol}>
                      <AppText variant="bodySmall" weight="700" color="#2B2A28">
                        {option.label}
                      </AppText>
                      {option.subtitle ? (
                        <AppText variant="caption" weight="500" color="#8A8178" style={styles.richSubText}>
                          {option.subtitle}
                        </AppText>
                      ) : null}
                    </View>

                    {/* Right: Custom radio indicator */}
                    <View style={styles.radioWrapper}>
                      {selected ? (
                        <View style={[styles.radioOuter, { borderColor: accentColor }]}>
                          <View style={[styles.radioInner, { backgroundColor: accentColor }]} />
                        </View>
                      ) : (
                        <View style={styles.radioOuterInactive} />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            /* Simple list layout */
            options.map((option) => {
              const selected = option.value === selectedValue;
              return (
                <TouchableOpacity
                  key={option.value}
                  style={[styles.row, selected && styles.rowSelected]}
                  activeOpacity={0.85}
                  onPress={() => {
                    onSelect(option.value);
                    onClose();
                  }}
                >
                  <AppText
                    variant="bodySmall"
                    weight={selected ? '700' : '500'}
                    color={selected ? '#1E4D35' : '#2B2A28'}
                  >
                    {option.label}
                  </AppText>
                  {selected ? (
                    <Ionicons name="checkmark" size={20} color="#1E4D35" />
                  ) : null}
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      </Pressable>
    </Pressable>
  );

  return (
    <SafeModal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {content}
    </SafeModal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(20, 35, 28, 0.38)',
    justifyContent: 'flex-end',
    zIndex: 99999,
  },
  sheet: {
    backgroundColor: '#FFFDF9',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: '80%',
    minHeight: 240,
    flexShrink: 1,
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E6DCCD',
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: 8,
    paddingBottom: 12,
  },
  titleContainer: {
    flexDirection: 'column',
    gap: 2,
  },
  selectText: {
    fontSize: 20,
    lineHeight: 25,
  },
  categoryText: {
    fontSize: 12,
    lineHeight: 15,
    marginTop: 0,
  },
  closeBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  list: {
    flexShrink: 1,
    flexGrow: 1,
  },
  simpleListContent: {
    paddingVertical: Spacing.xs,
  },
  richListContent: {
    paddingBottom: 32,
  },
  richList: {
    width: '100%',
  },
  richRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#EFE6D8',
    gap: 12,
  },
  richRowSelected: {
    backgroundColor: 'transparent',
  },
  richIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  richTextCol: {
    flex: 1,
    gap: 2,
  },
  richSubText: {
    fontSize: 11,
    lineHeight: 14,
  },
  radioWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  radioOuterInactive: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#CBD5E1',
  },
  /* Simple list */
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
  },
  rowSelected: {
    backgroundColor: 'transparent',
  },
});
