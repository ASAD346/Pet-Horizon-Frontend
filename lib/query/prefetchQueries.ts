import { QueryClient } from '@tanstack/react-query';
import { fetchUnifiedDashboard } from '@/services/dashboard/dashboardApi';
import { loadExistingSchedules } from '@/lib/schedule/loadSchedules';
import { Image } from 'expo-image';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import { fetchJournalEntries } from '@/services/journal/journalApi';
import { fetchGroomingTypes } from '@/services/grooming/groomingApi';
import { fetchPetHealthCard } from '@/services/pets/healthCardApi';
import { fetchBreeds, fetchSpecies } from '@/services/pets/petApi';
import {
  fetchCaretakers,
  fetchDelegationTasks,
  fetchFamilyGoalsAndStats,
} from '@/services/family/delegationApi';
import type { ApiPet } from '@/types/pet';

/** Prefetches unified dashboard queries and preloads images to make transitions feel instant */
export async function prefetchDashboardData(
  queryClient: QueryClient,
  token: string | null,
  petId: string | null | undefined,
  imageUrl?: string | null
) {
  if (!token || !petId) return;

  try {
    await queryClient.prefetchQuery({
      queryKey: ['dashboard', petId],
      queryFn: () => fetchUnifiedDashboard(token),
      staleTime: 1000 * 60 * 5, // 5 minutes stale time
    });
  } catch (err) {
    // Fail silently in background
  }

  if (imageUrl) {
    const resolvedUrl = resolveMediaUrl(imageUrl);
    if (resolvedUrl) {
      Image.prefetch(resolvedUrl);
    }
  }
}

/** Prefetches all tab data (Dashboard, Schedules, Journal, Grooming types, etc.) for a pet */
export async function prefetchAllPetTabData(
  queryClient: QueryClient,
  token: string | null,
  pet: ApiPet | null | undefined
) {
  if (!token || !pet?._id) return;
  const petId = pet._id;

  // 1. Dashboard prefetch & image preload
  void prefetchDashboardData(queryClient, token, petId, pet.image);

  // 2. Schedule prefetch
  try {
    void queryClient.prefetchQuery({
      queryKey: ['schedules', petId],
      queryFn: () =>
        loadExistingSchedules(token, petId, {
          groomingVisible: true,
          disabledCategories: pet.disabledCategories ?? [],
        }),
      staleTime: 1000 * 60 * 2,
    });
  } catch {
    // Ignore prefetch failure
  }

  // 3. Journal prefetch
  try {
    void queryClient.prefetchQuery({
      queryKey: ['journalEntries', petId],
      queryFn: () => fetchJournalEntries(token, petId, 1, 100),
      staleTime: 1000 * 60 * 5,
    });
  } catch {
    // Ignore prefetch failure
  }

  // 4. Grooming types prefetch for instant Quick Action sheet opening
  try {
    void fetchGroomingTypes(token, petId);
  } catch {
    // Ignore prefetch failure
  }

  // 5. Health Passport prefetch
  try {
    void queryClient.prefetchQuery({
      queryKey: ['healthCard', petId, 'all'],
      queryFn: () => fetchPetHealthCard(token, petId, 'all'),
      staleTime: 1000 * 60 * 5,
    });
  } catch {
    // Ignore prefetch failure
  }

  // 6. Species & Breeds prefetch for instant Edit/Add Pet screen
  try {
    void queryClient.prefetchQuery({
      queryKey: ['species'],
      queryFn: () => fetchSpecies(token),
      staleTime: 1000 * 60 * 30,
    });
    if (pet.species) {
      void queryClient.prefetchQuery({
        queryKey: ['breeds', pet.species],
        queryFn: () => fetchBreeds(token, pet.species!),
        staleTime: 1000 * 60 * 30,
      });
    }
  } catch {
    // Ignore prefetch failure
  }

  // 7. Family Daily Chores / Delegation prefetch
  try {
    void queryClient.prefetchQuery({
      queryKey: ['familyDelegation', petId],
      staleTime: 1000 * 60 * 2,
      queryFn: async () => {
        const [tasks, caretakers, goalStats] = await Promise.all([
          fetchDelegationTasks(token, petId),
          fetchCaretakers(token, petId),
          fetchFamilyGoalsAndStats(token, petId).catch(() => null),
        ]);
        return { tasks, caretakers, goalStats };
      },
    });
  } catch {
    // Ignore prefetch failure
  }
}
