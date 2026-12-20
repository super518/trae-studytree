export type ProgressStatus = 'not-started' | 'learning' | 'completed';

export interface ChapterNode {
  id: string;
  parentId: string | null;
  order: number;
  title: string;
  summary: string;
  goals: string[];
  skills: string[];
  content: string;
}

export interface Note {
  chapterId: string;
  content: string;
  tags: string[];
  updatedAt: string;
}

export interface Insight {
  id: string;
  title: string;
  content: string;
  tags: string[];
  chapterIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AppData {
  version: 1;
  progress: Record<string, ProgressStatus>;
  notes: Record<string, Note>;
  insights: Insight[];
}

export interface ChapterTreeNode extends ChapterNode {
  children: ChapterTreeNode[];
}
