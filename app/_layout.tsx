import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppStatusBar } from '@/components/ui/AppStatusBar';
import 'react-native-reanimated';
import { AuthBootstrap } from '@/components/auth/AuthBootstrap';
import { PushNotificationRegistrar } from '@/components/PushNotificationRegistrar';
import * as NavigationBar from 'expo-navigation-bar';
import { ToastHost } from '@/components/ui/ToastHost';
import { UpgradePromptHost } from '@/components/ui/UpgradePromptHost';
import { AnimatedSplashOverlay } from '@/components/ui/AnimatedSplashOverlay';
import { ensureNotificationHandler } from '@/lib/push/notificationSetup';
import { store } from '@/redux/store';
import { useColorScheme } from '../hooks/use-color-scheme';
import { AppState, LogBox, Platform } from 'react-native';
import React, { useEffect } from 'react';
import { NotificationProvider, useNotificationStore } from '@/context/NotificationContext';
import { useAuth } from '@/hooks/useAuth';
import { useAdaptiveScreenOrientation } from '@/hooks/useAdaptiveScreenOrientation';
import { ActiveWalkProvider } from '@/context/ActiveWalkContext';
import { ActiveWalkOverlay } from '@/components/home/ActiveWalkOverlay';

import { QueryClient, QueryClientProvider, keepPreviousData } from '@tanstack/react-query';
import { runSecurityGuards } from '@/lib/security/guards';

runSecurityGuards();
void ensureNotificationHandler();

// Expo Go cannot do remote push; hide the noisy dev warning (and its overlay).
LogBox.ignoreLogs(['expo-notifications: Android Push notifications']);

// Prevent the native splash screen from automatically hiding
void SplashScreen.preventAutoHideAsync();

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false, // In React Native, window focus behaviors differ, managed manually via focus hooks
      staleTime: 1000 * 60 * 5, // 5 minutes stale time
      gcTime: 1000 * 60 * 60 * 24, // Keep cached data in memory for 24h for instant navigation
      placeholderData: keepPreviousData,
    },
  },
});

function InnerLayout() {
  useAdaptiveScreenOrientation();
  const colorScheme = useColorScheme();
  const { token, isBootstrapping } = useAuth();
  const { syncWithServer } = useNotificationStore();

  useEffect(() => {
    if (Platform.OS === 'android') {
      // Edge-to-edge: make system navigation bar transparent and keep icons dark.
      NavigationBar.setPositionAsync('absolute').catch(() => {});
      NavigationBar.setBackgroundColorAsync('transparent').catch(() => {});
      NavigationBar.setButtonStyleAsync('dark').catch(() => {});
    }
  }, []);

  useEffect(() => {
    // Initial sync
    if (token) {
      syncWithServer(token).catch(() => {});
    }
  }, [token, syncWithServer]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active' && token) {
        syncWithServer(token).catch(() => {});
      }
    });
    return () => subscription.remove();
  }, [token, syncWithServer]);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <PushNotificationRegistrar />
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="auth/login" options={{ headerShown: false }} />
        <Stack.Screen name="auth/signup" options={{ headerShown: false }} />
        <Stack.Screen name="auth/forgot-password" options={{ headerShown: false }} />
        <Stack.Screen name="pet/register" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="profile" options={{ headerShown: false }} />
        <Stack.Screen name="invite/[token]" options={{ headerShown: false }} />
        <Stack.Screen name="notifications" options={{ headerShown: false }} />
        <Stack.Screen name="schedule-history" options={{ headerShown: false }} />
        <Stack.Screen name="activity-history" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal', headerShown: true }} />
      </Stack>
      <AppStatusBar />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <NotificationProvider>
            <ActiveWalkProvider>
              <AuthBootstrap />
              <InnerLayout />
              <ToastHost />
              <UpgradePromptHost />
              <AnimatedSplashOverlay />
            </ActiveWalkProvider>
          </NotificationProvider>
        </SafeAreaProvider>
      </QueryClientProvider>
    </Provider>
  );
}
