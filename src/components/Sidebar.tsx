import { useEffect, useMemo, useState } from 'react';
import { chapters, getChildren, getBreadcrumb } from '../data/chapters';
import type { AppData } from '../types';
import {
  IconBook,
  IconBulb,
  IconChevronDown,
  IconChevronRight,
  IconClose,
  IconDatabase,
  IconHome,
  IconNotes,
  IconSearch,
} from './Icons';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  path: string;
  activeChapterId?: string;
  data: AppData;
  onNavigate: (path: string) => void;
  onOpenSearch: () => void;
}

export function Sidebar({ open, onClose, path, activeChapterId, data, onNavigate, onOpenSearch }: SidebarProps) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(['basics']));

  useEffect(() => {
    if (!activeChapterId) return;
    const ancestors = getBreadcrumb(activeChapterId)
      .filter((item) => item.parentId === null)
      .map((item) => item.id);
    if (ancestors.length > 0) {
      setExpanded((current) => {
        const next = new Set(current);
        ancestors.forEach((id) => next.add(id));
        return next;
      });
    }
  }, [activeChapterId]);

  const completedCount = useMemo(
    () => Object.values(data.progress).filter((status) => status === 'completed').length,
    [data.progress],
  );
  const totalChapters = chapters.length;
  const progressPercent = totalChapters ? Math.round((completedCount / totalChapters) * 100) : 0;

  const toggle = (id: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => setExpanded(new Set(chapters.filter((item) => item.parentId === null).map((item) => item.id)));
  const collapseAll = () => setExpanded(new Set());

  const navigate = (nextPath: string) => {
    onNavigate(nextPath);
    onClose();
  };

  const renderNode = (id: string, depth: number) => {
    const node = chapters.find((item) => item.id === id);
    if (!node) return null;
    const children = getChildren(node.id);
    const isOpen = expanded.has(node.id);
    const isActive = activeChapterId === node.id;

    return (
      <div key={node.id} className="tree-node">
        <div
          className={`tree-row${isActive ? ' is-active' : ''}`}
          style={{ paddingLeft: `${12 + depth * 14}px` }}
        >
          {children.length > 0 ? (
            <button
              type="button"
              className="tree-toggle"
              onClick={() => toggle(node.id)}
              aria-label={isOpen ? `收起 ${node.title}` : `展开 ${node.title}`}
              aria-expanded={isOpen}
            >
              {isOpen ? <IconChevronDown width={14} height={14} /> : <IconChevronRight width={14} height={14} />}
            </button>
          ) : (
            <span className="tree-toggle-spacer" />
          )}
          <button
            type="button"
            className="tree-label"
            onClick={() => navigate(`chapter/${node.id}`)}
            title={node.title}
          >
            <span className="tree-label-text">{node.title}</span>
            {data.progress[node.id] === 'completed' && <span className="tree-dot is-done" aria-label="已完成" />}
            {data.progress[node.id] === 'learning' && <span className="tree-dot is-learning" aria-label="学习中" />}
          </button>
        </div>
        {children.length > 0 && isOpen && (
          <div className="tree-children">
            {children.map((child) => renderNode(child.id, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <div className={`sidebar-scrim${open ? ' is-visible' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`sidebar${open ? ' is-open' : ''}`} aria-label="主导航">
        <div className="sidebar-header">
          <button type="button" className="brand" onClick={() => navigate('')}>
            <span className="brand-mark" aria-hidden="true">
              <IconBook width={20} height={20} />
            </span>
            <span className="brand-copy">
              <strong>Trae 学习笔记</strong>
              <small>学习树 · 实践 · 复盘</small>
            </span>
          </button>
          <button type="button" className="icon-button sidebar-close" onClick={onClose} aria-label="关闭侧边栏">
            <IconClose />
          </button>
        </div>

        <div className="sidebar-search">
          <button type="button" className="search-trigger" onClick={onOpenSearch}>
            <IconSearch width={16} height={16} />
            <span>搜索章节、笔记、理解</span>
            <kbd>Ctrl K</kbd>
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="功能导航">
          <button
            type="button"
            className={`nav-item${path === '' ? ' is-active' : ''}`}
            onClick={() => navigate('')}
          >
            <IconHome />
            <span>学习总览</span>
          </button>
          <button
            type="button"
            className={`nav-item${path === 'notes' ? ' is-active' : ''}`}
            onClick={() => navigate('notes')}
          >
            <IconNotes />
            <span>笔记中心</span>
            <span className="nav-count">{Object.keys(data.notes).length}</span>
          </button>
          <button
            type="button"
            className={`nav-item${path === 'insights' ? ' is-active' : ''}`}
            onClick={() => navigate('insights')}
          >
            <IconBulb />
            <span>使用理解</span>
            <span className="nav-count">{data.insights.length}</span>
          </button>
          <button
            type="button"
            className={`nav-item${path === 'data' ? ' is-active' : ''}`}
            onClick={() => navigate('data')}
          >
            <IconDatabase />
            <span>数据管理</span>
          </button>
        </nav>

        <div className="sidebar-tree-header">
          <span>学习路径</span>
          <div className="tree-actions">
            <button type="button" onClick={expandAll}>展开</button>
            <button type="button" onClick={collapseAll}>收起</button>
          </div>
        </div>

        <div className="sidebar-tree" role="tree" aria-label="Trae 学习章节树">
          {getChildren(null).map((node) => renderNode(node.id, 0))}
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-progress">
            <div className="sidebar-progress-top">
              <span>学习进度</span>
              <strong>{progressPercent}%</strong>
            </div>
            <div className="progress-track" aria-hidden="true">
              <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
            </div>
            <small>{completedCount} / {totalChapters} 个章节已完成</small>
          </div>
          <p className="local-note">个人笔记保存在当前浏览器</p>
        </div>
      </aside>
    </>
  );
}
