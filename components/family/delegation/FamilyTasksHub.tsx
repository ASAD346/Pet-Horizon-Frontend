import React, { useState, useCallback, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, Platform, ScrollView } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { MascotView } from '@/components/ui/MascotView';
import { Palette, Radius, Spacing } from '@/constants/theme';
import { TeamGoalCard } from './TeamGoalCard';
import { ActiveSwapBanner } from './ActiveSwapBanner';
import { DoubleCareBanner } from './DoubleCareBanner';
import { DelegationTaskCard } from './DelegationTaskCard';
import { HouseholdLeaderboard } from './HouseholdLeaderboard';
import { SwapRequestSheet } from './SwapRequestSheet';
import { FlexibleWindowPickerModal } from './FlexibleWindowPickerModal';
import { AssignMemberModal } from './AssignMemberModal';
import { CompleteTaskModal } from './CompleteTaskModal';
import { EditGoalsModal } from './EditGoalsModal';
import { useToast } from '@/hooks/useToast';
import {
  fetchCaretakers,
  fetchDelegationTasks,
  updateTaskWindowApi,
  assignTaskApi,
  requestSwapApi,
  acceptSwapApi,
  acquireLockApi,
  completeTaskApi,
  fetchFamilyGoalsAndStats,
  updateFamilyGoalsApi,
} from '@/services/family/delegationApi';
import type {
  DelegationTask,
  FamilyCaretaker,
  FamilyGoalStats,
  TimeWindowConfig,
  TimingMode,
} from '@/types/delegation';

interface FamilyTasksHubProps {
  token: string | null;
  petId: string | null;
  currentUserId?: string;
  isOwner?: boolean;
  isPremium?: boolean;
  familyName?: string;
  memberCount?: number;
  onUpgradePress?: () => void;
  onInvitePress?: () => void;
}

type FilterTab = 'all' | 'mine' | 'unassigned';

const CHORES_PAGE_SIZE = 8;

