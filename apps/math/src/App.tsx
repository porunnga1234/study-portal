import React, { useEffect, useMemo, useState } from 'react';
import type {
  CatalogManifest,
  QuestionItem,
  SubjectId,
  UnitCatalogEntry,
  UnitDataset,
} from './types/question';
import type {
  SessionRecordItem,
  StudyMode,
  StudyStoreData,
} from './types/progress';
import type { MockTestPaper, MockTestRound } from './types/mockTest';
import { loadAllAvailableQuestions } from './services/dataLoader';
import {
  createInitialStore,
  incrementCompletedSessions,
  loadStore,
  recordApproachResult,
  recordMockTestAttempt,
  recordPracticeResult,
  saveStore,
  toggleQuestionBookmark,
  updateAppSettings,
} from './services/progressStore';
import {
  generateComprehensiveMockTest,
  generateUnitMockTest,
} from './services/mockTest/mockTestEngine';
import { ActiveTab, Header } from './components/common/Header';
import { StatsSettingsModal } from './components/common/StatsSettingsModal';
import { HomePage } from './pages/HomePage';
import { StudySessionPage } from './pages/StudySessionPage';
import { ChartBookPage } from './pages/ChartBookPage';
import { SessionSummaryPage } from './pages/SessionSummaryPage';
import { MockTestHubPage } from './pages/MockTestHubPage';
import { MockTestSessionPage } from './pages/MockTestSessionPage';
import { OnlineBattlePage } from './pages/OnlineBattlePage';

type ViewState =
  | { kind: 'main'; tab: ActiveTab }
  | {
      kind: 'session';
      title: string;
      questions: QuestionItem[];
      mode: StudyMode;
      sessionKey: number;
    }
  | {
      kind: 'summary';
      records: SessionRecordItem[];
      mode: StudyMode;
    }
  | {
      kind: 'mockSession';
      paper: MockTestPaper;
      sessionKey: number;
    };

