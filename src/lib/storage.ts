import type { AppData, Insight, Note, ProgressStatus } from '../types';

const STORAGE_KEY = 'trae-studytree-data-v1';
const VALID_STATUS: ProgressStatus[] = ['not-started', 'learning', 'completed'];

export const emptyData = (): AppData => ({
  version: 1,
  progress: {},
  notes: {},
  insights: [],
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 20);
}

function normalizeProgress(value: unknown): Record<string, ProgressStatus> {
  if (!isRecord(value)) return {};
  const result: Record<string, ProgressStatus> = {};
  for (const [key, status] of Object.entries(value)) {
    if (typeof status === 'string' && VALID_STATUS.includes(status as ProgressStatus)) {
      result[key] = status as ProgressStatus;
    }
  }
  return result;
}

function normalizeNotes(value: unknown): Record<string, Note> {
  if (!isRecord(value)) return {};
  const result: Record<string, Note> = {};
  for (const [chapterId, raw] of Object.entries(value)) {
    if (!isRecord(raw)) continue;
    result[chapterId] = {
      chapterId,
      content: typeof raw.content === 'string' ? raw.content : '',
      tags: normalizeTags(raw.tags),
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    };
  }
  return result;
}

function normalizeInsights(value: unknown): Insight[] {
  if (!Array.isArray(value)) return [];
  const result: Insight[] = [];
  for (const raw of value) {
    if (!isRecord(raw)) continue;
    const title = typeof raw.title === 'string' ? raw.title.trim() : '';
    if (!title) continue;
    const now = new Date().toISOString();
    result.push({
      id: typeof raw.id === 'string' && raw.id ? raw.id : `insight-${Date.now()}`,
      title,
      content: typeof raw.content === 'string' ? raw.content : '',
      tags: normalizeTags(raw.tags),
      chapterIds: Array.isArray(raw.chapterIds)
        ? raw.chapterIds.filter((item): item is string => typeof item === 'string')
        : [],
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : now,
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : now,
    });
  }
  return result;
}

export function normalizeAppData(value: unknown): AppData {
  if (!isRecord(value)) return emptyData();
  return {
    version: 1,
    progress: normalizeProgress(value.progress),
    notes: normalizeNotes(value.notes),
    insights: normalizeInsights(value.insights),
  };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    return normalizeAppData(JSON.parse(raw));
  } catch {
    return emptyData();
  }
}

export function saveData(data: AppData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function exportData(data: AppData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const date = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `trae-studytree-backup-${date}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function readImportFile(file: File): Promise<AppData> {
  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('文件不是有效的 JSON，请确认选择的是本网站导出的备份文件。');
  }
  if (!isRecord(parsed) || parsed.version !== 1) {
    throw new Error('备份文件格式不受支持，需要 version 为 1 的 Trae 学习笔记备份。');
  }
  return normalizeAppData(parsed);
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
