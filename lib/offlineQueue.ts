import type { SupabaseClient } from "@supabase/supabase-js";

// ── IndexedDB helpers ────────────────────────────────────────────────────────

const DB_NAME = "ky-farms-offline";
const STORE = "queue";

export type PendingOp = {
  id: string;
  table: string;
  payload: Record<string, unknown>;
  createdAt: number;
};

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function enqueue(op: Omit<PendingOp, "id" | "createdAt">): Promise<string> {
  const id = crypto.randomUUID();
  const item: PendingOp = { ...op, id, createdAt: Date.now() };
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).add(item);
    tx.oncomplete = () => resolve(id);
    tx.onerror = () => reject(tx.error);
  });
}

export async function getQueue(): Promise<PendingOp[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve((req.result as PendingOp[]).sort((a, b) => a.createdAt - b.createdAt));
    req.onerror = () => reject(req.error);
  });
}

export async function dequeue(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function countQueue(): Promise<number> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).count();
    req.onsuccess = () => resolve(req.result as number);
    req.onerror = () => reject(req.error);
  });
}

// ── Flush queue → Supabase ───────────────────────────────────────────────────

export async function flushQueue(
  supabase: SupabaseClient
): Promise<{ synced: number; failed: number }> {
  const queue = await getQueue();
  let synced = 0;
  let failed = 0;

  for (const op of queue) {
    // Strip the local temp id — Supabase will generate a real one
    const { id: _localId, created_at: _ca, ...payload } = op.payload;
    const { error } = await supabase.from(op.table).insert(payload);
    if (!error) {
      await dequeue(op.id);
      synced++;
    } else {
      failed++;
    }
  }

  return { synced, failed };
}

// ── offlineInsert ────────────────────────────────────────────────────────────
// Drop-in replacement for supabase.from(table).insert(payload).select().single()
// Returns the same { data, error } shape. When offline, queues the op and
// returns optimistic data with a temporary id so the UI can update immediately.

function isNetworkError(msg: string) {
  return (
    msg.includes("Failed to fetch") ||
    msg.includes("NetworkError") ||
    msg.includes("network") ||
    msg.includes("fetch")
  );
}

export async function offlineInsert<T = Record<string, unknown>>(
  supabase: SupabaseClient,
  table: string,
  payload: Record<string, unknown>
): Promise<{ data: (T & { id: string }) | null; queued: boolean; error: string | null }> {
  // Try Supabase when we believe we're online
  if (typeof navigator !== "undefined" && navigator.onLine) {
    try {
      const { data, error } = await supabase
        .from(table)
        .insert(payload)
        .select()
        .single();

      if (!error) {
        return { data: data as T & { id: string }, queued: false, error: null };
      }

      // Real data error (RLS, validation, duplicate) — surface it, don't queue
      if (!isNetworkError(error.message)) {
        return { data: null, queued: false, error: error.message };
      }
    } catch {
      // fall through to queue
    }
  }

  // Offline or network failure — queue with a temporary local id
  const tempId = crypto.randomUUID();
  const optimistic = {
    ...payload,
    id: tempId,
    created_at: new Date().toISOString(),
  } as unknown as T & { id: string };

  await enqueue({ table, payload: optimistic as Record<string, unknown> });
  return { data: optimistic, queued: true, error: null };
}
