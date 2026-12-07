import { useCallback, useEffect, useRef, useState } from 'react';
import { constellationData } from './data/constellationData';
import StarfieldBackground from './components/StarfieldBackground';
import ConstellationSky from './components/ConstellationSky';
import SecretGateModal from './components/SecretGateModal';
import CosmicBootOverlay from './components/CosmicBootOverlay';
import CountdownLockModal, {
  useCountdownRemaining,
} from './components/CountdownLockModal';
import WishStarSystem from './components/WishStarSystem';
import StarPuzzleModal from './components/StarPuzzleModal';
import PolaroidMemoryModal from './components/PolaroidMemoryModal';
import OpenWhenLetterModal from './components/OpenWhenLetterModal';
import CakeFinaleModal from './components/CakeFinaleModal';
import VinylPlaylistModal from './components/VinylPlaylistBar';
import CreatorStudioModal from './components/CreatorStudioModal';

const STORAGE_KEY = 'sangu_cosmic_timeline_v3';

function loadSavedData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return constellationData;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.stars) && parsed.gateConfig && parsed.finaleConfig) {
      return {
        ...constellationData,
        ...parsed,
        creatorPhone: parsed.creatorPhone ?? constellationData.creatorPhone,
        countdownConfig: parsed.countdownConfig || constellationData.countdownConfig,
        playlist:
          Array.isArray(parsed.playlist) && parsed.playlist.length > 0
            ? parsed.playlist.filter(
                (t) =>
                  !(
                    (t.id === 'song-our-story' || t.id === 'song-midnight-voice') &&
                    !t.hasLocalAudio &&
                    !t.audioUrl
                  )
              )
            : constellationData.playlist,
      };
    }
  } catch {
    // ignore corrupted storage and fall back to defaults
  }
  return constellationData;
}

