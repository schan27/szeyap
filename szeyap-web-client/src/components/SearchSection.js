"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, Clipboard, Loader2, Edit2, Check, Volume2 } from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent } from "./ui/tooltip";
import { Input } from "./ui/input";
import DictionarySettings from "./DictionarySettings";
import DisplayPreferences from "./DisplayPreferences";
import HandwritingInput from "./HandwritingInput";
import { Checkbox } from "radix-ui";

const API_URL =
  "https://szeyap-backend-production.up.railway.app/api/translation";
// const API_URL = "http://localhost:8000/api/translation";

const DISPLAY_PREFS_STORAGE_KEY = "szeyap_display_preferences";

const DEFAULT_DISPLAY_PREFERENCES = {
  script: "traditional",
  romanization: {
    wps: true,
    sl: true,
    gc: true,
    hsr: true,
    dj: true,
  },
  accent: {
    ing_en: false,
    s_lh: false,
    i_ei: true,
  },
};

const loadDisplayPreferences = () => {
  try {
    const raw = localStorage.getItem(DISPLAY_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_DISPLAY_PREFERENCES;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return DEFAULT_DISPLAY_PREFERENCES;

    return {
      script:
        parsed.script === "traditional" || parsed.script === "simplified"
          ? parsed.script
          : DEFAULT_DISPLAY_PREFERENCES.script,
      romanization:
        parsed.romanization && typeof parsed.romanization === "object"
          ? { ...DEFAULT_DISPLAY_PREFERENCES.romanization, ...parsed.romanization }
          : DEFAULT_DISPLAY_PREFERENCES.romanization,
      accent:
        parsed.accent && typeof parsed.accent === "object"
          ? { ...DEFAULT_DISPLAY_PREFERENCES.accent, ...parsed.accent }
          : DEFAULT_DISPLAY_PREFERENCES.accent,
    };
  } catch {
    return DEFAULT_DISPLAY_PREFERENCES;
  }
};

const formatLanguageTerm = (term) => {
  if (!term) return null;
  if (Array.isArray(term)) {
    const filtered = term.filter(Boolean);
    return filtered.length > 0 ? filtered.join(", ") : null;
  }
  return String(term).trim() || null;
};

export default function SearchSection({
  initialSearch = "",
  initialPenyim = false,
}) {
  const resultsRef = useRef(null);
  const searchRef = useRef(null);
  const router = useRouter();

  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [results, setResults] = useState(null);
  const [inputMode, setInputMode] = useState("keyboard");
  const [searchByPenyim, setSearchByPenyim] = useState(initialPenyim);

  const [dictionarySettings, setDictionarySettings] = useState({
    dictionary: "ALL_DICT",
    ...DEFAULT_DISPLAY_PREFERENCES,
  });

  useEffect(() => {
    const savedPreferences = loadDisplayPreferences();
    setDictionarySettings((prev) => ({
      ...prev,
      ...savedPreferences,
    }));
  }, []);

  const handleDisplayPreferencesChange = (nextSettings) => {
    setDictionarySettings(nextSettings);
    try {
      localStorage.setItem(
        DISPLAY_PREFS_STORAGE_KEY,
        JSON.stringify({
          script: nextSettings.script,
          romanization: nextSettings.romanization,
          accent: nextSettings.accent,
        })
      );
    } catch {
      // Ignore storage errors (e.g., private browsing or quota limits)
    }
  };


  const fetchSearchResults = async (
    searchTerm,
    penyim = searchByPenyim
  ) => {
    setInputMode("keyboard");
    setIsLoading(true);
    setError(null);
    setResults(null);

    try {
      const params = new URLSearchParams({
        phrase: searchTerm.trim(),
        dictionary: dictionarySettings.dictionary,
        language: "unk",
      });

      if (penyim) {
        params.append("penyim", "true");
      }

      const response = await fetch(`${API_URL}?${params}`, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Origin: window.location.origin,
        },
        mode: "cors",
        credentials: "same-origin",
      });

      if (!response.ok) {
        throw new Error("Failed to fetch translation");
      }

      const data = await response.json();

      setResults(data);

    } catch (err) {
      console.error("Translation error:", err);
      setError(err.message);

    } finally {
      setIsLoading(false);
    }
  };


  const handleSearch = () => {
    if (!searchTerm.trim()) return;

    const params = new URLSearchParams();

    if (searchByPenyim) {
      params.set("penyim", "true");
    }

    router.push(
      `/search/${searchTerm.trim()}${params.toString() ? `?${params}` : ""}`
    );
  };


  useEffect(() => {
    setSearchByPenyim(initialPenyim);
  }, [initialPenyim]);


  useEffect(() => {
    if (initialSearch) {
      fetchSearchResults(initialSearch, initialPenyim);
    }
  }, [initialSearch, initialPenyim]);


  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };


  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setSearchTerm(text);
    } catch (err) {
      console.error("Failed to read clipboard contents:", err);
    }
  };


  useEffect(() => {
    searchRef.current?.focus();
  }, []);;

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-24 xl:px-8 pt-2 sm:pt-4 pb-8 sm:pb-12 lg:pb-16">
      {/* Main Logo */}
      <div className="text-center mb-8 sm:mb-12 lg:mb-10">
        <img
          src="/HSRlogo_full_dark.png"
          alt="台山醬 Hoisan Sauce Logo"
          className="h-36 sm:h-48 md:h-52 lg:h-64 object-contain mx-auto mb-4 sm:mb-6"
        />
      </div>


      <div className="max-w-7xl mt-8 mb-10">
        <div className="flex flex-col gap-6 items-center">
          <div className="w-5/6 text-justify text-base">
          <center>
            Welcome to the Hoisan Sauce Taishanese Project! 
          </center>

          <br></br>
            Use the search bar below to look up terms in English or Chinese, or select the checkbox to search using penyim.&nbsp;  
            <b><i>Penyim</i></b> is derived from Mandarin <b><i>pinyin</i></b>, and refers to Taishanese romanization 
            (i.e., writing a non-Latin language using Latin characters).
          <br></br>
          <br></br>

          If this is new to you, start by reading our guide to <a href="https://docs.google.com/presentation/d/1LOyTlHdMsmPbm7Bh1pytuQ0b-Xz3pLP1/" className="text-blue-600 hover:text-blue-800">Hoisan Sauce Romanization (HSR)</a>
          &nbsp;or by watching a video on <a href="https://youtu.be/bbZaJMl5tpU?si=V-uI1-oJH2l2xErK" className="text-blue-600 hover:text-blue-800">Wu's Phonetic System (WPS)</a>.
          Optionally, take a look at our <a href="https://drive.google.com/file/d/1-CcXD4u8ITw3orEAUttsujrrcQc6iKXz/" className="text-blue-600 hover:text-blue-800">comparison chart</a> 
          &nbsp;to understand the differences between the 5 romanization systems used on this site. 
          </div>
        </div>
      </div>

      {/* Search Input */}
      <div className="w-5/6 mx-auto flex flex-col gap-2" id="search-section">
        <div className="flex justify-between">

          {/* Handwriting, Clipboard Paste, and Search Buttons */}

          <div className="flex items-center justify-start ml-1">
            <Checkbox.Root
              className="flex size-[1.2rem] appearance-none rounded bg-white shadow-[0_0_0_2px_black] shadow-blackA4 outline-none focus:shadow-[0_0_0_2px_black]"
              id="c1"
              checked={searchByPenyim}
              onCheckedChange={setSearchByPenyim}
            >
              <Checkbox.Indicator>
                <Check className="w-5 h-5 sm:w-5 sm:h-5" />
              </Checkbox.Indicator>
            </Checkbox.Root>

            <label
              className="pl-[10px] text-[15px] leading-none"
              htmlFor="c1"
            >Search Penyim</label>
          </div>

          <div className="flex items-center justify-end">
            <button
              onClick={() => {
                inputMode === "handwriting"
                  ? setInputMode("keyboard")
                  : setInputMode("handwriting");
              }}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${inputMode === "handwriting"
                  ? "bg-gray-100 text-gray-900"
                  : "text-gray-500 hover:text-gray-700"
                }`}
            >
              <Edit2 className="w-5 h-5 sm:w-5 sm:h-5" />
            </button>
            <Tooltip>
              <TooltipTrigger
                onClick={handlePaste}
                className="p-1.5 sm:p-2 text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
                title="Paste"
                aria-label="Paste from clipboard"
              >
                <Clipboard size={16} className="w-5 h-5 sm:w-5 sm:h-5" />
              </TooltipTrigger>
              <TooltipContent className="">Paste from clipboard</TooltipContent>
            </Tooltip>
            <button
              onClick={handleSearch}
              disabled={isLoading}
              className="p-1.5 sm:p-2 text-gray-500 hover:text-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              aria-label="Search"
            >
              {isLoading ? (
                <Loader2 size={16} className="sm:w-5 sm:h-5 animate-spin" />
              ) : (
                <Search size={16} className="w-5 h-5 sm:w-5 sm:h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Input Field */}
        <div className="flex gap-0 group">
          <Input
            ref={searchRef}
            type="text"
            value={searchTerm}
            onKeyPress={handleKeyPress}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="INPUT/輸入: 中文/English/penyim"
            className="flex-1 px-4 h-16 sm:px-6 py-3 sm:py-4 lg:py-5 text-base sm:text-lg lg:text-xl border-2 border-gray-300 rounded-l-lg rounded-r-none sm:rounded-l-xl border-r-0 transition-colors focus-visible:ring-0 group-focus-within:border-gray-400"
          />
          <DictionarySettings
            settings={dictionarySettings}
            onSettingsChange={setDictionarySettings}
          />
          <div className="absolute right-36 top-8 transform -translate-y-1/2 flex space-x-1 sm:space-x-2 z-10"></div>
        </div>
        {inputMode === "handwriting" && (
          <div className="flex flex-col items-center">
            <HandwritingInput
              onCharacterRecognized={(character) => {
                setSearchTerm((prevTerm) => prevTerm + character);
              }}
            />
            <div className="mt-4 flex items-center gap-2">
              <button
                onClick={handleSearch}
                disabled={isLoading || !searchTerm}
                className="px-4 py-2 bg-gray-100 text-gray-900 rounded-md hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  "Search"
                )}
              </button>
              <button
                onClick={() => setSearchTerm("")}
                className="px-4 py-2 text-gray-500 hover:text-gray-700 transition-colors"
              >
                Clear Text
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Results Section */}
      <div ref={resultsRef} className="max-w-7xl mt-8">
        <div className="flex flex-col gap-6 items-center">
          {/* Main Results */}
          <div className="w-5/6">
            {error && (
              <div className="text-red-600 text-center mb-4">{error}</div>
            )}
            {results && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="space-y-6">
                  {/* Header with the original word */}
                  <div className="border-b border-gray-200 pb-4 flex justify-between">
                    <div className="flex items-baseline gap-3">
                      <h2 className="text-3xl font-medium">
                        {results.original_phrase}
                      </h2>
                      {results.metadata && (
                        <span className="text-sm text-gray-500">
                          From:{" "}
                          <a
                            href={results.metadata.dictionary_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:underline"
                          >
                            {results.metadata.dictionary_name}
                          </a>
                        </span>
                      )}
                    </div>
                    <DisplayPreferences
                      settings={dictionarySettings}
                      onSettingsChange={handleDisplayPreferencesChange}
                    />
                  </div>

                  

                  {/* Translations */}
                  <div className="space-y-8">
                    {results.translations &&
                      results.translations.map((translation, index) => (
                        <div key={index} className="group">
                          <div className="flex items-baseline gap-2">
                            <span className="text-gray-400 font-medium w-6">
                              {index + 1}.
                            </span>
                            <div className="flex-1">
                              <div className="flex flex-col gap-2">
                                {/* Chinese Characters and Pronunciations */}
                                <div className="flex flex-col gap-3">
                                  {/* Character and Romanization */}
                                  <div className="flex flex-col gap-2">
                                    {/* Character */}
                                    <div className="flex items-center gap-3">
                                      <span className="text-3xl sm:text-4xl font-medium font-kaiti">
                                        {translation.chinese?.[dictionarySettings.script]?.[0] ||
                                          translation.chinese?.traditional?.[0] ||
                                          translation.chinese?.simplified?.[0] ||
                                          results.original_phrase}
                                      </span>
                                      {translation.pronunciation_url && (
                                        <button
                                          onClick={() => new Audio(translation.pronunciation_url).play()}
                                          className="text-muted-foreground hover:text-foreground transition-colors"
                                        >
                                          <Volume2 size={16} className="w-5 h-5 sm:w-5 sm:h-5" />
                                        </button>
                                      )}
                                    </div>

                                    {/* Multi-language results (Mandarin, Cantonese, Taishanese) */}
                                    {(() => {
                                      const languages = [
                                        { label: "Mandarin", value: formatLanguageTerm(translation.mandarin) },
                                        { label: "Cantonese", value: formatLanguageTerm(translation.cantonese) },
                                        { label: "Taishanese", value: formatLanguageTerm(translation.taishanese) },
                                      ].filter((item) => Boolean(item.value));

                                      if (languages.length === 0) return null;

                                      return (
                                        <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
                                          {languages.map((item, idx) => (
                                            <span key={item.label} className="inline-flex items-center gap-1.5">
                                              {idx > 0 && <span className="text-gray-300 mr-1.5">·</span>}
                                              <span className="text-xs uppercase tracking-wider font-semibold text-gray-500">
                                                {item.label}:
                                              </span>
                                              <span className="text-gray-900 font-kaiti text-lg">
                                                {item.value}
                                              </span>
                                            </span>
                                          ))}
                                        </div>
                                      );
                                    })()}

                                    {/* Source */}
                                    <div className="flex items-center gap-4">
                                      <span className="text-sm text-gray-500">
                                        Source: {translation.source}
                                      </span>
                                    </div>

                                    {/* Romanization Systems */}
                                    {(() => {
                                      const penyim = translation.chinese?.penyim?.[0];
                                      if (!penyim) return null;

                                      const isSelected = (key) => {
                                        if (!dictionarySettings?.romanization) return true;
                                        if (typeof dictionarySettings.romanization === "object") {
                                          return dictionarySettings.romanization[key] !== false;
                                        }
                                        return true;
                                      };

                                      const systems = [
                                        { key: "wps", label: "WPS", value: penyim.JW },
                                        { key: "sl", label: "SL", value: penyim.SL },
                                        { key: "gc", label: "GC", value: penyim.GC },
                                        { key: "hsr", label: "HSR", value: penyim.HSR },
                                        { key: "dj", label: "DJ", value: penyim.DJ },
                                      ].filter((sys) => isSelected(sys.key) && sys.value);

                                      if (systems.length === 0) return null;

                                      return (
                                        <div className="flex flex-wrap items-center gap-3">
                                          {systems.map((sys, idx) => (
                                            <span key={sys.key} className="inline-flex items-center gap-2">
                                              {idx > 0 && <span className="text-gray-300 mr-2">·</span>}
                                              <span className="text-xs uppercase tracking-wider font-semibold text-gray-500">
                                                {sys.label}
                                              </span>
                                              <span className="text-gray-900">
                                                {sys.value}
                                              </span>
                                            </span>
                                          ))}
                                        </div>
                                      );
                                    })()}
                                  </div>

                                  {/* Definition */}
                                  <p className="text-gray-700">
                                    {translation.english}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

}