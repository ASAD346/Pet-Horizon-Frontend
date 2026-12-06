import React, { useCallback, useEffect, useRef } from 'react';
import {
  Animated,
  PanResponder,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { Spacing } from '@/constants/theme';
import { hideToastAction } from '@/redux/action';
import { selectToastMessage, selectToastType } from '@/redux/reducer';
import { useAppDispatch, useAppSelector } from '@/redux/store';

/**
 * Global toast overlay.
 *
 * Renders as a top-level absolute overlay with pointerEvents="box-none" so that:
 * 1. Background touches pass 100% through to whatever is underneath (buttons, tabs, sheets remain fully interactive).
 * 2. The toast card itself responds to swipe-up and tap gestures to dismiss immediately.
 * 3. Automatically slides out after 3 seconds.
 */
// Track open SafeModals so strictly ONE ToastHost renders at any time:
// the topmost open SafeModal when any modal is visible, or the root ToastHost otherwise.
const openModalStack: string[] = [];
const modalStackListeners = new Set<() => void>();

function notifyModalStackListeners() {
  modalStackListeners.forEach((fn) => fn());
}

export function registerOpenModal(id: string) {
  if (!openModalStack.includes(id)) {
    openModalStack.push(id);
    notifyModalStackListeners();
  }
}

export function unregisterOpenModal(id: string) {
  const idx = openModalStack.indexOf(id);
  if (idx !== -1) {
    openModalStack.splice(idx, 1);
    notifyModalStackListeners();
  }
}

function useTopModalId(): string | null {
  const [topId, setTopId] = React.useState<string | null>(
    openModalStack.length > 0 ? openModalStack[openModalStack.length - 1] : null,
  );

  useEffect(() => {
    const sync = () => {
      setTopId(openModalStack.length > 0 ? openModalStack[openModalStack.length - 1] : null);
    };
    sync();
    modalStackListeners.add(sync);
    return () => {
      modalStackListeners.delete(sync);
    };
  }, []);

  return topId;
}

interface ToastHostProps {
  inModal?: boolean;
  modalId?: string;
}

export function ToastHost({ inModal = false, modalId }: ToastHostProps = {}) {
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const message = useAppSelector(selectToastMessage);
  const type = useAppSelector(selectToastType);
  const topModalId = useTopModalId();

  // Only ONE ToastHost should render visually:
  // - Root ToastHost renders only when no SafeModal is open (topModalId === null)
  // - Modal ToastHost renders only if it belongs to the topmost open SafeModal
  const isActiveHost = inModal
    ? Boolean(modalId && topModalId === modalId)
    : topModalId === null;

  const translateY = useRef(new Animated.Value(-150)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismissToast = useCallback((velocity?: number) => {
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }

    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -150,
        duration: velocity ? Math.max(120, 220 - Math.abs(velocity) * 40) : 220,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        dispatch(hideToastAction());
      }
    });
  }, [dispatch, opacity, translateY]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dy) > 3;
      },
      onPanResponderGrant: () => {
        if (hideTimer.current) {
          clearTimeout(hideTimer.current);
          hideTimer.current = null;
        }
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy < 0) {
          translateY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        // Dismiss if swiped up or tapped
        const isSwipeUp = gestureState.dy < -15 || gestureState.vy < -0.3;
        const isTap = Math.abs(gestureState.dx) < 8 && Math.abs(gestureState.dy) < 8;

        if (isSwipeUp || isTap) {
          dismissToast(gestureState.vy);
        } else {
          // Snap back into place and restart 3s auto-dismiss timer
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 4,
          }).start();

          if (!inModal) {
            hideTimer.current = setTimeout(() => {
              dismissToast();
            }, 3000);
          }
        }
      },
    })
  ).current;

  useEffect(() => {
    if (!message) {
      translateY.setValue(-150);
      opacity.setValue(0);
      return undefined;
    }

    if (hideTimer.current) clearTimeout(hideTimer.current);

    // Reset position before animating in
    translateY.setValue(-150);
    opacity.setValue(0);

    // Slide down + fade in
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 15,
        stiffness: 140,
        mass: 0.8,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    if (!inModal) {
      hideTimer.current = setTimeout(() => {
        dismissToast();
      }, 3000);
    }

    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [message, inModal, translateY, opacity, dismissToast]);

  if (!message || !isActiveHost) {
    return null;
  }

  const topOffset =
    inModal && Platform.OS === 'android'
      ? 12
      : Math.max(insets.top, 12);

  // --- colour theme per type ---
  let title = 'Pet Horizon';
  let badgeColor = '#2D9D6E';

  if (type === 'error') {
    title = 'Alert';
    badgeColor = '#B4534B';
  } else if (type === 'success') {
    title = 'Success';
  } else if (type === 'info') {
    title = 'Info';
  }

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <Animated.View
        {...panResponder.panHandlers}
          style={[
            styles.toastContainer,
            {
              opacity,
              transform: [{ translateY }],
              top: topOffset,
            },
          ]}
      >
        <View style={styles.notificationCard}>
          <View style={styles.headerRow}>
            <View style={[styles.statusDot, { backgroundColor: badgeColor }]} />
            <AppText variant="bodySmall" weight="600" color="#2B2A28" style={styles.titleText}>
              {title}
            </AppText>
            <Ionicons name="chevron-up" size={14} color="#B9AFA2" />
          </View>
          <AppText variant="caption" weight="500" color="#6B6257" style={styles.bodyText}>
            {message}
          </AppText>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999999,
    elevation: 999999,
  },
  toastContainer: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    alignItems: 'center',
    zIndex: 999999,
    elevation: 999999,
  },
  notificationCard: {
    width: '100%',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFDF9',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E1D7C7',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  titleText: {
    flex: 1,
    fontSize: 13,
  },
  bodyText: {
    fontSize: 12,
    lineHeight: 16,
  },
});
