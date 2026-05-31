import React, { useState } from 'react';
import { JuzPara } from '../surahs';
import { JUZ_LIST } from '../surahs';
import { Search, Compass, Layers, Milestone } from 'lucide-react';

interface JuzListProps {
  onSelectJuz: (juzNumber: number) => void;
}

export default function JuzList({ onSelectJuz }: JuzListProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredJuzs = JUZ_LIST.filter(juz => 
    juz.nameEnglish.toLowerCase().includes(searchTerm.toLowerCase()) ||
    juz.nameUrdu.includes(searchTerm) ||
    juz.juzNumber.toString() === searchTerm ||
    juz.startSurahEnglish.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div id="juz-list-container" className="space-y-6">
      {/* Search Bar */}
      <div className="relative group max-w-xl mx-auto">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-emerald-600">
          <Search className="h-5 w-5" />
        </div>
        <input
          id="juz-search-input"
          type="text"
          placeholder="Search by Para (Juz) Name, number, or starting Surah..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="block w-full pl-10 pr-4 py-3 border border-emerald-100 rounded-2xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-slate-800 placeholder-slate-400 transition-all duration-300 shadow-sm text-sm"
        />
      </div>

      {/* Para List Grid */}
      <div id="juz-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredJuzs.map((juz) => (
          <button
            key={juz.juzNumber}
            id={`juz-card-${juz.juzNumber}`}
            onClick={() => onSelectJuz(juz.juzNumber)}
            className="flex items-center justify-between p-4 bg-white border border-slate-100 hover:border-emerald-300 rounded-2xl transition-all duration-300 hover:shadow-md text-left active:scale-[0.98] group cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <div className="flex items-center space-x-4">
              {/* Para Number Badge */}
              <div className="flex-shrink-0 w-11 h-11 bg-emerald-50 text-emerald-700 font-semibold rounded-xl flex items-center justify-center border border-emerald-100 text-sm group-hover:bg-emerald-600 group-hover:text-white transition-all duration-300">
                {juz.juzNumber}
              </div>
              
              {/* Juz Name */}
              <div>
                <h3 className="text-base font-semibold text-slate-800 group-hover:text-emerald-700 transition-colors duration-200">
                  Para {juz.juzNumber}: {juz.nameEnglish}
                </h3>
                <div className="flex items-center space-x-1.5 mt-1 text-xs text-slate-500">
                  <Milestone className="h-3 w-3 text-emerald-500" />
                  <span>
                    Starts: {juz.startSurahEnglish} (v{juz.startAyah})
                  </span>
                </div>
              </div>
            </div>

            {/* Arabic script name for that Juz */}
            <div className="text-right flex flex-col items-end space-y-1 pl-2">
              <span className="font-sans text-lg font-bold text-emerald-800 font-arabic tracking-wide select-none group-hover:scale-105 transition-transform duration-300">
                {juz.nameUrdu}
              </span>
            </div>
          </button>
        ))}

        {filteredJuzs.length === 0 && (
          <div className="col-span-full text-center py-12 bg-white rounded-3xl border border-slate-100 p-8 space-y-2">
            <Compass className="h-10 w-10 text-slate-300 mx-auto" />
            <h3 className="text-lg font-medium text-slate-700">No Paras found</h3>
            <p className="text-sm text-slate-400">Try searching for other name or numbers.</p>
          </div>
        )}
      </div>
    </div>
  );
}
