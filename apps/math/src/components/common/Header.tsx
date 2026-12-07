import React from 'react';
import { BookOpen, ClipboardCheck, Compass, Home, Moon, SlidersHorizontal, Sun, Swords } from 'lucide-react';

export type ActiveTab = 'home' | 'mocktest' | 'chartbook' | 'battle';

interface HeaderProps {
  activeTab: ActiveTab;
  theme: 'light' | 'dark';
  onNavigate: (tab: ActiveTab) => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  theme,
  onNavigate,
  onToggleTheme,
  onOpenSettings,
}) => {
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <button
          id="nav-brand-home"
          type="button"
          className="brand-button"
          onClick={() => onNavigate('home')}
        >
          <span className="brand-mark" aria-hidden="true">
            <Compass size={19} />
          </span>
          <span>
            <span className="brand-title">Math ChartMaster</span>
            <span className="brand-subtitle">青チャート 最初の一手＆実践記述演習</span>
          </span>
        </button>

        <nav className="header-nav" aria-label="メインナビゲーション">
          <button
            id="nav-tab-home"
            type="button"
            className={`nav-tab-btn ${activeTab === 'home' ? 'active' : ''}`}
            onClick={() => onNavigate('home')}
          >
            <Home size={16} />
            <span className="nav-tab-label">演習</span>
          </button>
          <button
            id="nav-tab-mocktest"
            type="button"
            className={`nav-tab-btn ${activeTab === 'mocktest' ? 'active' : ''}`}
            onClick={() => onNavigate('mocktest')}
          >
            <ClipboardCheck size={16} />
            <span className="nav-tab-label">模擬テスト</span>
          </button>
          <button
            id="nav-tab-chartbook"
            type="button"
            className={`nav-tab-btn ${activeTab === 'chartbook' ? 'active' : ''}`}
            onClick={() => onNavigate('chartbook')}
          >
            <BookOpen size={16} />
            <span className="nav-tab-label">CHART図鑑</span>
          </button>
          <button
            id="nav-tab-battle"
            type="button"
            className={`nav-tab-btn ${activeTab === 'battle' ? 'active' : ''}`}
            onClick={() => onNavigate('battle')}
          >
            <Swords size={16} />
            <span className="nav-tab-label">オンライン対戦</span>
          </button>
          <button
            id="btn-open-stats-settings"
            type="button"
            className="icon-btn"
            onClick={onOpenSettings}
            title="学習分析・設定・バックアップ"
            aria-label="学習分析・設定・バックアップ"
          >
            <SlidersHorizontal size={16} />
          </button>
          <button
            id="btn-toggle-theme"
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            title={theme === 'light' ? 'ダークモードに切替' : 'ライトモードに切替'}
            aria-label="テーマ切替"
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </nav>
      </div>
    </header>
  );
};
