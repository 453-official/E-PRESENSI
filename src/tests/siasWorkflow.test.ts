import { describe, expect, it } from 'vitest';
import {
  availableWorkflowActions,
  canApplyWorkflowAction,
  nextWorkflowStatus,
  workflowStatusOf
} from '../lib/siasWorkflow';

describe('alur pemeriksaan dokumen', () => {
  it('mengikuti urutan draft -> diperiksa -> disetujui / revisi', () => {
    expect(nextWorkflowStatus('draft', 'submit')).toBe('submitted');
    expect(nextWorkflowStatus('submitted', 'approve')).toBe('approved');
    expect(nextWorkflowStatus('submitted', 'revision')).toBe('revision');
    expect(nextWorkflowStatus('revision', 'submit')).toBe('submitted');
    expect(nextWorkflowStatus('approved', 'reopen')).toBe('submitted');
  });

  it('menolak aksi yang tidak sah', () => {
    expect(nextWorkflowStatus('draft', 'approve')).toBeNull();
    expect(nextWorkflowStatus('draft', 'revision')).toBeNull();
    expect(nextWorkflowStatus('approved', 'approve')).toBeNull();
    expect(nextWorkflowStatus('submitted', 'submit')).toBeNull();
  });

  it('membatasi aksi alur sesuai peran akun', () => {
    const kepala = { role: 'teacher', staff_category: 'kepala_sekolah' };
    const tu = { role: 'teacher', staff_category: 'kepala_tu' };
    const guru = { role: 'teacher', staff_category: 'guru' };
    const admin = { role: 'administrator', staff_category: null };
    expect(canApplyWorkflowAction(kepala, 'submitted', 'approve')).toBe(true);
    expect(canApplyWorkflowAction(kepala, 'submitted', 'revision')).toBe(true);
    expect(canApplyWorkflowAction(kepala, 'approved', 'reopen')).toBe(true);
    expect(canApplyWorkflowAction(tu, 'submitted', 'approve')).toBe(false);
    expect(canApplyWorkflowAction(tu, 'submitted', 'revision')).toBe(true);
    expect(canApplyWorkflowAction(guru, 'draft', 'submit')).toBe(false);
    expect(canApplyWorkflowAction(admin, 'draft', 'submit')).toBe(true);
    expect(canApplyWorkflowAction(admin, 'approved', 'reopen')).toBe(true);
    expect(canApplyWorkflowAction(kepala, 'draft', 'approve')).toBe(false);
  });

  it('menyusun tombol sesuai status dan membaca status aman', () => {
    expect(availableWorkflowActions('draft').map((s) => s.action)).toEqual(['submit']);
    expect(availableWorkflowActions('submitted').map((s) => s.action)).toEqual(['approve', 'revision']);
    expect(availableWorkflowActions('revision').map((s) => s.action)).toEqual(['submit']);
    expect(availableWorkflowActions('approved').map((s) => s.action)).toEqual(['reopen']);
    expect(workflowStatusOf({ workflow_status: 'revision' })).toBe('revision');
    expect(workflowStatusOf({ workflow_status: 'tidak-dikenal' })).toBe('draft');
    expect(workflowStatusOf({})).toBe('draft');
  });
});
