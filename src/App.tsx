import { useCallback, useEffect, useMemo, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { ChapterView } from './components/ChapterView';
import { NotesView } from './components/NotesView';
import { InsightsView } from './components/InsightsView';
import { DataView } from './components/DataView';
import { SearchOverlay } from './components/SearchOverlay';
import { chapterMap } from './data/chapters';
import { emptyData, loadData, saveData } from './lib/storage';
import type { AppData, Insight, Note, ProgressStatus } from './types';
import { IconMenu, IconSearch } from './components/Icons';

interface Route {
  section: 'home' | 'chapter' | 'notes' | 'insights' | 'data' | 'not-found';
  id?: string;
  path: string;
}

function parseHash(): Route {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const parts = raw.split('/').filter(Boolean);
  if (parts.length === 0) return { section: 'home', path: '' };
  if (parts[0] === 'chapter' && parts[1]) return { section: 'chapter', id: parts[1], path: 'chapter' };
  if (parts[0] === 'notes') return { section: 'notes', path: 'notes' };
  if (parts[0] === 'insights') return { section: 'insights', id: parts[1], path: 'insights' };
  if (parts[0] === 'data') return { section: 'data', path: 'data' };
  return { section: 'not-found', path: raw };
}

export default function App() {
  const [data, setData] = useState<AppData>(() => loadData());
  const [route, setRoute] = useState<Route>(() => parseHash());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    saveData(data);
    setSavedAt(new Date());
  }, [data]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [route.section, route.id]);

  const navigate = useCallback((path: string) => {
    const nextHash = path ? `#/${path}` : '#/';
    if (window.location.hash === nextHash) {
      setRoute(parseHash());
    } else {
      window.location.hash = nextHash;
    }
  }, []);

  const currentChapter = route.section === 'chapter' && route.id ? chapterMap.get(route.id) : undefined;

  useEffect(() => {
    const title = currentChapter?.title ?? (
      route.section === 'home' ? '学习总览' :
      route.section === 'notes' ? '笔记中心' :
      route.section === 'insights' ? '使用理解' :
      route.section === 'data' ? '数据管理' : '未找到页面'
    );
    document.title = `${title} · Trae 学习笔记`;
  }, [route.section, currentChapter]);

  const pageTitle = useMemo(() => {
    if (route.section === 'home') return '学习总览';
    if (route.section === 'notes') return '笔记中心';
    if (route.section === 'insights') return '使用理解';
    if (route.section === 'data') return '数据管理';
    if (route.section === 'chapter') return currentChapter?.title ?? '未找到章节';
    return '未找到页面';
  }, [route.section, currentChapter]);

  const handleProgressChange = (chapterId: string, status: ProgressStatus) => {
    setData((current) => ({
      ...current,
      progress: { ...current.progress, [chapterId]: status },
    }));
  };

  const handleNoteChange = (note: Note) => {
    setData((current) => ({
      ...current,
      notes: { ...current.notes, [note.chapterId]: note },
    }));
  };

  const handleInsightSave = (insight: Insight) => {
    setData((current) => {
      const exists = current.insights.some((item) => item.id === insight.id);
      return {
        ...current,
        insights: exists
          ? current.insights.map((item) => (item.id === insight.id ? insight : item))
          : [insight, ...current.insights],
      };
    });
  };

  const handleInsightDelete = (id: string) => {
    setData((current) => ({
      ...current,
      insights: current.insights.filter((item) => item.id !== id),
    }));
  };

  const handleReplaceData = (next: AppData) => setData(next);
  const handleClearData = () => setData(emptyData());

  const renderPage = () => {
    if (route.section === 'home') {
      return <Dashboard data={data} onNavigate={navigate} onOpenSearch={() => setSearchOpen(true)} />;
    }
    if (route.section === 'chapter') {
      if (!currentChapter) {
        return (
          <div className="page">
            <div className="empty-state large">
              <h2>未找到这个章节</h2>
              <p>章节链接可能已失效，请从左侧学习树重新选择。</p>
              <button type="button" className="button primary" onClick={() => navigate('')}>返回学习总览</button>
            </div>
          </div>
        );
      }
      return (
        <ChapterView
          chapter={currentChapter}
          data={data}
          onNavigate={navigate}
          onProgressChange={handleProgressChange}
          onNoteChange={handleNoteChange}
        />
      );
    }
    if (route.section === 'notes') {
      return <NotesView data={data} onNavigate={navigate} />;
    }
    if (route.section === 'insights') {
      return (
        <InsightsView
          data={data}
          selectedId={route.id}
          onNavigate={navigate}
          onSave={handleInsightSave}
          onDelete={handleInsightDelete}
        />
      );
    }
    if (route.section === 'data') {
      return <DataView data={data} onReplace={handleReplaceData} onClear={handleClearData} />;
    }
    return (
      <div className="page">
        <div className="empty-state large">
          <h2>页面不存在</h2>
          <p>请检查地址，或返回学习总览。</p>
          <button type="button" className="button primary" onClick={() => navigate('')}>返回学习总览</button>
        </div>
      </div>
    );
  };

  return (
    <div className="app-shell">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        path={route.path}
        activeChapterId={route.section === 'chapter' ? route.id : undefined}
        data={data}
        onNavigate={navigate}
        onOpenSearch={() => setSearchOpen(true)}
      />
      <div className="main-shell">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-button mobile-menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label="打开侧边栏"
            >
              <IconMenu />
            </button>
            <div className="topbar-title">
              <span className="topbar-kicker">Trae 学习笔记</span>
              <strong>{pageTitle}</strong>
            </div>
          </div>
          <div className="topbar-right">
            <button type="button" className="topbar-search" onClick={() => setSearchOpen(true)}>
              <IconSearch width={16} height={16} />
              <span>搜索</span>
              <kbd>Ctrl K</kbd>
            </button>
            <span className="save-indicator" title={savedAt ? `已保存于 ${savedAt.toLocaleTimeString('zh-CN')}` : '自动保存'}>
              <span className="save-dot" />
              本地已保存
            </span>
          </div>
        </header>
        <main className="content-area" id="main-content">
          {renderPage()}
        </main>
      </div>
      <SearchOverlay
        open={searchOpen}
        data={data}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigate}
      />
    </div>
  );
}
