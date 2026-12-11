import type { CardTemplate } from './cardTemplate';
import type { StudioData, StudioTemplateSpec } from './designStudio';
import { readJson, STORAGE_KEYS, writeJson } from './storage';

/** Model kartu yang disimpan dari editor kartu ("Model Saya"). */
export interface CardModelPreset {
  id: string;
  name: string;
  patch: Partial<CardTemplate>;
}

/** Template Studio yang disimpan dari halaman Pustaka Desain ("Template Saya"). */
export interface StudioTemplateEntry {
  id: string;
  name: string;
  spec: StudioTemplateSpec;
  data: StudioData;
}

export function loadCardModels(): CardModelPreset[] {
  const parsed = readJson<unknown>(STORAGE_KEYS.studioMyPresets, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (item): item is CardModelPreset =>
      !!item &&
      typeof item === 'object' &&
      typeof (item as CardModelPreset).name === 'string' &&
      typeof (item as CardModelPreset).id === 'string' &&
      typeof (item as CardModelPreset).patch === 'object'
  );
}

export function saveCardModels(list: CardModelPreset[]): void {
  writeJson(STORAGE_KEYS.studioMyPresets, list);
}

export function deleteCardModel(id: string): void {
  saveCardModels(loadCardModels().filter((item) => item.id !== id));
}

export function loadStudioTemplates(): StudioTemplateEntry[] {
  const parsed = readJson<unknown>(STORAGE_KEYS.studioCustomTemplates, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (item): item is StudioTemplateEntry =>
      !!item &&
      typeof item === 'object' &&
      typeof (item as StudioTemplateEntry).id === 'string' &&
      typeof (item as StudioTemplateEntry).name === 'string' &&
      !!(item as StudioTemplateEntry).spec
  );
}

export function saveStudioTemplates(list: StudioTemplateEntry[]): void {
  writeJson(STORAGE_KEYS.studioCustomTemplates, list);
}

export function deleteStudioTemplate(id: string): void {
  saveStudioTemplates(loadStudioTemplates().filter((item) => item.id !== id));
}
