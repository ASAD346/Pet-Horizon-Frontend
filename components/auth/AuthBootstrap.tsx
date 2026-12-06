import { useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '@/redux/store';
import { bootstrapAuth } from '@/redux/action';
import { selectActivePetId, selectAuthToken, selectAuthUser, selectIsBootstrapping } from '@/redux/reducer';
import { useQueryClient } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import { useTimezone } from '@/hooks/useTimezone';
import { useLocalization } from '@/hooks/useLocalization';
import { runServerConnectionTest } from '@/lib/api/connectionTest';
import { fetchUnifiedDashboard } from '@/services/dashboard/dashboardApi';
import { loadExistingSchedules } from '@/lib/schedule/loadSchedules';
import {
  fetchCaretakers,
  fetchDelegationTasks,
  fetchFamilyGoalsAndStats,
} from '@/services/family/delegationApi';
import { fetchExpenses } from '@/services/expense/expenseApi';
import { getExpenseTimestamp, mapExpenseToTransaction } from '@/lib/expense/expenseMappers';

export function AuthBootstrap() {
  const { timezone } = useTimezone();
  const { currency } = useLocalization();
  const dispatch = useAppDispatch();
  const token = useAppSelector(selectAuthToken);
  const user = useAppSelector(selectAuthUser);
  const activePetId = useAppSelector(selectActivePetId);
  const isBootstrapping = useAppSelector(selectIsBootstrapping);
  const queryClient = useQueryClient();
  const hasBootstrapped = useRef(false);
  const prevTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (hasBootstrapped.current) return;
    hasBootstrapped.current = true;
    dispatch(bootstrapAuth());
    void runServerConnectionTest();
  }, [dispatch]);

  const hasHiddenSplash = useRef(false);

  useEffect(() => {
    if (isBootstrapping || hasHiddenSplash.current) return;
    hasHiddenSplash.current = true;

    const petId = activePetId || user?.activePetId;
    if (!token || !petId || petId === 'fallback-pet-id-123') {
      void SplashScreen.hideAsync();
      return;
    }

    const now = new Date();
    const localDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const preload = Promise.allSettled([
      queryClient.prefetchQuery({
        queryKey: ['dashboard', petId, localDateStr],
        queryFn: () => fetchUnifiedDashboard(token, localDateStr, petId),
      }),
      queryClient.prefetchQuery({
        queryKey: ['schedules', petId],
        queryFn: () =>
          loadExistingSchedules(token, petId, {
            groomingVisible: true,
            disabledCategories: [],
          }),
      }),
      queryClient.prefetchQuery({
        queryKey: ['familyDelegation', petId, localDateStr],
        queryFn: async () => {
          const [tasks, caretakers, goalStats] = await Promise.all([
            fetchDelegationTasks(token, petId, localDateStr),
            fetchCaretakers(token, petId),
            fetchFamilyGoalsAndStats(token, petId).catch(() => null),
          ]);
          return { tasks, caretakers, goalStats };
        },
      }),
      queryClient.prefetchQuery({
        queryKey: ['expenses', petId, currentMonth, currency],
        queryFn: async () => {
          const rows = await fetchExpenses(token, petId, currentMonth);
          return rows
            .map((row) => mapExpenseToTransaction(row, timezone, currency))
            .sort((a, b) => getExpenseTimestamp(b) - getExpenseTimestamp(a));
        },
      }),
    ]);

    const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
    void Promise.race([preload, timeout]).finally(() => {
      void SplashScreen.hideAsync();
    });
  }, [isBootstrapping, token, activePetId, user?.activePetId, currency, timezone, queryClient]);

  useEffect(() => {
    if (prevTokenRef.current !== token) {
      if (prevTokenRef.current !== null || token !== null) {
        queryClient.clear();
      }
      prevTokenRef.current = token;
    }
  }, [token, queryClient]);

  return null;
}

