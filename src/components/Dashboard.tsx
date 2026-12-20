import { useMemo } from 'react';
import { chapters, getChildren, topLevelChapters } from '../data/chapters';
import type { AppData, ChapterNode } from '../types';
import { excerpt, formatDateTime } from '../lib/format';
import {
  IconArrowRight,
  IconBook,
  IconBulb,
  IconCheck,
  IconClock,
  IconNotes,
  IconSearch,
} from './Icons';

interface DashboardProps {
  data: AppData;
  onNavigate: (path: string) => void;
  onOpenSearch: () => void;
}

function getChapterProgress(node: ChapterNode, data: AppData): { done: number; total: number } {
  const ids = [node.id, ...getChildren(node.id).map((child) => child.id)];
  const done = ids.filter((id) => data.progress[id] === 'completed').length;
  return { done, total: ids.length };
}

export function Dashboard({ data, onNavigate, onOpenSearch }: DashboardProps) {
  const stats = useMemo(() => {
    const completed = chapters.filter((item) => data.progress[item.id] === 'completed').length;
    const learning = chapters.filter((item) => data.progress[item.id] === 'learning').length;
    const notes = Object.values(data.notes).filter((note) => note.content.trim()).length;
    return {
      completed,
      learning,
      notes,
      insights: data.insights.length,
      total: chapters.length,
      percent: chapters.length ? Math.round((completed / chapters.length) * 100) : 0,
    };
  }, [data]);

  const continueChapter = useMemo(() => {
    const learning = chapters.find((item) => data.progress[item.id] === 'learning');
    if (learning) return learning;
    const next = chapters.find((item) => data.progress[item.id] !== 'completed');
    return next ?? chapters[0];
  }, [data.progress]);

  const recentNotes = useMemo(
    () =>
      Object.values(data.notes)
        .filter((note) => note.content.trim())
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 3),
    [data.notes],
  );

  const recentInsights = useMemo(
    () => [...data.insights].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3),
    [data.insights],
  );

  return (
    <div className="page dashboard-page">
      <section className="hero-panel">
        <div className="hero-copy">
          <span className="eyebrow">TRAE LEARNING WORKSPACE</span>
          <h1>把学习变成一棵可以持续生长的树</h1>
          <p>
            以章节树组织 Trae 学习路径，记录每章笔记、学习进度，以及你对 Trae 的使用理解。
            所有个人内容默认保存在当前浏览器，可随时导出备份。
          </p>
          <div className="hero-actions">
            <button type="button" className="button primary" onClick={() => onNavigate(`chapter/${continueChapter.id}`)}>
              {data.progress[continueChapter.id] === 'learning' ? '继续学习' : '开始学习'}
              <IconArrowRight width={16} height={16} />
            </button>
            <button type="button" className="button secondary" onClick={onOpenSearch}>
              <IconSearch width={16} height={16} />
              搜索知识库
            </button>
          </div>
        </div>
        <div className="hero-progress-card">
          <div className="hero-progress-head">
            <span>总体学习进度</span>
            <strong>{stats.percent}%</strong>
          </div>
          <div className="progress-track large" aria-hidden="true">
            <div className="progress-fill" style={{ width: `${stats.percent}%` }} />
          </div>
          <div className="hero-progress-meta">
            <span><IconCheck width={14} height={14} /> 已完成 {stats.completed}</span>
            <span><IconClock width={14} height={14} /> 学习中 {stats.learning}</span>
            <span>共 {stats.total} 节</span>
          </div>
          <button
            type="button"
            className="continue-card"
            onClick={() => onNavigate(`chapter/${continueChapter.id}`)}
          >
            <small>下一步</small>
            <strong>{continueChapter.title}</strong>
            <span>{continueChapter.summary}</span>
          </button>
        </div>
      </section>

      <section className="stat-grid" aria-label="学习统计">
        <div className="stat-card">
          <span className="stat-icon"><IconBook /></span>
          <div>
            <small>学习章节</small>
            <strong>{stats.total}</strong>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon"><IconCheck /></span>
          <div>
            <small>已完成</small>
            <strong>{stats.completed}</strong>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon"><IconNotes /></span>
          <div>
            <small>章节笔记</small>
            <strong>{stats.notes}</strong>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon"><IconBulb /></span>
          <div>
            <small>使用理解</small>
            <strong>{stats.insights}</strong>
          </div>
        </div>
      </section>

      <section className="section-block">
        <div className="section-head">
          <div>
            <span className="eyebrow">LEARNING TREE</span>
            <h2>学习路径</h2>
          </div>
          <button type="button" className="text-button" onClick={() => onNavigate('chapter/basics')}>
            从第一章开始 <IconArrowRight width={14} height={14} />
          </button>
        </div>
        <div className="chapter-grid">
          {topLevelChapters.map((node) => {
            const progress = getChapterProgress(node, data);
            const percent = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;
            return (
              <button
                type="button"
                className="chapter-card"
                key={node.id}
                onClick={() => onNavigate(`chapter/${node.id}`)}
              >
                <div className="chapter-card-top">
                  <span className="chapter-index">{node.title.slice(0, 2)}</span>
                  <span className="chapter-card-percent">{percent}%</span>
                </div>
                <h3>{node.title.replace(/^\d+\s*/, '')}</h3>
                <p>{node.summary}</p>
                <div className="chapter-card-tags">
                  {node.skills.slice(0, 3).map((skill) => (
                    <span className="chip" key={skill}>{skill}</span>
                  ))}
                </div>
                <div className="progress-track" aria-hidden="true">
                  <div className="progress-fill" style={{ width: `${percent}%` }} />
                </div>
                <small className="chapter-card-meta">{progress.done} / {progress.total} 节已完成</small>
              </button>
            );
          })}
        </div>
      </section>

      <section className="two-column-section">
        <div className="section-block panel-block">
          <div className="section-head compact">
            <div>
              <span className="eyebrow">RECENT NOTES</span>
              <h2>最近笔记</h2>
            </div>
            <button type="button" className="text-button" onClick={() => onNavigate('notes')}>查看全部</button>
          </div>
          {recentNotes.length === 0 ? (
            <div className="empty-state">
              <IconNotes width={28} height={28} />
              <p>还没有章节笔记。打开任意章节，在右侧记录你的理解。</p>
              <button type="button" className="button secondary small" onClick={() => onNavigate(`chapter/${continueChapter.id}`)}>
                去写第一条笔记
              </button>
            </div>
          ) : (
            <div className="recent-list">
              {recentNotes.map((note) => {
                const chapter = chapters.find((item) => item.id === note.chapterId);
                return (
                  <button
                    type="button"
                    className="recent-item"
                    key={note.chapterId}
                    onClick={() => onNavigate(`chapter/${note.chapterId}`)}
                  >
                    <div className="recent-item-top">
                      <strong>{chapter?.title ?? '未知章节'}</strong>
                      <time>{formatDateTime(note.updatedAt)}</time>
                    </div>
                    <p>{excerpt(note.content, 90)}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="section-block panel-block">
          <div className="section-head compact">
            <div>
              <span className="eyebrow">INSIGHTS</span>
              <h2>最近使用理解</h2>
            </div>
            <button type="button" className="text-button" onClick={() => onNavigate('insights')}>查看全部</button>
          </div>
          {recentInsights.length === 0 ? (
            <div className="empty-state">
              <IconBulb width={28} height={28} />
              <p>还没有使用理解文章。把你对 Trae 的判断、方法和踩坑记录下来。</p>
              <button type="button" className="button secondary small" onClick={() => onNavigate('insights')}>
                新建使用理解
              </button>
            </div>
          ) : (
            <div className="recent-list">
              {recentInsights.map((insight) => (
                <button
                  type="button"
                  className="recent-item"
                  key={insight.id}
                  onClick={() => onNavigate(`insights/${insight.id}`)}
                >
                  <div className="recent-item-top">
                    <strong>{insight.title}</strong>
                    <time>{formatDateTime(insight.updatedAt)}</time>
                  </div>
                  <p>{excerpt(insight.content, 90)}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
