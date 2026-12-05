import React, { createContext, useState, useEffect, ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeModal } from '@/components/ui/SafeModal';
import { Ionicons } from '@expo/vector-icons';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CustomButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { HomeTheme, Spacing } from '@/constants/theme';
import { FormSheetHero } from './FormSheetHero';
import { FormSheetColors, formSheetStyles } from './formSheetStyles';
import { useAppThemeColor } from './useAppThemeColor';
import { StickyActionFooter } from './FormSystem';

import { useAppDispatch } from '@/redux/store';
import { setFormReadOnlyAction } from '@/redux/action';

export const SheetOverlayContext = createContext<{
  setOverlay: (key: string, node: ReactNode) => void;
  removeOverlay: (key: string) => void;
} | null>(null);

interface FormSheetShellProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  accentColor?: string;
  accentBg?: string;
  headerGradientColors?: readonly [string, string, ...string[]];
  saveLabel?: string;
  onSave?: () => void;
  saving?: boolean;
  saveDisabled?: boolean;
  compact?: boolean;
  error?: string | null;
  isReadOnly?: boolean;
  blockIfReadOnly?: boolean;
  isLoading?: boolean;
  onDelete?: () => void;
  children: React.ReactNode;
}

export function FormSheetShell({
  visible,
  onClose,
  title,
  subtitle,
  icon,
  accentColor: _accentColor,
  accentBg: _accentBg,
  headerGradientColors,
  saveLabel,
  onSave,
  saving,
  saveDisabled,
  compact = false,
  error,
  isReadOnly = false,
  blockIfReadOnly = true,
  isLoading = false,
  onDelete,
  children,
}: FormSheetShellProps) {
  const insets = useSafeAreaInsets();
  const { accentColor, accentBg } = useAppThemeColor();
  const [overlays, setOverlays] = useState<Record<string, ReactNode>>({});
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (visible && !isLoading) {
      dispatch(setFormReadOnlyAction(isReadOnly));
    }
    return () => {
      dispatch(setFormReadOnlyAction(false));
    };
  }, [visible, isReadOnly, isLoading, dispatch]);

  const contextValue = React.useMemo(() => ({
    setOverlay: (key: string, node: ReactNode) => setOverlays(prev => ({ ...prev, [key]: node })),
    removeOverlay: (key: string) => setOverlays(prev => {
      const next = { ...prev };
      delete next[key];
      return next;
    })
  }), []);

  return (
    <SafeModal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <SheetOverlayContext.Provider value={contextValue}>
        <KeyboardAvoidingView
          style={formSheetStyles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
        >
          <View style={formSheetStyles.overlay}>
            <Pressable style={StyleSheet.absoluteFillObject} onPress={onClose} />
            <View
              style={[
                formSheetStyles.sheet,
                (!onSave || !saveLabel || isReadOnly)
                  ? { paddingBottom: Math.max(insets.bottom, Spacing.md) }
                  : null,
              ]}
            >
              <View style={formSheetStyles.gradientHeader}>
                <View style={formSheetStyles.handle} />

                <View style={formSheetStyles.headerContent}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <AppText variant="h3" weight="700" color="#2B2A28" style={formSheetStyles.headerTitle}>
                      {title}
                    </AppText>
                    {subtitle ? (
                      <AppText variant="caption" weight="500" color="#8A8178" numberOfLines={1}>
                        {subtitle}
                      </AppText>
                    ) : null}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    {onDelete && !isReadOnly ? (
                      <Pressable
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 10,
                          backgroundColor: 'rgba(180, 83, 75, 0.10)',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        onPress={onDelete}
                        hitSlop={10}
                        accessibilityLabel="Delete item"
                      >
                        <Ionicons name="trash-outline" size={18} color="#B4534B" />
                      </Pressable>
                    ) : null}
                    <Pressable style={formSheetStyles.closeButton} onPress={onClose} hitSlop={12}>
                      <Ionicons name="close" size={22} color="#8A8178" />
                    </Pressable>
                  </View>
                </View>
              </View>

              <ScrollView
                style={{ flexShrink: 1, width: '100%' }}
                nestedScrollEnabled={true}
                scrollEventThrottle={16}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                bounces={true}
                overScrollMode="always"
                contentContainerStyle={[
                  formSheetStyles.scrollContent,
                  { paddingBottom: isReadOnly ? Spacing.lg : Spacing.md }
                ]}
              >
                {!compact && subtitle ? (
                  <FormSheetHero
                    icon={icon}
                    accentColor={accentColor}
                    accentBg={accentBg}
                    subtitle={subtitle}
                  />
                ) : null}

                {isReadOnly && blockIfReadOnly && !isLoading ? (
                  <View style={{ paddingVertical: 20, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: '#F1E9DC', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                      <MaterialCommunityIcons name="lock" size={26} color="#8A8178" />
                    </View>
                    <AppText variant="h3" weight="700" color="#2B2A28" style={{ marginBottom: 8, textAlign: 'center' }}>
                      Access Restricted
                    </AppText>
                    <AppText variant="bodySmall" color="#8A8178" style={{ textAlign: 'center', lineHeight: 18, marginBottom: 24 }}>
                      {"You don't have permission to edit or create this schedule. Please request access from an admin."}
                    </AppText>
                    
                    <View style={{ width: '100%', marginBottom: 10 }}>
                      <CustomButton
                        title="Close"
                        onPress={onClose}
                      />
                    </View>
                  </View>
                ) : (
                  <>
                    <View pointerEvents="auto">
                      {children}
                    </View>

                    {error ? (
                      <View style={{ paddingHorizontal: 4, marginTop: 12 }}>
                        <AppText variant="bodySmall" weight="700" color="#E53935">
                          {error}
                        </AppText>
                      </View>
                    ) : null}
                  </>
                )}
              </ScrollView>

              {onSave && saveLabel && !isReadOnly ? (
                <StickyActionFooter
                  onSave={onSave}
                  saveLabel={saveLabel}
                  saving={saving}
                  saveDisabled={saveDisabled}
                  accentColor={accentColor}
                />
              ) : null}

              {Object.values(overlays)}
            </View>
          </View>
        </KeyboardAvoidingView>
      </SheetOverlayContext.Provider>
    </SafeModal>
  );
}
