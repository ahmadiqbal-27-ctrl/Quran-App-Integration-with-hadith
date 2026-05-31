import React from 'react';
import { Search, Compass, Sparkles, MoveRight } from 'lucide-react';

interface Match {
  text: string;
  surah: {
    number: number;
    name: string;
    englishName: string;
    englishNameTranslation: string;
  };
  numberInSurah: number;
  numberInQuran: number;
}

interface SearchResultsProps {
  query: string;
  matches: Match[];
  onSelectVerse: (surahNumber: number, verseNumber: number) => void;
  isLoading: boolean;
  language: 'ur' | 'en';
}

export default function SearchResults({ query, matches, onSelectVerse, isLoading, language }: SearchResultsProps) {
  if (isLoading) {
    return (
      <div id="search-loading" className="flex flex-col items-center justify-center py-16 space-y-4">
        <div className="w-10 h-10 rounded-full border-4 border-emerald-100 border-t-emerald-600 animate-spin"></div>
        <p className="text-sm font-medium text-slate-500">Searching through Kanzul Iman translations...</p>
      </div>
    );
  }

  if (!query) {
    return (
      <div id="search-empty-state" className="text-center py-16 bg-white rounded-3xl border border-slate-100 max-w-xl mx-auto p-8 space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-100">
          <Search className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-semibold text-slate-800">Advanced Translation Index Search</h3>
        <p className="text-sm text-slate-500 leading-relaxed">
          Instantly search for any word, theological topic or concept (e.g., <b>"نماز"</b>, <b>"Taqwa"</b>, <b>"Charity"</b>, <b>"Sajdah"</b>) across the entire text of the Urdu Kanzul Iman translation or Ahmed Raza Khan English translation.
        </p>
      </div>
    );
  }

  return (
    <div id="search-results-container" className="space-y-6">
      <div className="flex justify-between items-center bg-white px-5 py-3 border border-slate-100 rounded-2xl max-w-xl mx-auto">
        <span className="text-xs text-slate-500">
          Search search results for <b>"{query}"</b> (Language: {language === 'ur' ? 'Urdu' : 'English'})
        </span>
        <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">
          {matches.length} Matches
        </span>
      </div>

      <div id="search-matches-list" className="space-y-4 max-w-4xl mx-auto">
        {matches.map((match, idx) => (
          <button
            key={`${match.numberInQuran}-${idx}`}
            onClick={() => onSelectVerse(match.surah.number, match.numberInSurah)}
            className="w-full block bg-white border border-slate-150 hover:border-emerald-300 rounded-2xl p-5 text-left transition duration-250 cursor-pointer hover:shadow-sm active:scale-[0.99] group mt-3 "
          >
            {/* Match Header */}
            <div className="flex justify-between items-center border-b border-dashed border-slate-100 pb-3 mb-3 text-xs">
              <div className="flex items-center space-x-2">
                <span className="font-bold text-slate-700">
                  {match.surah.englishName} ({match.surah.name})
                </span>
                <span className="text-slate-400">•</span>
                <span className="text-emerald-800 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded">
                  Ayah {match.numberInSurah}
                </span>
              </div>
              <span className="text-emerald-600 font-semibold text-[10px] tracking-wider uppercase flex items-center group-hover:translate-x-1 duration-200">
                View in Quran <MoveRight className="h-3.5 w-3.5 ml-1" />
              </span>
            </div>

            {/* Translation text where keyword was matched */}
            <p className={`text-slate-800 leading-relaxed text-sm ${language === 'ur' ? 'text-right font-medium text-emerald-950 font-arabic' : ''}`} dir={language === 'ur' ? 'rtl' : 'ltr'}>
              {match.text}
            </p>
          </button>
        ))}

        {matches.length === 0 && (
          <div className="text-center py-16 bg-white rounded-3xl border border-slate-100 p-8 space-y-2">
            <Compass className="h-10 w-10 text-slate-300 mx-auto" />
            <h3 className="text-lg font-medium text-slate-700">No matching verses found</h3>
            <p className="text-sm text-slate-400">Please adjust your keyword terms or change the search language tab.</p>
          </div>
        )}
      </div>
    </div>
  );
}
