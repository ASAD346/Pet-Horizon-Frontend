import React, { useEffect, useState, useRef } from 'react';
import { StyleSheet, View, TouchableOpacity, ActivityIndicator, Platform, Animated } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { Radius } from '@/constants/theme';
import { useActiveWalk } from '@/context/ActiveWalkContext';
import { useAuth } from '@/hooks/useAuth';
import { usePremiumStatus } from '@/hooks/usePremiumStatus';
import { useTabBarLayout } from '@/hooks/useTabBarLayout';
import { completeWalkSchedule } from '@/services/schedules/walkApi';
import { queryClient } from '@/app/_layout';
import { useToast } from '@/hooks/useToast';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppSelector } from '@/redux/store';
import { selectActivePetId } from '@/redux/reducer';
import { cancelTaskNotifications } from '@/lib/push/notificationSetup';

// SVG Circular Progress Ring constants
const RING_SIZE = 44;
const STROKE_WIDTH = 3.5;
const RADIUS = (RING_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ActiveWalkOverlay() {
  const { activeWalk, stopWalk } = useActiveWalk();
  const { token } = useAuth();
  const { isPremium } = usePremiumStatus();
  const { fabBottom } = useTabBarLayout();
  const { showToast } = useToast();
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [forceHidden, setForceHidden] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Entrance slide and fade animations
  const slideAnim = useRef(new Animated.Value(60)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  // Subtle glowing pulse for live active indicator
  const glowOpacity = useRef(new Animated.Value(0.4)).current;

  const activePetId = useAppSelector(selectActivePetId);

  // Reset forceHidden when a new active walk is loaded
  useEffect(() => {
    if (activeWalk) {
      setForceHidden(false);
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          tension: 65,
          friction: 9,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [activeWalk, slideAnim, fadeAnim]);

  useEffect(() => {
    if (activeWalk) {
      setElapsedSeconds(Math.floor((Date.now() - activeWalk.startedAt) / 1000));
      timerRef.current = setInterval(() => {
        setElapsedSeconds(Math.floor((Date.now() - activeWalk.startedAt) / 1000));
      }, 1000);

      // Smooth pulsing glow
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowOpacity, {
            toValue: 0.9,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(glowOpacity, {
            toValue: 0.3,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setElapsedSeconds(0);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [activeWalk, glowOpacity]);

  if (!activeWalk || forceHidden) return null;

  // Only display the overlay if the walk belongs to the currently active pet
  if (activeWalk.petId && activePetId && activeWalk.petId !== activePetId) {
    return null;
  }

  const targetMinutes = activeWalk.targetDuration || 30;
  const targetTotalSeconds = targetMinutes * 60;
  const progressRatio = Math.min(1, elapsedSeconds / targetTotalSeconds);
  const strokeDashoffset = CIRCUMFERENCE * (1 - progressRatio);
  const percentDone = Math.min(100, Math.round(progressRatio * 100));

  const formatTimer = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;

    const pad = (num: number) => String(num).padStart(2, '0');

    if (hrs > 0) {
      return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
    }
    return `${pad(mins)}:${pad(secs)}`;
  };

  const handleComplete = async () => {
    if (busy) return;
    setBusy(true);

    const finalSeconds = elapsedSeconds;
    const scheduleId = activeWalk.scheduleId;
    const minutes = Math.max(1, Math.round(finalSeconds / 60));

    // 1. Instantly hide the banner synchronously
    setForceHidden(true);

    // 2. Instantly clear local interval timers
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    void cancelTaskNotifications(scheduleId).catch(() => {});

    if (token) {
      // Optimistically remove from dashboard query cache to clean up view instantly
      if (activePetId) {
        const now = new Date();
        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        queryClient.setQueryData(['dashboard', activePetId, todayStr], (prev: any) => {
          if (!prev) return prev;
          let updated = { ...prev };
          if (updated.todaySchedules?.walk) {
            updated.todaySchedules = {
              ...updated.todaySchedules,
              walk: (updated.todaySchedules.walk as any[]).filter(
                (item) => item._id !== scheduleId && item.id !== scheduleId
              ),
            };
          }
          if (updated.upcomingTasks) {
            updated.upcomingTasks = (updated.upcomingTasks as any[]).filter(
              (task) => task.id !== scheduleId && task._id !== scheduleId
            );
          }
          const recentActivities = updated.recentActivities ? [...updated.recentActivities] : [];
          recentActivities.unshift({
            _id: `temp-${Date.now()}`,
            activityType: 'Walk',
            note: 'completed Walk',
            createdAt: new Date().toISOString(),
            userId: {
              _id: 'current-user',
              fullName: 'You',
            },
          });
          updated.recentActivities = recentActivities.slice(0, 20);
          return updated;
        });
      }

      const now = new Date();
      const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

      try {
        await completeWalkSchedule(token, scheduleId, {
          status: 'done',
          date: localDate,
          completedAt: new Date().toISOString(),
          duration: minutes,
        });
        showToast('Walk completed successfully! 🐾');
        queryClient.invalidateQueries({ queryKey: ['dashboard'] });
        queryClient.invalidateQueries({ queryKey: ['schedules'] });
        queryClient.invalidateQueries({ queryKey: ['activity-timeline'] });
        await stopWalk().catch(() => {});
      } catch (err: any) {
        // Keep the walk active so the completion can be retried when back online.
        showToast(err?.message || 'Failed to complete walk. Please try again.');
      } finally {
        setBusy(false);
      }
    } else {
      await stopWalk().catch(() => {});
      setBusy(false);
    }
  };

  // Tier Colors Theme Configuration:
  // - Free tier: Deep Navy gradient card, vivid green progress ring, green finish CTA
  // - Premium tier: Rich Dark Emerald & Forest gradient card with Gold progress ring & Gold CTA
  const theme = isPremium
    ? {
        cardBg: ['#0A2419', '#103923'] as const,
        borderColor: 'rgba(212, 160, 23, 0.45)',
        ringTrack: 'rgba(212, 160, 23, 0.2)',
        ringFill: '#F5C842',
        ringCenterBg: 'rgba(212, 160, 23, 0.12)',
        iconColor: '#F5C842',
        titleColor: '#FFFFFF',
        timerColor: '#F5C842',
        subtextColor: 'rgba(255, 255, 255, 0.65)',
        progressFillBg: '#D4A017',
        btnBg: ['#D4A017', '#B8860B'] as const,
        btnTextColor: '#FFFFFF',
        liveDotColor: '#F5C842',
      }
    : {
        cardBg: ['#1A2B4E', '#14223E'] as const,
        borderColor: 'rgba(255, 255, 255, 0.12)',
        ringTrack: 'rgba(255, 255, 255, 0.15)',
        ringFill: '#5CB35D',
        ringCenterBg: 'rgba(92, 179, 93, 0.15)',
        iconColor: '#5CB35D',
        titleColor: '#FFFFFF',
        timerColor: '#FFFFFF',
        subtextColor: 'rgba(255, 255, 255, 0.65)',
        progressFillBg: '#2E7D32',
        btnBg: ['#2E7D32', '#1B5E20'] as const,
        btnTextColor: '#FFFFFF',
        liveDotColor: '#5CB35D',
      };

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.floatingContainer,
        {
          bottom: fabBottom + 4,
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <LinearGradient
        colors={theme.cardBg}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, { borderColor: theme.borderColor }]}
      >
        {/* Top Slim Progress Goal Bar */}
        <View style={styles.topProgressTrack}>
          <View
            style={[
              styles.topProgressFill,
              {
                width: `${percentDone}%`,
                backgroundColor: theme.progressFillBg,
              },
            ]}
          />
        </View>

        <View style={styles.contentRow}>
          {/* Left: SVG Circular Radial Progress Ring */}
          <View style={styles.ringContainer}>
            <Svg width={RING_SIZE} height={RING_SIZE} style={styles.svgRing}>
              {/* Background circle track */}
              <Circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RADIUS}
                stroke={theme.ringTrack}
                strokeWidth={STROKE_WIDTH}
                fill="none"
              />
              {/* Progress stroke */}
              <Circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RADIUS}
                stroke={theme.ringFill}
                strokeWidth={STROKE_WIDTH}
                strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="none"
                transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
              />
            </Svg>

            {/* Inner Center Icon with live pulsing glow */}
            <View style={[styles.innerCircle, { backgroundColor: theme.ringCenterBg }]}>
              <Animated.View style={{ opacity: glowOpacity }}>
                <Ionicons name="paw" size={17} color={theme.iconColor} />
              </Animated.View>
            </View>
          </View>

          {/* Middle: Title, Live Timer and Goal info */}
          <View style={styles.infoCol}>
            <View style={styles.titleRow}>
              <Animated.View
                style={[
                  styles.liveDot,
                  {
                    backgroundColor: theme.liveDotColor,
                    opacity: glowOpacity,
                  },
                ]}
              />
              <AppText
                variant="body"
                weight="700"
                color={theme.titleColor}
                numberOfLines={1}
                style={styles.walkTitle}
              >
                {activeWalk.title || 'Pet Walk'}
              </AppText>
            </View>

            {/* Live Timer Counter & Target Goal */}
            <View style={styles.timerRow}>
              <AppText variant="body" weight="800" color={theme.timerColor} style={styles.timerText}>
                {formatTimer(elapsedSeconds)}
              </AppText>
              <AppText variant="caption" weight="600" color={theme.subtextColor} style={styles.goalText}>
                / {targetMinutes} min ({percentDone}%)
              </AppText>
            </View>
          </View>

          {/* Right: Complete CTA Button */}
          <TouchableOpacity
            style={[styles.completeBtn, busy && styles.btnDisabled]}
            activeOpacity={0.85}
            onPress={handleComplete}
            disabled={busy}
          >
            <LinearGradient
              colors={theme.btnBg}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.btnGradient}
            >
              {busy ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <View style={styles.btnContent}>
                  <Ionicons name="checkmark-circle" size={16} color={theme.btnTextColor} />
                  <AppText variant="caption" weight="800" color={theme.btnTextColor} style={styles.btnText}>
                    Finish
                  </AppText>
                </View>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  floatingContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 999,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1.2,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.28,
        shadowRadius: 10,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  topProgressTrack: {
    width: '100%',
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  topProgressFill: {
    height: '100%',
    borderRadius: 1.5,
  },
  contentRow: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ringContainer: {
    width: RING_SIZE,
    height: RING_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  svgRing: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  innerCircle: {
    width: RING_SIZE - STROKE_WIDTH * 2 - 4,
    height: RING_SIZE - STROKE_WIDTH * 2 - 4,
    borderRadius: (RING_SIZE - STROKE_WIDTH * 2 - 4) / 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoCol: {
    flex: 1,
    justifyContent: 'center',
    marginRight: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  walkTitle: {
    fontSize: 13,
    lineHeight: 17,
    flexShrink: 1,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  timerText: {
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: 0.8,
    fontVariant: ['tabular-nums'],
  },
  goalText: {
    fontSize: 11,
    lineHeight: 15,
  },
  completeBtn: {
    borderRadius: 12,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  btnDisabled: {
    opacity: 0.6,
  },
  btnGradient: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  btnText: {
    fontSize: 12,
    lineHeight: 16,
  },
});
