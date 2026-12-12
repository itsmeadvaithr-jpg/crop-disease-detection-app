import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookOpen,
  Search,
  ShieldAlert,
  Leaf,
  Check,
  ChevronRight,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  Send
} from 'lucide-react';
import curatedDiseasesData from '../../data/curatedDiseases.json';
import { DiseaseKnowledge, ScanRecord } from '../../types';
import { VoiceSpeaker } from '../../components/common/VoiceSpeaker';
import { useLanguage } from '../../i18n/LanguageContext';
import { db } from '../../services/db';
import { GeminiService, isQuotaExceededError } from '../../services/gemini';
import { APP_CONFIG } from '../../config/appConfig';
import { ApiKeyPromptBanner } from '../../components/common/ApiKeyPromptBanner';

interface AdvisorViewProps {
  initialDisease?: string;
  initialCrop?: string;
}

export const AdvisorView: React.FC<AdvisorViewProps> = ({ initialDisease, initialCrop }) => {
  const { t } = useLanguage();
  const diseases: DiseaseKnowledge[] = curatedDiseasesData as unknown as DiseaseKnowledge[];

  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const allScans = useLiveQuery(() => db.scans.orderBy('createdAt').reverse().toArray(), []) || [];
  const actionableScans = allScans.filter((s) => s.status !== 'healthy' && s.primaryDisease);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCrop, setSelectedCrop] = useState<string>('All');
  const [selectedDisease, setSelectedDisease] = useState<DiseaseKnowledge | null>(null);
  const [selectedScan, setSelectedScan] = useState<ScanRecord | null>(null);
  const [aiPlansByScanId, setAiPlansByScanId] = useState<Record<string, DiseaseKnowledge>>({});
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [followUpQuestion, setFollowUpQuestion] = useState('');
  const [followUpAnswer, setFollowUpAnswer] = useState<string | null>(null);
  const [isAskingFollowUp, setIsAskingFollowUp] = useState(false);

  const apiKey = settings?.geminiApiKeyEncrypted || APP_CONFIG.defaultGeminiApiKey;
  const modelName = settings?.geminiModel || APP_CONFIG.defaultModel;

  const generateAiForScan = async (scan: ScanRecord, forceRefresh = false, overrideApiKey?: string) => {
    if (!forceRefresh && aiPlansByScanId[scan.uuid]) {
      setSelectedDisease(aiPlansByScanId[scan.uuid]);
      setAiError(null);
      setQuotaExceeded(false);
      return;
    }

    setIsGeneratingAi(true);
    setAiError(null);
    setQuotaExceeded(false);
    try {
      const plan = await GeminiService.generateTreatmentPlan(
        overrideApiKey || apiKey,
        scan,
        modelName
      );
      setAiPlansByScanId((prev) => ({ ...prev, [scan.uuid]: plan }));
      setSelectedDisease(plan);
    } catch (err: any) {
      if (isQuotaExceededError(err)) {
        setQuotaExceeded(true);
      }
      setAiError(err?.message || 'Could not generate AI treatment solution.');
      // If a matching offline reference exists, keep it available as fallback
      const normDisease = scan.primaryDisease.toLowerCase();
      const normCrop = scan.crop.toLowerCase();
      const fallback =
        diseases.find(
          (d) =>
            (d.diseaseName.toLowerCase().includes(normDisease) ||
              normDisease.includes(d.diseaseName.toLowerCase())) &&
            d.crop.toLowerCase() === normCrop
        ) || null;
      setSelectedDisease(fallback);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  // Auto-select scanned diagnosis when navigated from ResultCard or when recent scans exist
  useEffect(() => {
    if (initialDisease) {
      const normDisease = initialDisease.toLowerCase();
      const normCrop = initialCrop?.toLowerCase();
      const matchingScan =
        actionableScans.find(
          (s) =>
            s.primaryDisease.toLowerCase() === normDisease &&
            (!normCrop || s.crop.toLowerCase() === normCrop)
        ) || actionableScans[0];

      if (matchingScan) {
        setSelectedScan(matchingScan);
        setSelectedCrop('All');
        setSearchTerm('');
        generateAiForScan(matchingScan);
        return;
      }
    }

    if (!selectedScan && !selectedDisease && actionableScans.length > 0) {
      const latest = actionableScans[0];
      setSelectedScan(latest);
      generateAiForScan(latest);
    } else if (!selectedScan && !selectedDisease && actionableScans.length === 0) {
      setSelectedDisease(diseases[0] || null);
    }
  }, [initialDisease, initialCrop, actionableScans.length]);

  const handleAskFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpQuestion.trim() || isAskingFollowUp) return;
    setIsAskingFollowUp(true);
    try {
      const answer = await GeminiService.chatWithAssistant(
        apiKey,
        [],
        followUpQuestion.trim(),
        selectedScan || undefined,
        modelName
      );
      setFollowUpAnswer(answer);
      setFollowUpQuestion('');
    } catch (err: any) {
      if (isQuotaExceededError(err)) {
        setQuotaExceeded(true);
      }
      setFollowUpAnswer(`Error: ${err?.message || 'Unable to reach Gemini AI.'}`);
    } finally {
      setIsAskingFollowUp(false);
    }
  };

  const cropList = ['All', ...Array.from(new Set(diseases.map((d) => d.crop)))];

  const filteredDiseases = diseases.filter((d) => {
    const matchesCrop = selectedCrop === 'All' || d.crop === selectedCrop;
    const matchesSearch =
      d.diseaseName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.crop.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.scientificName.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCrop && matchesSearch;
  });

  return (
    <div className="p-3 sm:p-6 max-w-6xl mx-auto space-y-4">
      {/* Search & Filter Header */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 space-y-3">
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-6 h-6 text-agri-700 shrink-0" />
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-800">{t.treatment.title}</h2>
            <p className="text-xs text-slate-500">
              Curated offline database: Symptoms, Organic controls, Active ingredients & Dosages.
            </p>
          </div>
        </div>

        {/* Search input */}
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search disease, pest, crop (e.g. Azhukal Rot, Fruit Fly, Cardamom, Nutmeg)..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-agri-600 focus:outline-none text-sm font-medium"
          />
        </div>

        {/* Crop Pills Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
          {cropList.map((crop) => (
            <button
              key={crop}
              onClick={() => setSelectedCrop(crop)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 transition-colors ${
                selectedCrop === crop
                  ? 'bg-agri-700 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {crop}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Left List + Right Detail View */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {/* Diseases List */}
        <div className="md:col-span-4 bg-white rounded-2xl shadow-sm border border-slate-200 p-2 space-y-2 max-h-[380px] md:max-h-[680px] overflow-y-auto md:sticky md:top-20">
          {/* Scanned Diagnoses (AI Tailored) */}
          {actionableScans.length > 0 && (
            <div className="space-y-1 pb-2 border-b border-slate-200">
              <div className="px-2 pt-1 text-[10px] font-black uppercase tracking-wider text-emerald-700 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>Your Scanned Diagnoses (AI)</span>
              </div>
              {actionableScans.slice(0, 5).map((scan) => (
                <button
                  key={scan.uuid}
                  onClick={() => {
                    setSelectedScan(scan);
                    setFollowUpAnswer(null);
                    generateAiForScan(scan);
                  }}
                  className={`w-full text-left p-2.5 rounded-xl transition-all flex items-center justify-between gap-2 ${
                    selectedScan?.uuid === scan.uuid
                      ? 'bg-emerald-50 border-2 border-emerald-500 text-emerald-950 font-bold'
                      : 'hover:bg-slate-50 text-slate-800 border border-transparent'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] uppercase font-black px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 shrink-0">
                        {scan.crop}
                      </span>
                      <span className="text-xs font-extrabold truncate">{scan.primaryDisease}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      {new Date(scan.createdAt).toLocaleDateString()} • {Math.round(scan.confidence * 100)}% • {scan.severity}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          )}

          <div className="px-2 pt-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
            Reference Library
          </div>

          {filteredDiseases.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-500">No matching diseases found.</div>
          ) : (
            filteredDiseases.map((d) => (
              <button
                key={d.id}
                onClick={() => {
                  setSelectedScan(null);
                  setAiError(null);
                  setFollowUpAnswer(null);
                  setSelectedDisease(d);
                }}
                className={`w-full text-left p-3 rounded-xl transition-all flex items-center justify-between gap-2 ${
                  !selectedScan && selectedDisease?.id === d.id
                    ? 'bg-agri-50 border-2 border-agri-500 text-agri-950 font-bold'
                    : 'hover:bg-slate-50 text-slate-800 border border-transparent'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] uppercase font-black px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 shrink-0">
                      {d.crop}
                    </span>
                    <span className="text-sm font-extrabold truncate">{d.diseaseName}</span>
                  </div>
                  <span className="text-[11px] italic text-slate-500 truncate block mt-0.5">
                    {d.scientificName}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))
          )}
        </div>

        {/* Selected Disease Full Treatment Guide */}
        <div className="md:col-span-8 space-y-4">
          {isGeneratingAi && (
            <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-6 flex items-center gap-3 text-sm font-bold text-emerald-900">
              <RefreshCw className="w-5 h-5 animate-spin text-emerald-700 shrink-0" />
              <span>
                Generating accurate AI treatment &amp; control plan for{' '}
                <b>{selectedScan?.crop} — {selectedScan?.primaryDisease}</b>...
              </span>
            </div>
          )}

          {quotaExceeded && (
            <ApiKeyPromptBanner
              onKeySaved={(newKey) => {
                setQuotaExceeded(false);
                setAiError(null);
                if (selectedScan) {
                  generateAiForScan(selectedScan, true, newKey);
                }
              }}
              onDismiss={() => setQuotaExceeded(false)}
            />
          )}

          {aiError && !quotaExceeded && (
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-start gap-2.5 text-xs text-amber-950 font-semibold">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p>{aiError}</p>
                {selectedDisease && (
                  <p className="mt-1 text-amber-800">
                    Showing offline reference guide for {selectedDisease.crop} ({selectedDisease.diseaseName}) below.
                  </p>
                )}
              </div>
            </div>
          )}

          {!isGeneratingAi && selectedDisease && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-6 space-y-5">
            {/* Title & Speech */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-agri-100 text-agri-800 uppercase tracking-wider">
                    {selectedDisease.crop}
                  </span>
                  {!selectedDisease.isCurated ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 uppercase">
                      <Sparkles className="w-3 h-3" />
                      AI Solution for Your Scan
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 uppercase">
                      Offline Reference
                    </span>
                  )}
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                  {selectedDisease.diseaseName}
                </h3>
                <p className="text-xs italic text-slate-500 font-serif">
                  {selectedDisease.scientificName}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {selectedScan && (
                  <button
                    onClick={() => generateAiForScan(selectedScan, true)}
                    disabled={isGeneratingAi}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Regenerate AI</span>
                  </button>
                )}
                <VoiceSpeaker
                  textToSpeak={`${selectedDisease.diseaseName} on ${selectedDisease.crop}. Cause: ${selectedDisease.cause}. Primary organic control: ${selectedDisease.controls.organicCultural[0]}`}
                  className="text-xs py-2 px-3 w-full sm:w-auto justify-center"
                />
              </div>
            </div>

            {/* Cause & Symptoms */}
            <div className="space-y-2">
              <h4 className="text-xs uppercase font-extrabold text-slate-500 tracking-wider">
                {t.treatment.symptoms}
              </h4>
              <p className="text-xs text-slate-700 font-medium bg-slate-50 p-3 rounded-xl border">
                <b>Cause:</b> {selectedDisease.cause}
              </p>
              <ul className="space-y-1 pl-4 list-disc text-xs text-slate-700 font-medium">
                {selectedDisease.symptoms.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </div>

            {/* Organic & Cultural Controls (Preferred First) */}
            <div className="p-4 bg-emerald-50/70 border-2 border-emerald-300 rounded-2xl space-y-2">
              <h4 className="text-sm font-black text-emerald-900 flex items-center gap-1.5">
                <Leaf className="w-4 h-4 text-emerald-700" />
                <span>{t.treatment.organicControls}</span>
              </h4>
              <ul className="space-y-1.5 text-xs text-emerald-950 font-medium">
                {selectedDisease.controls.organicCultural.map((ctrl, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{ctrl}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Chemical Options & Dosages */}
            <div className="space-y-3">
              <h4 className="text-xs uppercase font-extrabold text-slate-500 tracking-wider">
                {t.treatment.chemicalControls}
              </h4>
              <div className="space-y-3">
                {selectedDisease.controls.chemicalOptions.map((chem, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 bg-slate-50 border border-slate-300 rounded-xl space-y-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-black text-slate-900 text-sm">
                        {chem.activeIngredient}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold text-[10px]">
                        Target: {chem.targetStage}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
                      <div>
                        <b>{t.treatment.dosage}:</b> {chem.dosage}
                      </div>
                      <div>
                        <b>{t.treatment.sprayInterval}:</b> Every {chem.intervalDays} days
                      </div>
                      <div className="text-amber-800 font-semibold">
                        ⏱️ Pre-Harvest Interval (PHI): {chem.phiDays} days
                      </div>
                      <div className="text-slate-700 font-semibold">
                        🚪 Re-entry Interval (REI): {chem.reiHours} hours
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Safety & PPE Guidance */}
            <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl space-y-2 text-xs text-amber-950">
              <h4 className="font-black flex items-center gap-1.5 text-amber-900">
                <ShieldAlert className="w-4 h-4 text-amber-700" />
                <span>{t.treatment.safetyProtocols}</span>
              </h4>
              <p>
                <b>Required PPE:</b> {selectedDisease.safety.ppeRequired.join(', ')}
              </p>
              <p>
                <b>Bee Protection:</b> {selectedDisease.safety.environmentalPrecautions.beeProtection}
              </p>
              <p>
                <b>Water Protection:</b> {selectedDisease.safety.environmentalPrecautions.waterProtection}
              </p>
              <p className="font-bold text-rose-800">
                📞 Emergency Poison Helpline: {selectedDisease.safety.poisonHelpline}
              </p>
            </div>

            {/* Mandatory Safety Disclaimer */}
            <div className="p-3 bg-slate-100 rounded-xl border text-[11px] text-slate-600 font-medium">
              <b>{t.treatment.disclaimerTitle}:</b> {selectedDisease.disclaimer} {t.treatment.disclaimerText}
            </div>

            {/* Ask AI Follow-Up */}
            <form onSubmit={handleAskFollowUp} className="pt-2 border-t border-slate-200 space-y-2.5">
              <h4 className="text-xs uppercase font-extrabold text-slate-600 tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>Ask Gemini AI Follow-up</span>
              </h4>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={followUpQuestion}
                  onChange={(e) => setFollowUpQuestion(e.target.value)}
                  placeholder={`Ask about ${selectedDisease.crop} ${selectedDisease.diseaseName} dosage, timing, or organic mix...`}
                  className="flex-1 px-3 py-2.5 rounded-xl border border-slate-300 focus:border-agri-600 focus:outline-none text-xs"
                />
                <button
                  type="submit"
                  disabled={isAskingFollowUp || !followUpQuestion.trim()}
                  className="px-4 py-2.5 rounded-xl bg-agri-700 hover:bg-agri-800 text-white text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isAskingFollowUp ? 'Asking...' : 'Ask'}</span>
                </button>
              </div>
              {followUpAnswer && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {followUpAnswer}
                </div>
              )}
            </form>
          </div>
          )}
        </div>
      </div>
    </div>
  );
};
