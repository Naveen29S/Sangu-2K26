import { useEffect, useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Upload,
  Camera,
  Mail,
  Sparkles,
  Download,
  RotateCcw,
  Compass,
  Check,
  KeyRound,
  BrainCircuit,
  Music2,
  Clock,
} from 'lucide-react';
import { deleteTrackAudio, saveTrackAudio } from '../utils/audioStore';

const GRILL_PROMPTS = [
  {
    key: 'nickname',
    label: '1. Cute Nickname',
    question: 'What special nickname or pet name do you call her?',
    placeholder: 'e.g., Sangu, Sunshine, Cutie',
  },
  {
    key: 'firstMet',
    label: '2. First Meeting Place',
    question: 'Where or how did you two first meet or talk?',
    placeholder: 'e.g., college library, coffee shop, Instagram',
  },
  {
    key: 'comfortTreat',
    label: '3. Favorite Treat / Drink',
    question: 'What is her go-to snack, coffee/tea, or comfort dessert?',
    placeholder: 'e.g., iced latte, momos, chocolate brownie',
  },
  {
    key: 'insideJoke',
    label: '4. Inside Joke / Silly Word',
    question: 'What inside joke, funny habit, or silly phrase makes you both laugh?',
    placeholder: 'e.g., always late, midnight fries, pinky promise',
  },
  {
    key: 'ourSong',
    label: '5. Song / Vibe Together',
    question: 'What song, movie, or late-night memory is uniquely yours?',
    placeholder: 'e.g., Perfect, Taylor Swift, starry drive',
  },
  {
    key: 'dreamPlace',
    label: '6. Dream Trip / Date',
    question: 'Where is a dream place or cozy date spot you want to take her?',
    placeholder: 'e.g., Paris, beach sunset, rooftop dinner',
  },
  {
    key: 'admireMost',
    label: '7. Favorite Trait',
    question: 'In 1–2 words, what is the thing you adore most about her?',
    placeholder: 'e.g., her smile, laugh, kindness',
  },
];

function buildGrilledPuzzles(stars, grillAnswers, recipientName) {
  const name = (recipientName || 'her').trim();
  const pick = (key, fallback) => (grillAnswers[key] || '').trim() || fallback;

  const templates = [
    {
      q: `Where did our whole story begin—the place or moment we first connected?`,
      ans: pick('firstMet', 'spark'),
      hint: `Think back to how we first met (${pick('firstMet', 'our first spark')}).`,
    },
    {
      q: `What special nickname do I love calling you when nobody else is listening?`,
      ans: pick('nickname', name),
      hint: `Your sweetest nickname (${pick('nickname', name)}).`,
    },
    {
      q: `If we sneaked out for a quick comfort run right now, what treat or drink are we ordering?`,
      ans: pick('comfortTreat', 'coffee'),
      hint: `Your favorite comfort treat!`,
    },
    {
      q: `What silly inside joke or phrase instantly makes us both burst out laughing?`,
      ans: pick('insideJoke', 'smile'),
      hint: `Think of our classic inside joke.`,
    },
    {
      q: `Which song, movie, or late-night vibe feels like the soundtrack to us?`,
      ans: pick('ourSong', 'golden hour'),
      hint: `Our special song or late-night vibe.`,
    },
    {
      q: `What is the #1 thing about you that melts my heart every single time?`,
      ans: pick('admireMost', 'smile'),
      hint: `Something you wear every day without even trying.`,
    },
    {
      q: `If we packed our bags tonight for a dream birthday getaway, where are we going?`,
      ans: pick('dreamPlace', 'beach'),
      hint: `Our dream date or trip destination.`,
    },
  ];

  return stars.map((star, idx) => {
    const tpl = templates[idx % templates.length];
    const cleanAns = tpl.ans.toLowerCase();
    const parts = cleanAns
      .split(/[,/]+|\s+and\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const mergedAnswers = Array.from(new Set([cleanAns, ...parts]));

    return {
      ...star,
      puzzleEnabled: true,
      puzzleQuestion: tpl.q,
      puzzleAnswers: mergedAnswers,
      puzzleHint: tpl.hint,
    };
  });
}

/**
 * Resizes and compresses an uploaded image file into a JPEG Data URL
 * so multiple real photos fit comfortably in browser localStorage.
 */
function compressImageToDataUrl(file, maxSize = 900, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function findOpenSkyPosition(existingStars = []) {
  // Sample candidate points along orbital rings avoiding center Supernova (50, 49),
  // left-edge Vinyl Polaroid collage (x < 20), and extreme corner clusters.
  let best = { x: 25, y: 20 };
  let bestMinDist = -1;

  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2;
    for (const r of [35, 30, 39]) {
      const cx = Math.round(Math.max(18, Math.min(86, 53 + Math.cos(angle) * r)));
      const cy = Math.round(Math.max(16, Math.min(83, 49 + Math.sin(angle) * (r * 0.9))));
      const distCenter = Math.hypot(cx - 50, cy - 49);
      if (distCenter < 28) continue;
      // Avoid left vinyl collage strip & extreme corners
      if (cx < 21 && cy > 22 && cy < 76) continue;
      if ((cx < 20 || cx > 82) && (cy < 24 || cy > 74)) continue;

      const minDist = existingStars.reduce(
        (min, s) => Math.min(min, Math.hypot(cx - s.x, cy - s.y)),
        999
      );
      if (minDist > bestMinDist) {
        bestMinDist = minDist;
        best = { x: cx, y: cy };
      }
    }
  }
  return best;
}

function createBlankCard(type, existingStars) {
  const index = existingStars.length;
  const { x, y } = findOpenSkyPosition(existingStars);
  const id = `star-custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  if (type === 'letter') {
    return {
      id,
      type: 'letter',
      x,
      y,
      starLabel: `Open When… Chapter ${index + 1}`,
      puzzleEnabled: true,
      puzzleQuestion: 'What sweet word unlocks this starlight letter?',
      puzzleAnswers: ['love', 'forever', 'sangu'],
      puzzleHint: 'Try "love" or customize this question in Creator Studio.',
      prompt: 'Open when you want a reminder of how much you are loved',
      sealText: '♥',
      salutation: 'My dearest,',
      letterBody: [
        'Write your heartfelt letter paragraph here.',
        'Add another paragraph by leaving a blank line between paragraphs.',
      ],
      signOff: 'Forever yours',
    };
  }

  return {
    id,
    type: 'memory',
    x,
    y,
    starLabel: `New Memory #${index + 1}`,
    puzzleEnabled: true,
    puzzleQuestion: 'What word describes this special memory?',
    puzzleAnswers: ['memory', 'love', 'us'],
    puzzleHint: 'Try "memory" or customize this question in Creator Studio.',
    date: `Chapter ${String(index + 1).padStart(2, '0')}`,
    location: 'Our Special Place',
    caption: 'A moment worth keeping forever',
    imageUrl: '',
    artworkVariant: ['sunset', 'midnight', 'aurora', 'rose'][index % 4],
    backTitle: 'Behind This Photo',
    story: 'Write the story behind this memory here—what happened, how you felt, and why you never want to forget it.',
    songNote: 'Soundtrack vibe: Our song',
  };
}