export default function App() {
  const [universeData, setUniverseData] = useState(loadSavedData);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isBooting, setIsBooting] = useState(false);
  const [countdownBypassed, setCountdownBypassed] = useState(false);
  const [isCountdownOpen, setIsCountdownOpen] = useState(false);
  const [connectedLinks, setConnectedLinks] = useState(0);
  const [solvedIds, setSolvedIds] = useState([]);
  const [visitedIds, setVisitedIds] = useState([]);
  const [pendingPuzzleStar, setPendingPuzzleStar] = useState(null);
  const [activeStar, setActiveStar] = useState(null);
  const [isFinaleOpen, setIsFinaleOpen] = useState(false);
  const [isPlaylistOpen, setIsPlaylistOpen] = useState(false);
  const [isCreatorOpen, setIsCreatorOpen] = useState(false);
  const [studioInitialTab, setStudioInitialTab] = useState('timeline');
  const [lockedToast, setLockedToast] = useState('');
  const [musicState, setMusicState] = useState({
    isPlaying: false,
    bassEnergy: 0,
    trackTitle: '',
  });
  const [wishMicEnabled, setWishMicEnabled] = useState(false);
  const [wishManualTriggerId, setWishManualTriggerId] = useState(0);
  const [wishesCount, setWishesCount] = useState(0);
  const toastTimerRef = useRef(null);

  const countdown = useCountdownRemaining(universeData.countdownConfig);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(universeData));
    } catch {
      // ignore storage quota errors
    }
  }, [universeData]);

  const totalLinks = Math.max(0, universeData.stars.length - 1);

  useEffect(() => {
    setConnectedLinks((prev) => Math.min(prev, totalLinks));
  }, [totalLinks]);

  const handleUpdateData = (updater) => {
    setUniverseData((prev) =>
      typeof updater === 'function' ? updater(prev) : updater
    );
  };

  const handleResetDefaults = () => {
    localStorage.removeItem(STORAGE_KEY);
    setUniverseData(constellationData);
    setConnectedLinks(0);
    setSolvedIds([]);
    setVisitedIds([]);
    setCountdownBypassed(false);
    setWishesCount(0);
  };

  const handleConnectNext = useCallback(() => {
    setConnectedLinks((prev) => Math.min(totalLinks, prev + 1));
  }, [totalLinks]);

  const openStarContent = useCallback((star) => {
    setActiveStar(star);
    setVisitedIds((prev) => (prev.includes(star.id) ? prev : [...prev, star.id]));
  }, []);

  const handleSelectStar = useCallback(
    (star) => {
      const needsPuzzle =
        star.puzzleEnabled !== false &&
        star.puzzleQuestion &&
        !solvedIds.includes(star.id);

      if (needsPuzzle) {
        setPendingPuzzleStar(star);
      } else {
        openStarContent(star);
      }
    },
    [solvedIds, openStarContent]
  );

  const handleClosePuzzle = useCallback(() => setPendingPuzzleStar(null), []);
  const handleCloseActiveStar = useCallback(() => setActiveStar(null), []);
  const handleCloseFinale = useCallback(() => setIsFinaleOpen(false), []);
  const handleCloseCreator = useCallback(() => setIsCreatorOpen(false), []);
  const handleClosePlaylist = useCallback(() => setIsPlaylistOpen(false), []);
  const handleBootComplete = useCallback(() => setIsBooting(false), []);
  const handleMusicStateChange = useCallback((state) => setMusicState(state), []);
  const handleWishGranted = useCallback(() => setWishesCount((c) => c + 1), []);

  const handleUnlockGate = () => {
    setIsUnlocked(true);
    setIsBooting(true);
  };

  const handlePuzzleSolved = (star) => {
    setSolvedIds((prev) => (prev.includes(star.id) ? prev : [...prev, star.id]));
    setPendingPuzzleStar(null);
    openStarContent(star);
  };

  const handleOpenFinale = () => {
    const remaining = totalLinks - connectedLinks;
    if (remaining > 0) {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setLockedToast(
        `Solve each star puzzle and weave ${remaining} more timeline ${remaining === 1 ? 'link' : 'links'} to ignite the Supernova!`
      );
      toastTimerRef.current = setTimeout(() => setLockedToast(''), 2800);
      return;
    }

    if (
      countdown.active &&
      !countdownBypassed &&
      universeData.countdownConfig?.lockScope !== 'sky'
    ) {
      setIsCountdownOpen(true);
      return;
    }

    setIsFinaleOpen(true);
  };

  const handleReset = () => {
    setPendingPuzzleStar(null);
    setActiveStar(null);
    setIsFinaleOpen(false);
    setIsCountdownOpen(false);
    setIsPlaylistOpen(false);
    setConnectedLinks(0);
    setSolvedIds([]);
    setVisitedIds([]);
    setCountdownBypassed(false);
    setWishesCount(0);
    setWishMicEnabled(false);
    setIsBooting(false);
    setIsUnlocked(false);
  };

  const openCreatorTab = (tab = 'timeline') => {
    setStudioInitialTab(tab);
    setIsCreatorOpen(true);
  };

  const isSkyBlockedByCountdown =
    isUnlocked &&
    !isBooting &&
    countdown.active &&
    !countdownBypassed &&
    universeData.countdownConfig?.lockScope === 'sky';

  const isWishStarActive =
    isUnlocked &&
    !isBooting &&
    !isSkyBlockedByCountdown &&
    !isCreatorOpen &&
    !isFinaleOpen;

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#010208]">
      <StarfieldBackground />

      <ConstellationSky
        data={universeData}
        connectedLinks={connectedLinks}
        solvedIds={solvedIds}
        visitedIds={visitedIds}
        countdown={countdown}
        countdownBypassed={countdownBypassed}
        musicState={musicState}
        onConnectNext={handleConnectNext}
        onSelectStar={handleSelectStar}
        onOpenFinale={handleOpenFinale}
        onOpenPlaylist={() => setIsPlaylistOpen(true)}
        onOpenCreator={() => openCreatorTab('timeline')}
        onSummonWishStar={() => setWishManualTriggerId((id) => id + 1)}
        onReset={handleReset}
      />

      {/* Random Shooting Bright Wish Star + 40% Mic Threshold + Full-Screen Flash */}
      <WishStarSystem
        enabled={isWishStarActive}
        manualTriggerId={wishManualTriggerId}
        onWishGranted={handleWishGranted}
        micEnabled={wishMicEnabled}
        onToggleMic={setWishMicEnabled}
      />

      {lockedToast && (
        <div
          role="status"
          className="animate-modal-in fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-full border border-amber-300/35 bg-slate-900/90 px-5 py-2.5 text-center text-xs font-medium text-amber-100 shadow-[0_10px_40px_rgba(0,0,0,0.6)] backdrop-blur-xl sm:text-sm"
        >
          {lockedToast}
        </div>
      )}

      {/* 1. Entry Secret Gate Modal */}
      {!isUnlocked && !isCreatorOpen && (
        <SecretGateModal
          gateConfig={universeData.gateConfig}
          onUnlock={handleUnlockGate}
          onOpenCreator={() => openCreatorTab('timeline')}
        />
      )}

      {/* 2. Smoother Cosmic Boot Loader */}
      {isUnlocked && isBooting && !isCreatorOpen && (
        <CosmicBootOverlay
          recipientName={universeData.recipientName}
          onComplete={handleBootComplete}
        />
      )}

      {/* 3. Midnight Countdown Time-Lock */}
      {(isSkyBlockedByCountdown || isCountdownOpen) && !isCreatorOpen && (
        <CountdownLockModal
          countdownConfig={universeData.countdownConfig}
          countdown={countdown}
          onBypass={() => {
            setCountdownBypassed(true);
            if (isCountdownOpen) {
              setIsCountdownOpen(false);
              setIsFinaleOpen(true);
            }
          }}
          onOpenCreator={() => {
            setIsCountdownOpen(false);
            openCreatorTab('gate');
          }}
          onClose={isCountdownOpen ? () => setIsCountdownOpen(false) : undefined}
        />
      )}

      {/* 4. Creator's Star Puzzle Modal */}
      {pendingPuzzleStar && (
        <StarPuzzleModal
          star={pendingPuzzleStar}
          onSolved={handlePuzzleSolved}
          onClose={handleClosePuzzle}
        />
      )}

      {/* 5. 3D Flip Polaroid Memory Modal */}
      {activeStar?.type === 'memory' && (
        <PolaroidMemoryModal
          star={activeStar}
          onClose={handleCloseActiveStar}
        />
      )}

      {/* 6. "Open When..." Wax-Seal Letter Modal */}
      {activeStar?.type === 'letter' && (
        <OpenWhenLetterModal
          star={activeStar}
          senderName={universeData.senderName}
          onClose={handleCloseActiveStar}
        />
      )}

      {/* 7. Interactive Cake & Creator-Redeemable Wish Coupon Finale Modal */}
      {isFinaleOpen && (
        <CakeFinaleModal
          finaleConfig={universeData.finaleConfig}
          stars={universeData.stars}
          senderName={universeData.senderName}
          creatorPhone={universeData.creatorPhone}
          wishesCount={wishesCount}
          onClose={handleCloseFinale}
        />
      )}

      {/* 8. Persistent Vinyl Song Deck with Real-Time Beat-Sync Visualizer */}
      <VinylPlaylistModal
        playlist={universeData.playlist}
        autoPlay={isUnlocked && !isBooting}
        isOpen={isPlaylistOpen}
        onClose={handleClosePlaylist}
        onMusicStateChange={handleMusicStateChange}
        onOpenSongsStudio={() => {
          setIsPlaylistOpen(false);
          openCreatorTab('songs');
        }}
      />

      {/* 9. Creator Studio Modal */}
      {isCreatorOpen && (
        <CreatorStudioModal
          data={universeData}
          initialTab={studioInitialTab}
          onUpdateData={handleUpdateData}
          onResetDefaults={handleResetDefaults}
          onClose={handleCloseCreator}
        />
      )}
    </div>
  );
}
