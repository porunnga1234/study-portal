import { useState, useEffect } from 'react';
import {
  Home,
  BookOpen,
  FlaskConical,
  Swords,
  Moon,
  Sun,
  Atom,
} from 'lucide-react';
import type { AppTab, MasteryStatus } from './types/chemistry';
import { recordPortalStudy } from './services/portalTracker';
import { HomeView } from './components/HomeView';
import { MemorizeView } from './components/MemorizeView';
import { SoloQuizView } from './components/SoloQuizView';
import { OnlineBattleView } from './components/OnlineBattleView';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('battle');
  const [darkMode, setDarkMode] = useState<boolean>(
    () => localStorage.getItem('chemlab_dark') === '1'
  );
  const [focusSheetItemId, setFocusSheetItemId] = useState<string | null>(null);

  const [masteryMap, setMasteryMap] = useState<Record<string, MasteryStatus>>(
    () => {
      try {
        return JSON.parse(localStorage.getItem('chemlab_mastery') || '{}');
      } catch {
        return {};
      }
    }
  );

  const [solvedMap, setSolvedMap] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('chemlab_solved') || '{}');
    } catch {
      return {};
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-theme',
      darkMode ? 'dark' : 'light'
    );
    localStorage.setItem('chemlab_dark', darkMode ? '1' : '0');
  }, [darkMode]);

  const handleUpdateMastery = (itemId: string, status: MasteryStatus) => {
    setMasteryMap((prev) => {
      const next = { ...prev, [itemId]: status };
      localStorage.setItem('chemlab_mastery', JSON.stringify(next));
      return next;
    });
  };

  const handleRecordQuizResult = (questionId: string, isCorrect: boolean) => {
    setSolvedMap((prev) => {
      const next = { ...prev, [questionId]: isCorrect };
      localStorage.setItem('chemlab_solved', JSON.stringify(next));
      return next;
    });
    recordPortalStudy(isCorrect);
  };

  const wrongIds = Object.entries(solvedMap)
    .filter(([, ok]) => !ok)
    .map(([id]) => id);

  const handleJumpToSheet = (sheetItemId: string) => {
    setFocusSheetItemId(sheetItemId);
    setActiveTab('memorize');
  };

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="top-nav-inner">
          <button
            type="button"
            className="brand-btn"
            onClick={() => setActiveTab('home')}
          >
            <div className="brand-icon">
              <Atom size={20} />
            </div>
            <div className="brand-text">
              <span className="brand-name">ChemLab Arena</span>
              <span className="brand-sub mono">LAB NOTEBOOK</span>
            </div>
          </button>

          <nav className="nav-tabs" aria-label="メインナビゲーション">
            <button
              type="button"
              className={`nav-tab ${activeTab === 'home' ? 'active' : ''}`}
              onClick={() => setActiveTab('home')}
            >
              <Home size={16} />
              <span>ホーム</span>
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'memorize' ? 'active' : ''}`}
              onClick={() => setActiveTab('memorize')}
            >
              <BookOpen size={16} />
              <span>赤シート</span>
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'quiz' ? 'active' : ''}`}
              onClick={() => setActiveTab('quiz')}
            >
              <FlaskConical size={16} />
              <span>ソロ演習</span>
            </button>
            <button
              type="button"
              className={`nav-tab nav-battle ${
                activeTab === 'battle' ? 'active' : ''
              }`}
              onClick={() => setActiveTab('battle')}
            >
              <Swords size={16} />
              <span>オンライン対戦</span>
            </button>
          </nav>

          <button
            type="button"
            className="theme-toggle-btn"
            onClick={() => setDarkMode((d) => !d)}
            title={darkMode ? 'ライトラボへ切替' : 'ダークラボへ切替'}
            aria-label="テーマ切替"
          >
            {darkMode ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      <main className="main-container">
        {activeTab === 'home' && (
          <HomeView
            masteryMap={masteryMap}
            solvedMap={solvedMap}
            wrongIds={wrongIds}
            onNavigate={setActiveTab}
          />
        )}
        {activeTab === 'memorize' && (
          <MemorizeView
            masteryMap={masteryMap}
            onUpdateMastery={handleUpdateMastery}
            focusItemId={focusSheetItemId}
          />
        )}
        {activeTab === 'quiz' && (
          <SoloQuizView
            wrongIds={wrongIds}
            onRecordResult={handleRecordQuizResult}
            onJumpToSheet={handleJumpToSheet}
          />
        )}
        {activeTab === 'battle' && (
          <OnlineBattleView
            masteryMap={masteryMap}
            onUpdateMastery={handleUpdateMastery}
            onJumpToSheet={handleJumpToSheet}
          />
        )}
      </main>
    </div>
  );
}

export default App;
