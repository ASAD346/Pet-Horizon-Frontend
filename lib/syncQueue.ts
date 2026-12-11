import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import type { QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/lib/api/errors';
import { log } from '@/lib/log';
import { createJournalEntry } from '@/services/journal/journalApi';
import { uploadJournalImage } from '@/services/journal/uploadJournalImage';

const SYNC_QUEUE_KEY = '@pethorizon/sync_queue_v1';

export type SyncJob =
  | {
      id: string;
      type: 'UPLOAD_JOURNAL_IMAGE';
      petId: string;
      entryId?: string;
      localUri: string;
      createdAt: number;
    };

let isProcessing = false;

/**
 * Returns true if the error is a transient network/timeout/5xx failure
 * that should be retried automatically when connectivity returns.
 */
export function isRetryableNetworkError(err: unknown): boolean {
  if (err instanceof ApiError) {
    return err.status === 0 || err.status >= 500;
  }
  if (err instanceof Error) {
    if (err.name === 'AbortError') return true;
    const msg = err.message.toLowerCase();
    return (
      msg.includes('network') ||
      msg.includes('fetch') ||
      msg.includes('timeout') ||
      msg.includes('timed out') ||
      msg.includes('connection')
    );
  }
  return false;
}

/**
 * Copies a compressed image from cache to persistent document storage
 * so the OS does not evict it before background sync completes.
 */
export function persistImageForQueue(localUri: string): string {
  try {
    const dest = new File(Paths.document, `pending_journal_${Date.now()}.jpg`);
    const src = new File(localUri);
    src.copy(dest);
    return dest.uri;
  } catch {
    return localUri;
  }
}

function deletePersistedImage(uri: string): void {
  try {
    if (uri.includes('pending_journal_')) {
      const file = new File(uri);
      if (file.exists) {
        file.delete();
      }
    }
  } catch {
    // Ignore cleanup errors
  }
}

export async function getSyncQueue(): Promise<SyncJob[]> {
  try {
    const raw = await AsyncStorage.getItem(SYNC_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SyncJob[]) : [];
  } catch {
    return [];
  }
}

async function saveSyncQueue(jobs: SyncJob[]): Promise<void> {
  await AsyncStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(jobs));
}

export async function enqueueSyncJob(job: Omit<SyncJob, 'id' | 'createdAt'>): Promise<void> {
  const queue = await getSyncQueue();
  queue.push({
    ...job,
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
  });
  await saveSyncQueue(queue);
  log.info('SyncQueue', 'Enqueued offline job', { type: job.type, queueLength: queue.length });
}

/**
 * Drains pending offline jobs in order when a valid auth token is available.
 * Stops early if a retryable network error occurs so remaining jobs wait for
 * the next connectivity window.
 */
export async function processSyncQueue(
  token: string | null | undefined,
  queryClient?: QueryClient
): Promise<void> {
  if (!token || isProcessing) return;
  const queue = await getSyncQueue();
  if (queue.length === 0) return;

  isProcessing = true;
  try {
    const remaining: SyncJob[] = [];
    let stopEarly = false;

    for (let i = 0; i < queue.length; i++) {
      const job = queue[i];
      if (stopEarly) {
        remaining.push(job);
        continue;
      }

      try {
        if (job.type === 'UPLOAD_JOURNAL_IMAGE') {
          let entryId = job.entryId;
          if (!entryId) {
            const created = await createJournalEntry(token, {
              petId: job.petId,
              activityType: 'General',
              note: 'Journal photo',
            });
            entryId = created._id;
          }
          await uploadJournalImage(token, entryId, job.localUri);
          deletePersistedImage(job.localUri);
          if (queryClient) {
            void queryClient.invalidateQueries({ queryKey: ['journalEntries', job.petId] });
            void queryClient.invalidateQueries({ queryKey: ['dashboard', job.petId] });
          }
          log.ok('SyncQueue', 'Synced queued journal image', { id: job.id });
        }
      } catch (err) {
        if (isRetryableNetworkError(err)) {
          remaining.push(job);
          stopEarly = true;
        } else {
          // Non-retryable error (e.g. 400/401/404): drop from queue and clean up
          log.fail('SyncQueue', 'Dropping non-retryable job', { id: job.id });
          deletePersistedImage(job.localUri);
        }
      }
    }

    await saveSyncQueue(remaining);
  } finally {
    isProcessing = false;
  }
}
