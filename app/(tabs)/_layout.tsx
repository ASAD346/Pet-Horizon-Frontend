import { Tabs } from 'expo-router';
import React from 'react';
import { StyleSheet, View, Text, Platform, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';

import { useAuth } from '@/hooks/useAuth';
import { ContextGuard } from '@/components/shared/ContextGuard';

type TabConfig = {
  label: string;
  activeIcon: React.ComponentProps<typeof Ionicons>['name'];
  inactiveIcon: React.ComponentProps<typeof Ionicons>['name'];
};

const TAB_CONFIGS: Record<string, TabConfig> = {
  index: {
    label: 'Home',
    activeIcon: 'home',
    inactiveIcon: 'home-outline',
  },
  explore: {
    label: 'Schedule',
    activeIcon: 'calendar',
    inactiveIcon: 'calendar-outline',
  },
  community: {
    label: 'Family',
    activeIcon: 'people',
    inactiveIcon: 'people-outline',
  },
  wallet: {
    label: 'Expenses',
    activeIcon: 'cash',
    inactiveIcon: 'cash-outline',
  },
  profile: {
    label: 'Profile',
    activeIcon: 'person',
    inactiveIcon: 'person-outline',
  },
};

function MyCustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const isPremium = user?.premiumStatus === 'premium';
  const sideOffset = Math.max(insets.left, insets.right, 14);

  const activeColor = '#2D9D6E';
  const inactiveColor = '#8A958C';
  const barBgColor = '#EDF2EA';
  const borderColor = 'rgba(45, 157, 110, 0.10)';

  return (
    <>
      <LinearGradient
        colors={['rgba(237, 242, 234, 0)', '#EDF2EA', '#EDF2EA']}
        locations={[0, 0.55, 1]}
        style={styles.bottomFade}
        pointerEvents="none"
      />
      <View style={[
        styles.tabBarContainer,
        {
          backgroundColor: '#FFFDF9',
          borderColor,
          bottom: Math.max(insets.bottom + 8, 16),
          left: sideOffset,
          right: sideOffset,
        }
      ]}>
      <View style={styles.tabBarInner}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;
          const config = TAB_CONFIGS[route.name] || {
            label: route.name,
            activeIcon: 'help-circle',
            inactiveIcon: 'help-circle-outline',
          };

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          // Standard tabs
          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              onPress={onPress}
              onLongPress={onLongPress}
              activeOpacity={0.7}
              style={styles.tabButton}
            >
              <View style={styles.iconCircle}>
                {isFocused && <View pointerEvents="none" style={styles.iconCircleActiveBg} />}
                <Ionicons
                  name={isFocused ? config.activeIcon : config.inactiveIcon}
                  size={19}
                  color={isFocused ? '#F4EBDD' : inactiveColor}
                />
              </View>
              <Text style={[
                styles.tabLabel,
                {
                  color: isFocused ? '#2D9D6E' : inactiveColor,
                  fontWeight: isFocused ? '700' : '500',
                }
              ]}>
                {config.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      </View>
    </>
  );
}

export default function TabLayout() {
  const { user } = useAuth();
  const isPremium = user?.premiumStatus === 'premium';
  const barBgColor = '#EDF2EA';

  return (
    <ContextGuard>
      <Tabs
        tabBar={(props) => <MyCustomTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          lazy: false,
          sceneStyle: {
            backgroundColor: barBgColor,
          },
        }}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="explore" />
        <Tabs.Screen name="community" />
        <Tabs.Screen name="wallet" />
        <Tabs.Screen name="profile" />
      </Tabs>
    </ContextGuard>
  );
}

const styles = StyleSheet.create({
  bottomFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 84,
  },
  tabBarContainer: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 10,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'visible',
    ...Platform.select({
      ios: {
        shadowColor: '#2B241C',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
      },
      android: { elevation: 2 },
    }),
  },
  tabBarInner: {
    flexDirection: 'row',
    height: 58,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 6,
  },
  tabButton: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 44,
    height: 28,
    borderRadius: 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleActiveBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#2D9D6E',
    borderRadius: 10,
  },
  activeDot: {
    position: 'absolute',
    bottom: -4,
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  tabLabel: {
    fontSize: 9.5,
    marginTop: 2,
    letterSpacing: 0.1,
  },
  fabWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    height: '100%',
  },
  fabOuter: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -42,
    ...Platform.select({
      ios: {
        shadowColor: '#2B2A28',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.16,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  fabInner: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabLabel: {
    marginTop: 10,
  },
});