export default function CreatorStudioModal({
  data,
  initialTab = 'timeline',
  onUpdateData,
  onResetDefaults,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [songUploadStatus, setSongUploadStatus] = useState('');
  const [exported, setExported] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [grillStep, setGrillStep] = useState(0);
  const [grillAnswers, setGrillAnswers] = useState({
    nickname: data.recipientName || '',
    firstMet: '',
    comfortTreat: '',
    insideJoke: '',
    ourSong: '',
    dreamPlace: '',
    admireMost: '',
  });
  const [grillApplied, setGrillApplied] = useState(false);

  const stars = data.stars || [];
  const safeIdx = Math.min(selectedIdx, Math.max(0, stars.length - 1));
  const selectedStar = stars[safeIdx];

  const updateStarAt = (idx, patch) => {
    onUpdateData((prev) => {
      const prevStars = prev.stars || [];
      const nextStars = prevStars.map((s, i) => (i === idx ? { ...s, ...patch } : s));
      return { ...prev, stars: nextStars };
    });
  };

  const handleAddCard = (type) => {
    const nextIdx = stars.length;
    onUpdateData((prev) => {
      const prevStars = prev.stars || [];
      const newCard = createBlankCard(type, prevStars);
      return { ...prev, stars: [...prevStars, newCard] };
    });
    setSelectedIdx(nextIdx);
  };

  const handleDeleteCard = (idx) => {
    onUpdateData((prev) => {
      const prevStars = prev.stars || [];
      if (prevStars.length <= 2) return prev;
      return { ...prev, stars: prevStars.filter((_, i) => i !== idx) };
    });
    setSelectedIdx(Math.max(0, idx - 1));
  };

  const handleMoveCard = (idx, direction) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= stars.length) return;
    onUpdateData((prev) => {
      const prevStars = prev.stars || [];
      if (targetIdx < 0 || targetIdx >= prevStars.length) return prev;
      const nextStars = [...prevStars];
      [nextStars[idx], nextStars[targetIdx]] = [nextStars[targetIdx], nextStars[idx]];
      return { ...prev, stars: nextStars };
    });
    setSelectedIdx(targetIdx);
  };

  const handleAutoArrangeRing = () => {
    onUpdateData((prev) => {
      const prevStars = prev.stars || [];
      const total = prevStars.length;
      const nextStars = prevStars.map((s, idx) => {
        const angle = -Math.PI * 0.78 + (idx / total) * Math.PI * 2;
        return {
          ...s,
          x: Math.round(53 + Math.cos(angle) * 32),
          y: Math.round(49 + Math.sin(angle) * 32),
        };
      });
      return { ...prev, stars: nextStars };
    });
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedStar) return;
    setUploadError('');
    try {
      const dataUrl = await compressImageToDataUrl(file);
      updateStarAt(safeIdx, { imageUrl: dataUrl });
    } catch {
      setUploadError('Could not process that image. Please try a JPG or PNG.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSwitchType = (newType) => {
    if (!selectedStar || selectedStar.type === newType) return;
    const template = createBlankCard(newType, stars);
    updateStarAt(safeIdx, {
      ...template,
      id: selectedStar.id,
      x: selectedStar.x,
      y: selectedStar.y,
      starLabel: selectedStar.starLabel,
    });
  };

  const handleExportConfig = () => {
    const fileContent = `export const constellationData = ${JSON.stringify(data, null, 2)};\n`;
    const blob = new Blob([fileContent], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'constellationData.js';
    a.click();
    URL.revokeObjectURL(url);
    setExported(true);
    setTimeout(() => setExported(false), 2200);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-md sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-amber-200/25 bg-slate-900/95 shadow-[0_30px_110px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
      >
        {/* Studio Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-7">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-300" />
              <h2 id="studio-title" className="font-display text-2xl font-semibold text-white">
                Creator Studio
              </h2>
              <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-emerald-300 uppercase">
                Auto-Saved
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Create, reorder, upload photos, and edit every memory card for {data.recipientName}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportConfig}
              className="glass-btn inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-slate-100"
            >
              {exported ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-300" />
                  <span>Downloaded!</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5 text-amber-300" />
                  <span>Export Config</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onResetDefaults}
              title="Restore sample stars"
              className="glass-btn-rose inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-rose-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Creator Studio"
              className="glass-btn flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-200 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-white/10 bg-slate-950/40 px-5 py-2.5 sm:px-7">
          {[
            { id: 'timeline', label: `Timeline Cards (${stars.length})` },
            { id: 'songs', label: `Custom Songs (${(data.playlist || []).length})` },
            { id: 'grill', label: 'AI Puzzle Grill' },
            { id: 'gate', label: 'Gate & Countdown' },
            { id: 'finale', label: 'Cake & Gift Pass' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`studio-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition sm:text-sm ${
                activeTab === tab.id
                  ? 'glass-btn-gold text-amber-100'
                  : 'glass-btn text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Studio Body */}
        <div className="custom-scroll flex-1 overflow-y-auto p-5 sm:p-7">
          {activeTab === 'timeline' && (
            <div className="grid gap-6 lg:grid-cols-[290px_1fr]">
              {/* Left Column: Ordered Timeline Cards */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                    Timeline Order (1 → {stars.length})
                  </span>
                  <button
                    type="button"
                    onClick={handleAutoArrangeRing}
                    title="Auto-arrange star coordinates cleanly in a ring"
                    className="glass-btn-gold inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium text-amber-100"
                  >
                    <Compass className="h-3 w-3" />
                    Auto-Arrange
                  </button>
                </div>

                <div className="custom-scroll max-h-[340px] space-y-2 overflow-y-auto pr-1 lg:max-h-[430px]">
                  {stars.map((star, idx) => (
                    <div
                      key={star.id}
                      onClick={() => setSelectedIdx(idx)}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border p-2.5 transition ${
                        idx === safeIdx
                          ? 'border-amber-300/60 bg-amber-400/15 text-white'
                          : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-300 text-xs font-bold text-slate-950">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold">{star.starLabel}</p>
                          <p className="flex items-center gap-1 text-[10px] text-slate-400">
                            {star.type === 'letter' ? (
                              <>
                                <Mail className="h-2.5 w-2.5 text-rose-300" />
                                Letter
                              </>
                            ) : (
                              <>
                                <Camera className="h-2.5 w-2.5 text-amber-300" />
                                Polaroid {star.imageUrl ? '• Photo' : ''}
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      <div
                        className="flex shrink-0 items-center gap-0.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveCard(idx, -1)}
                          aria-label="Move up"
                          className="cursor-pointer rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-25"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === stars.length - 1}
                          onClick={() => handleMoveCard(idx, 1)}
                          aria-label="Move down"
                          className="cursor-pointer rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-25"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={stars.length <= 2}
                          onClick={() => handleDeleteCard(idx)}
                          aria-label="Delete card"
                          className="cursor-pointer rounded p-1 text-rose-300/70 hover:bg-rose-500/20 hover:text-rose-200 disabled:opacity-25"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add New Card Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    data-testid="add-memory-btn"
                    onClick={() => handleAddCard('memory')}
                    className="glass-btn-gold inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-amber-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New Polaroid
                  </button>
                  <button
                    type="button"
                    data-testid="add-letter-btn"
                    onClick={() => handleAddCard('letter')}
                    className="glass-btn-rose inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New Letter
                  </button>
                </div>
              </div>

              {/* Right Column: Selected Card Editor */}
              {selectedStar && (
                <div className="space-y-4 rounded-2xl border border-white/10 bg-slate-950/50 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-amber-300 px-2.5 py-0.5 text-xs font-bold text-slate-950">
                        Star #{safeIdx + 1}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        {selectedStar.starLabel}
                      </span>
                    </div>

                    <div className="flex gap-1 rounded-xl border border-white/10 bg-slate-900/70 p-1 text-xs backdrop-blur-md">
                      <button
                        type="button"
                        onClick={() => handleSwitchType('memory')}
                        className={`cursor-pointer rounded-lg px-3 py-1 font-medium transition ${
                          selectedStar.type === 'memory'
                            ? 'glass-btn-gold text-amber-50'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Polaroid Memory
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSwitchType('letter')}
                        className={`cursor-pointer rounded-lg px-3 py-1 font-medium transition ${
                          selectedStar.type === 'letter'
                            ? 'glass-btn-rose text-rose-50'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        &ldquo;Open When…&rdquo; Letter
                      </button>
                    </div>
                  </div>

                  {/* Common Star Fields */}
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-1">
                      <label className="mb-1 block text-[11px] font-medium text-slate-400">
                        Star Title on Sky
                      </label>
                      <input
                        type="text"
                        data-testid="edit-star-label"
                        value={selectedStar.starLabel}
                        onChange={(e) =>
                          updateStarAt(safeIdx, { starLabel: e.target.value })
                        }
                        className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs text-white outline-none focus:border-amber-300/60"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-400">
                        Sky X Position ({selectedStar.x}%)
                      </label>
                      <input
                        type="range"
                        min={10}
                        max={90}
                        value={selectedStar.x}
                        onChange={(e) =>
                          updateStarAt(safeIdx, { x: Number(e.target.value) })
                        }
                        className="mt-2 w-full accent-amber-300"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-400">
                        Sky Y Position ({selectedStar.y}%)
                      </label>
                      <input
                        type="range"
                        min={12}
                        max={88}
                        value={selectedStar.y}
                        onChange={(e) =>
                          updateStarAt(safeIdx, { y: Number(e.target.value) })
                        }
                        className="mt-2 w-full accent-amber-300"
                      />
                    </div>
                  </div>

                  {selectedStar.type === 'memory' ? (
                    <>
                      {/* Photo Upload & URL */}
                      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-slate-900">
                            {selectedStar.imageUrl ? (
                              <img
                                src={selectedStar.imageUrl}
                                alt={selectedStar.caption}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[10px] text-slate-500">
                                Artwork
                              </div>
                            )}
                          </div>

                          <div className="flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <label className="glass-btn-gold inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-amber-50">
                                <Upload className="h-3.5 w-3.5" />
                                <span>Upload Photo</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={handlePhotoUpload}
                                  className="hidden"
                                />
                              </label>
                              {selectedStar.imageUrl && (
                                <button
                                  type="button"
                                  onClick={() => updateStarAt(safeIdx, { imageUrl: '' })}
                                  className="glass-btn cursor-pointer rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                                >
                                  Use Artwork
                                </button>
                              )}
                            </div>

                            <input
                              type="text"
                              value={
                                selectedStar.imageUrl?.startsWith('data:')
                                  ? ''
                                  : selectedStar.imageUrl || ''
                              }
                              onChange={(e) =>
                                updateStarAt(safeIdx, { imageUrl: e.target.value })
                              }
                              placeholder="Or paste a photo URL (e.g. /photos/date.jpg)"
                              className="w-full rounded-lg border border-white/10 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-amber-300/60"
                            />
                            {uploadError && (
                              <p className="text-[11px] text-rose-300">{uploadError}</p>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-slate-400">
                            Date / Chapter
                          </label>
                          <input
                            type="text"
                            value={selectedStar.date}
                            onChange={(e) =>
                              updateStarAt(safeIdx, { date: e.target.value })
                            }
                            className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs text-white outline-none focus:border-amber-300/60"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-slate-400">
                            Location
                          </label>
                          <input
                            type="text"
                            value={selectedStar.location}
                            onChange={(e) =>
                              updateStarAt(safeIdx, { location: e.target.value })
                            }
                            className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs text-white outline-none focus:border-amber-300/60"
                          />
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-slate-400">
                            Polaroid Front Caption
                          </label>
                          <input
                            type="text"
                            value={selectedStar.caption}
                            onChange={(e) =>
                              updateStarAt(safeIdx, { caption: e.target.value })
                            }
                            className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs text-white outline-none focus:border-amber-300/60"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-slate-400">
                            Back Story Title
                          </label>
                          <input
                            type="text"
                            value={selectedStar.backTitle}
                            onChange={(e) =>
                              updateStarAt(safeIdx, { backTitle: e.target.value })
                            }
                            className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs text-white outline-none focus:border-amber-300/60"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-400">
                          Memory Writing (Back of Polaroid)
                        </label>
                        <textarea
                          rows={4}
                          value={selectedStar.story}
                          onChange={(e) =>
                            updateStarAt(safeIdx, { story: e.target.value })
                          }
                          className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs leading-relaxed text-white outline-none focus:border-amber-300/60"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-400">
                          Song / Soundtrack Note
                        </label>
                        <input
                          type="text"
                          value={selectedStar.songNote || ''}
                          onChange={(e) =>
                            updateStarAt(safeIdx, { songNote: e.target.value })
                          }
                          className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs text-white outline-none focus:border-amber-300/60"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-[11px] font-medium text-slate-400">
                            Envelope Prompt (&ldquo;Open when…&rdquo;)
                          </label>
                          <input
                            type="text"
                            value={selectedStar.prompt}
                            onChange={(e) =>
                              updateStarAt(safeIdx, { prompt: e.target.value })
                            }
                            className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs text-white outline-none focus:border-rose-300/60"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-slate-400">
                            Wax Seal Symbol
                          </label>
                          <input
                            type="text"
                            maxLength={4}
                            value={selectedStar.sealText}
                            onChange={(e) =>
                              updateStarAt(safeIdx, { sealText: e.target.value })
                            }
                            className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs text-white outline-none focus:border-rose-300/60"
                          />
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-slate-400">
                            Salutation
                          </label>
                          <input
                            type="text"
                            value={selectedStar.salutation}
                            onChange={(e) =>
                              updateStarAt(safeIdx, { salutation: e.target.value })
                            }
                            className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs text-white outline-none focus:border-rose-300/60"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-slate-400">
                            Sign-Off
                          </label>
                          <input
                            type="text"
                            value={selectedStar.signOff}
                            onChange={(e) =>
                              updateStarAt(safeIdx, { signOff: e.target.value })
                            }
                            className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs text-white outline-none focus:border-rose-300/60"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-400">
                          Letter Writing (separate paragraphs with a blank line)
                        </label>
                        <textarea
                          rows={5}
                          value={(selectedStar.letterBody || []).join('\n\n')}
                          onChange={(e) =>
                            updateStarAt(safeIdx, {
                              letterBody: e.target.value
                                .split(/\n\s*\n/)
                                .map((p) => p.trim())
                                .filter(Boolean),
                            })
                          }
                          className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs leading-relaxed text-white outline-none focus:border-rose-300/60"
                        />
                      </div>
                    </>
                  )}

                  {/* Per-Star Creator Puzzle Editor */}
                  <div className="space-y-3 rounded-xl border border-amber-300/20 bg-amber-400/[0.04] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                        <KeyRound className="h-3.5 w-3.5" />
                        Creator&apos;s Puzzle Question (Unlocks This Star)
                      </span>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                        <input
                          type="checkbox"
                          checked={selectedStar.puzzleEnabled !== false}
                          onChange={(e) =>
                            updateStarAt(safeIdx, { puzzleEnabled: e.target.checked })
                          }
                          className="accent-amber-300"
                        />
                        <span>Require puzzle answer</span>
                      </label>
                    </div>

                    {selectedStar.puzzleEnabled !== false && (
                      <div className="space-y-2.5">
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-slate-400">
                            Puzzle Question
                          </label>
                          <input
                            type="text"
                            data-testid="edit-puzzle-question"
                            value={selectedStar.puzzleQuestion || ''}
                            onChange={(e) =>
                              updateStarAt(safeIdx, { puzzleQuestion: e.target.value })
                            }
                            placeholder="Ask a personal question only she would know..."
                            className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs text-white outline-none focus:border-amber-300/60"
                          />
                        </div>

                        <div className="grid gap-2.5 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-medium text-slate-400">
                              Accepted Answers (comma-separated)
                            </label>
                            <input
                              type="text"
                              data-testid="edit-puzzle-answers"
                              value={(selectedStar.puzzleAnswers || []).join(', ')}
                              onChange={(e) =>
                                updateStarAt(safeIdx, {
                                  puzzleAnswers: e.target.value
                                    .split(',')
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                })
                              }
                              placeholder="e.g., coffee, iced latte"
                              className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs text-white outline-none focus:border-amber-300/60"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-medium text-slate-400">
                              Optional Clue / Hint
                            </label>
                            <input
                              type="text"
                              value={selectedStar.puzzleHint || ''}
                              onChange={(e) =>
                                updateStarAt(safeIdx, { puzzleHint: e.target.value })
                              }
                              placeholder="Gentle clue if she taps Need a clue?"
                              className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs text-white outline-none focus:border-amber-300/60"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'grill' && (
            <div className="mx-auto max-w-3xl space-y-5">
              <div className="flex flex-col gap-2 rounded-2xl border border-amber-300/25 bg-amber-400/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/35 bg-amber-400/15 text-amber-200">
                    <BrainCircuit className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      Creator Puzzle Grill — Wash Out All Personal Questions
                    </h3>
                    <p className="text-xs text-slate-300/85">
                      Answer these quick prompts one-by-one so every star in {data.recipientName}&apos;s sky gets a bespoke riddle with zero blinking spoilers.
                    </p>
                  </div>
                </div>
                <span className="shrink-0 self-start rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-amber-200 sm:self-center">
                  Prompt {grillStep + 1} / {GRILL_PROMPTS.length}
                </span>
              </div>

              {/* Interactive Step-by-Step Grill Card */}
              {(() => {
                const currentPrompt = GRILL_PROMPTS[grillStep];
                return (
                  <div className="rounded-2xl border border-white/15 bg-slate-950/60 p-5 space-y-4">
                    <div className="flex flex-wrap gap-1.5">
                      {GRILL_PROMPTS.map((p, i) => (
                        <button
                          key={p.key}
                          type="button"
                          onClick={() => setGrillStep(i)}
                          className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                            i === grillStep
                              ? 'glass-btn-gold text-amber-100'
                              : grillAnswers[p.key]?.trim()
                                ? 'border border-emerald-400/35 bg-emerald-400/15 text-emerald-200'
                                : 'glass-btn text-slate-400'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>

                    <div>
                      <label className="block font-display text-xl font-semibold text-white">
                        {currentPrompt.question}
                      </label>
                      <input
                        type="text"
                        data-testid={`grill-input-${currentPrompt.key}`}
                        value={grillAnswers[currentPrompt.key] || ''}
                        onChange={(e) =>
                          setGrillAnswers((prev) => ({
                            ...prev,
                            [currentPrompt.key]: e.target.value,
                          }))
                        }
                        placeholder={currentPrompt.placeholder}
                        className="mt-3 w-full rounded-xl border border-white/15 bg-slate-900/90 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-300/60"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={grillStep === 0}
                          onClick={() => setGrillStep((s) => Math.max(0, s - 1))}
                          className="glass-btn cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium text-slate-200 disabled:opacity-40"
                        >
                          Previous
                        </button>
                        <button
                          type="button"
                          disabled={grillStep === GRILL_PROMPTS.length - 1}
                          onClick={() =>
                            setGrillStep((s) => Math.min(GRILL_PROMPTS.length - 1, s + 1))
                          }
                          className="glass-btn cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium text-slate-200 disabled:opacity-40"
                        >
                          Next Question
                        </button>
                      </div>

                      <button
                        type="button"
                        data-testid="generate-puzzles-btn"
                        onClick={() => {
                          onUpdateData((prev) => ({
                            ...prev,
                            stars: buildGrilledPuzzles(
                              prev.stars || [],
                              grillAnswers,
                              prev.recipientName
                            ),
                          }));
                          setGrillApplied(true);
                          setTimeout(() => setGrillApplied(false), 2600);
                        }}
                        className="glass-btn-gold inline-flex cursor-pointer items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-amber-50"
                      >
                        {grillApplied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-300" />
                            <span>Applied Puzzles to All {stars.length} Stars!</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                            <span>Generate &amp; Apply All Star Puzzles</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Live Generated Puzzle Preview */}
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                  Current Timeline Puzzles Preview
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {stars.map((s, idx) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-amber-200">
                          #{idx + 1} {s.starLabel}
                        </span>
                        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-300">
                          Ans: {(s.puzzleAnswers || []).slice(0, 2).join(', ')}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-300">{s.puzzleQuestion}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'gate' && (
            <div className="mx-auto max-w-2xl space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Birthday Person&apos;s Name
                  </label>
                  <input
                    type="text"
                    value={data.recipientName}
                    onChange={(e) =>
                      onUpdateData({ ...data, recipientName: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-300/60"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Creator&apos;s Name (for Wish Coupon)
                  </label>
                  <input
                    type="text"
                    data-testid="creator-name-input"
                    value={data.senderName}
                    onChange={(e) =>
                      onUpdateData({ ...data, senderName: e.target.value })
                    }
                    placeholder="Your name"
                    className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-300/60"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Creator&apos;s Mobile / WhatsApp Number (for Wish Coupon Redemption)
                </label>
                <input
                  type="tel"
                  data-testid="creator-phone-input"
                  value={data.creatorPhone || ''}
                  onChange={(e) =>
                    onUpdateData({ ...data, creatorPhone: e.target.value })
                  }
                  placeholder="e.g., +91 9876543210 (used so she can send her Wish Coupon to you)"
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-300/60"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Galaxy Header Title
                </label>
                <input
                  type="text"
                  value={data.universeTitle}
                  onChange={(e) =>
                    onUpdateData({ ...data, universeTitle: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-300/60"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Secret Gate Title
                </label>
                <input
                  type="text"
                  value={data.gateConfig.title}
                  onChange={(e) =>
                    onUpdateData({
                      ...data,
                      gateConfig: { ...data.gateConfig, title: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-300/60"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Secret Gate Question
                </label>
                <input
                  type="text"
                  value={data.gateConfig.question}
                  onChange={(e) =>
                    onUpdateData({
                      ...data,
                      gateConfig: { ...data.gateConfig, question: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-300/60"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Accepted Passcodes (comma-separated, case-insensitive)
                </label>
                <input
                  type="text"
                  value={data.gateConfig.acceptedAnswers.join(', ')}
                  onChange={(e) =>
                    onUpdateData({
                      ...data,
                      gateConfig: {
                        ...data.gateConfig,
                        acceptedAnswers: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-300/60"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Hint Text
                </label>
                <input
                  type="text"
                  value={data.gateConfig.hint}
                  onChange={(e) =>
                    onUpdateData({
                      ...data,
                      gateConfig: { ...data.gateConfig, hint: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-300/60"
                />
              </div>

              {/* Birthday Midnight Countdown Time-Lock Settings */}
              <div className="space-y-3 rounded-2xl border border-amber-300/20 bg-amber-400/[0.04] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                    <Clock className="h-4 w-4" />
                    Birthday Midnight Countdown Time-Lock
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-200">
                    <input
                      type="checkbox"
                      data-testid="countdown-enabled-checkbox"
                      checked={Boolean(data.countdownConfig?.enabled)}
                      onChange={(e) =>
                        onUpdateData((prev) => ({
                          ...prev,
                          countdownConfig: {
                            ...(prev.countdownConfig || {}),
                            enabled: e.target.checked,
                          },
                        }))
                      }
                      className="accent-amber-300"
                    />
                    <span>Enable Countdown Lock</span>
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-400">
                      Unlock Date &amp; Time
                    </label>
                    <input
                      type="datetime-local"
                      data-testid="countdown-target-input"
                      value={(data.countdownConfig?.targetIso || '').slice(0, 16)}
                      onChange={(e) =>
                        onUpdateData((prev) => ({
                          ...prev,
                          countdownConfig: {
                            ...(prev.countdownConfig || {}),
                            targetIso: e.target.value,
                          },
                        }))
                      }
                      className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-xs text-white outline-none focus:border-amber-300/60"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-400">
                      What Stays Sealed Until Target Time
                    </label>
                    <select
                      data-testid="countdown-scope-select"
                      value={data.countdownConfig?.lockScope || 'finale'}
                      onChange={(e) =>
                        onUpdateData((prev) => ({
                          ...prev,
                          countdownConfig: {
                            ...(prev.countdownConfig || {}),
                            lockScope: e.target.value,
                          },
                        }))
                      }
                      className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-xs text-white outline-none focus:border-amber-300/60"
                    >
                      <option value="finale">Birthday Supernova Only (Recommended)</option>
                      <option value="sky">Entire Galaxy After Secret Gate</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-400">
                    Countdown Message
                  </label>
                  <input
                    type="text"
                    value={data.countdownConfig?.message || ''}
                    onChange={(e) =>
                      onUpdateData((prev) => ({
                        ...prev,
                        countdownConfig: {
                          ...(prev.countdownConfig || {}),
                          message: e.target.value,
                        },
                      }))
                    }
                    className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-xs text-white outline-none focus:border-amber-300/60"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'songs' && (
            <div className="mx-auto max-w-3xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300/20 bg-rose-400/[0.05] p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-300/35 bg-rose-400/15 text-rose-200">
                    <Music2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      Custom Song List &amp; Audio Uploader
                    </h3>
                    <p className="text-xs text-slate-300/85">
                      Upload MP3/WAV/M4A songs or voice notes from your device—saved locally in IndexedDB and playable anytime from the &ldquo;Our Songs&rdquo; Vinyl Deck.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="add-song-btn"
                  onClick={() =>
                    onUpdateData((prev) => ({
                      ...prev,
                      playlist: [
                        ...(prev.playlist || []),
                        {
                          id: `song-${Date.now()}`,
                          title: `Custom Song #${(prev.playlist || []).length + 1}`,
                          artist: 'For Sangu',
                          note: 'Special dedication note',
                          audioUrl: '',
                          hasLocalAudio: false,
                        },
                      ],
                    }))
                  }
                  className="glass-btn-gold inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-amber-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Song</span>
                </button>
              </div>

              {songUploadStatus && (
                <p className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-2 text-xs text-emerald-200">
                  {songUploadStatus}
                </p>
              )}

              <div className="space-y-3">
                {(data.playlist || []).map((track, idx) => (
                  <div
                    key={track.id}
                    className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/60 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-400/20 text-xs font-bold text-rose-200">
                          {idx + 1}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          {track.title}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            track.hasLocalAudio || track.audioUrl
                              ? 'bg-emerald-400/15 text-emerald-300'
                              : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {track.hasLocalAudio
                            ? 'Uploaded File Ready'
                            : track.audioUrl
                              ? 'Audio URL Ready'
                              : 'Chime Preview (Upload Audio)'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            onUpdateData((prev) => {
                              const list = [...(prev.playlist || [])];
                              if (idx <= 0) return prev;
                              [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
                              return { ...prev, playlist: list };
                            })
                          }
                          aria-label="Move song up"
                          className="cursor-pointer rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-25"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === (data.playlist || []).length - 1}
                          onClick={() =>
                            onUpdateData((prev) => {
                              const list = [...(prev.playlist || [])];
                              if (idx >= list.length - 1) return prev;
                              [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
                              return { ...prev, playlist: list };
                            })
                          }
                          aria-label="Move song down"
                          className="cursor-pointer rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-25"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteTrackAudio(track.id);
                            onUpdateData((prev) => ({
                              ...prev,
                              playlist: (prev.playlist || []).filter((_, i) => i !== idx),
                            }));
                          }}
                          aria-label="Delete song"
                          className="cursor-pointer rounded p-1 text-rose-300/75 hover:bg-rose-500/20 hover:text-rose-200"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-400">
                          Song Title
                        </label>
                        <input
                          type="text"
                          value={track.title}
                          onChange={(e) =>
                            onUpdateData((prev) => ({
                              ...prev,
                              playlist: (prev.playlist || []).map((t, i) =>
                                i === idx ? { ...t, title: e.target.value } : t
                              ),
                            }))
                          }
                          className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs text-white outline-none focus:border-amber-300/60"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-400">
                          Artist / Label
                        </label>
                        <input
                          type="text"
                          value={track.artist}
                          onChange={(e) =>
                            onUpdateData((prev) => ({
                              ...prev,
                              playlist: (prev.playlist || []).map((t, i) =>
                                i === idx ? { ...t, artist: e.target.value } : t
                              ),
                            }))
                          }
                          className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs text-white outline-none focus:border-amber-300/60"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-400">
                        Dedication Note
                      </label>
                      <input
                        type="text"
                        value={track.note || ''}
                        onChange={(e) =>
                          onUpdateData((prev) => ({
                            ...prev,
                            playlist: (prev.playlist || []).map((t, i) =>
                              i === idx ? { ...t, note: e.target.value } : t
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-2 text-xs text-white outline-none focus:border-amber-300/60"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="glass-btn-gold inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-amber-50">
                        <Upload className="h-3.5 w-3.5" />
                        <span>Upload Audio File</span>
                        <input
                          type="file"
                          accept="audio/*"
                          data-testid={`song-upload-${idx}`}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            try {
                              await saveTrackAudio(track.id, file);
                              const cleanName = file.name.replace(/\.[^/.]+$/, '');
                              onUpdateData((prev) => ({
                                ...prev,
                                playlist: (prev.playlist || []).map((t, i) =>
                                  i === idx
                                    ? {
                                        ...t,
                                        hasLocalAudio: true,
                                        title:
                                          t.title.startsWith('Custom Song') ||
                                          t.title.startsWith('Our Starlight') ||
                                          t.title.startsWith('Midnight Birthday')
                                            ? cleanName
                                            : t.title,
                                      }
                                    : t
                                ),
                              }));
                              setSongUploadStatus(`Uploaded "${file.name}" cleanly!`);
                              setTimeout(() => setSongUploadStatus(''), 2600);
                            } catch {
                              setSongUploadStatus('Could not save audio file locally.');
                            } finally {
                              e.target.value = '';
                            }
                          }}
                          className="hidden"
                        />
                      </label>

                      {track.hasLocalAudio && (
                        <button
                          type="button"
                          onClick={() => {
                            deleteTrackAudio(track.id);
                            onUpdateData((prev) => ({
                              ...prev,
                              playlist: (prev.playlist || []).map((t, i) =>
                                i === idx ? { ...t, hasLocalAudio: false } : t
                              ),
                            }));
                          }}
                          className="glass-btn cursor-pointer rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                        >
                          Remove File
                        </button>
                      )}

                      <input
                        type="text"
                        value={track.audioUrl || ''}
                        onChange={(e) =>
                          onUpdateData((prev) => ({
                            ...prev,
                            playlist: (prev.playlist || []).map((t, i) =>
                              i === idx ? { ...t, audioUrl: e.target.value } : t
                            ),
                          }))
                        }
                        placeholder="Or paste an audio URL (e.g. /music/our-song.mp3)"
                        className="min-w-[200px] flex-1 rounded-lg border border-white/10 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-amber-300/60"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'finale' && (
            <div className="mx-auto max-w-2xl space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Cake Screen Title
                  </label>
                  <input
                    type="text"
                    value={data.finaleConfig.cakeTitle}
                    onChange={(e) =>
                      onUpdateData({
                        ...data,
                        finaleConfig: { ...data.finaleConfig, cakeTitle: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-300/60"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Number of Candles ({data.finaleConfig.candleCount})
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={9}
                    value={data.finaleConfig.candleCount}
                    onChange={(e) =>
                      onUpdateData({
                        ...data,
                        finaleConfig: {
                          ...data.finaleConfig,
                          candleCount: Number(e.target.value),
                        },
                      })
                    }
                    className="mt-3 w-full accent-amber-300"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Birthday Reveal Headline
                </label>
                <input
                  type="text"
                  value={data.finaleConfig.revealHeadline}
                  onChange={(e) =>
                    onUpdateData({
                      ...data,
                      finaleConfig: {
                        ...data.finaleConfig,
                        revealHeadline: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-300/60"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Final Birthday Message (blank line between paragraphs)
                </label>
                <textarea
                  rows={4}
                  value={data.finaleConfig.revealMessage.join('\n\n')}
                  onChange={(e) =>
                    onUpdateData({
                      ...data,
                      finaleConfig: {
                        ...data.finaleConfig,
                        revealMessage: e.target.value
                          .split(/\n\s*\n/)
                          .map((p) => p.trim())
                          .filter(Boolean),
                      },
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm leading-relaxed text-white outline-none focus:border-amber-300/60"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Gift Pass Title
                  </label>
                  <input
                    type="text"
                    value={data.finaleConfig.giftCard.title}
                    onChange={(e) =>
                      onUpdateData({
                        ...data,
                        finaleConfig: {
                          ...data.finaleConfig,
                          giftCard: {
                            ...data.finaleConfig.giftCard,
                            title: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-300/60"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Gift Pass Code
                  </label>
                  <input
                    type="text"
                    value={data.finaleConfig.giftCard.passCode}
                    onChange={(e) =>
                      onUpdateData({
                        ...data,
                        finaleConfig: {
                          ...data.finaleConfig,
                          giftCard: {
                            ...data.finaleConfig.giftCard,
                            passCode: e.target.value,
                          },
                        },
                      })
                    }
                    className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-300/60"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Gift Pass Details
                </label>
                <textarea
                  rows={2}
                  value={data.finaleConfig.giftCard.details}
                  onChange={(e) =>
                    onUpdateData({
                      ...data,
                      finaleConfig: {
                        ...data.finaleConfig,
                        giftCard: {
                          ...data.finaleConfig.giftCard,
                          details: e.target.value,
                        },
                      },
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-300/60"
                />
              </div>

              <div className="grid gap-4 rounded-2xl border border-amber-300/20 bg-amber-400/[0.04] p-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-amber-200">
                    Creator&apos;s Name (Wish Coupon Contact)
                  </label>
                  <input
                    type="text"
                    data-testid="finale-creator-name-input"
                    value={data.senderName || ''}
                    onChange={(e) =>
                      onUpdateData((prev) => ({ ...prev, senderName: e.target.value }))
                    }
                    placeholder="Your name"
                    className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3.5 py-2 text-sm text-white outline-none focus:border-amber-300/60"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-amber-200">
                    Creator&apos;s Mobile / WhatsApp Number
                  </label>
                  <input
                    type="tel"
                    data-testid="finale-creator-phone-input"
                    value={data.creatorPhone || ''}
                    onChange={(e) =>
                      onUpdateData((prev) => ({ ...prev, creatorPhone: e.target.value }))
                    }
                    placeholder="e.g., +91 9876543210"
                    className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3.5 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-300/60"
                  />
                </div>
                <p className="text-[11px] text-slate-400 sm:col-span-2">
                  Displayed on the final Wish Coupon so {data.recipientName || 'she'} can tap to redeem her birthday wish directly with you.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
