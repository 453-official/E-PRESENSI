import { requireSupabase } from './supabase';

export interface AdminActivityEntry {
  id: number;
  actor_email: string | null;
  action: string;
  detail: string | null;
  created_at: string;
}

/** Catat aktivitas admin (fire-and-forget; kegagalan tidak mengganggu alur utama). */
export async function recordActivity(action: string, detail?: string): Promise<void> {
  try {
    const client = requireSupabase();
    const {
      data: { user }
    } = await client.auth.getUser();
    await client.from('admin_activity_log').insert({
      actor_id: user?.id ?? null,
      actor_email: user?.email ?? null,
      action,
      detail: detail ?? null
    });
  } catch {
    // Log adalah catatan tambahan — jangan pernah gagalkan aksi utamanya.
  }
}

export async function getRecentActivity(limit = 30): Promise<AdminActivityEntry[]> {
  const { data, error } = await requireSupabase()
    .from('admin_activity_log')
    .select('id, actor_email, action, detail, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as AdminActivityEntry[];
}
