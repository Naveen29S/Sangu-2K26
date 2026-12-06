import { useCallback, useEffect, useRef, useState } from 'react';
import { constellationData } from './data/constellationData';
import StarfieldBackground from './components/StarfieldBackground';
import ConstellationSky from './components/ConstellationSky';
import SecretGateModal from './components/SecretGateModal';
import StarPuzzleModal from './components/StarPuzzleModal';
import PolaroidMemoryModal from './components/PolaroidMemoryModal';
import OpenWhenLetterModal from './components/OpenWhenLetterModal';
import CakeFinaleModal from './components/CakeFinaleModal';
import CreatorStudioModal from './components/CreatorStudioModal';

const STORAGE_KEY = 'sangu_cosmic_timeline_v3';

function loadSavedData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return constellationData;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.stars) && parsed.gateConfig && parsed.finaleConfig) {
      return parsed;
    }
  } catch {
    // ignore corrupted storage and fall back to defaults
  }
  return constellationData;
}

export default function App() {
  const [universeData, setUniverseData] = useState(loadSavedData);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [connectedLinks, setConnectedLinks] = useState(0);
  const [solvedIds, setSolvedIds] = useState([]);
  const [visitedIds, setVisitedIds] = useState([]);
  const [pendingPuzzleStar, setPendingPuzzleStar] = useState(null);
  const [activeStar, setActiveStar] = useState(null);
  const [isFinaleOpen, setIsFinaleOpen] = useState(false);
  const [isCreatorOpen, setIsCreatorOpen] = useState(false);
  const [lockedToast, setLockedToast] = useState('');
  const toastTimerRef = useRef(null);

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
    setIsFinaleOpen(true);
  };

  const handleReset = () => {
    setPendingPuzzleStar(null);
    setActiveStar(null);
    setIsFinaleOpen(false);
    setConnectedLinks(0);
    setSolvedIds([]);
    setVisitedIds([]);
    setIsUnlocked(false);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#010208]">
      <StarfieldBackground />

      <ConstellationSky
        data={universeData}
        connectedLinks={connectedLinks}
        solvedIds={solvedIds}
        visitedIds={visitedIds}
        onConnectNext={handleConnectNext}
        onSelectStar={handleSelectStar}
        onOpenFinale={handleOpenFinale}
        onOpenCreator={() => setIsCreatorOpen(true)}
        onReset={handleReset}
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
          onUnlock={() => setIsUnlocked(true)}
          onOpenCreator={() => setIsCreatorOpen(true)}
        />
      )}

      {/* 2. Creator's Star Puzzle Modal */}
      {pendingPuzzleStar && (
        <StarPuzzleModal
          star={pendingPuzzleStar}
          onSolved={handlePuzzleSolved}
          onClose={handleClosePuzzle}
        />
      )}

      {/* 3. 3D Flip Polaroid Memory Modal */}
      {activeStar?.type === 'memory' && (
        <PolaroidMemoryModal
          star={activeStar}
          onClose={handleCloseActiveStar}
        />
      )}

      {/* 4. "Open When..." Wax-Seal Letter Modal */}
      {activeStar?.type === 'letter' && (
        <OpenWhenLetterModal
          star={activeStar}
          senderName={universeData.senderName}
          onClose={handleCloseActiveStar}
        />
      )}

      {/* 5. Interactive Cake & Gift Reveal Finale Modal */}
      {isFinaleOpen && (
        <CakeFinaleModal
          finaleConfig={universeData.finaleConfig}
          stars={universeData.stars}
          onClose={handleCloseFinale}
        />
      )}

      {/* 6. Creator Studio Modal */}
      {isCreatorOpen && (
        <CreatorStudioModal
          data={universeData}
          onUpdateData={handleUpdateData}
          onResetDefaults={handleResetDefaults}
          onClose={handleCloseCreator}
        />
      )}
    </div>
  );
}
