import { useEffect, useState } from 'react';
import type { Note } from '../types';
import { formatDateTime, parseTags } from '../lib/format';
import { IconNotes } from './Icons';

interface NotesPanelProps {
  chapterId: string;
  note?: Note;
  onChange: (note: Note) => void;
}

export function NotesPanel({ chapterId, note, onChange }: NotesPanelProps) {
  const [tagsText, setTagsText] = useState((note?.tags ?? []).join(', '));
  const tagsKey = (note?.tags ?? []).join(',');

  useEffect(() => {
    setTagsText(tagsKey ? tagsKey.split(',').join(', ') : '');
  }, [chapterId, tagsKey]);

  const content = note?.content ?? '';

  const updateContent = (nextContent: string) => {
    onChange({
      chapterId,
      content: nextContent,
      tags: note?.tags ?? [],
      updatedAt: new Date().toISOString(),
    });
  };

  const commitTags = () => {
    const tags = parseTags(tagsText);
    onChange({
      chapterId,
      content,
      tags,
      updatedAt: new Date().toISOString(),
    });
    setTagsText(tags.join(', '));
  };

  return (
    <aside className="notes-panel" aria-label="章节笔记">
      <div className="notes-panel-head">
        <div>
          <span className="eyebrow">MY NOTES</span>
          <h2><IconNotes width={18} height={18} /> 本章笔记</h2>
        </div>
        <span className={`save-pill${content.trim() ? ' is-saved' : ''}`}>
          {content.trim() ? '自动保存' : '待记录'}
        </span>
      </div>
      <textarea
        className="notes-textarea"
        value={content}
        onChange={(event) => updateContent(event.target.value)}
        placeholder="在这里记录本章的学习笔记、疑问、示例或自己的总结……"
        spellCheck={false}
        aria-label="章节笔记内容"
      />
      <div className="notes-meta">
        <label htmlFor={`note-tags-${chapterId}`}>标签</label>
        <input
          id={`note-tags-${chapterId}`}
          className="tags-input"
          value={tagsText}
          onChange={(event) => setTagsText(event.target.value)}
          onBlur={commitTags}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              commitTags();
              (event.target as HTMLInputElement).blur();
            }
          }}
          placeholder="例如：上下文, 调试, 待实践"
        />
      </div>
      <div className="notes-footer">
        <span>{content.trim().length} 字</span>
        <span>{note?.updatedAt ? `更新于 ${formatDateTime(note.updatedAt)}` : '尚未保存'}</span>
      </div>
    </aside>
  );
}
