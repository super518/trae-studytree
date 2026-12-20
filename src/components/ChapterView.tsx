import { useMemo } from 'react';
import { getAdjacentChapters, getBreadcrumb, getChildren } from '../data/chapters';
import type { AppData, ChapterNode, Note, ProgressStatus } from '../types';
import { renderMarkdown } from '../lib/markdown';
import { formatDateTime } from '../lib/format';
import { NotesPanel } from './NotesPanel';
import {
  IconArrowLeft,
  IconArrowRight,
  IconBulb,
  IconCheck,
  IconClock,
} from './Icons';

interface ChapterViewProps {
  chapter: ChapterNode;
  data: AppData;
  onNavigate: (path: string) => void;
  onProgressChange: (chapterId: string, status: ProgressStatus) => void;
  onNoteChange: (note: Note) => void;
}

const statusOptions: { value: ProgressStatus; label: string }[] = [
  { value: 'not-started', label: '未开始' },
  { value: 'learning', label: '学习中' },
  { value: 'completed', label: '已完成' },
];

export function ChapterView({ chapter, data, onNavigate, onProgressChange, onNoteChange }: ChapterViewProps) {
  const breadcrumb = getBreadcrumb(chapter.id);
  const { previous, next } = getAdjacentChapters(chapter.id);
  const children = getChildren(chapter.id);
  const status = data.progress[chapter.id] ?? 'not-started';
  const html = useMemo(() => renderMarkdown(chapter.content), [chapter.content]);
  const relatedInsights = data.insights.filter((insight) => insight.chapterIds.includes(chapter.id));
  const parent = chapter.parentId ? breadcrumb[breadcrumb.length - 2] : undefined;

  return (
    <div className="page chapter-page">
      <div className="breadcrumb" aria-label="面包屑">
        <button type="button" className="crumb-link" onClick={() => onNavigate('')}>学习总览</button>
        {breadcrumb.map((item, index) => (
          <span className="crumb-segment" key={item.id}>
            <span className="crumb-sep">/</span>
            {index === breadcrumb.length - 1 ? (
              <span className="crumb-current">{item.title}</span>
            ) : (
              <button type="button" className="crumb-link" onClick={() => onNavigate(`chapter/${item.id}`)}>
                {item.title}
              </button>
            )}
          </span>
        ))}
      </div>

      <header className="chapter-header">
        <div className="chapter-header-main">
          <div className="chapter-kicker">
            {parent ? `所属章节：${parent.title}` : '学习章节'}
          </div>
          <h1>{chapter.title}</h1>
          <p className="chapter-summary">{chapter.summary}</p>
          <div className="tag-row">
            {chapter.skills.map((skill) => (
              <span className="chip brand-chip" key={skill}>{skill}</span>
            ))}
          </div>
        </div>
        <div className="status-control" role="group" aria-label="学习状态">
          <span className="status-label">学习状态</span>
          <div className="status-options">
            {statusOptions.map((option) => (
              <button
                type="button"
                key={option.value}
                className={`status-option${status === option.value ? ' is-active' : ''}`}
                onClick={() => onProgressChange(chapter.id, option.value)}
              >
                {option.value === 'completed' && <IconCheck width={14} height={14} />}
                {option.value === 'learning' && <IconClock width={14} height={14} />}
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="chapter-layout">
        <main className="chapter-main">
          <section className="content-card">
            <div className="goals-box">
              <h2>学习目标</h2>
              <ul>
                {chapter.goals.map((goal) => (
                  <li key={goal}>{goal}</li>
                ))}
              </ul>
            </div>
            <article className="markdown-body" dangerouslySetInnerHTML={{ __html: html }} />
          </section>

          {children.length > 0 && (
            <section className="children-section">
              <div className="section-head compact">
                <div>
                  <span className="eyebrow">SUB CHAPTERS</span>
                  <h2>本章小节</h2>
                </div>
              </div>
              <div className="children-grid">
                {children.map((child) => {
                  const childStatus = data.progress[child.id] ?? 'not-started';
                  return (
                    <button
                      type="button"
                      className="child-card"
                      key={child.id}
                      onClick={() => onNavigate(`chapter/${child.id}`)}
                    >
                      <div className="child-card-head">
                        <strong>{child.title}</strong>
                        <span className={`mini-status is-${childStatus}`}>
                          {statusOptions.find((item) => item.value === childStatus)?.label}
                        </span>
                      </div>
                      <p>{child.summary}</p>
                      <span className="child-card-link">进入小节 <IconArrowRight width={14} height={14} /></span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {relatedInsights.length > 0 && (
            <section className="related-section">
              <div className="section-head compact">
                <div>
                  <span className="eyebrow">RELATED INSIGHTS</span>
                  <h2>关联的使用理解</h2>
                </div>
              </div>
              <div className="related-list">
                {relatedInsights.map((insight) => (
                  <button
                    type="button"
                    className="related-item"
                    key={insight.id}
                    onClick={() => onNavigate(`insights/${insight.id}`)}
                  >
                    <IconBulb width={16} height={16} />
                    <span>{insight.title}</span>
                    <small>{formatDateTime(insight.updatedAt)}</small>
                  </button>
                ))}
              </div>
            </section>
          )}

          <nav className="chapter-nav" aria-label="章节导航">
            {previous ? (
              <button type="button" className="chapter-nav-card" onClick={() => onNavigate(`chapter/${previous.id}`)}>
                <span><IconArrowLeft width={14} height={14} /> 上一节</span>
                <strong>{previous.title}</strong>
              </button>
            ) : (
              <span />
            )}
            {next ? (
              <button type="button" className="chapter-nav-card align-right" onClick={() => onNavigate(`chapter/${next.id}`)}>
                <span>下一节 <IconArrowRight width={14} height={14} /></span>
                <strong>{next.title}</strong>
              </button>
            ) : (
              <span />
            )}
          </nav>
        </main>

        <NotesPanel chapterId={chapter.id} note={data.notes[chapter.id]} onChange={onNoteChange} />
      </div>
    </div>
  );
}
