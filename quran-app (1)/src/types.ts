export interface Surah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan';
}

export interface Verse {
  number: number;                  // Verse number in the Surah (e.g., 1, 2, 3...)
  numberInQuran: number;           // Absolute index in Quran (1 to 6236)
  text: string;                    // Arabic text
  translationUrdu: string;         // Urdu translation (Kanzul Iman)
  translationEnglish: string;      // English translation (Ahmed Raza Khan)
  juz: number;                     // Juz (Para) number
  page: number;
  manzil: number;
  ruku: number;
  hizbQuarter: number;
  sajda: boolean | any;
  surah?: any;
}

export interface Qari {
  id: string;
  name: string;
  englishName: string;
  avatar: string;                  // Short description or image placeholder
}

export interface Hadith {
  id: string;
  source: 'Sahih al-Bukhari' | 'Sahih Muslim' | 'Sunan Abu Dawud' | 'Jami at-Tirmidhi' | 'Sunan an-Nasa\'i' | 'Sunan Ibn Majah' | 'Kutub al-Sittah';
  hadithNumber: string;
  chapter: string;
  narrator: string;
  textUrdu?: string;
  textEnglish: string;
  explanation?: string;
}

export interface SurahDetailResponse {
  surah: Surah;
  verses: Verse[];
}

export interface JuzDetailResponse {
  juzNumber: number;
  verses: Verse[];
}
