/** Alur pemeriksaan dokumen SIAS: draft → menunggu pemeriksaan → disetujui/revisi. */

export type DocWorkflowStatus = 'draft' | 'submitted' | 'revision' | 'approved';
export type DocWorkflowAction = 'submit' | 'approve' | 'revision' | 'reopen';

export const DOC_WORKFLOW_STATUSES: Record<
  DocWorkflowStatus,
  { label: string; tone: 'neutral' | 'info' | 'warning' | 'success' }
> = {
  draft: { label: 'Draft', tone: 'neutral' },
  submitted: { label: 'Menunggu pemeriksaan', tone: 'info' },
  revision: { label: 'Perlu revisi', tone: 'warning' },
  approved: { label: 'Disetujui', tone: 'success' }
};

/** Status alur dokumen, dengan fallback aman ke draft. */
export function workflowStatusOf(doc: { workflow_status?: string | null }): DocWorkflowStatus {
  const value = doc.workflow_status ?? 'draft';
  return value in DOC_WORKFLOW_STATUSES ? (value as DocWorkflowStatus) : 'draft';
}

/** Status berikutnya untuk sebuah aksi, atau null bila aksi tidak sah. */
export function nextWorkflowStatus(
  current: DocWorkflowStatus,
  action: DocWorkflowAction
): DocWorkflowStatus | null {
  switch (action) {
    case 'submit':
      return current === 'draft' || current === 'revision' ? 'submitted' : null;
    case 'approve':
      return current === 'submitted' ? 'approved' : null;
    case 'revision':
      return current === 'submitted' ? 'revision' : null;
    case 'reopen':
      return current === 'approved' ? 'submitted' : null;
    default:
      return null;
  }
}

export interface WorkflowSubject {
  role?: string | null;
  staff_category?: string | null;
  is_super_admin?: boolean | null;
}

const SUBMIT_CATEGORIES = new Set([
  'admin',
  'kepala_tu',
  'operator',
  'waka_kurikulum',
  'waka_kesiswaan',
  'wakil_kepala',
  'kepala_sekolah',
  'wali_kelas'
]);
const REVIEW_CATEGORIES = new Set(['kepala_sekolah', 'wakil_kepala', 'kepala_tu']);

/**
 * Apakah akun berwenang melakukan aksi alur pada status ini.
 * Cermin dari aturan RPC sias_apply_workflow di database.
 */
export function canApplyWorkflowAction(
  subject: WorkflowSubject,
  current: DocWorkflowStatus,
  action: DocWorkflowAction
): boolean {
  if (nextWorkflowStatus(current, action) === null) return false;
  if (subject.role === 'administrator') return true;
  const category = subject.staff_category ?? '';
  switch (action) {
    case 'submit':
      return SUBMIT_CATEGORIES.has(category);
    case 'approve':
      return category === 'kepala_sekolah' || category === 'wakil_kepala';
    case 'revision':
      return REVIEW_CATEGORIES.has(category);
    case 'reopen':
      return category === 'kepala_sekolah';
    default:
      return false;
  }
}

export interface WorkflowActionSpec {
  action: DocWorkflowAction;
  label: string;
  needsNote?: boolean;
}

/** Tombol alur yang tersedia pada status tertentu. */
export function availableWorkflowActions(current: DocWorkflowStatus): WorkflowActionSpec[] {
  const specs: WorkflowActionSpec[] = [
    { action: 'submit', label: 'Ajukan pemeriksaan' },
    { action: 'approve', label: 'Setujui' },
    { action: 'revision', label: 'Minta revisi', needsNote: true },
    { action: 'reopen', label: 'Buka kembali' }
  ];
  return specs.filter((spec) => nextWorkflowStatus(current, spec.action) !== null);
}
