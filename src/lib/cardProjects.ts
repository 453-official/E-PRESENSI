import { normalizeCardTemplate, type CardTemplate } from './cardTemplate';
import { compressDataUrl } from './cardImage';
import { readJson, STORAGE_KEYS, writeJson } from './storage';

/**
 * Penyimpanan proyek kartu: snapshot lengkap template desain yang disimpan
 * pengguna ke dalam folder-folder buatannya sendiri ("Proyek Saya").
 * Berbeda dari "Model saya" yang hanya menyimpan potongan perubahan
 * (patch), proyek menyimpan seluruh template apa adanya, lengkap dengan
 * nama, folder, dan waktu diubah. Disimpan di perangkat (localStorage).
 */
export interface CardProjectFolder {
  id: string;
  name: string;
  createdAt: number;
}

export interface CardProject {
  id: string;
  name: string;
  folderId: string | null;
  template: CardTemplate;
  createdAt: number;
  updatedAt: number;
}

export interface CardProjectLibrary {
  folders: CardProjectFolder[];
  projects: CardProject[];
}

export const EMPTY_LIBRARY: CardProjectLibrary = { folders: [], projects: [] };

const newId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function cloneTemplate(template: CardTemplate): CardTemplate {
  return JSON.parse(JSON.stringify(template)) as CardTemplate;
}

export function loadCardProjects(): CardProjectLibrary {
  const parsed = readJson<unknown>(STORAGE_KEYS.cardProjects, EMPTY_LIBRARY);
  if (!parsed || typeof parsed !== 'object') return EMPTY_LIBRARY;
  const raw = parsed as { folders?: unknown; projects?: unknown };
  const folders: CardProjectFolder[] = (Array.isArray(raw.folders) ? raw.folders : [])
    .filter(
      (item): item is CardProjectFolder =>
        !!item &&
        typeof item === 'object' &&
        typeof (item as CardProjectFolder).id === 'string' &&
        typeof (item as CardProjectFolder).name === 'string' &&
        typeof (item as CardProjectFolder).createdAt === 'number'
    )
    .map((folder) => ({ id: folder.id, name: folder.name, createdAt: folder.createdAt }));
  const folderIds = new Set(folders.map((folder) => folder.id));
  const projects: CardProject[] = (Array.isArray(raw.projects) ? raw.projects : [])
    .filter(
      (item): item is CardProject =>
        !!item &&
        typeof item === 'object' &&
        typeof (item as CardProject).id === 'string' &&
        typeof (item as CardProject).name === 'string' &&
        typeof (item as CardProject).template === 'object' &&
        !!(item as CardProject).template
    )
    .map((project) => ({
      id: project.id,
      name: project.name,
      folderId:
        typeof project.folderId === 'string' && folderIds.has(project.folderId) ? project.folderId : null,
      template: normalizeCardTemplate(project.template),
      createdAt: typeof project.createdAt === 'number' ? project.createdAt : 0,
      updatedAt: typeof project.updatedAt === 'number' ? project.updatedAt : 0
    }));
  return { folders, projects };
}

export function saveCardProjects(library: CardProjectLibrary): boolean {
  return writeJson(STORAGE_KEYS.cardProjects, library);
}

/** Kompres gambar besar di template sebelum disimpan sebagai proyek (hindari kuota penuh). */
export async function compressTemplateImages(template: CardTemplate): Promise<CardTemplate> {
  const THRESHOLD = 900_000;
  const next: CardTemplate = { ...template };
  if (next.backgroundImageDataUrl && next.backgroundImageDataUrl.length > THRESHOLD) {
    next.backgroundImageDataUrl = await compressDataUrl(next.backgroundImageDataUrl);
  }
  if (next.backBackgroundImageDataUrl && next.backBackgroundImageDataUrl.length > THRESHOLD) {
    next.backBackgroundImageDataUrl = await compressDataUrl(next.backBackgroundImageDataUrl);
  }
  if ((next.images ?? []).length > 0) {
    next.images = await Promise.all(
      (next.images ?? []).map(async (image) =>
        image.dataUrl && image.dataUrl.length > THRESHOLD
          ? { ...image, dataUrl: await compressDataUrl(image.dataUrl) }
          : image
      )
    );
  }
  if ((next.linkedAssets ?? []).length > 0) {
    next.linkedAssets = await Promise.all(
      (next.linkedAssets ?? []).map(async (asset) =>
        asset.dataUrl && asset.dataUrl.length > THRESHOLD
          ? { ...asset, dataUrl: await compressDataUrl(asset.dataUrl) }
          : asset
      )
    );
  }
  return next;
}

