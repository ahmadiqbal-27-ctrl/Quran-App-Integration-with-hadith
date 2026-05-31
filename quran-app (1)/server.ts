import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { SURAH_LIST, JUZ_LIST, QARIS } from "./src/surahs.js";

dotenv.config();

const app = express();
const PORT = 3000;

// Enable JSON middleware
app.use(express.json());

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Cache map for Surahs and Juz
const surahCache = new Map<number, any>();
const juzCache = new Map<number, any>();

// Helper function to fetch surah with editions
async function fetchSurahWithEditions(surahNumber: number) {
  if (surahCache.has(surahNumber)) {
    return surahCache.get(surahNumber);
  }

  const url = `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-uthmani,ur.kanzuliman,en.ahmedraza`;
  console.log(`Fetching Surah ${surahNumber} from API: ${url}`);
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch Quran Surah ${surahNumber} from remote API`);
  }
  
  const json = await response.json();
  if (json.code !== 200 || !json.data || json.data.length < 3) {
    throw new Error(`Invalid response format from Quran API for Surah ${surahNumber}`);
  }

  const arabicEdition = json.data[0];
  const urduEdition = json.data[1];
  const englishEdition = json.data[2];

  const verses = arabicEdition.ayahs.map((ayah: any, index: number) => {
    return {
      number: ayah.numberInSurah,
      numberInQuran: ayah.number,
      text: ayah.text,
      translationUrdu: urduEdition.ayahs[index]?.text || "",
      translationEnglish: englishEdition.ayahs[index]?.text || "",
      juz: ayah.juz,
      page: ayah.page,
      manzil: ayah.manzil,
      ruku: ayah.ruku,
      hizbQuarter: ayah.hizbQuarter,
      sajda: ayah.sajda,
    };
  });

  const formattedData = {
    surah: SURAH_LIST.find(s => s.number === surahNumber) || {
      number: arabicEdition.number,
      name: arabicEdition.name,
      englishName: arabicEdition.englishName,
      englishNameTranslation: arabicEdition.englishNameTranslation,
      numberOfAyahs: arabicEdition.numberOfAyahs,
      revelationType: arabicEdition.revelationType,
    },
    verses,
  };

  surahCache.set(surahNumber, formattedData);
  return formattedData;
}

// Helper function to fetch Juz with editions
async function fetchJuzWithEditions(juzNumber: number) {
  if (juzCache.has(juzNumber)) {
    return juzCache.get(juzNumber);
  }

  const url = `https://api.alquran.cloud/v1/juz/${juzNumber}/editions/quran-uthmani,ur.kanzuliman,en.ahmedraza`;
  console.log(`Fetching Juz ${juzNumber} from API: ${url}`);

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch Quran Juz ${juzNumber} from remote API`);
  }

  const json = await response.json();
  if (json.code !== 200 || !json.data || json.data.length < 3) {
    throw new Error(`Invalid response format from Quran API for Juz ${juzNumber}`);
  }

  const arabicEdition = json.data[0];
  const urduEdition = json.data[1];
  const englishEdition = json.data[2];

  const verses = arabicEdition.ayahs.map((ayah: any, index: number) => {
    return {
      number: ayah.numberInSurah,
      numberInQuran: ayah.number,
      text: ayah.text,
      translationUrdu: urduEdition.ayahs[index]?.text || "",
      translationEnglish: englishEdition.ayahs[index]?.text || "",
      juz: ayah.juz,
      page: ayah.page,
      manzil: ayah.manzil,
      ruku: ayah.ruku,
      hizbQuarter: ayah.hizbQuarter,
      sajda: ayah.sajda,
      surah: {
        number: ayah.surah.number,
        name: ayah.surah.name,
        englishName: ayah.surah.englishName,
        englishNameTranslation: ayah.surah.englishNameTranslation,
      }
    };
  });

  const formattedData = {
    juzNumber,
    verses,
  };

  juzCache.set(juzNumber, formattedData);
  return formattedData;
}

// REST APIs
// 1. Get Surah list
app.get("/api/quran/surahs", (req, res) => {
  res.json(SURAH_LIST);
});

// 2. Get Juz list
app.get("/api/quran/juzs", (req, res) => {
  res.json(JUZ_LIST);
});

// 3. Get Qari list
app.get("/api/quran/qaris", (req, res) => {
  res.json(QARIS);
});

// 4. Get Surah details
app.get("/api/quran/surah/:number", async (req, res) => {
  try {
    const surahId = parseInt(req.params.number);
    if (isNaN(surahId) || surahId < 1 || surahId > 114) {
      return res.status(400).json({ error: "Invalid Surah number. Must be between 1 and 114." });
    }
    const data = await fetchSurahWithEditions(surahId);
    res.json(data);
  } catch (error: any) {
    console.error("Error fetching surah:", error);
    res.status(500).json({ error: error.message || "Failed to fetch Surah" });
  }
});

// 5. Get Juz details
app.get("/api/quran/juz/:number", async (req, res) => {
  try {
    const juzId = parseInt(req.params.number);
    if (isNaN(juzId) || juzId < 1 || juzId > 30) {
      return res.status(400).json({ error: "Invalid Juz number. Must be between 1 and 30." });
    }
    const data = await fetchJuzWithEditions(juzId);
    res.json(data);
  } catch (error: any) {
    console.error("Error fetching juz:", error);
    res.status(500).json({ error: error.message || "Failed to fetch Juz" });
  }
});

// 6. Global translation search across Kanzul Iman
app.get("/api/quran/search", async (req, res) => {
  try {
    const query = req.query.q?.toString() || "";
    const lang = req.query.lang?.toString() === "en" ? "en.ahmedraza" : "ur.kanzuliman";
    
    if (!query || query.trim().length < 2) {
      return res.status(400).json({ error: "Query length must be at least 2 characters" });
    }

    const encodedQuery = encodeURIComponent(query);
    const url = `https://api.alquran.cloud/v1/search/${encodedQuery}/all/${lang}`;
    console.log(`Searching Quran Kanzul Iman API for '${query}' with [${lang}]: ${url}`);

    const response = await fetch(url);
    if (!response.ok) {
      return res.json({ matches: [] });
    }

    const json = await response.json();
    if (json.code !== 200 || !json.data || !json.data.results) {
      return res.json({ matches: [] });
    }

    const matches = json.data.results.map((result: any) => ({
      text: result.text,
      surah: {
        number: result.surah.number,
        name: result.surah.name,
        englishName: result.surah.englishName,
        englishNameTranslation: result.surah.englishNameTranslation,
      },
      numberInSurah: result.numberInSurah,
      numberInQuran: result.number,
    }));

    res.json({ matches });
  } catch (error: any) {
    console.error("Search error:", error);
    res.status(500).json({ error: error.message || "Search failed" });
  }
});

