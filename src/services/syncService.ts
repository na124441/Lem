import { getDb, setMeta } from '@/db/indexedDb';
import { getSupabaseClient, isSupabaseConfigured } from '@/db/supabaseClient';
import type { SyncEntityType, SyncQueueItem, SyncState } from '@/types/lem';

const TABLE_MAP: Record<SyncEntityType, string> = {
  business: 'businesses',
  contact: 'contacts',
  survey: 'surveys',
  problem: 'problems',
  problem_financial: 'problem_financials',
  opportunity: 'opportunities',
  followup: 'followups',
};

const ENTITY_ORDER: Record<SyncEntityType, number> = {
  business: 1,
  contact: 2,
  survey: 3,
  problem: 4,
  problem_financial: 5,
  opportunity: 6,
  followup: 7,
};

export async function enqueueSync(
  entityType: SyncEntityType,
  entityId: string,
  action: 'upsert' | 'delete',
  payload: unknown
): Promise<void> {
  const db = await getDb();
  const id = `${entityType}:${entityId}`;
  const item: SyncQueueItem = {
    id,
    entityType,
    entityId,
    action,
    payload,
    attempts: 0,
    lastError: null,
    createdAt: new Date().toISOString(),
  };
  await db.put('sync_queue', item);
}

export async function getPendingSyncItems(): Promise<SyncQueueItem[]> {
  const db = await getDb();
  const items = await db.getAll('sync_queue');
  return items.sort(
    (a, b) => ENTITY_ORDER[a.entityType] - ENTITY_ORDER[b.entityType]
  );
}

export async function getSyncState(): Promise<{
  state: SyncState;
  pendingCount: number;
  failedCount: number;
}> {
  const items = await getPendingSyncItems();
  const failedCount = items.filter((i) => i.attempts > 0 && i.lastError).length;

  if (!isSupabaseConfigured()) {
    return { state: 'local-only', pendingCount: items.length, failedCount };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { state: 'offline', pendingCount: items.length, failedCount };
  }
  if (failedCount > 0) {
    return { state: 'error', pendingCount: items.length, failedCount };
  }
  if (items.length > 0) {
    return { state: 'pending', pendingCount: items.length, failedCount };
  }
  return { state: 'synced', pendingCount: 0, failedCount: 0 };
}

export async function flushSyncQueue(): Promise<{
  synced: number;
  failed: number;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) return { synced: 0, failed: 0 };
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { synced: 0, failed: 0 };
  }

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    return { synced: 0, failed: 0 };
  }

  const db = await getDb();
  const items = await getPendingSyncItems();
  let synced = 0;
  let failed = 0;

  for (const item of items) {
    const table = TABLE_MAP[item.entityType];
    try {
      if (item.action === 'upsert') {
        const { error } = await supabase.from(table).upsert(item.payload as Record<string, unknown>);
        if (error) throw error;
      } else {
        const { error } = await supabase.from(table).delete().eq('id', item.entityId);
        if (error) throw error;
      }
      await db.delete('sync_queue', item.id);
      synced += 1;
    } catch (err) {
      failed += 1;
      await db.put('sync_queue', {
        ...item,
        attempts: item.attempts + 1,
        lastError: err instanceof Error ? err.message : 'Sync failed',
      });
    }
  }

  if (synced > 0) {
    await setMeta('last_synced_at', new Date().toISOString());
  }

  return { synced, failed };
}

export async function pullFromSupabase(): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return false;

  const db = await getDb();

  try {
    const [bRes, cRes, sRes, pRes, pfRes, oRes, fRes] = await Promise.all([
      supabase.from('businesses').select('*'),
      supabase.from('contacts').select('*'),
      supabase.from('surveys').select('*'),
      supabase.from('problems').select('*'),
      supabase.from('problem_financials').select('*'),
      supabase.from('opportunities').select('*'),
      supabase.from('followups').select('*'),
    ]);

    const tx = db.transaction(
      [
        'businesses',
        'contacts',
        'surveys',
        'problems',
        'problem_financials',
        'opportunities',
        'followups',
      ],
      'readwrite'
    );

    if (bRes.data) {
      for (const row of bRes.data) await tx.objectStore('businesses').put(row);
    }
    if (cRes.data) {
      for (const row of cRes.data) await tx.objectStore('contacts').put(row);
    }
    if (sRes.data) {
      for (const row of sRes.data) await tx.objectStore('surveys').put(row);
    }
    if (pRes.data) {
      for (const row of pRes.data) await tx.objectStore('problems').put(row);
    }
    if (pfRes.data) {
      for (const row of pfRes.data) await tx.objectStore('problem_financials').put(row);
    }
    if (oRes.data) {
      for (const row of oRes.data) await tx.objectStore('opportunities').put(row);
    }
    if (fRes.data) {
      for (const row of fRes.data) await tx.objectStore('followups').put(row);
    }

    await tx.done;
    await setMeta('last_synced_at', new Date().toISOString());
    return true;
  } catch {
    return false;
  }
}

type RealtimeStoreName =
  | 'businesses'
  | 'contacts'
  | 'surveys'
  | 'problems'
  | 'problem_financials'
  | 'opportunities'
  | 'followups';

const REALTIME_TABLES: RealtimeStoreName[] = [
  'businesses',
  'contacts',
  'surveys',
  'problems',
  'problem_financials',
  'opportunities',
  'followups',
];

export function subscribeToRealtimeChanges(onRemoteChange: () => void): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};

  const channel = supabase.channel('lem-realtime-sync');

  for (const table of REALTIME_TABLES) {
    channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table },
      async (payload) => {
        const db = await getDb();
        if (payload.eventType === 'DELETE') {
          const oldId = (payload.old as { id?: string } | null)?.id;
          if (oldId) {
            await db.delete(table, oldId);
          }
        } else if (payload.new) {
          await db.put(table, payload.new as never);
        }
        onRemoteChange();
      }
    );
  }

  channel.subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
