import { useEffect, useMemo, useRef, useState } from 'react';
import { chapters, chapterMap } from '../data/chapters';
import type { AppData } from '../types';
import { excerpt } from '../lib/format';
import { IconBook, IconBulb, IconClose, IconNotes, IconSearch } from './Icons';

interface SearchOverlayProps {
  open: boolean;
  data: AppData;
  onClose: () => void;
  onNavigate: (path: string) => void;
}

export function SearchOverlay({ open, data, onClose, onNavigate }: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const results = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return { chapters: [], notes: [], insights: [] };
    const chapterResults = chapters
      .filter((chapter) => {
        const haystack = [chapter.title, chapter.summary, chapter.content, ...chapter.goals, ...chapter.skills]
          .join('\n')
          .toLowerCase();
        return haystack.includes(keyword);
      })
      .slice(0, 8);
    const noteResults = Object.values(data.notes)
      .filter((note) => {
        const chapter = chapterMap.get(note.chapterId);
        return (
          note.content.toLowerCase().includes(keyword) ||
          note.tags.some((tag) => tag.toLowerCase().includes(keyword)) ||
          (chapter?.title.toLowerCase().includes(keyword) ?? false)
        );
      })
      .slice(0, 6);
    const insightResults = data.insights
      .filter((insight) => {
        const haystack = [insight.title, insight.content, ...insight.tags].join('\n').toLowerCase();
        return haystack.includes(keyword);
      })
      .slice(0, 6);
    return { chapters: chapterResults, notes: noteResults, insights: insightResults };
  }, [query, data.notes, data.insights]);

  const total = results.chapters.length + results.notes.length + results.insights.length;

  if (!open) return null;

  const go = (path: string) => {
    onNavigate(path);
    onClose();
  };

  return (
    <div className="search-overlay" role="dialog" aria-modal="true" aria-label="全局搜索" onMouseDown={onClose}>
      <div className="search-modal" onMouseDown={(event) => event.stopPropagation()}>
        <div className="search-modal-head">
          <IconSearch width={18} height={18} />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索章节、技能、笔记内容或使用理解……"
            aria-label="搜索关键词"
          />
          <button type="button" className="icon-button" onClick={onClose} aria-label="关闭搜索">
            <IconClose />
          </button>
        </div>

        <div className="search-results">
          {!query.trim() && (
            <div className="search-empty">
              <p>输入关键词开始搜索</p>
              <small>可搜索章节标题、正文、技能标签、章节笔记和使用理解文章。</small>
            </div>
          )}
          {query.trim() && total === 0 && (
            <div className="search-empty">
              <p>没有找到匹配内容</p>
              <small>尝试更短的关键词，或检查笔记中是否使用了不同表述。</small>
            </div>
          )}

          {results.chapters.length > 0 && (
            <div className="search-group">
              <h3><IconBook width={15} height={15} /> 章节与技能</h3>
              {results.chapters.map((chapter) => (
                <button type="button" className="search-result" key={chapter.id} onClick={() => go(`chapter/${chapter.id}`)}>
                  <strong>{chapter.title}</strong>
                  <p>{chapter.summary}</p>
                  <div className="tag-row">
                    {chapter.skills.slice(0, 3).map((skill) => (
                      <span className="chip" key={skill}>{skill}</span>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          )}

          {results.notes.length > 0 && (
            <div className="search-group">
              <h3><IconNotes width={15} height={15} /> 章节笔记</h3>
              {results.notes.map((note) => {
                const chapter = chapterMap.get(note.chapterId);
                return (
                  <button
                    type="button"
                    className="search-result"
                    key={note.chapterId}
                    onClick={() => go(`chapter/${note.chapterId}`)}
                  >
                    <strong>{chapter?.title ?? note.chapterId}</strong>
                    <p>{excerpt(note.content, 120)}</p>
                  </button>
                );
              })}
            </div>
          )}

          {results.insights.length > 0 && (
            <div className="search-group">
              <h3><IconBulb width={15} height={15} /> 使用理解</h3>
              {results.insights.map((insight) => (
                <button
                  type="button"
                  className="search-result"
                  key={insight.id}
                  onClick={() => go(`insights/${insight.id}`)}
                >
                  <strong>{insight.title}</strong>
                  <p>{excerpt(insight.content, 120)}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
