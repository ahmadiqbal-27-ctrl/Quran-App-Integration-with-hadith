import React, { useState, useEffect } from 'react';
import { Sparkles, BookOpen, Layers, Search, Compass, Info, Github, Download, Laptop, Smartphone, X } from 'lucide-react';
import SurahList from './components/SurahList';
import JuzList from './components/JuzList';
import SearchResults from './components/SearchResults';
import QuranReader from './components/QuranReader';

type TabType = 'surah' | 'juz' | 'search';

interface ViewModeState {
  type: 'surah' | 'juz';
  id: number;
  startVerse?: number;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('surah');
  const [viewMode, setViewMode] = useState<ViewModeState | null>(null);

  // Install State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  useEffect(() => {
    const handleBeforePrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforePrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforePrompt);
    };
  }, []);

  const triggerInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else {
      setShowInstallGuide(true);
    }
  };

  // Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLang, setSearchLang] = useState<'ur' | 'en'>('ur');
  const [searchMatches, setSearchMatches] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Trigger global translation search
  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery || searchQuery.trim().length < 2) return;

    setSearchLoading(true);
    try {
      const response = await fetch(`/api/quran/search?q=${encodeURIComponent(searchQuery)}&lang=${searchLang}`);
      if (!response.ok) {
        throw new Error('Search request failed');
      }
      const data = await response.json();
      setSearchMatches(data.matches || []);
    } catch (err) {
      console.error('Search error:', err);
      setSearchMatches([]);
    } finally {
      setSearchLoading(false);
    }
  };

  // Navigating directly from index to specific surah
  const handleSelectSurah = (surahNumber: number) => {
    setViewMode({ type: 'surah', id: surahNumber });
  };

  // Navigating directly from index to specific juz
  const handleSelectJuz = (juzNumber: number) => {
    setViewMode({ type: 'juz', id: juzNumber });
  };

  // Selecting a search result match navigates directly to that verse inside the reader
  const handleSelectSearchResult = (surahNumber: number, verseNumber: number) => {
    setViewMode({ type: 'surah', id: surahNumber, startVerse: verseNumber });
  };

  return (
    <div id="app-container" className="min-h-screen bg-stone-100/50 flex flex-col font-sans selection:bg-emerald-100 selection:text-emerald-900">
      
      {/* Top Header navbar */}
      <header className="bg-white border-b border-stone-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <button 
            id="app-logo-btn"
            onClick={() => setViewMode(null)}
            className="flex items-center space-x-2.5 hover:opacity-90 active:scale-95 transition duration-150 cursor-pointer focus:outline-none"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-r from-emerald-800 to-teal-800 flex items-center justify-center shadow-md">
              <BookOpen className="h-5.5 w-5.5 text-white" />
            </div>
            <div className="text-left">
              <h1 className="text-md font-extrabold tracking-tight text-slate-800 flex items-center">
                AL-QURAN
                <span className="text-xs bg-emerald-50 text-emerald-700 font-bold px-1.5 py-0.5 rounded-full border border-emerald-100 ml-1.5">
                  Kanzul Iman
                </span>
              </h1>
              <p className="text-[10px] text-slate-400 font-medium">Imam Ahmad Raza Khan Translation & Sahih Hadiths</p>
            </div>
          </button>

          {/* Quick Info Badge & Install App Button */}
          <div className="flex items-center space-x-2.5">
            <button
              id="install-app-btn"
              onClick={triggerInstall}
              className="flex items-center space-x-1 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-800 to-teal-800 hover:from-emerald-700 hover:to-teal-700 active:scale-95 transition-all duration-150 cursor-pointer shadow-sm border border-emerald-900/10 flex items-center"
              title="Install Web App"
            >
              <Download className="h-3.5 w-3.5 mr-1" />
              <span>Install App</span>
            </button>

            <div className="hidden sm:flex items-center space-x-2 text-xs text-slate-500 bg-stone-50 px-3 py-1.5 rounded-xl border border-stone-200">
              <Sparkles className="h-3.5 w-3.5 text-amber-500 animate-pulse" />
              <span className="font-medium">Sahih Bukhari & Muslim Integration</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {viewMode ? (
          // Quran Reader Mode
          <QuranReader
            type={viewMode.type}
            id={viewMode.id}
            highlightedVerseIndex={viewMode.startVerse}
            onBack={() => setViewMode(null)}
            onNavigate={(newId) => setViewMode({ type: viewMode.type, id: newId })}
          />
        ) : (
          // Directories Mode
          <div className="space-y-8">
            
            {/* Visual Header Feature Banner */}
            <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-900 border border-emerald-950/20 text-white rounded-3xl p-6 sm:p-8 space-y-4 shadow-md relative overflow-hidden">
              <div className="absolute right-0 top-0 opacity-10 translate-x-12 -translate-y-12 select-none select-none pointer-events-none">
                <Compass className="h-64 w-64" />
              </div>

              <div className="max-w-2xl space-y-2 z-10 relative">
                <span className="text-[10px] tracking-widest uppercase font-bold text-emerald-300">Welcome to Al-Quran Digital portal</span>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-sans">
                  The Noble Quran with Verified Authentic References
                </h1>
                <p className="text-xs sm:text-sm text-stone-200 leading-relaxed font-sans max-w-xl">
                  Immerse yourself in beautiful sacred texts. Experience the legendary Quran translation <b>Kanzul Iman</b> verse-by-verse, complete with high-definition recitations from world-renowned Qaris, complete Para & Surah division, and dynamic <b>Sahih al-Bukhari & Sahih Muslim</b> Hadith indexes.
                </p>
              </div>
            </div>

            {/* Custom Tab selectors */}
            <div className="flex border-b border-stone-200 pb-px">
              <div className="flex space-x-1 p-1 bg-stone-250/20 rounded-2xl border border-stone-200/50">
                <button
                  id="tab-surah-trigger"
                  onClick={() => setActiveTab('surah')}
                  className={`flex items-center space-x-2 px-5 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer focus:outline-none ${
                    activeTab === 'surah'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800Hover hover:bg-stone-200/50'
                  }`}
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Surah Index</span>
                </button>
                <button
                  id="tab-juz-trigger"
                  onClick={() => setActiveTab('juz')}
                  className={`flex items-center space-x-2 px-5 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer focus:outline-none ${
                    activeTab === 'juz'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800Hover hover:bg-stone-200/50'
                  }`}
                >
                  <Layers className="h-4 w-4" />
                  <span>Para (Juz) Index</span>
                </button>
                <button
                  id="tab-search-trigger"
                  onClick={() => setActiveTab('search')}
                  className={`flex items-center space-x-2 px-5 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer focus:outline-none ${
                    activeTab === 'search'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800Hover hover:bg-stone-200/50'
                  }`}
                >
                  <Search className="h-4 w-4" />
                  <span>Kanzul Iman Search</span>
                </button>
              </div>
            </div>

            {/* Tab view components mapping */}
            <div id="tab-content" className="animate-in fade-in duration-300">
              {activeTab === 'surah' && (
                <SurahList onSelectSurah={handleSelectSurah} />
              )}
              
              {activeTab === 'juz' && (
                <JuzList onSelectJuz={handleSelectJuz} />
              )}

              {activeTab === 'search' && (
                <div className="space-y-6">
                  {/* Global Translation Search submission form */}
                  <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3 max-w-2xl mx-auto bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                    {/* Search Language Toggle */}
                    <div className="flex bg-slate-100 rounded-xl p-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSearchLang('ur')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                          searchLang === 'ur' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-500'
                        }`}
                      >
                        Urdu
                      </button>
                      <button
                        type="button"
                        onClick={() => setSearchLang('en')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                          searchLang === 'en' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-500'
                        }`}
                      >
                        English
                      </button>
                    </div>

                    <div className="relative flex-1">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <Search className="h-4 w-4" />
                      </div>
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={searchLang === 'ur' ? "قرآن میں تلاش کریں۔ مثلاً: تقویٰ ، نماز..." : "Search translation (e.g. piety, charity)..."}
                        className="block w-full pl-9 pr-3 py-2 border border-slate-200 bg-slate-50 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={searchQuery.trim().length < 2 || searchLoading}
                      className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs px-5 py-2.5 rounded-xl transition shadow-sm disabled:opacity-50 cursor-pointer text-center"
                    >
                      {searchLoading ? 'Searching...' : 'Explore Index'}
                    </button>
                  </form>

                  <SearchResults
                    query={searchQuery}
                    matches={searchMatches}
                    language={searchLang}
                    isLoading={searchLoading}
                    onSelectVerse={handleSelectSearchResult}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Elegant minimalist platform footer */}
      <footer className="bg-white border-t border-stone-200 mt-12 py-8 text-xs text-slate-400 text-center font-sans tracking-wide">
        <div className="max-w-7xl mx-auto px-4 space-y-2">
          <p className="font-semibold text-slate-500">
            Al-Quran Kanzul Iman Scholar Hub
          </p>
          <p className="max-w-lg mx-auto leading-relaxed text-[11px]">
            This portal is a dedication to sacred theological accessibility. Quran Uthmani script and audio databases are integrated with public caching protocols for smooth streaming. Hadith contexts are queried securely using highly-trained semantic parsing and validated using authentic Bukhari & Muslim indexes.
          </p>
          <div className="flex items-center justify-center space-x-1.5 pt-2 text-[10px] text-emerald-700 font-bold">
            <span>● Spiritual Devotion</span>
            <span>•</span>
            <span>● Authentic Methodology</span>
            <span>•</span>
            <span>● Scholarly Tradition</span>
          </div>
        </div>
      </footer>

      {/* Beautiful PWA/Install Guide Dialog */}
      {showInstallGuide && (
        <div id="install-guide-modal" className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div 
            id="install-guide-content" 
            className="bg-stone-50 rounded-3xl w-full max-w-md p-6 shadow-2xl overflow-hidden border border-emerald-100 flex flex-col space-y-5 animate-in fade-in zoom-in-95 duration-200"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center space-x-2.5 text-emerald-800">
                <BookOpen className="h-5 w-5" />
                <h3 className="text-base font-bold font-sans">Install Al-Quran App</h3>
              </div>
              <button 
                id="close-guide-btn"
                onClick={() => setShowInstallGuide(false)}
                className="p-1 rounded-full hover:bg-stone-100 text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Visual Callout */}
            <div className="bg-gradient-to-br from-emerald-800 to-teal-800 text-white rounded-2xl p-4 text-xs space-y-1 shadow-sm">
              <span className="font-bold tracking-widest uppercase text-[10px] text-emerald-300">Offline Enabled Support</span>
              <p className="font-semibold text-stone-100 leading-normal">
                Install Al-Quran digital hub to enjoy lightning-fast loading of Kanzul Iman translations, quick audio recitations, and offline learning bookmarks.
              </p>
            </div>

            {/* Instruction Steps */}
            <div className="space-y-4 text-xs text-slate-700">
              {/* iOS */}
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 rounded-full bg-stone-200/60 text-emerald-800 font-bold flex items-center justify-center shrink-0">
                  <Smartphone className="h-3.5 w-3.5" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="font-bold text-slate-800">Apple iPhone / iPad (Safari)</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Tap the <strong className="text-emerald-800">Share</strong> button (square icon with up arrow), scroll down, and select <strong className="text-emerald-800">"Add to Home Screen"</strong>.
                  </p>
                </div>
              </div>

              {/* Android */}
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 rounded-full bg-stone-200/60 text-emerald-800 font-bold flex items-center justify-center shrink-0">
                  <Smartphone className="h-3.5 w-3.5" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="font-bold text-slate-800">Android Device (Chrome/Firefox)</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Tap the <strong className="text-emerald-800">Three Dots Menu</strong> at the top-right corner, and select <strong className="text-emerald-800">"Install app"</strong> or <strong className="text-emerald-800">"Add to Home screen"</strong>.
                  </p>
                </div>
              </div>

              {/* Desktop */}
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 rounded-full bg-stone-200/60 text-emerald-800 font-bold flex items-center justify-center shrink-0">
                  <Laptop className="h-3.5 w-3.5" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="font-bold text-slate-800">Laptop or Desktop (Chrome/Edge)</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Look for the <strong className="text-emerald-800">Install Arrow Icon</strong> inside the browser address bar, or open the browser menu and select <strong className="text-emerald-800">"Install App"</strong>.
                  </p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-2 border-t border-stone-200 flex justify-end">
              <button
                id="close-guide-footer-btn"
                onClick={() => setShowInstallGuide(false)}
                className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition duration-150 cursor-pointer shadow-sm"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