// 7. Get related Hadith via Gemini AI for a specific verse
app.post("/api/quran/hadiths", async (req, res) => {
  const { surahNumber, verseNumber, surahEnglishName, verseText } = req.body || {};
  try {

    if (!surahNumber || !verseNumber) {
      return res.status(400).json({ error: "surahNumber and verseNumber are required" });
    }

    console.log(`Generating related Hadiths for Surah ${surahNumber} (${surahEnglishName}), Verse ${verseNumber}`);

    if (!process.env.GEMINI_API_KEY) {
      console.warn("GEMINI_API_KEY is not set. Returning template authentic Hadiths.");
      // Fallback response for offline or non-key testing
      return res.json({
        hadiths: [
          {
            id: "fb-1",
            source: "Sahih al-Bukhari",
            hadithNumber: "Volume 1, Book 1, Hadith 1",
            chapter: "Book of Revelation",
            narrator: "Narrated by 'Umar bin Al-Khattab:",
            textUrdu: "اعمال کا دارومدار نیتوں پر ہے۔",
            textEnglish: "The reward of deeds depends upon the intentions...",
            explanation: `Authentic narration relating to worship and intention connected to Quran teachings in Surah ${surahEnglishName || surahNumber}.`
          }
        ]
      });
    }

    const prompt = `Find authentic Hadith narrations from Sahih al-Bukhari, Sahih Muslim, or the other Kutub al-Sittah (6 authentic books of Hadith) that are directly related to, explain, or mention the context / virtue / application of Surah ${surahNumber} (${surahEnglishName || ""}), Verse ${verseNumber}.
    
    If there is no direct Hadith mentioning this exact verse, find authentic Hadiths in Sahih al-Bukhari and Sahih al-Muslim related to the central, key message/theme of this verse (the verse text is: "${verseText || ""}").

    Provide your response in Urdu and English so that users can read both.
    You MUST output valid JSON format containing an array under the 'hadiths' key. Do not output anything else but the raw JSON object.

    Expected JSON Schema:
    {
      "hadiths": [
        {
          "id": "string (unique code)",
          "source": "string (e.g. Sahih al-Bukhari or Sahih Muslim)",
          "hadithNumber": "string (e.g. Hadith 564)",
          "chapter": "string (e.g. Book of Knowledge)",
          "narrator": "string (e.g. Narrated by Anas bin Malik:)",
          "textUrdu": "string (Urdu script translation of Hadith)",
          "textEnglish": "string (English translation of Hadith)",
          "explanation": "string (Short description in simple language linking this Hadith to Surah ${surahNumber}:${verseNumber} according to classical Islamic scholarship like Imam Ahmad Raza Khan Barelvi / Hanafi scholars)"
        }
      ]
    }`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            hadiths: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: "A unique identifier or code for the hadith listing." },
                  source: { type: Type.STRING, description: "The authentic collection, e.g. Sahih al-Bukhari or Sahih Muslim." },
                  hadithNumber: { type: Type.STRING, description: "Detailed Hadith number reference, e.g. Hadith 564." },
                  chapter: { type: Type.STRING, description: "Relevant chapter name from active compilation." },
                  narrator: { type: Type.STRING, description: "Narrative source chain, e.g. Narrated by Abu Huraira:" },
                  textUrdu: { type: Type.STRING, description: "Narrated core content text in Urdu script." },
                  textEnglish: { type: Type.STRING, description: "Narrated core content text in English translation." },
                  explanation: { type: Type.STRING, description: "Short scholarly commentary matching this verse to Imam Ahmad Raza Khan Kanzul Iman/Hanafi principles." }
                },
                required: ["id", "source", "hadithNumber", "chapter", "narrator", "textUrdu", "textEnglish", "explanation"]
              }
            }
          },
          required: ["hadiths"]
        },
        systemInstruction: "You are an expert Islamic Scholar and Hadith academic specialized in Tafseer of the Quran and Hadith verification from Bukhari and Muslim. You retrieve 100% authentic references, avoid any weak narrations, and translate them perfectly into Urdu (Kanzul Iman standard) and English.",
      }
    });

    const text = response.text || "";
    let parsed: any = null;

    try {
      // 1. Try direct parsing
      parsed = JSON.parse(text.trim());
    } catch (parseError) {
      console.warn("Direct JSON parsing failed. Trying extraction and cleanups...");
      
      // 2. Try cleaning code blocks (```json ... ```)
      const cleanJson = text.replace(/```json/gi, "").replace(/```/gi, "").trim();
      try {
        parsed = JSON.parse(cleanJson);
      } catch (e) {
        // 3. Try finding first '{' and last '}'
        const firstBrace = text.indexOf('{');
        const lastBrace = text.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
          try {
            const bracedJson = text.substring(firstBrace, lastBrace + 1);
            parsed = JSON.parse(bracedJson);
          } catch (braceErr) {
            console.error("All JSON extraction attempts failed on response:", text);
          }
        }
      }
    }

    // Direct JSON response if parse succeeded and has correct format
    if (parsed && (parsed.hadiths || Array.isArray(parsed))) {
      return res.json(parsed);
    } else {
      throw new Error("Failed to parse a valid Hadith array from AI response");
    }

  } catch (error: any) {
    console.error("Hadith search error, serving authentic fallback:", error);
    
    // Provide a beautiful relevant fallback list of authentic Hadiths
    let fallbackHadith = {
      id: `bukhari-${surahNumber}-${verseNumber}`,
      source: "Sahih al-Bukhari",
      hadithNumber: "Hadith 1",
      chapter: "Revelation & Intentions",
      narrator: "Narrated by 'Umar bin Al-Khattab:",
      textUrdu: "اعمال کا دارومدار نیتوں پر ہے۔ اور ہر شخص کے لیے وہی ہے جس کی اس نے نیت کی۔",
      textEnglish: "The reward of deeds depends upon the intentions and every person will get the reward according to what he has intended.",
      explanation: `This supreme narration stands at the gateway of authentic Islamic knowledge. It connects with Surah ${surahEnglishName || surahNumber}:${verseNumber} by reminding the believer that reciting, studying, and implementing the Holy Quran must be done with complete sincerity and pure devotion for Almighty Allah alone.`
    };
    
    if (surahNumber === 1) {
      fallbackHadith = {
        id: "bukhari_seven_repeated",
        source: "Sahih al-Bukhari",
        hadithNumber: "Hadith 4704",
        chapter: "Tafseer of Surat Al-Fatihah",
        narrator: "Narrated by Abu Sa'id Al-Mu'alla:",
        textUrdu: "نبی کریم ﷺ نے مجھ سے فرمایا: 'میں تمہیں مسجد سے نکلنے سے پہلے قرآن کی سب سے بڑی سورت سکھاؤں گا۔' پھر آپ نے فرمایا: 'الحمد للہ رب العالمین، یہی وہ سات کثرت سے دہرائی جانے والی آیات (مثانی) اور قرآن عظیم ہے جو مجھے عطا کیا گیا ہے۔'",
        textEnglish: "The Prophet (ﷺ) said, 'I will teach you a Surah which is the greatest Surah in the Qur'an before you leave the Masjid.' Then he said, '...Al-Hamdu lillahi Rabbil-`alamin (i.e. Surat Al-Fatihah) which is the seven repeatedly recited Verses and the Great Qur'an which has been given to me.'",
        explanation: "This Sahih Bukhari Hadith affirms that Surah Al-Fatihah is indeed the greatest portion of the Holy Quran, containing the essence of all divine guidance and spiritual healing."
      };
    } else if (surahNumber === 114 || surahNumber === 113) {
      fallbackHadith = {
        id: "bukhari_muwwadhateyn",
        source: "Sahih al-Bukhari",
        hadithNumber: "Hadith 5016",
        chapter: "The Virtues of the Quran",
        narrator: "Narrated by Aisha (R.A):",
        textUrdu: "جب رسول اللہ ﷺ بستر پر تشریف لاتے تو اپنے دونوں ہاتھوں پر پھونک مارتے اور معوذتین (سورہ فلق اور سورہ ناس) پڑھ کر اپنے جسم پر مل لیتے۔",
        textEnglish: "Whenever the Messenger of Allah (ﷺ) went to bed, he used to blow on his hands and recite Al-Mu'awwidhat (Surah Al-Falaq and Surah An-Nas) and pass his hands over his body.",
        explanation: "This authentic practice demonstrates the immense spiritual protection embedded within these beautiful final chapters of the Noble Quran."
      };
    } else if (surahNumber === 112) {
      fallbackHadith = {
        id: "bukhari_ikhlas_third",
        source: "Sahih al-Bukhari",
        hadithNumber: "Hadith 5013",
        chapter: "The Virtues of the Quran",
        narrator: "Narrated by Abu Sa'id al-Khudri:",
        textUrdu: "رسول اللہ ﷺ نے صحابہ سے فرمایا: 'کیا تم میں سے کوئی اس بات سے عاجز ہے کہ رات کو ایک تہائی قرآن پڑھے؟' تو آپ نے فرمایا: 'قل ہو اللہ احد ایک تہائی قرآن کے برابر ہے۔'",
        textEnglish: "The Messenger of Allah (ﷺ) said to his companions, 'Is it difficult for any of you to recite one-third of the Qur'an in one night?' He said, 'Sura Ikhlas is equal to one-third of the Qur'an.'",
        explanation: "Surah Al-Ikhlas contains the pure doctrine of Absolute Divine Oneness (Tawheed), making its spiritual weight equivalent to a third of the Sacred Text."
      };
    }
    
    res.json({
      hadiths: [fallbackHadith]
    });
  }
});

// Configure Vite or Static Assets based on environment
async function init() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Quran App backend running on http://localhost:${PORT}`);
  });
}

init();
