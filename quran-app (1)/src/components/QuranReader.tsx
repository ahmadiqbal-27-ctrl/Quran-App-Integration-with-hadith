import React, { useState, useEffect, useRef } from 'react';
import { Verse, Surah, Qari } from '../types';
import { QARIS, JUZ_LIST } from '../surahs';
import HadithViewer from './HadithViewer';
import { 
  ArrowLeft, Play, Pause, RotateCw, Volume2, Settings2, BookOpen, 
  HelpCircle, ChevronLeft, ChevronRight, Copy, Check, Sliders, Type
} from 'lucide-react';

interface QuranReaderProps {
  type: 'surah' | 'juz';
  id: number;
  onBack: () => void;
  onNavigate: (id: number) => void;
  highlightedVerseIndex?: number; // Optional verse number to scroll-to instantly
}

export default function QuranReader({ type, id, onBack, onNavigate, highlightedVerseIndex }: QuranReaderProps) {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Audio Playback States
  const [activeQari, setActiveQari] = useState<Qari>(QARIS[0]);
  const [currentlyPlayingAyahIndex, setCurrentlyPlayingAyahIndex] = useState<number | null>(null); // Uthmani absolute numberInQuran
  const [isPlaying, setIsPlaying] = useState(false);
  const [isContinuousPlay, setIsContinuousPlay] = useState(true);
  const [isRepeatVerse, setIsRepeatVerse] = useState(false);

  // Fonts & Spacing Setting States
  const [arabicFontSize, setArabicFontSize] = useState<number>(32); // in pixels
  const [translationFontSize, setTranslationFontSize] = useState<number>(14); // in px
  const [showUrduTranslation, setShowUrduTranslation] = useState(true);
  const [showEnglishTranslation, setShowEnglishTranslation] = useState(true);
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);

  // Hadith Modal State
  const [selectedHadithVerse, setSelectedHadithVerse] = useState<Verse | null>(null);

  // Copy success indicator mapping
  const [copiedAyahId, setCopiedAyahId] = useState<number | null>(null);

  // HTML Audio instance and refs
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const verseRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});

  // Fetch Surah or Juz data from backend Express proxy
  useEffect(() => {
    async function loadQuranContent() {
      setIsLoading(true);
      setError(null);
      try {
        const endpoint = type === 'surah' ? `/api/quran/surah/${id}` : `/api/quran/juz/${id}`;
        const response = await fetch(endpoint);
        if (!response.ok) {
          throw new Error('Our spiritual servers are heavily loaded. Please wait a moment and try again.');
        }
        const responseData = await response.json();
        setData(responseData);

        // Auto Scroll to highlighted verse if specified
        if (highlightedVerseIndex !== undefined) {
          setTimeout(() => {
            const el = verseRefs.current[highlightedVerseIndex];
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'center' });
              el.classList.add('bg-emerald-50/50', 'border-emerald-300');
              setTimeout(() => {
                el.classList.remove('bg-emerald-50/50', 'border-emerald-300');
              }, 4000);
            }
          }, 600);
        }
      } catch (err: any) {
        console.error('Error loading Quran reader material:', err);
        setError(err.message || 'Failed to load Quran texts.');
      } finally {
        setIsLoading(false);
      }
    }

    loadQuranContent();
  }, [type, id, highlightedVerseIndex]);

  // Handle building and controlling Audio Element
  useEffect(() => {
    // If the currentlyplaying state changes, update the source
    if (currentlyPlayingAyahIndex !== null) {
      if (!audioPlayerRef.current) {
        audioPlayerRef.current = new Audio();
      } else {
        audioPlayerRef.current.pause();
      }

      // Build the standard Islamic Network audio CDN link
      const audioUrl = `https://cdn.islamic.network/quran/audio/128/${activeQari.id}/${currentlyPlayingAyahIndex}.mp3`;
      audioPlayerRef.current.src = audioUrl;
      audioPlayerRef.current.load();

      if (isPlaying) {
        audioPlayerRef.current.play().catch(e => console.error("Audio playback interrupted", e));
      }

      // Track completion
      audioPlayerRef.current.onended = () => {
        handleAudioEnded();
      };
    } else {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
        setIsPlaying(false);
      }
    }

    return () => {
      // Cleanup on unmount or audio replacement
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
    };
  }, [currentlyPlayingAyahIndex, activeQari.id]);

  // Playback control toggler
  const togglePlayAyah = (verse: Verse) => {
    if (currentlyPlayingAyahIndex === verse.numberInQuran) {
      if (isPlaying) {
        audioPlayerRef.current?.pause();
        setIsPlaying(false);
      } else {
        audioPlayerRef.current?.play().then(() => {
          setIsPlaying(true);
        }).catch(e => {
          console.error("Failed play toggle", e);
        });
      }
    } else {
      setCurrentlyPlayingAyahIndex(verse.numberInQuran);
      setIsPlaying(true);
      
      // Scroll active verse into view
      setTimeout(() => {
        const el = verseRefs.current[verse.number];
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 300);
    }
  };

  // Logic when an Ayah audio concludes
  const handleAudioEnded = () => {
    if (isRepeatVerse) {
      // Replay same ayah
      if (audioPlayerRef.current) {
        audioPlayerRef.current.currentTime = 0;
        audioPlayerRef.current.play().catch(e => console.error("Replay failure", e));
      }
    } else if (isContinuousPlay && data && data.verses) {
      const currentIdxInArray = data.verses.findIndex((v: Verse) => v.numberInQuran === currentlyPlayingAyahIndex);
      if (currentIdxInArray !== -1 && currentIdxInArray < data.verses.length - 1) {
        const nextVerse = data.verses[currentIdxInArray + 1];
        setCurrentlyPlayingAyahIndex(nextVerse.numberInQuran);
        setIsPlaying(true);

        // AutoScroll to the playing element
        const nextElNum = nextVerse.number;
        setTimeout(() => {
          const el = verseRefs.current[nextElNum];
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 300);
      } else {
        // Complete last ayah of visible page, wrap up playback state
        setCurrentlyPlayingAyahIndex(null);
        setIsPlaying(false);
      }
    } else {
      setCurrentlyPlayingAyahIndex(null);
      setIsPlaying(false);
    }
  };

  // Qari Switcher Handler
  const handleQariChange = (qariId: string) => {
    const selected = QARIS.find(q => q.id === qariId);
    if (selected) {
      setActiveQari(selected);
      // Restart the audio with the new Reciter context if playing
      if (currentlyPlayingAyahIndex !== null) {
        setIsPlaying(true);
      }
    }
  };

  // Helper to copy a verse
  const handleCopyVerse = (verse: Verse, surahName: string) => {
    const textToCopy = `Quran ${surahName} (${verse.number}):\n${verse.text}\n\nUrdu (Kanzul Iman): ${verse.translationUrdu}\n\nEnglish: ${verse.translationEnglish}`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedAyahId(verse.numberInQuran);
    setTimeout(() => {
      setCopiedAyahId(null);
    }, 2500);
  };

  // Navigation between chapters / juzs
  const handlePrevPage = () => {
    if (id > 1) {
      setCurrentlyPlayingAyahIndex(null);
      onNavigate(id - 1);
    }
  };

  const handleNextPage = () => {
    const maxBound = type === 'surah' ? 114 : 30;
    if (id < maxBound) {
      setCurrentlyPlayingAyahIndex(null);
      onNavigate(id + 1);
    }
  };

  if (isLoading) {
    return (
      <div id="reader-loading" className="flex flex-col items-center justify-center py-24 space-y-4">
        <div className="w-12 h-12 rounded-full border-4 border-emerald-100 border-t-emerald-700 animate-spin"></div>
        <p className="text-sm font-medium text-slate-500">Retrieving spiritual texts...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div id="reader-error" className="flex flex-col items-center justify-center py-20 bg-red-50 text-center space-y-3 max-w-xl mx-auto rounded-3xl p-6 border border-red-100">
        <ArrowLeft className="h-6 w-6 text-slate-700 self-start cursor-pointer" onClick={onBack} />
        <h3 className="text-lg font-bold text-slate-800">Spiritual texts could not be loaded</h3>
        <p className="text-sm text-slate-400 max-w-sm">{error || 'Server connection timed out.'}</p>
        <button onClick={onBack} className="bg-emerald-700 text-white rounded-xl px-4 py-2 text-xs">Return to indexing</button>
      </div>
    );
  }

  const activeSurah = (type === 'surah' ? data.surah : {
    number: data.verses[0]?.surah?.number || 1,
    name: data.verses[0]?.surah?.name || 'البقرة',
    englishName: data.verses[0]?.surah?.englishName || 'Al-Baqarah',
    englishNameTranslation: data.verses[0]?.surah?.englishNameTranslation || ''
  }) as any;

  return (
    <div id="quran-reader-container" className="space-y-6 max-w-5xl mx-auto relative pb-20">
      
      {/* Upper Panel Quick Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-emerald-900 via-teal-900 to-emerald-950 text-white p-5 rounded-3xl shadow-lg border border-emerald-800 relative overflow-hidden">
        
        {/* Subtle background ornamentation */}
        <div className="absolute right-0 bottom-0 opacity-10 select-nonepointer-events-none translate-x-12 translate-y-12 shrink-0">
          <BookOpen className="h-44 w-44" />
        </div>

        <div className="flex items-center space-x-3 z-10">
          <button 
            id="reader-back-btn"
            onClick={onBack}
            className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer focus:outline-none"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] tracking-widest uppercase font-bold text-emerald-300">
                {type === 'surah' ? 'Surah Chapter View' : 'Para Juz View'}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20 text-white font-medium">
                {type === 'surah' ? `Chapter ${id}` : `Juz ${id}`}
              </span>
            </div>
            
            <h2 className="text-xl font-bold tracking-tight">
              {type === 'surah' ? data.surah.englishName : `Para ${id}: ${JUZ_LIST[id-1]?.nameEnglish}`} 
              <span className="font-sans text-xl font-semibold ml-2 text-emerald-300 font-arabic tracking-wide select-none">
                ({type === 'surah' ? data.surah.name : JUZ_LIST[id-1]?.nameUrdu})
              </span>
            </h2>
          </div>
        </div>

        {/* Global actions */}
        <div className="flex items-center space-x-2 z-10 w-full md:w-auto md:justify-end">
          {/* Reciter Selector */}
          <div className="relative flex items-center bg-white/10 border border-white/10 hover:border-white/30 rounded-xl px-2.5 py-1.5 text-xs text-white">
            <Volume2 className="h-4 w-4 mr-2 text-emerald-300 shrink-0" />
            <select
              id="qari-audio-selector"
              value={activeQari.id}
              onChange={(e) => handleQariChange(e.target.value)}
              className="bg-transparent text-white border-0 outline-none font-medium pr-1 cursor-pointer focus:ring-0 [&>option]:text-slate-900 cursor-pointer"
            >
              {QARIS.map(q => (
                <option key={q.id} value={q.id}>
                  {q.englishName}
                </option>
              ))}
            </select>
          </div>

          <button
            id="reader-settings-toggle"
            onClick={() => setShowSettingsDrawer(!showSettingsDrawer)}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/25 transition duration-150 relative cursor-pointer focus:outline-none"
            title="Display adjustment panel"
          >
            <Sliders className="h-4.5 w-4.5 text-white" />
          </button>
        </div>
      </div>

      {/* Font & Audio Display Settings Toggle Panel */}
      {showSettingsDrawer && (
        <div id="settings-drawer" className="bg-amber-50/50 p-5 rounded-2xl border border-amber-100 flex flex-wrap gap-6 items-center justify-between text-slate-800 animate-in slide-in-from-top-4 duration-300">
          <div className="flex flex-wrap gap-6 items-center">
            {/* Arabic Sizer */}
            <div className="space-y-1.5 min-w-[150px]">
              <label className="text-xs font-semibold text-emerald-800 flex items-center space-x-1">
                <Type className="h-3 w-3" />
                <span>Arabic Script Size ({arabicFontSize}px)</span>
              </label>
              <input 
                type="range" 
                min="24" 
                max="56" 
                value={arabicFontSize}
                onChange={(e) => setArabicFontSize(parseInt(e.target.value))}
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </div>

            {/* Translation Sizer */}
            <div className="space-y-1.5 min-w-[150px]">
              <label className="text-xs font-semibold text-emerald-800 flex items-center space-x-1">
                <Type className="h-3 w-3 text-slate-400" />
                <span>Translations Size ({translationFontSize}px)</span>
              </label>
              <input 
                type="range" 
                min="11" 
                max="24" 
                value={translationFontSize}
                onChange={(e) => setTranslationFontSize(parseInt(e.target.value))}
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </div>

            {/* Translation view Toggles */}
            <div className="flex items-center space-x-4">
              <label className="inline-flex items-center space-x-2 text-xs font-medium cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={showUrduTranslation} 
                  onChange={(e) => setShowUrduTranslation(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                />
                <span>Urdu (Kanzul Iman)</span>
              </label>
              <label className="inline-flex items-center space-x-2 text-xs font-medium cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={showEnglishTranslation} 
                  onChange={(e) => setShowEnglishTranslation(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                />
                <span>English Translation</span>
              </label>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Audio Options */}
            <label className="inline-flex items-center space-x-2 text-xs font-medium cursor-pointer">
              <input 
                type="checkbox" 
                checked={isContinuousPlay} 
                onChange={(e) => {
                  setIsContinuousPlay(e.target.checked);
                  if (e.target.checked) setIsRepeatVerse(false);
                }}
                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
              />
              <span>Auto Play Next</span>
            </label>
            <label className="inline-flex items-center space-x-2 text-xs font-medium cursor-pointer">
              <input 
                type="checkbox" 
                checked={isRepeatVerse} 
                onChange={(e) => {
                  setIsRepeatVerse(e.target.checked);
                  if (e.target.checked) setIsContinuousPlay(false);
                }}
                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
              />
              <span>Repeat Verse</span>
            </label>
          </div>
        </div>
      )}

      {/* Basmalah Display */}
      {type === 'surah' && id !== 1 && id !== 9 && (
        <div id="basmalah-display" className="text-center py-6 select-none select-none select-none">
          <p className="font-sans text-2xl text-slate-800 font-arabic font-bold tracking-wide">
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>
          <p className="text-[10px] text-slate-400 font-medium mt-1">
            "In the name of Allah, the Beneficent, the Merciful"
          </p>
        </div>
      )}

      {/* Main Quran Verse Text List */}
      <div id="verses-list" className="space-y-6">
        {data.verses.map((verse: Verse, i: number) => {
          const isCurrentlyPlaying = currentlyPlayingAyahIndex === verse.numberInQuran;
          const verseSurahName = verse.surah ? verse.surah.englishName : activeSurah.englishName;
          
          return (
            <div
              key={verse.numberInQuran}
              ref={el => { verseRefs.current[verse.number] = el; }}
              className={`p-6 bg-stone-50 border rounded-3xl transition-all duration-300 ${
                isCurrentlyPlaying 
                  ? 'border-emerald-600 bg-emerald-50/20 shadow-md ring-1 ring-emerald-500/20' 
                  : 'border-stone-150 hover:bg-stone-100/30'
              }`}
            >
              
              {/* Verse action tools left alignment */}
              <div className="flex flex-wrap items-center justify-between border-b border-stone-200/50 pb-3 mb-4 text-xs gap-2">
                <div className="flex items-center space-x-2">
                  <span className="w-8 h-8 rounded-full bg-emerald-700/10 text-emerald-800 font-bold flex items-center justify-center text-xs">
                    {verse.number}
                  </span>
                  {verse.surah && (
                    <span className="font-semibold text-slate-700">
                      Surah {verse.surah.englishName} ({verse.surah.name})
                    </span>
                  )}
                  <span className="text-[10px] text-slate-400 font-semibold bg-stone-100 px-2.5 py-0.5 rounded-full">
                    Juz {verse.juz} • Page {verse.page}
                  </span>
                </div>

                <div className="flex items-center space-x-1">
                  {/* Hadith related Button */}
                  <button
                    onClick={() => setSelectedHadithVerse(verse)}
                    className="flex items-center lg:space-x-1 text-xs text-yellow-700 bg-yellow-50 hover:bg-yellow-105 border border-yellow-200/60 font-medium px-3 py-1.5 rounded-xl transition duration-150 cursor-pointer focus:outline-none focus:ring-2 focus:ring-yellow-500"
                    title="Retrieve related Bukhari & Muslim Hadiths via Gemini"
                  >
                    <BookOpen className="h-4 w-4 shrink-0 text-yellow-600" />
                    <span className="hidden sm:inline">Seek Related Hadiths</span>
                  </button>

                  {/* Audio Recitation play Trigger */}
                  <button
                    onClick={() => togglePlayAyah(verse)}
                    className={`p-1.5 rounded-xl flex items-center justify-center transition-all cursor-pointer focus:outline-none ${
                      isCurrentlyPlaying 
                        ? 'bg-emerald-600 text-white animate-pulse' 
                        : 'bg-stone-150 hover:bg-stone-200 text-slate-700'
                    }`}
                    title={isCurrentlyPlaying && isPlaying ? "Pause Recitation" : "Play Recitation"}
                  >
                    {isCurrentlyPlaying && isPlaying ? (
                      <Pause className="h-4.5 w-4.5" />
                    ) : (
                      <Play className="h-4.5 w-4.5" />
                    )}
                  </button>

                  {/* Copy Ayah text */}
                  <button
                    onClick={() => handleCopyVerse(verse, verseSurahName)}
                    className="p-1.5 rounded-xl bg-stone-150 hover:bg-stone-200 text-slate-700 transition duration-150 cursor-pointer focus:outline-none"
                    title="Copy Verse"
                  >
                    {copiedAyahId === verse.numberInQuran ? (
                      <Check className="h-4.5 w-4.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-4.5 w-4.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Quranic Arabic typography display */}
              <div id={`arabic-script-${verse.numberInQuran}`} className="text-right leading-relaxed mb-4 select-none">
                <p 
                  className="font-sans text-slate-900 font-arabic font-semibold tracking-wide" 
                  style={{ fontSize: `${arabicFontSize}px`, lineHeight: 1.8 }}
                  dir="rtl"
                >
                  {verse.text}
                </p>
              </div>

              {/* Translations stacking */}
              <div className="space-y-3 pt-2 font-sans">
                {showUrduTranslation && (
                  <div className="border-t border-stone-200/40 pt-3 relative text-right">
                    <span className="absolute top-3 left-0 text-[9px] font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-100">کنز الایمان</span>
                    <p 
                      className="text-emerald-950 font-semibold font-arabic leading-relaxed pr-8"
                      style={{ fontSize: `${translationFontSize + 2}px` }}
                      dir="rtl"
                    >
                      {verse.translationUrdu}
                    </p>
                  </div>
                )}
                
                {showEnglishTranslation && (
                  <div className="border-t border-stone-200/40 pt-3 relative text-left">
                    <span className="absolute top-3 right-0 text-[9px] font-bold text-slate-500 bg-stone-100 px-1.5 py-0.5 rounded">Ahmed Raza Khan</span>
                    <p 
                      className="text-slate-700 font-normal leading-relaxed pr-24"
                      style={{ fontSize: `${translationFontSize}px` }}
                    >
                      {verse.translationEnglish}
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Surah / Juz Pagination Navigation footer */}
      <div className="flex justify-between items-center py-8 border-t border-stone-200 mt-12 bg-stone-50/50 p-6 rounded-3xl">
        <button
          onClick={handlePrevPage}
          disabled={id <= 1}
          className="flex items-center space-x-2 text-xs font-semibold px-4 py-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-slate-700 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>{type === 'surah' ? 'Previous Surah' : 'Previous Para'}</span>
        </button>

        <span className="text-xs text-slate-500 font-semibold font-sans">
          {type === 'surah' ? `Chapter ${id} / 114` : `Juz ${id} / 30`}
        </span>

        <button
          onClick={handleNextPage}
          disabled={id >= (type === 'surah' ? 114 : 30)}
          className="flex items-center space-x-2 text-xs font-semibold px-4 py-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-slate-700 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
        >
          <span>{type === 'surah' ? 'Next Surah' : 'Next Para'}</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Hadith Viewer Overlay Modal */}
      {selectedHadithVerse && (
        <HadithViewer
          verse={selectedHadithVerse}
          surah={activeSurah}
          onClose={() => setSelectedHadithVerse(null)}
        />
      )}
    </div>
  );
}
