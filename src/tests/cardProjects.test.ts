import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { normalizeCardTemplate } from '../lib/cardTemplate';
import {
  createProjectFolder,
  deleteProjectFolder,
  duplicateCardProject,
  loadCardProjects,
  makeCardProject,
  moveCardProject,
  projectFolderName,
  projectsInFolder,
  removeCardProject,
  renameProjectFolder,
  saveCardProjects,
  upsertCardProject,
  type CardProjectLibrary
} from '../lib/cardProjects';

const baseTemplate = () => normalizeCardTemplate({ titleText: 'Kartu Uji' });
const empty = (): CardProjectLibrary => ({ folders: [], projects: [] });

describe('folder proyek', () => {
  it('membuat, mengganti nama, dan menghapus folder (proyek menjadi tanpa folder)', () => {
    const created = createProjectFolder(empty(), ' Kegiatan 2026 ', 1000);
    expect(created.folder.name).toBe('Kegiatan 2026');
    expect(created.library.folders).toHaveLength(1);

    const project = makeCardProject('LDKS', created.folder.id, baseTemplate(), 2000);
    let library = upsertCardProject(created.library, project);

    library = renameProjectFolder(library, created.folder.id, 'LDKS 2026');
    expect(library.folders[0].name).toBe('LDKS 2026');
    expect(projectFolderName(library, created.folder.id)).toBe('LDKS 2026');

    library = deleteProjectFolder(library, created.folder.id);
    expect(library.folders).toHaveLength(0);
    expect(library.projects[0].folderId).toBeNull();
    expect(projectFolderName(library, null)).toBe('Tanpa folder');
  });
});

describe('proyek kartu', () => {
  it('upsert menambah baru lalu memperbarui berdasarkan id', () => {
    const first = makeCardProject('Satu', null, baseTemplate(), 1000, 'proj-1');
    let library = upsertCardProject(empty(), first);
    expect(library.projects).toHaveLength(1);

    library = upsertCardProject(library, { ...first, name: 'Satu Revisi', updatedAt: 3000 });
    expect(library.projects).toHaveLength(1);
    expect(library.projects[0].name).toBe('Satu Revisi');
    expect(library.projects[0].updatedAt).toBe(3000);
  });

  it('duplikat membuat id baru, nama salinan, dan salinan template yang dalam', () => {
    const source = makeCardProject('Asli', null, baseTemplate(), 1000, 'proj-1');
    const library = upsertCardProject(empty(), source);
    const result = duplicateCardProject(library, 'proj-1', 5000);
    expect(result.project).not.toBeNull();
    expect(result.project?.id).not.toBe('proj-1');
    expect(result.project?.name).toBe('Asli (salinan)');
    expect(result.project?.template).toEqual(source.template);
    expect(result.project?.template).not.toBe(source.template);
    expect(result.library.projects).toHaveLength(2);
    expect(duplicateCardProject(library, 'tidak-ada').project).toBeNull();
  });

  it('memindah folder, menghapus, dan memfilter per folder', () => {
    const folderA = createProjectFolder(empty(), 'A', 100).folder;
    let library: CardProjectLibrary = { folders: [folderA], projects: [] };
    const p1 = makeCardProject('P1', null, baseTemplate(), 1000, 'proj-1');
    const p2 = makeCardProject('P2', folderA.id, baseTemplate(), 1000, 'proj-2');
    library = upsertCardProject(upsertCardProject(library, p1), p2);
    expect(projectsInFolder(library, null).map((p) => p.id)).toEqual(['proj-1']);
    expect(projectsInFolder(library, folderA.id).map((p) => p.id)).toEqual(['proj-2']);

    library = moveCardProject(library, 'proj-1', folderA.id, 4000);
    expect(projectsInFolder(library, folderA.id)).toHaveLength(2);
    expect(library.projects.find((p) => p.id === 'proj-1')?.updatedAt).toBe(4000);

    library = removeCardProject(library, 'proj-2');
    expect(library.projects.map((p) => p.id)).toEqual(['proj-1']);
  });
});

describe('penyimpanan lokal proyek', () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => void store.set(key, value),
        removeItem: (key: string) => void store.delete(key)
      }
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('simpan lalu muat kembali, folder asing pada proyek menjadi tanpa folder', () => {
    const folder = createProjectFolder(empty(), 'Folder Uji', 100).folder;
    const project = makeCardProject('Proyek Uji', folder.id, baseTemplate(), 2000, 'proj-uji');
    const library: CardProjectLibrary = { folders: [folder], projects: [project] };
    expect(saveCardProjects(library)).toBe(true);

    const loaded = loadCardProjects();
    expect(loaded.folders).toHaveLength(1);
    expect(loaded.projects).toHaveLength(1);
    expect(loaded.projects[0].name).toBe('Proyek Uji');
    expect(loaded.projects[0].folderId).toBe(folder.id);
    expect(loaded.projects[0].template.titleText).toBe('Kartu Uji');
  });

  it('data rusak atau kosong menghasilkan pustaka kosong', () => {
    expect(loadCardProjects().projects).toHaveLength(0);
    store.set('presensi-card-projects-v1', '{bukan json');
    expect(loadCardProjects()).toEqual({ folders: [], projects: [] });
    store.set('presensi-card-projects-v1', JSON.stringify({ folders: 'x', projects: 42 }));
    expect(loadCardProjects()).toEqual({ folders: [], projects: [] });
  });
});