export function FamilyTasksHub({
  token,
  petId,
  currentUserId,
  isOwner = false,
  isPremium = false,
  familyName = 'Household',
  memberCount = 1,
  onUpgradePress,
  onInvitePress,
}: FamilyTasksHubProps) {
  const { showToast, showErrorToast } = useToast();
  const queryClient = useQueryClient();
  const now = new Date();
  const localDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const delegationKey = useMemo(() => ['familyDelegation', petId, localDateStr] as const, [petId, localDateStr]);

  const [filter, setFilter] = useState<FilterTab>('all');
  const [currentPage, setCurrentPage] = useState(1);

  const handleFilterChange = useCallback((nextFilter: FilterTab) => {
    setFilter(nextFilter);
    setCurrentPage(1);
  }, []);

  const { data: delegationData } = useQuery({
    queryKey: delegationKey,
    enabled: Boolean(token && petId),
    staleTime: 1000 * 60 * 2,
    refetchInterval: 30000,
    queryFn: async () => {
      const [fetchedTasks, fetchedCaretakers, fetchedStats] = await Promise.all([
        fetchDelegationTasks(token!, petId!, localDateStr),
        fetchCaretakers(token!, petId!),
        fetchFamilyGoalsAndStats(token!, petId!).catch(() => null),
      ]);
      return {
        tasks: fetchedTasks,
        caretakers: fetchedCaretakers,
        goalStats: fetchedStats,
      };
    },
  });

  const tasks = delegationData?.tasks ?? [];
  const caretakers = delegationData?.caretakers ?? [];
  const goalStats = delegationData?.goalStats ?? null;

  const setTasks = useCallback(
    (updater: (prev: DelegationTask[]) => DelegationTask[]) => {
      queryClient.setQueryData<{
        tasks: DelegationTask[];
        caretakers: FamilyCaretaker[];
        goalStats: FamilyGoalStats | null;
      }>(delegationKey, (old) => (old ? { ...old, tasks: updater(old.tasks) } : old));
    },
    [queryClient, delegationKey]
  );

  const loadData = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: delegationKey });
  }, [queryClient, delegationKey]);

  // Active modal states
  const [selectedTask, setSelectedTask] = useState<DelegationTask | null>(null);
  const [swapModalVisible, setSwapModalVisible] = useState(false);
  const [windowModalVisible, setWindowModalVisible] = useState(false);
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [completeModalVisible, setCompleteModalVisible] = useState(false);
  const [editGoalsModalVisible, setEditGoalsModalVisible] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Derived arrays
  const pendingSwaps = useMemo(
    () => tasks.filter((t) => t.activeSwap?.isRequested && t.activeSwap?.status === 'pending'),
    [tasks]
  );

  const activeLocks = useMemo(
    () =>
      tasks
        .filter((t) => t.isLockedByOther && t.inProgressLock?.isLocked)
        .map((t) => ({ taskTitle: t.title || t.category, lock: t.inProgressLock })),
    [tasks]
  );

  const myTasksCount = useMemo(
    () => tasks.filter((t) => t.assignment?.userId === currentUserId).length,
    [tasks, currentUserId]
  );

  const unassignedTasksCount = useMemo(
    () => tasks.filter((t) => !t.assignment?.userId).length,
    [tasks]
  );

  const filteredTasks = useMemo(() => {
    const base =
      filter === 'mine'
        ? tasks.filter((t) => t.assignment?.userId === currentUserId)
        : filter === 'unassigned'
          ? tasks.filter((t) => !t.assignment?.userId)
          : tasks;

    const getTs = (t: DelegationTask) => {
      const anyT = t as any;
      const raw = t.completion?.completedAt || anyT.updatedAt || anyT.createdAt;
      const parsed = raw ? new Date(raw).getTime() : NaN;
      return Number.isFinite(parsed) ? parsed : 0;
    };

    return [...base].sort((a, b) => {
      const aDone = a.completion?.isCompleted ? 1 : 0;
      const bDone = b.completion?.isCompleted ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      return getTs(b) - getTs(a);
    });
  }, [tasks, filter, currentUserId]);

  // Actions
  const handleAssignMember = async (targetUserId: string | null) => {
    if (!token || !petId || !selectedTask) return;
    const targetTask = selectedTask;
    const prevSnapshot = tasks;
    const assignee = targetUserId
      ? caretakers.find((c) => c.userId === targetUserId)
      : null;

    setTasks((prev) =>
      prev.map((t) =>
        t._id === targetTask._id
          ? {
              ...t,
              assignment: {
                userId: targetUserId,
                name: assignee?.name || (targetUserId ? 'Family Member' : 'Open to Family'),
                avatarUrl: assignee?.avatarUrl || '',
              },
              isMyTask: Boolean(currentUserId && targetUserId === currentUserId),
            }
          : t
      )
    );
    setAssignModalVisible(false);
    setSelectedTask(null);
    showToast(targetUserId ? 'Chore assigned successfully!' : 'Chore is now open to all members.');

    try {
      const updated = await assignTaskApi(token, petId, targetTask._id, targetUserId);
      setTasks((prev) => prev.map((t) => (t._id === updated._id ? { ...t, ...updated } : t)));
    } catch (err: any) {
      setTasks(() => prevSnapshot);
      showErrorToast(err?.message || 'Failed to assign chore');
    }
  };

  const handleTakeChore = async (task: DelegationTask) => {
    if (!token || !petId || !currentUserId) return;
    const prevSnapshot = tasks;
    const me = caretakers.find((c) => c.userId === currentUserId);

    setTasks((prev) =>
      prev.map((t) =>
        t._id === task._id
          ? {
              ...t,
              assignment: {
                userId: currentUserId,
                name: me?.name || 'You',
                avatarUrl: me?.avatarUrl || '',
              },
              isMyTask: true,
            }
          : t
      )
    );
    showToast('You took this chore! 🐾');

    try {
      const updated = await assignTaskApi(token, petId, task._id, currentUserId);
      setTasks((prev) => prev.map((t) => (t._id === updated._id ? { ...t, ...updated } : t)));
    } catch (err: any) {
      setTasks(() => prevSnapshot);
      showErrorToast(err?.message || 'Failed to take chore');
    }
  };

  const handleSendSwapRequest = async (targetUserId: string | null, note: string) => {
    if (!token || !petId || !selectedTask) return;
    const targetTask = selectedTask;
    const prevSnapshot = tasks;

    setTasks((prev) =>
      prev.map((t) =>
        t._id === targetTask._id
          ? {
              ...t,
              activeSwap: {
                ...(t.activeSwap || {}),
                isRequested: true,
                status: 'pending',
                note,
              } as any,
            }
          : t
      )
    );
    setSwapModalVisible(false);
    setSelectedTask(null);
    showToast('Swap request sent to household!');

    try {
      const updated = await requestSwapApi(token, petId, targetTask._id, { targetUserId, note });
      setTasks((prev) => prev.map((t) => (t._id === updated._id ? { ...t, ...updated } : t)));
    } catch (err: any) {
      setTasks(() => prevSnapshot);
      showErrorToast(err?.message || 'Failed to send swap request');
    }
  };

  const handleAcceptSwap = async (task: DelegationTask) => {
    if (!token || !petId) return;
    try {
      const updated = await acceptSwapApi(token, petId, task._id);
      setTasks((prev) => prev.map((t) => (t._id === updated._id ? { ...t, ...updated } : t)));
      showToast('You accepted the swap! Task assigned to you. 🎉');
      loadData();
    } catch (err: any) {
      showErrorToast(err?.message || 'Failed to accept swap');
    }
  };

  const handleSaveWindow = async (timingMode: TimingMode, exactTime: string, window: TimeWindowConfig) => {
    if (!token || !petId || !selectedTask) return;
    setActionLoading(true);
    try {
      const updated = await updateTaskWindowApi(token, petId, selectedTask._id, { timingMode, exactTime, window });
      setTasks((prev) => prev.map((t) => (t._id === updated._id ? { ...t, ...updated } : t)));
      setWindowModalVisible(false);
      setSelectedTask(null);
      showToast('Timing window updated!');
    } catch (err: any) {
      showErrorToast(err?.message || 'Failed to update window');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStartComplete = async (task: DelegationTask) => {
    if (!token || !petId) return;
    setSelectedTask(task);

    // Try to acquire 10-minute in-progress lock
    try {
      await acquireLockApi(token, petId, task._id);
    } catch (err: any) {
      if (err?.status === 409) {
        showErrorToast(err.message);
        return;
      }
    }

    setCompleteModalVisible(true);
  };

  const handleFinishComplete = async (
    walkMetrics?: { durationMinutes: number; distanceKm: number },
    notes?: string
  ) => {
    if (!token || !petId || !selectedTask) return;
    const targetTask = selectedTask;
    const prevSnapshot = tasks;
    const nowIso = new Date().toISOString();
    const me = caretakers.find((c) => c.userId === currentUserId);

    setTasks((prev) =>
      prev.map((t) =>
        t._id === targetTask._id
          ? {
              ...t,
              completion: {
                isCompleted: true,
                completedAt: nowIso,
                performedBy: {
                  userId: currentUserId || '',
                  name: me?.name || 'You',
                  avatarUrl: me?.avatarUrl || '',
                },
                wasCovered: Boolean(
                  t.assignment?.userId && currentUserId && t.assignment.userId !== currentUserId
                ),
                notes: notes || '',
              },
              updatedAt: nowIso,
            } as any
          : t
      )
    );
    setCompleteModalVisible(false);
    setSelectedTask(null);
    showToast('Chore completed & logged for the family! 🎉');

    try {
      const updated = await completeTaskApi(token, petId, targetTask._id, { walkMetrics, notes, status: 'done' });
      setTasks((prev) =>
        prev.map((t) => (t._id === updated._id ? { ...t, ...updated, updatedAt: (updated as any).updatedAt || nowIso } : t))
      );
      loadData();
    } catch (err: any) {
      setTasks(() => prevSnapshot);
      showErrorToast(err?.message || 'Failed to complete chore');
    }
  };

  const handleSaveGoals = async (goals: { weeklyTargetMinutes: number; weeklyTargetKm: number; dailyMinimumWalkCount: number }) => {
    if (!token || !petId) return;
    setActionLoading(true);
    try {
      await updateFamilyGoalsApi(token, petId, goals);
      setEditGoalsModalVisible(false);
      showToast('Walking goals updated!');
      loadData();
    } catch (err: any) {
      showErrorToast(err?.message || 'Failed to update goals');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeaderRow}>
        <AppText variant="body" weight="700" color="#2B2A28" style={styles.sectionTitle}>
          Daily Chores
        </AppText>
        <AppText variant="caption" weight="500" color="#8A8178">
          {tasks.length} {tasks.length === 1 ? 'chore' : 'chores'}
        </AppText>
      </View>

      {/* Active Swap Callout */}
      <ActiveSwapBanner pendingSwaps={pendingSwaps} onAcceptSwap={handleAcceptSwap} />

      {/* Double Care Real-Time Lock Banner */}
      <DoubleCareBanner locks={activeLocks} />

      {/* Sleek Filter Tabs Bar (shown only when chores exist) */}
      {tasks.length > 0 ? (
        <View style={styles.filterBarContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScrollContent}
        >
          <TouchableOpacity
            style={[styles.filterChip, filter === 'all' && styles.filterChipActive]}
            onPress={() => handleFilterChange('all')}
            activeOpacity={0.75}
          >
            <AppText
              variant="caption"
              weight={filter === 'all' ? '700' : '500'}
              color={filter === 'all' ? '#2D9D6E' : '#8A8178'}
              numberOfLines={1}
            >
              All Chores
            </AppText>
            <AppText
              variant="caption"
              weight={filter === 'all' ? '700' : '500'}
              color={filter === 'all' ? '#2D9D6E' : '#B9AFA2'}
              style={styles.badgeText}
              numberOfLines={1}
            >
              {tasks.length}
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, filter === 'mine' && styles.filterChipActive]}
            onPress={() => handleFilterChange('mine')}
            activeOpacity={0.75}
          >
            <AppText
              variant="caption"
              weight={filter === 'mine' ? '700' : '500'}
              color={filter === 'mine' ? '#2D9D6E' : '#8A8178'}
              numberOfLines={1}
            >
              My Tasks
            </AppText>
            <AppText
              variant="caption"
              weight={filter === 'mine' ? '700' : '500'}
              color={filter === 'mine' ? '#2D9D6E' : '#B9AFA2'}
              style={styles.badgeText}
              numberOfLines={1}
            >
              {myTasksCount}
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, filter === 'unassigned' && styles.filterChipActive]}
            onPress={() => handleFilterChange('unassigned')}
            activeOpacity={0.75}
          >
            <AppText
              variant="caption"
              weight={filter === 'unassigned' ? '700' : '500'}
              color={filter === 'unassigned' ? '#2D9D6E' : '#8A8178'}
              numberOfLines={1}
            >
              Unassigned
            </AppText>
            <AppText
              variant="caption"
              weight={filter === 'unassigned' ? '700' : '500'}
              color={filter === 'unassigned' ? '#2D9D6E' : '#B9AFA2'}
              style={styles.badgeText}
              numberOfLines={1}
            >
              {unassignedTasksCount}
            </AppText>
          </TouchableOpacity>
        </ScrollView>
      </View>
      ) : null}

      {/* Task Cards List */}
      {filteredTasks.length > 0 ? (() => {
        const totalPages = Math.max(1, Math.ceil(filteredTasks.length / CHORES_PAGE_SIZE));
        const safePage = Math.min(currentPage, totalPages);
        const startIdx = (safePage - 1) * CHORES_PAGE_SIZE;
        const pageTasks = filteredTasks.slice(startIdx, startIdx + CHORES_PAGE_SIZE);

        return (
          <>
            {pageTasks.map((task) => (
              <DelegationTaskCard
                key={task._id}
                task={task}
                currentUserId={currentUserId}
                onAssignPress={(t) => {
                  setSelectedTask(t);
                  setAssignModalVisible(true);
                }}
                onWindowPress={(t) => {
                  setSelectedTask(t);
                  setWindowModalVisible(true);
                }}
                onSwapPress={(t) => {
                  setSelectedTask(t);
                  setSwapModalVisible(true);
                }}
                onTakeChorePress={handleTakeChore}
                onCompletePress={handleStartComplete}
              />
            ))}
            {totalPages > 1 ? (
              <View style={styles.paginationBar}>
                <TouchableOpacity
                  style={styles.pageNavBtn}
                  onPress={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="chevron-back"
                    size={15}
                    color={safePage <= 1 ? '#C5BBAE' : '#2F6B4F'}
                  />
                  <AppText
                    variant="caption"
                    weight="600"
                    color={safePage <= 1 ? '#C5BBAE' : '#2F6B4F'}
                  >
                    Prev
                  </AppText>
                </TouchableOpacity>

                <AppText variant="caption" weight="600" color="#8A8178">
                  {`Page ${safePage} of ${totalPages}`}
                </AppText>

                <TouchableOpacity
                  style={styles.pageNavBtn}
                  onPress={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  activeOpacity={0.7}
                >
                  <AppText
                    variant="caption"
                    weight="600"
                    color={safePage >= totalPages ? '#C5BBAE' : '#2F6B4F'}
                  >
                    Next
                  </AppText>
                  <Ionicons
                    name="chevron-forward"
                    size={15}
                    color={safePage >= totalPages ? '#C5BBAE' : '#2F6B4F'}
                  />
                </TouchableOpacity>
              </View>
            ) : null}
          </>
        );
      })() : (
        <View style={styles.emptyState}>
          <MascotView mascot="family_chores" size={120} />
          <AppText variant="body" weight="700" color="#2B2A28" style={styles.emptyTitle}>
            No Shared Chores Yet
          </AppText>
          <AppText variant="bodySmall" color="#8A8178" style={styles.emptySubtitle}>
            Coordinate household handoffs, claim open pet duties, and swap coverage with your care team.
          </AppText>

          <View style={styles.previewPillsRow}>
            {(['Claim Duties', 'Assign Care', 'Swap Coverage'] as const).map((label) => (
              <View key={label} style={styles.previewPill}>
                <AppText variant="caption" weight="600" color="#2D9D6E" style={styles.previewPillText}>
                  {label}
                </AppText>
              </View>
            ))}
          </View>

          {isOwner && memberCount <= 1 && onInvitePress ? (
            <TouchableOpacity
              style={styles.addScheduleBtn}
              onPress={onInvitePress}
              activeOpacity={0.85}
            >
              <Ionicons name="person-add-outline" size={16} color="#FFFFFF" />
              <AppText variant="bodySmall" weight="700" color="#FFFFFF">
                Invite Caregiver
              </AppText>
            </TouchableOpacity>
          ) : null}
        </View>
      )}

      {/* Modals */}
      <SwapRequestSheet
        visible={swapModalVisible}
        task={selectedTask}
        caretakers={caretakers}
        currentUserId={currentUserId}
        onClose={() => {
          setSwapModalVisible(false);
          setSelectedTask(null);
        }}
        onSubmit={handleSendSwapRequest}
        submitting={actionLoading}
      />

      <FlexibleWindowPickerModal
        visible={windowModalVisible}
        task={selectedTask}
        onClose={() => {
          setWindowModalVisible(false);
          setSelectedTask(null);
        }}
        onSave={handleSaveWindow}
        saving={actionLoading}
      />

      <AssignMemberModal
        visible={assignModalVisible}
        task={selectedTask}
        caretakers={caretakers}
        onClose={() => {
          setAssignModalVisible(false);
          setSelectedTask(null);
        }}
        onAssign={handleAssignMember}
        assigning={actionLoading}
      />

      <CompleteTaskModal
        visible={completeModalVisible}
        task={selectedTask}
        onClose={() => {
          setCompleteModalVisible(false);
          setSelectedTask(null);
        }}
        onComplete={handleFinishComplete}
        completing={actionLoading}
      />

      <EditGoalsModal
        visible={editGoalsModalVisible}
        stats={goalStats}
        onClose={() => setEditGoalsModalVisible(false)}
        onSave={handleSaveGoals}
        saving={actionLoading}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 16,
  },
  sectionHeader: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  titleWrap: {
    gap: 2,
  },
  proPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFDF0',
    borderWidth: 1,
    borderColor: '#FFE082',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  filterBarContainer: {
    marginBottom: 6,
  },
  filterScrollContent: {
    paddingHorizontal: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 30,
    borderRadius: 14,
    backgroundColor: 'transparent',
    flexShrink: 0,
  },
  filterChipActive: {
    backgroundColor: 'rgba(45, 157, 110, 0.10)',
  },
  badgeText: {
    fontSize: 11,
    lineHeight: 14,
  },
  paginationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    marginHorizontal: Spacing.lg,
  },
  pageNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  loadingWrap: {
    paddingVertical: Spacing.xl,
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 340,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.xl,
    gap: 4,
    marginHorizontal: Spacing.lg,
  },
  emptyTitle: {
    marginTop: 0,
    textAlign: 'center',
  },
  emptySubtitle: {
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 300,
  },
  previewPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: 6,
  },
  previewPill: {
    backgroundColor: 'rgba(45, 157, 110, 0.10)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  previewPillText: {
    fontSize: 11,
  },
  addScheduleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#2D9D6E',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: Radius.full,
    marginTop: 10,
  },
});
