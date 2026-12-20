import { useMemo, useState } from 'react';
import { chapters, chapterMap } from '../data/chapters';
import type { AppData } from '../types';
import { excerpt, formatDateTime } from '../lib/format';
import { IconArrowRight, IconNotes, IconSearch } from './Icons';

interface NotesViewProps {
  data: AppData;
  onNavigate: (path: string) => void;
}

export function NotesView({ data, onNavigate }: NotesViewProps) {
  const [query, setQuery] = useState('');

  const notes = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return Object.values(data.notes)
      .filter((note) => note.content.trim() || note.tags.length > 0)
      .filter((note) => {
        if (!keyword) return true;
        const chapter = chapterMap.get(note.chapterId);
        return (
          note.content.toLowerCase().includes(keyword) ||
          note.tags.some((tag) => tag.toLowerCase().includes(keyword)) ||
          (chapter?.title.toLowerCase().includes(keyword) ?? false)
        );
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [data.notes, query]);

  const notesWithContent = Object.values(data.notes).filter((note) => note.content.trim()).length;
  const notesWithTags = Object.values(data.notes).filter((note) => note.tags.length > 0).length;

  return (
    <div className="page notes-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">NOTE LIBRARY</span>
          <h1>笔记中心</h1>
          <p>汇总所有章节笔记，按更新时间浏览和检索。点击任意笔记回到对应章节继续编辑。</p>
        </div>
        <div className="page-header-stats">
          <span><strong>{notesWithContent}</strong> 条有内容笔记</span>
          <span><strong>{notesWithTags}</strong> 条带标签</span>
        </div>
      </header>

      <div className="toolbar">
        <div className="search-input-wrap">
          <IconSearch width={16} height={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="按章节标题、笔记内容或标签筛选"
            aria-label="筛选笔记"
          />
        </div>
        <span className="toolbar-hint">共 {notes.length} 条</span>
      </div>

      {notes.length === 0 ? (
        <div className="empty-state large">
          <IconNotes width={36} height={36} />
          <h2>{query ? '没有匹配的笔记' : '还没有章节笔记'}</h2>
          <p>{query ? '换一个关键词试试。' : '打开学习路径中的任意章节，在右侧记录你的理解与总结。'}</p>
          {!query && (
            <button type="button" className="button primary" onClick={() => onNavigate('chapter/basics')}>
              去第一章写笔记 <IconArrowRight width={16} height={16} />
            </button>
          )}
        </div>
      ) : (
        <div className="notes-grid">
          {notes.map((note) => {
            const chapter = chapterMap.get(note.chapterId);
            return (
              <button
                type="button"
                className="note-card"
                key={note.chapterId}
                onClick={() => onNavigate(`chapter/${note.chapterId}`)}
              >
                <div className="note-card-head">
                  <span className="note-chapter">{chapter?.title ?? note.chapterId}</span>
                  <time>{formatDateTime(note.updatedAt)}</time>
                </div>
                <p className="note-card-content">{note.content.trim() ? excerpt(note.content, 220) : '（仅标签，暂无正文）'}</p>
                {note.tags.length > 0 && (
                  <div className="tag-row">
                    {note.tags.map((tag) => (
                      <span className="chip" key={tag}>{tag}</span>
                    ))}
                  </div>
                )}
                <span className="note-card-link">编辑笔记 <IconArrowRight width={14} height={14} /></span>
              </button>
            );
          })}
        </div>
      )}

      <section className="section-block panel-block notes-all-chapters">
        <div className="section-head compact">
          <div>
            <span className="eyebrow">ALL CHAPTERS</span>
            <h2>快速跳转到章节</h2>
          </div>
        </div>
        <div className="quick-chapter-list">
          {chapters.map((chapter) => {
            const note = data.notes[chapter.id];
            const hasNote = Boolean(note?.content.trim());
            return (
              <button
                type="button"
                key={chapter.id}
                className="quick-chapter-item"
                onClick={() => onNavigate(`chapter/${chapter.id}`)}
              >
                <span>{chapter.title}</span>
                <small className={hasNote ? 'is-written' : ''}>{hasNote ? '已记录' : '未记录'}</small>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
