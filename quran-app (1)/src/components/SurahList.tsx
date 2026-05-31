import React, { useState } from 'react';
import { Surah } from '../types';
import { SURAH_LIST } from '../surahs';
import { Search, Compass, BookOpen, Flame } from 'lucide-react';

interface SurahListProps {
  onSelectSurah: (surahNumber: number) => void;
}

export default function SurahList({ onSelectSurah }: SurahListProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredSurahs = SURAH_LIST.filter(surah => 
    surah.englishName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    surah.name.includes(searchTerm) ||
    surah.englishNameTranslation.toLowerCase().includes(searchTerm.toLowerCase()) ||
    surah.number.toString() === searchTerm
  );

  return (
    <div id="surah-list-container" className="space-y-6">
      {/* Search Bar */}
      <div className="relative group max-w-xl mx-auto">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-emerald-600">
          <Search className="h-5 w-5" />
        </div>
        <input
          id="surah-search-input"
          type="text"
          placeholder="Search by Surah Name (English, Arabic, or number)..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="block w-full pl-10 pr-4 py-3 border border-emerald-100 rounded-2xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-slate-800 placeholder-slate-400 transition-all duration-300 shadow-sm text-sm"
        />
      </div>

      {/* Surah List Grid */}
      <div id="surah-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSurahs.map((surah) => (
          <button
            key={surah.number}
            id={`surah-card-${surah.number}`}
            onClick={() => onSelectSurah(surah.number)}
            className="flex items-center justify-between p-4 bg-white border border-slate-100 hover:border-emerald-300 rounded-2xl transition-all duration-300 hover:shadow-md text-left active:scale-[0.98] group cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <div className="flex items-center space-x-4">
              {/* Surah Number Badge */}
              <div className="flex-shrink-0 w-11 h-11 bg-emerald-50 text-emerald-700 font-semibold rounded-xl flex items-center justify-center border border-emerald-100 text-sm group-hover:bg-emerald-600 group-hover:text-white transition-all duration-300">
                {surah.number}
              </div>
              
              {/* Surah Identification */}
              <div>
                <h3 className="text-base font-semibold text-slate-800 group-hover:text-emerald-700 transition-colors duration-200">
                  {surah.englishName}
                </h3>
                <p className="text-xs text-slate-500 italic mt-0.5">
                  {surah.englishNameTranslation}
                </p>
                <div className="flex items-center space-x-2 mt-1.5">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                    surah.revelationType === 'Meccan' 
                      ? 'bg-amber-50 text-amber-700 border border-amber-100' 
                      : 'bg-indigo-50 text-indigo-700 border border-indigo-150'
                  }`}>
                    {surah.revelationType}
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">
                    {surah.numberOfAyahs} Verses
                  </span>
                </div>
              </div>
            </div>

            {/* Arabic Script Icon */}
            <div className="text-right flex flex-col items-end space-y-1 pl-2">
              <span className="font-sans text-xl font-bold text-emerald-800 font-arabic tracking-wide select-none group-hover:scale-105 transition-transform duration-300">
                {surah.name}
              </span>
            </div>
          </button>
        ))}

        {filteredSurahs.length === 0 && (
          <div className="col-span-full text-center py-12 bg-white rounded-3xl border border-slate-100 p-8 space-y-2">
            <Compass className="h-10 w-10 text-slate-300 mx-auto" />
            <h3 className="text-lg font-medium text-slate-700">No Surahs found</h3>
            <p className="text-sm text-slate-400">Try searching for other names or numbers.</p>
          </div>
        )}
      </div>
    </div>
  );
}
