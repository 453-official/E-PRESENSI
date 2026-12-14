import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Folder, FolderOpen, FolderPlus, Pencil, Save, Trash2, X } from 'lucide-react';
import { Badge, Button, Card, SelectInput, TextInput } from './ui';
import { StudentCard, type CardPrintItem } from './StudentCard';
import { cardDimensions, normalizeCardTemplate, type CardTemplate } from '../lib/cardTemplate';
import {
  compressTemplateImages,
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
  type CardProject,
  type CardProjectLibrary
} from '../lib/cardProjects';

type NotifyTone = 'success' | 'error' | 'info';

/** Pratinjau mini proyek: digambar hanya saat terlihat di layar. */
function ProjectTilePreview({
  template,
  sampleItem,
  schoolName,
  logoUrl
}: {
  template: CardTemplate;
  sampleItem: CardPrintItem | null;
  schoolName: string;
  logoUrl: string | null;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '240px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const dims = cardDimensions(template);
  const scale = Math.min(176 / (dims.widthMm * 3.7795), 96 / (dims.heightMm * 3.7795));
  return (
    <span ref={ref} className="relative block h-24 overflow-hidden rounded-lg bg-slate-100">
      {visible && sampleItem ? (
        <span className="absolute top-1/2 left-1/2 origin-center" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
          <StudentCard {...sampleItem} template={template} schoolName={schoolName} logoUrl={logoUrl} />
        </span>
      ) : (
        <span
          aria-hidden
          className="absolute inset-0"
          style={{ background: `linear-gradient(135deg, ${template.backgroundColor}, ${template.backgroundGradientTo})` }}
        />
      )}
    </span>
  );
}

const smallBtn =
  'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50';
const chipBtn = (active: boolean) =>
  `inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
    active ? 'bg-brand-600 text-white shadow' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-brand-800'
  }`;

function formatTanggal(ts: number): string {
  if (!ts) return '-';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(ts);
}

/**
 * "Folder Proyek Saya" di halaman kartu: simpan snapshot utuh desain saat
 * ini ke folder buatan sendiri, buka/duplikat/pindah/hapus dari satu tempat.
 */
export function CardProjectSection({
  template,
  sampleItem,
  schoolName,
  logoUrl,
  onOpenTemplate,
  notify
}: {
  template: CardTemplate;
  sampleItem: CardPrintItem | null;
  schoolName: string;
  logoUrl: string | null;
  onOpenTemplate: (template: CardTemplate) => void;
  notify: (message: string, tone?: NotifyTone) => void;
}) {
  const [library, setLibrary] = useState<CardProjectLibrary>(loadCardProjects);
  const [filter, setFilter] = useState<string>('semua');
  const [search, setSearch] = useState('');
  const [saveName, setSaveName] = useState('');
  const [saveFolderId, setSaveFolderId] = useState('');
  const [busy, setBusy] = useState(false);
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [folderFormOpen, setFolderFormOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [renameFolderId, setRenameFolderId] = useState<string | null>(null);
  const [renameFolderName, setRenameFolderName] = useState('');
  const [renameProjectId, setRenameProjectId] = useState<string | null>(null);
  const [renameProjectName, setRenameProjectName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteFolderId, setConfirmDeleteFolderId] = useState<string | null>(null);

  const persist = (next: CardProjectLibrary) => {
    setLibrary(next);
    if (!saveCardProjects(next)) {
      notify('Penyimpanan perangkat penuh — proyek tidak tersimpan. Hapus proyek lama atau gambar besar.', 'error');
    }
  };

  const openedProject = openedId ? library.projects.find((item) => item.id === openedId) ?? null : null;
  const rootCount = useMemo(() => projectsInFolder(library, null).length, [library]);

  const visibleProjects = useMemo(() => {
    const term = search.trim().toLowerCase();
    return library.projects
      .filter((item) => {
        if (filter === 'tanpa' && item.folderId !== null) return false;
        if (filter !== 'semua' && filter !== 'tanpa' && item.folderId !== filter) return false;
        return !term || item.name.toLowerCase().includes(term);
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [library, filter, search]);

  const handleSaveNew = async () => {
    const name = saveName.trim();
    if (!name || busy) return;
    setBusy(true);
    try {
      const compressed = await compressTemplateImages(template);
      const folderId = saveFolderId || null;
      const project = makeCardProject(name, folderId, compressed);
      persist(upsertCardProject(library, project));
      setOpenedId(project.id);
      setSaveName('');
      setFilter(folderId ?? 'tanpa');
      notify(`Proyek "${name}" disimpan.`);
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateOpened = async () => {
    if (!openedProject || busy) return;
    setBusy(true);
    try {
      const compressed = await compressTemplateImages(template);
      persist(
        upsertCardProject(library, { ...openedProject, template: compressed, updatedAt: Date.now() })
      );
      notify(`Proyek "${openedProject.name}" diperbarui.`);
    } finally {
      setBusy(false);
    }
  };

  const handleOpen = (project: CardProject) => {
    onOpenTemplate(normalizeCardTemplate(project.template));
    setOpenedId(project.id);
    notify(`Proyek "${project.name}" dibuka di kanvas.`);
  };

  const handleCreateFolder = () => {
    const name = newFolderName.trim();
    if (!name) return;
    const result = createProjectFolder(library, name);
    persist(result.library);
    setNewFolderName('');
    setFolderFormOpen(false);
    setSaveFolderId(result.folder.id);
    setFilter(result.folder.id);
    notify(`Folder "${name}" dibuat.`);
  };

  const handleDeleteFolder = (folderId: string) => {
    const folder = library.folders.find((item) => item.id === folderId);
    persist(deleteProjectFolder(library, folderId));
    setFilter('semua');
    setConfirmDeleteFolderId(null);
    if (saveFolderId === folderId) setSaveFolderId('');
    notify(`Folder "${folder?.name ?? ''}" dihapus; proyek di dalamnya kini tanpa folder.`, 'info');
  };

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-semibold text-slate-900">
            <FolderOpen className="h-4 w-4 text-brand-700" aria-hidden /> Folder Proyek Saya
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Simpan seluruh desain kartu saat ini ke folder buatan Anda di perangkat ini — lengkap dengan latar,
            foto, gaya teks, dan semua objeknya. Buka proyek kapan saja untuk melanjutkan atau mencetak.
          </p>
        </div>
        <Badge tone="info">
          {library.projects.length} proyek · {library.folders.length} folder
        </Badge>
      </div>

      {openedProject && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
          <span className="font-semibold">Sedang dikerjakan: {openedProject.name}</span>
          <Button variant="secondary" className="min-h-0 px-2.5 py-1 text-xs" onClick={() => void handleUpdateOpened()} loading={busy}>
            <Save className="h-3.5 w-3.5" aria-hidden /> Perbarui proyek ini
          </Button>
          <button type="button" className={`${smallBtn} text-emerald-800 hover:bg-emerald-100`} onClick={() => setOpenedId(null)}>
            <X className="h-3.5 w-3.5" aria-hidden /> Lepaskan
          </button>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="min-w-[180px] flex-1">
          <TextInput
            value={saveName}
            onChange={(event) => setSaveName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void handleSaveNew();
            }}
            placeholder="Nama proyek, mis. Kartu LDKS 2026"
            aria-label="Nama proyek baru"
            maxLength={60}
          />
        </div>
        <SelectInput
          value={saveFolderId}
          onChange={(event) => setSaveFolderId(event.target.value)}
          aria-label="Folder tujuan proyek"
          className="w-44"
        >
          <option value="">Tanpa folder</option>
          {library.folders.map((folder) => (
            <option key={folder.id} value={folder.id}>
              {folder.name}
            </option>
          ))}
        </SelectInput>
        <Button onClick={() => void handleSaveNew()} disabled={!saveName.trim()} loading={busy}>
          <Save className="h-4 w-4" aria-hidden /> Simpan proyek
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <button type="button" className={chipBtn(filter === 'semua')} aria-pressed={filter === 'semua'} onClick={() => setFilter('semua')}>
          <Folder className="h-3.5 w-3.5" aria-hidden /> Semua ({library.projects.length})
        </button>
        <button type="button" className={chipBtn(filter === 'tanpa')} aria-pressed={filter === 'tanpa'} onClick={() => setFilter('tanpa')}>
          Tanpa folder ({rootCount})
        </button>
        {library.folders.map((folder) => (
          <button
            key={folder.id}
            type="button"
            className={chipBtn(filter === folder.id)}
            aria-pressed={filter === folder.id}
            onClick={() => setFilter(folder.id)}
          >
            <Folder className="h-3.5 w-3.5" aria-hidden /> {folder.name} ({projectsInFolder(library, folder.id).length})
          </button>
        ))}
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-brand-300 px-3 py-1.5 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-50"
          onClick={() => setFolderFormOpen((open) => !open)}
        >
          <FolderPlus className="h-3.5 w-3.5" aria-hidden /> Folder baru
        </button>
      </div>

      {folderFormOpen && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-brand-50/70 px-3 py-2">
          <div className="min-w-[180px] flex-1">
            <TextInput
              value={newFolderName}
              onChange={(event) => setNewFolderName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') handleCreateFolder();
              }}
              placeholder="Nama folder, mis. Kegiatan 2026"
              aria-label="Nama folder baru"
              maxLength={40}
              autoFocus
            />
          </div>
          <Button variant="secondary" className="min-h-0 px-3 py-1.5 text-xs" onClick={handleCreateFolder} disabled={!newFolderName.trim()}>
            <Check className="h-3.5 w-3.5" aria-hidden /> Buat folder
          </Button>
          <button type="button" className={`${smallBtn} text-slate-600 hover:bg-white`} onClick={() => setFolderFormOpen(false)}>
            <X className="h-3.5 w-3.5" aria-hidden /> Batal
          </button>
        </div>
      )}

      {library.folders.some((folder) => folder.id === filter) && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          {renameFolderId === filter ? (
            <>
              <TextInput
                value={renameFolderName}
                onChange={(event) => setRenameFolderName(event.target.value)}
                aria-label="Nama folder baru"
                maxLength={40}
                className="min-h-0 w-48 px-2.5 py-1.5 text-xs"
                autoFocus
              />
              <button
                type="button"
                className={`${smallBtn} bg-brand-600 text-white hover:bg-brand-500`}
                onClick={() => {
                  persist(renameProjectFolder(library, filter, renameFolderName));
                  setRenameFolderId(null);
                }}
              >
                <Check className="h-3.5 w-3.5" aria-hidden /> Simpan nama
              </button>
              <button type="button" className={`${smallBtn} hover:bg-slate-100`} onClick={() => setRenameFolderId(null)}>
                <X className="h-3.5 w-3.5" aria-hidden /> Batal
              </button>
            </>
          ) : confirmDeleteFolderId === filter ? (
            <>
              <span className="font-semibold text-rose-700">Hapus folder ini? Proyek di dalamnya menjadi tanpa folder.</span>
              <button type="button" className={`${smallBtn} bg-rose-600 text-white hover:bg-rose-500`} onClick={() => handleDeleteFolder(filter)}>
                <Trash2 className="h-3.5 w-3.5" aria-hidden /> Ya, hapus folder
              </button>
              <button type="button" className={`${smallBtn} hover:bg-slate-100`} onClick={() => setConfirmDeleteFolderId(null)}>
                Batal
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className={`${smallBtn} text-brand-700 hover:bg-brand-50`}
                onClick={() => {
                  const folder = library.folders.find((item) => item.id === filter);
                  setRenameFolderName(folder?.name ?? '');
                  setRenameFolderId(filter);
                }}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden /> Ganti nama folder
              </button>
              <button type="button" className={`${smallBtn} text-rose-600 hover:bg-rose-50`} onClick={() => setConfirmDeleteFolderId(filter)}>
                <Trash2 className="h-3.5 w-3.5" aria-hidden /> Hapus folder
              </button>
            </>
          )}
        </div>
      )}

      {library.projects.length > 0 && (
        <div className="mt-3 max-w-sm">
          <TextInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari proyek…" aria-label="Cari proyek" />
        </div>
      )}

      {library.projects.length === 0 ? (
        <p className="mt-3 rounded-xl bg-slate-50 px-3 py-3 text-xs leading-relaxed text-slate-500">
          Belum ada proyek tersimpan. Beri nama proyek di atas lalu klik <strong>Simpan proyek</strong> — desain yang
          sedang Anda kerjakan di kanvas/editor akan tersimpan utuh di perangkat ini, lengkap dengan gambarnya.
        </p>
      ) : visibleProjects.length === 0 ? (
        <p className="mt-3 text-xs text-slate-500">Tidak ada proyek pada tampilan ini.</p>
      ) : (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {visibleProjects.map((project) => {
            const dims = cardDimensions(project.template);
            const isOpened = openedId === project.id;
            return (
              <div
                key={project.id}
                className={`rounded-2xl border p-2 transition ${isOpened ? 'border-emerald-400 bg-emerald-50/60 ring-2 ring-emerald-400/40' : 'border-slate-200 bg-white/80 hover:shadow-card'}`}
              >
                <ProjectTilePreview template={project.template} sampleItem={sampleItem} schoolName={schoolName} logoUrl={logoUrl} />
                {renameProjectId === project.id ? (
                  <div className="mt-1.5 flex items-center gap-1">
                    <TextInput
                      value={renameProjectName}
                      onChange={(event) => setRenameProjectName(event.target.value)}
                      aria-label="Nama proyek"
                      maxLength={60}
                      className="min-h-0 px-2 py-1 text-xs"
                      autoFocus
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && renameProjectName.trim()) {
                          persist(upsertCardProject(library, { ...project, name: renameProjectName.trim(), updatedAt: Date.now() }));
                          setRenameProjectId(null);
                        }
                      }}
                    />
                    <button
                      type="button"
                      className={`${smallBtn} bg-brand-600 text-white hover:bg-brand-500`}
                      aria-label="Simpan nama proyek"
                      onClick={() => {
                        if (!renameProjectName.trim()) return;
                        persist(upsertCardProject(library, { ...project, name: renameProjectName.trim(), updatedAt: Date.now() }));
                        setRenameProjectId(null);
                      }}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden />
                    </button>
                    <button type="button" className={`${smallBtn} hover:bg-slate-100`} aria-label="Batal ganti nama" onClick={() => setRenameProjectId(null)}>
                      <X className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                ) : (
                  <div className="mt-1.5 flex items-start justify-between gap-1">
                    <span className="truncate text-xs font-bold text-slate-800" title={project.name}>
                      {project.name}
                    </span>
                    <button
                      type="button"
                      className={`${smallBtn} shrink-0 text-slate-500 hover:bg-slate-100`}
                      aria-label={`Ganti nama proyek ${project.name}`}
                      onClick={() => {
                        setRenameProjectName(project.name);
                        setRenameProjectId(project.id);
                      }}
                    >
                      <Pencil className="h-3 w-3" aria-hidden />
                    </button>
                  </div>
                )}
                <p className="truncate text-[10px] text-slate-400">
                  {projectFolderName(library, project.folderId)} · {dims.widthMm.toFixed(1)}×{dims.heightMm.toFixed(1)} mm ·{' '}
                  diubah {formatTanggal(project.updatedAt)}
                  {isOpened ? ' · sedang dibuka' : ''}
                </p>
                <div className="mt-1.5">
                  <SelectInput
                    value={project.folderId ?? ''}
                    onChange={(event) => {
                      persist(moveCardProject(library, project.id, event.target.value || null));
                      notify(`Proyek "${project.name}" dipindah.`, 'info');
                    }}
                    aria-label={`Pindah proyek ${project.name} ke folder`}
                    className="min-h-0 px-2 py-1 text-[11px]"
                  >
                    <option value="">Tanpa folder</option>
                    {library.folders.map((folder) => (
                      <option key={folder.id} value={folder.id}>
                        {folder.name}
                      </option>
                    ))}
                  </SelectInput>
                </div>
                {confirmDeleteId === project.id ? (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-rose-700">Hapus proyek ini?</span>
                    <button
                      type="button"
                      className={`${smallBtn} bg-rose-600 text-white hover:bg-rose-500`}
                      onClick={() => {
                        persist(removeCardProject(library, project.id));
                        if (openedId === project.id) setOpenedId(null);
                        setConfirmDeleteId(null);
                        notify(`Proyek "${project.name}" dihapus.`, 'info');
                      }}
                    >
                      Ya, hapus
                    </button>
                    <button type="button" className={`${smallBtn} hover:bg-slate-100`} onClick={() => setConfirmDeleteId(null)}>
                      Batal
                    </button>
                  </div>
                ) : (
                  <div className="mt-2 flex flex-wrap items-center gap-1">
                    <button type="button" className={`${smallBtn} bg-brand-600 text-white hover:bg-brand-500`} onClick={() => handleOpen(project)}>
                      <FolderOpen className="h-3.5 w-3.5" aria-hidden /> Buka
                    </button>
                    <button
                      type="button"
                      className={`${smallBtn} text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50`}
                      onClick={() => {
                        const result = duplicateCardProject(library, project.id);
                        if (result.project) {
                          persist(result.library);
                          notify(`Salinan "${result.project.name}" dibuat.`);
                        }
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden /> Duplikat
                    </button>
                    <button type="button" className={`${smallBtn} text-rose-600 hover:bg-rose-50`} onClick={() => setConfirmDeleteId(project.id)}>
                      <Trash2 className="h-3.5 w-3.5" aria-hidden /> Hapus
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
