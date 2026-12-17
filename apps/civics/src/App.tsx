import { useState } from 'react';
import { Navbar, type AppTab } from './components/Navbar';
import { OnlineHub } from './components/online/OnlineHub';
import { RoomLobby } from './components/online/RoomLobby';
import { BattleArena } from './components/online/BattleArena';
import { BattleResult } from './components/online/BattleResult';
import { SoloStudy } from './components/solo/SoloStudy';
import { TermDictionary } from './components/dictionary/TermDictionary';
import { SettingsModal } from './components/settings/SettingsModal';
import { useStorage } from './hooks/useStorage';
import { useOnlineRoom } from './hooks/useOnlineRoom';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('online');
  const [soloInitialMode, setSoloInitialMode] = useState<'review' | 'units'>('units');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const {
    storage,
    setNickname,
    toggleSound,
    toggleTheme,
    addToReviewList,
    removeFromReviewList,
    clearReviewList,
    recordAnswerResult,
    getExportCode,
    applyImportCode,
  } = useStorage();

  const online = useOnlineRoom(storage.playerId);

  const inActiveMatch = Boolean(online.room && online.room.status === 'playing');

  const handleGoToSoloReview = async () => {
    if (online.room) {
      await online.leave();
    }
    setSoloInitialMode('review');
    setActiveTab('solo');
  };

  const handleGoToSoloUnits = () => {
    setSoloInitialMode('units');
    setActiveTab('solo');
  };

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Navbar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab === 'solo') setSoloInitialMode('units');
          setActiveTab(tab);
        }}
        reviewCount={storage.reviewList.length}
        soundEnabled={storage.soundEnabled}
        onToggleSound={toggleSound}
        theme={storage.theme}
        onToggleTheme={toggleTheme}
        onOpenSettings={() => setSettingsOpen(true)}
        inActiveMatch={inActiveMatch}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'online' ? (
          !online.room ? (
            <OnlineHub
              nickname={storage.nickname}
              onChangeNickname={setNickname}
              loading={online.loading}
              error={online.error}
              onClearError={online.clearError}
              publicRooms={online.publicRooms}
              publicRoomsDenied={online.publicRoomsDenied}
              onCreateRoom={online.createOnlineRoom}
              onJoinRoom={online.joinOnlineRoom}
              onStartDemoBattle={online.startDemoRoom}
              onGoToSolo={handleGoToSoloUnits}
            />
          ) : online.room.status === 'lobby' ? (
            <RoomLobby
              room={online.room}
              playerId={storage.playerId}
              isDemoMode={online.isDemoMode}
              onUpdateSettings={online.updateSettings}
              onUpdateVisibility={online.updateVisibility}
              onSendChat={online.sendChat}
              onStartMatch={online.startMatch}
              onLeave={online.leave}
            />
          ) : online.room.status === 'playing' ? (
            <BattleArena
              room={online.room}
              playerId={storage.playerId}
              onBuzz={online.buzz}
              onSubmitAnswer={online.submitAnswer}
              onCloseUnanswered={online.closeUnanswered}
              onNextRound={online.nextRound}
              onSendChat={online.sendChat}
              onBackToLobby={online.backToLobby}
              onLeave={online.leave}
            />
          ) : (
            <BattleResult
              room={online.room}
              playerId={storage.playerId}
              reviewList={storage.reviewList}
              onAddToReviewList={addToReviewList}
              onRemoveFromReviewList={removeFromReviewList}
              onStartSoloReview={() => void handleGoToSoloReview()}
              onBackToLobby={online.backToLobby}
              onSendChat={online.sendChat}
              onLeave={online.leave}
            />
          )
        ) : activeTab === 'solo' ? (
          <SoloStudy
            initialMode={soloInitialMode}
            reviewList={storage.reviewList}
            mastery={storage.mastery}
            onAddToReviewList={addToReviewList}
            onRemoveFromReviewList={removeFromReviewList}
            onClearReviewList={clearReviewList}
            onRecordAnswer={recordAnswerResult}
          />
        ) : (
          <TermDictionary
            reviewList={storage.reviewList}
            mastery={storage.mastery}
            onAddToReviewList={addToReviewList}
            onRemoveFromReviewList={removeFromReviewList}
          />
        )}
      </main>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        getExportCode={getExportCode}
        onImportCode={applyImportCode}
      />
    </div>
  );
}
