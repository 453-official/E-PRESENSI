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
