import { useRef, useState } from 'react';
import type { AppData } from '../types';
import { chapterMap } from '../data/chapters';
import { exportData, readImportFile } from '../lib/storage';
import { formatDateTime } from '../lib/format';
import { IconDatabase, IconDownload, IconTrash, IconUpload } from './Icons';

interface DataViewProps {
  data: AppData;
  onReplace: (data: AppData) => void;
  onClear: () => void;
}

export function DataView({ data, onReplace, onClear }: DataViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const noteCount = Object.values(data.notes).filter((note) => note.content.trim() || note.tags.length > 0).length;
  const progressCount = Object.values(data.progress).filter((status) => status !== 'not-started').length;

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setMessage('');
    try {
      const imported = await readImportFile(file);
      const confirmed = window.confirm(
        '导入会覆盖当前浏览器中的全部笔记、学习进度和使用理解。确定继续吗？',
      );
      if (!confirmed) return;
      onReplace(imported);
      setMessage('备份已导入，当前数据已更新。');
    } catch (err) {
      setError(err instanceof Error ? err.message : '导入失败，请检查备份文件。');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleClear = () => {
    if (!window.confirm('确定清空当前浏览器中的全部笔记、学习进度和使用理解吗？此操作无法恢复，建议先导出备份。')) {
      return;
    }
    onClear();
    setMessage('个人数据已清空。');
    setError('');
  };

  const handleExportMarkdown = () => {
    const lines: string[] = ['# Trae 学习笔记导出', '', `导出时间：${formatDateTime(new Date().toISOString())}`, ''];
    lines.push('## 章节笔记', '');
    for (const note of Object.values(data.notes)) {
      if (!note.content.trim()) continue;
      const chapter = chapterMap.get(note.chapterId);
      lines.push(`### ${chapter?.title ?? note.chapterId}`, '');
      if (note.tags.length > 0) lines.push(`标签：${note.tags.join('、')}`, '');
      lines.push(note.content.trim(), '');
    }
    lines.push('## 使用理解', '');
    for (const insight of data.insights) {
      lines.push(`### ${insight.title}`, '');
      if (insight.tags.length > 0) lines.push(`标签：${insight.tags.join('、')}`, '');
      lines.push(insight.content.trim(), '');
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `trae-studytree-notes-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page data-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">LOCAL DATA</span>
          <h1>数据管理</h1>
          <p>你的笔记、学习进度和使用理解保存在当前浏览器本地。清除浏览器数据或更换域名前，请先导出备份。</p>
        </div>
      </header>

      {message && <div className="notice success" role="status">{message}</div>}
      {error && <div className="notice error" role="alert">{error}</div>}

      <section className="stat-grid data-stats">
        <div className="stat-card">
          <span className="stat-icon"><IconDatabase /></span>
          <div>
            <small>章节笔记</small>
            <strong>{noteCount}</strong>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon"><IconDatabase /></span>
          <div>
            <small>已标记进度</small>
            <strong>{progressCount}</strong>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon"><IconDatabase /></span>
          <div>
            <small>使用理解文章</small>
            <strong>{data.insights.length}</strong>
          </div>
        </div>
      </section>

      <div className="data-grid">
        <section className="data-card">
          <div className="data-card-icon"><IconDownload /></div>
          <h2>导出备份</h2>
          <p>将全部个人数据导出为 JSON 文件，可用于备份或迁移到另一台设备。</p>
          <div className="data-card-actions">
            <button type="button" className="button primary" onClick={() => exportData(data)}>
              <IconDownload width={16} height={16} />
              导出 JSON 备份
            </button>
            <button type="button" className="button secondary" onClick={handleExportMarkdown}>
              导出 Markdown
            </button>
          </div>
        </section>

        <section className="data-card">
          <div className="data-card-icon"><IconUpload /></div>
          <h2>导入恢复</h2>
          <p>选择之前导出的 JSON 备份文件。导入会覆盖当前浏览器中的个人数据，请确认后再操作。</p>
          <div className="data-card-actions">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="visually-hidden"
              id="backup-file-input"
              onChange={(event) => handleImport(event.target.files?.[0])}
            />
            <button
              type="button"
              className="button secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <IconUpload width={16} height={16} />
              选择备份文件
            </button>
          </div>
        </section>

        <section className="data-card danger-card">
          <div className="data-card-icon"><IconTrash /></div>
          <h2>清空个人数据</h2>
          <p>删除当前浏览器中的全部章节笔记、学习进度和使用理解。课程内容本身不会受影响。</p>
          <div className="data-card-actions">
            <button type="button" className="button danger-ghost" onClick={handleClear}>
              <IconTrash width={16} height={16} />
              清空个人数据
            </button>
          </div>
        </section>
      </div>

      <section className="data-note">
        <h2>关于数据存储</h2>
        <ul>
          <li>课程章节内容随网站代码发布，更新网站不会覆盖你的个人笔记。</li>
          <li>个人数据保存在当前浏览器的 localStorage 中，不会自动上传 GitHub 或同步到其他设备。</li>
          <li>如果更换浏览器、清理站点数据或网站域名变化，需要先导出备份再导入。</li>
          <li>后续如需跨设备同步，可以再扩展账号与云端存储能力。</li>
        </ul>
      </section>
    </div>
  );
}