export const App: React.FC = () => {
  const [store, setStore] = useState<StudyStoreData>(() => loadStore());
  const [catalog, setCatalog] = useState<CatalogManifest | null>(null);
  const [unitDatasets, setUnitDatasets] = useState<Record<string, UnitDataset>>({});
  const [allQuestions, setAllQuestions] = useState<QuestionItem[]>([]);
  const [loadingError, setLoadingError] = useState<string | null>(null);

  const [selectedMode, setSelectedMode] = useState<StudyMode>(
    () => loadStore().settings.defaultMode
  );
  const [view, setView] = useState<ViewState>({ kind: 'main', tab: 'home' });
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  // Sync dark/light theme attribute on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', store.settings.theme);
  }, [store.settings.theme]);

  useEffect(() => {
    loadAllAvailableQuestions()
      .then((res) => {
        setCatalog(res.catalog);
        setUnitDatasets(res.unitDatasets);
        setAllQuestions(res.allQuestions);
      })
      .catch((err: Error) => {
        setLoadingError(err.message);
      });
  }, []);

  const questionsMap = useMemo(() => {
    const map: Record<string, QuestionItem> = {};
    for (const q of allQuestions) {
      map[q.id] = q;
    }
    return map;
  }, [allQuestions]);

  const handleChangeMode = (mode: StudyMode) => {
    setSelectedMode(mode);
    setStore((prev) => updateAppSettings(prev, { defaultMode: mode }));
  };

  const handleStartSession = (
    questions: QuestionItem[],
    mode: StudyMode,
    title: string
  ) => {
    if (questions.length === 0) return;
    setView({
      kind: 'session',
      title,
      questions,
      mode,
      sessionKey: Date.now(),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartUnitMock = (unit: UnitCatalogEntry, round: MockTestRound) => {
    const paper = generateUnitMockTest(unit, round);
    setView({
      kind: 'mockSession',
      paper,
      sessionKey: Date.now(),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartComprehensiveMock = (subjectId: SubjectId | 'all') => {
    if (!catalog) return;
    const paper = generateComprehensiveMockTest(catalog, subjectId, 'random');
    setView({
      kind: 'mockSession',
      paper,
      sessionKey: Date.now(),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loadingError) {
    return (
      <div className="main-container" style={{ textAlign: 'center', paddingTop: '4rem' }}>
        <h2>データの読み込み中にエラーが発生しました</h2>
        <p style={{ color: 'var(--text-secondary)' }}>{loadingError}</p>
      </div>
    );
  }

  if (!catalog) {
    return (
      <div className="main-container" style={{ textAlign: 'center', paddingTop: '4rem' }}>
        <p style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
          問題データを読み込んでいます...
        </p>
      </div>
    );
  }

  return (
    <>
      <Header
        activeTab={
          view.kind === 'main'
            ? view.tab
            : view.kind === 'mockSession'
              ? 'mocktest'
              : 'home'
        }
        theme={store.settings.theme}
        onNavigate={(tab) => setView({ kind: 'main', tab })}
        onToggleTheme={() =>
          setStore((prev) =>
            updateAppSettings(prev, {
              theme: prev.settings.theme === 'light' ? 'dark' : 'light',
            })
          )
        }
        onOpenSettings={() => setSettingsModalOpen(true)}
      />

      {view.kind === 'main' && view.tab === 'home' && (
        <HomePage
          catalog={catalog}
          unitDatasets={unitDatasets}
          allQuestions={allQuestions}
          store={store}
          selectedMode={selectedMode}
          onChangeMode={handleChangeMode}
          onStartSession={handleStartSession}
        />
      )}

      {view.kind === 'main' && view.tab === 'mocktest' && (
        <MockTestHubPage
          catalog={catalog}
          store={store}
          onStartUnitMock={handleStartUnitMock}
          onStartComprehensiveMock={handleStartComprehensiveMock}
        />
      )}

      {view.kind === 'main' && view.tab === 'chartbook' && (
        <ChartBookPage
          questions={allQuestions}
          store={store}
          onStartSingleQuestion={(q, mode) =>
            handleStartSession([q], mode, `例題 ${q.exampleNumber} ピンポイント演習`)
          }
          onToggleBookmark={(qId) =>
            setStore((prev) => toggleQuestionBookmark(prev, qId))
          }
        />
      )}

      {view.kind === 'main' && view.tab === 'battle' && (
        <OnlineBattlePage questions={allQuestions} />
      )}

      {view.kind === 'session' && (
        <StudySessionPage
          key={view.sessionKey}
          sessionTitle={view.title}
          questions={view.questions}
          initialMode={view.mode}
          store={store}
          onRecordApproach={(params) =>
            setStore((prev) => recordApproachResult(prev, params))
          }
          onRecordPractice={(params) =>
            setStore((prev) => recordPracticeResult(prev, params))
          }
          onToggleBookmark={(qId) =>
            setStore((prev) => toggleQuestionBookmark(prev, qId))
          }
          onFinishSession={(records, mode) => {
            setStore((prev) => incrementCompletedSessions(prev));
            setView({ kind: 'summary', records, mode });
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onExit={() => setView({ kind: 'main', tab: 'home' })}
        />
      )}

      {view.kind === 'summary' && (
        <SessionSummaryPage
          mode={view.mode}
          records={view.records}
          questionsMap={questionsMap}
          onRetryWeakQuestions={(weakQs) =>
            handleStartSession(weakQs, view.mode, '弱点・ミス問題の再演習')
          }
          onBackHome={() => setView({ kind: 'main', tab: 'home' })}
        />
      )}

      {view.kind === 'mockSession' && (() => {
        const currentPaper = view.paper;
        const unitEntry =
          currentPaper.scope === 'unit' && currentPaper.unitId
            ? catalog.units.find((u) => u.unitId === currentPaper.unitId)
            : undefined;
        const nextRound: MockTestRound | undefined =
          unitEntry && currentPaper.round === 1
            ? 2
            : unitEntry && currentPaper.round === 2
              ? 3
              : unitEntry && currentPaper.round === 3
                ? 'random'
                : undefined;

        return (
          <MockTestSessionPage
            key={view.sessionKey}
            paper={currentPaper}
            onSaveAttempt={(attempt) =>
              setStore((prev) => recordMockTestAttempt(prev, attempt))
            }
            onNextRound={
              unitEntry && nextRound !== undefined
                ? () => handleStartUnitMock(unitEntry, nextRound)
                : undefined
            }
            onRetryRandom={() => {
              if (unitEntry) {
                handleStartUnitMock(unitEntry, 'random');
              } else {
                handleStartComprehensiveMock(currentPaper.subjectId ?? 'all');
              }
            }}
            onExit={() => setView({ kind: 'main', tab: 'mocktest' })}
          />
        );
      })()}

      {settingsModalOpen && (
        <StatsSettingsModal
          store={store}
          allQuestions={allQuestions}
          onClose={() => setSettingsModalOpen(false)}
          onUpdateSettings={(patch) =>
            setStore((prev) => updateAppSettings(prev, patch))
          }
          onReplaceStore={(nextStore) => setStore(nextStore)}
          onResetStore={() => {
            const fresh = createInitialStore();
            saveStore(fresh);
            setStore(fresh);
          }}
        />
      )}
    </>
  );
};
