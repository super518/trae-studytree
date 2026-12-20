import { useEffect, useMemo, useState } from 'react';
import { topLevelChapters, getChildren } from '../data/chapters';
import type { AppData, Insight } from '../types';
import { excerpt, formatDateTime, parseTags } from '../lib/format';
import { renderMarkdown } from '../lib/markdown';
import { createId } from '../lib/storage';
import {
  IconArrowRight,
  IconBulb,
  IconEdit,
  IconPlus,
  IconSearch,
  IconTrash,
} from './Icons';

interface InsightsViewProps {
  data: AppData;
  selectedId?: string;
  onNavigate: (path: string) => void;
  onSave: (insight: Insight) => void;
  onDelete: (id: string) => void;
}

export function InsightsView({ data, selectedId, onNavigate, onSave, onDelete }: InsightsViewProps) {
  const isNew = selectedId === 'new';
  const selected = selectedId && !isNew ? data.insights.find((item) => item.id === selectedId) : undefined;
  const [query, setQuery] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [chapterIds, setChapterIds] = useState<string[]>([]);
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isNew) {
      setTitle('');
      setContent('');
      setTagsText('');
      setChapterIds([]);
      setError('');
      setMode('edit');
      return;
    }
    if (selected) {
      setTitle(selected.title);
      setContent(selected.content);
      setTagsText(selected.tags.join(', '));
      setChapterIds(selected.chapterIds);
      setError('');
      setMode('edit');
    }
  }, [isNew, selectedId, selected?.updatedAt]);

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return [...data.insights]
      .filter((insight) => {
        if (!keyword) return true;
        return (
          insight.title.toLowerCase().includes(keyword) ||
          insight.content.toLowerCase().includes(keyword) ||
          insight.tags.some((tag) => tag.toLowerCase().includes(keyword))
        );
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [data.insights, query]);

  const handleSave = () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('请先填写文章标题。');
      return;
    }
    const now = new Date().toISOString();
    const insight: Insight = {
      id: selected?.id ?? createId('insight'),
      title: cleanTitle,
      content,
      tags: parseTags(tagsText),
      chapterIds,
      createdAt: selected?.createdAt ?? now,
      updatedAt: now,
    };
    onSave(insight);
    setError('');
    if (isNew) onNavigate(`insights/${insight.id}`);
  };

  const handleDelete = () => {
    if (!selected) return;
    if (!window.confirm(`确定删除「${selected.title}」吗？删除后无法恢复。`)) return;
    onDelete(selected.id);
    onNavigate('insights');
  };

  const toggleChapter = (id: string) => {
    setChapterIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const showEditor = isNew || Boolean(selected);
  const previewHtml = useMemo(() => renderMarkdown(content || '暂无正文'), [content]);

  return (
    <div className="page insights-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">UNDERSTANDING TRAE</span>
          <h1>我的 Trae 使用理解</h1>
          <p>把实践中的判断、方法和踩坑写成文章，并关联到对应章节，形成可检索的个人经验库。</p>
        </div>
        <button type="button" className="button primary" onClick={() => onNavigate('insights/new')}>
          <IconPlus width={16} height={16} />
          新建理解
        </button>
      </header>

      <div className="insights-layout">
        <aside className="insight-list-panel">
          <div className="search-input-wrap compact">
            <IconSearch width={16} height={16} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索标题、正文或标签"
              aria-label="搜索使用理解"
            />
          </div>
          {filtered.length === 0 ? (
            <div className="empty-state small">
              <IconBulb width={26} height={26} />
              <p>{query ? '没有匹配的文章' : '还没有使用理解文章'}</p>
            </div>
          ) : (
            <div className="insight-list">
              {filtered.map((insight) => (
                <button
                  type="button"
                  key={insight.id}
                  className={`insight-list-item${selectedId === insight.id ? ' is-active' : ''}`}
                  onClick={() => onNavigate(`insights/${insight.id}`)}
                >
                  <div className="insight-list-top">
                    <strong>{insight.title}</strong>
                    <time>{formatDateTime(insight.updatedAt)}</time>
                  </div>
                  <p>{excerpt(insight.content, 70)}</p>
                  <div className="insight-list-meta">
                    {insight.tags.slice(0, 3).map((tag) => (
                      <span className="chip" key={tag}>{tag}</span>
                    ))}
                    {insight.chapterIds.length > 0 && (
                      <span className="linked-count">关联 {insight.chapterIds.length} 章节</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </aside>

        <main className="insight-editor-panel">
          {!showEditor ? (
            <div className="empty-state large editor-empty">
              <IconEdit width={36} height={36} />
              <h2>选择一篇文章，或新建使用理解</h2>
              <p>可以记录你对 Trae 工作方式的理解、有效的方法、踩过的坑和下一步想尝试的实践。</p>
              <button type="button" className="button primary" onClick={() => onNavigate('insights/new')}>
                <IconPlus width={16} height={16} />
                新建使用理解
              </button>
            </div>
          ) : (
            <>
              <div className="editor-toolbar">
                <div className="editor-tabs">
                  <button
                    type="button"
                    className={mode === 'edit' ? 'is-active' : ''}
                    onClick={() => setMode('edit')}
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    className={mode === 'preview' ? 'is-active' : ''}
                    onClick={() => setMode('preview')}
                  >
                    预览
                  </button>
                </div>
                <div className="editor-actions">
                  {selected && (
                    <button type="button" className="button danger-ghost small" onClick={handleDelete}>
                      <IconTrash width={15} height={15} />
                      删除
                    </button>
                  )}
                  <button type="button" className="button primary small" onClick={handleSave}>
                    {isNew ? '创建文章' : '保存修改'}
                  </button>
                </div>
              </div>

              {error && <div className="form-error" role="alert">{error}</div>}

              <div className="editor-meta">
                <label>
                  <span>标题</span>
                  <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="例如：我对 Trae 上下文管理的理解"
                  />
                </label>
                <label>
                  <span>标签</span>
                  <input
                    value={tagsText}
                    onChange={(event) => setTagsText(event.target.value)}
                    placeholder="用逗号分隔，例如：上下文, 调试, 经验"
                  />
                </label>
              </div>

              <div className="editor-body">
                {mode === 'edit' ? (
                  <textarea
                    className="insight-textarea"
                    value={content}
                    onChange={(event) => setContent(event.target.value)}
                    placeholder="支持 Markdown：标题、列表、代码块、引用、加粗和链接……"
                    spellCheck={false}
                    aria-label="使用理解正文"
                  />
                ) : (
                  <article className="markdown-body preview-body" dangerouslySetInnerHTML={{ __html: previewHtml }} />
                )}
              </div>

              <div className="editor-link-section">
                <div className="editor-link-head">
                  <span>关联章节</span>
                  <small>已选择 {chapterIds.length} 个</small>
                </div>
                <div className="link-chapter-groups">
                  {topLevelChapters.map((parent) => {
                    const children = getChildren(parent.id);
                    return (
                      <div className="link-chapter-group" key={parent.id}>
                        <label className="check-row">
                          <input
                            type="checkbox"
                            checked={chapterIds.includes(parent.id)}
                            onChange={() => toggleChapter(parent.id)}
                          />
                          <span>{parent.title}</span>
                        </label>
                        {children.length > 0 && (
                          <div className="check-children">
                            {children.map((child) => (
                              <label className="check-row" key={child.id}>
                                <input
                                  type="checkbox"
                                  checked={chapterIds.includes(child.id)}
                                  onChange={() => toggleChapter(child.id)}
                                />
                                <span>{child.title}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {selected && (
                <div className="editor-footer">
                  <span>创建于 {formatDateTime(selected.createdAt)}</span>
                  <span>更新于 {formatDateTime(selected.updatedAt)}</span>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => onNavigate(`chapter/${selected.chapterIds[0] ?? 'deploy-understanding'}`)}
                  >
                    查看关联章节 <IconArrowRight width={14} height={14} />
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