export function createProjectFolder(
  library: CardProjectLibrary,
  name: string,
  now: number = Date.now()
): { library: CardProjectLibrary; folder: CardProjectFolder } {
  const folder: CardProjectFolder = { id: newId('folder'), name: name.trim(), createdAt: now };
  return { library: { ...library, folders: [...library.folders, folder] }, folder };
}

export function renameProjectFolder(
  library: CardProjectLibrary,
  folderId: string,
  name: string
): CardProjectLibrary {
  const clean = name.trim();
  if (!clean) return library;
  return {
    ...library,
    folders: library.folders.map((folder) => (folder.id === folderId ? { ...folder, name: clean } : folder))
  };
}

/** Hapus folder; proyek di dalamnya pindah ke "Tanpa folder". */
export function deleteProjectFolder(library: CardProjectLibrary, folderId: string): CardProjectLibrary {
  return {
    folders: library.folders.filter((folder) => folder.id !== folderId),
    projects: library.projects.map((project) =>
      project.folderId === folderId ? { ...project, folderId: null } : project
    )
  };
}

/** Simpan proyek baru atau perbarui proyek yang ada (berdasarkan id). */
export function upsertCardProject(
  library: CardProjectLibrary,
  project: CardProject
): CardProjectLibrary {
  const exists = library.projects.some((item) => item.id === project.id);
  return {
    ...library,
    projects: exists
      ? library.projects.map((item) => (item.id === project.id ? project : item))
      : [...library.projects, project]
  };
}

export function removeCardProject(library: CardProjectLibrary, projectId: string): CardProjectLibrary {
  return { ...library, projects: library.projects.filter((item) => item.id !== projectId) };
}

export function moveCardProject(
  library: CardProjectLibrary,
  projectId: string,
  folderId: string | null,
  now: number = Date.now()
): CardProjectLibrary {
  return {
    ...library,
    projects: library.projects.map((item) =>
      item.id === projectId ? { ...item, folderId, updatedAt: now } : item
    )
  };
}

/** Salinan proyek dengan id baru dan nama "… (salinan)"; template disalin dalam. */
export function duplicateCardProject(
  library: CardProjectLibrary,
  projectId: string,
  now: number = Date.now()
): { library: CardProjectLibrary; project: CardProject | null } {
  const source = library.projects.find((item) => item.id === projectId);
  if (!source) return { library, project: null };
  const project: CardProject = {
    ...source,
    id: newId('proj'),
    name: `${source.name} (salinan)`,
    template: cloneTemplate(source.template),
    createdAt: now,
    updatedAt: now
  };
  return { library: { ...library, projects: [...library.projects, project] }, project };
}

export function makeCardProject(
  name: string,
  folderId: string | null,
  template: CardTemplate,
  now: number = Date.now(),
  id: string = newId('proj')
): CardProject {
  return { id, name: name.trim(), folderId, template: cloneTemplate(template), createdAt: now, updatedAt: now };
}

/** null = proyek tanpa folder. */
export function projectsInFolder(library: CardProjectLibrary, folderId: string | null): CardProject[] {
  return library.projects.filter((item) => item.folderId === folderId);
}

export function projectFolderName(library: CardProjectLibrary, folderId: string | null): string {
  if (!folderId) return 'Tanpa folder';
  return library.folders.find((folder) => folder.id === folderId)?.name ?? 'Tanpa folder';
}
