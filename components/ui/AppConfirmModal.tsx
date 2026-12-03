import React from 'react';
import { Pressable, StyleSheet, View, Animated } from 'react-native';
import { SafeModal } from './SafeModal';
import { AppButton } from './AppButton';
import { AppText } from './AppText';
import { HomeTheme, Radius, Spacing, Palette } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';

interface AppConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary' | 'success';
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

export function AppConfirmModal({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  onConfirm,
  onCancel,
  loading = false,
}: AppConfirmModalProps) {

  const getIconAndColors = () => {
    switch (variant) {
      case 'danger':
        return {
          iconName: 'trash-outline' as const,
          iconColor: '#B4534B',
          iconBg: '#F7E7E4',
          btnBg: '#B4534B',
          btnText: '#FFFDF9',
        };
      case 'warning':
        return {
          iconName: 'alert-circle-outline' as const,
          iconColor: '#8A8178',
          iconBg: '#F3EDE2',
          btnBg: '#1E4D35',
          btnText: '#FFFDF9',
        };
      case 'success':
        return {
          iconName: 'checkmark-circle-outline' as const,
          iconColor: '#1E4D35',
          iconBg: '#E3EFE6',
          btnBg: '#1E4D35',
          btnText: '#FFFDF9',
        };
      case 'primary':
      default:
        return {
          iconName: 'information-circle-outline' as const,
          iconColor: '#1E4D35',
          iconBg: '#E3EFE6',
          btnBg: '#1E4D35',
          btnText: '#FFFDF9',
        };
    }
  };

  const { iconName, iconColor, iconBg, btnBg, btnText } = getIconAndColors();

  const scaleAnim = React.useRef(new Animated.Value(0.85)).current;
  const opacityAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (visible) {
      scaleAnim.setValue(0.85);
      opacityAnim.setValue(0);
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 120,
          friction: 9,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, scaleAnim, opacityAnim]);

  return (
    <SafeModal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.overlay} onPress={onCancel}>
        <Animated.View
          style={[
            styles.card,
            {
              transform: [{ scale: scaleAnim }],
              opacity: opacityAnim,
            },
          ]}
        >
          <Pressable style={{ width: '100%', alignItems: 'center' }} onPress={(e) => e.stopPropagation()}>
            <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>
              <Ionicons name={iconName} size={30} color={iconColor} />
            </View>

            <AppText variant="h3" weight="700" color="#2B2A28" style={styles.title}>
              {title}
            </AppText>
            <AppText variant="body" color="#8A8178" style={styles.message}>
              {message}
            </AppText>

            <View style={styles.buttonRow}>
              <AppButton
                title={cancelLabel}
                onPress={onCancel}
                variant="outline"
                disabled={loading}
                style={styles.flexButton}
              />
              <AppButton
                title={confirmLabel}
                onPress={onConfirm}
                loading={loading}
                style={[styles.flexButton, { backgroundColor: btnBg }]}
                textStyle={{ color: btnText }}
              />
            </View>
          </Pressable>
        </Animated.View>
      </Pressable>
    </SafeModal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 35, 28, 0.42)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFDF9',
    borderRadius: 22,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.lg,
    alignItems: 'center',
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  message: {
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.lg,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
  },
  flexButton: {
    flex: 1,
  },
});
