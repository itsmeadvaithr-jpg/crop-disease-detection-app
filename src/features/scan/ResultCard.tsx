import React from 'react';
import {
  ShieldAlert,
  CheckCircle,
  Leaf,
  BookOpen,
  RefreshCw,
  Clock,
  Sparkles,
  Cpu,
  Camera
} from 'lucide-react';
import { ScanRecord, DiseaseKnowledge } from '../../types';
import { VoiceSpeaker } from '../../components/common/VoiceSpeaker';
import { useLanguage } from '../../i18n/LanguageContext';
import curatedDiseasesData from '../../data/curatedDiseases.json';

interface ResultCardProps {
  scan: ScanRecord;
  confidenceThreshold?: number;
  onReset: () => void;
  onViewTreatment?: (diseaseName: string, cropName?: string) => void;
}

export const ResultCard: React.FC<ResultCardProps> = ({
  scan,
  confidenceThreshold = 0.60,
  onReset,
  onViewTreatment
}) => {
  const { t } = useLanguage();

  const diseases = curatedDiseasesData as unknown as DiseaseKnowledge[];
  const normDisease = (scan.primaryDisease || '').toLowerCase();
  const normCrop = (scan.crop || '').toLowerCase();
  const matchedGuide =
    scan.status !== 'healthy'
      ? diseases.find(
          (d) =>
            (d.diseaseName.toLowerCase().includes(normDisease) ||
              normDisease.includes(d.diseaseName.toLowerCase())) &&
            d.crop.toLowerCase() === normCrop
        ) ||
        diseases.find(
          (d) =>
            d.diseaseName.toLowerCase().includes(normDisease) ||
            normDisease.includes(d.diseaseName.toLowerCase())
        )
      : undefined;

  const confidencePct = Math.round(scan.confidence * 100);
  const isLowConfidence = scan.confidence < confidenceThreshold;

  // Confidence color & label
  let gaugeColor = 'bg-rose-500 text-rose-950 border-rose-300';
  let gaugeBg = 'bg-rose-50 border-rose-200';
  let confidenceLabel = t.scan.uncertain;

  if (scan.confidence >= 0.8) {
    gaugeColor = 'bg-emerald-600 text-white border-emerald-400';
    gaugeBg = 'bg-emerald-50 border-emerald-200';
    confidenceLabel = t.scan.veryLikely;
  } else if (!isLowConfidence) {
    gaugeColor = 'bg-amber-500 text-amber-950 border-amber-300';
    gaugeBg = 'bg-amber-50 border-amber-200';
    confidenceLabel = t.scan.possible;
  }

  // Prepare text for voice narration
  const speechNarration =
    scan.status === 'healthy'
      ? `The scanned ${scan.crop} appears healthy with no visible diseases. Confidence is ${confidencePct} percent.`
      : `Diagnosis for ${scan.crop}: ${scan.primaryDisease}. Confidence is ${confidencePct} percent, which is ${confidenceLabel}. Severity is ${scan.severity}. ${scan.evidence}`;

  return (
    <div className="bg-white rounded-3xl p-4 sm:p-6 shadow-lg border-2 border-slate-200 space-y-5">
      {/* Source & Provisional Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {scan.source === 'gemini' ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-900 border border-emerald-300">
            <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
            <span>Verified by Gemini Vision AI</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
            <Cpu className="w-3.5 h-3.5 text-amber-700" />
            <span>On-Device Pixel Analysis (Provisional)</span>
          </span>
        )}

        <span className="text-[11px] font-semibold text-slate-500">
          {new Date(scan.createdAt).toLocaleString()}
        </span>
      </div>

      {scan.isProvisional && (
        <div className="p-3 bg-amber-50 border border-amber-300 rounded-2xl flex items-center gap-2 text-xs text-amber-950 font-semibold">
          <Clock className="w-4 h-4 text-amber-700 shrink-0" />
          <span>{t.scan.provisionalNotice}</span>
        </div>
      )}

      {/* Primary Diagnosis Header */}
      <div className="flex flex-col sm:flex-row items-start gap-4">
        {scan.thumbnailBase64 ? (
          <img
            src={scan.thumbnailBase64}
            alt="Leaf Thumbnail"
            className="w-24 h-24 rounded-2xl object-cover border-2 border-slate-200 shrink-0 shadow-sm"
          />
        ) : (
          <div className="w-24 h-24 rounded-2xl bg-agri-100 flex items-center justify-center text-agri-700 shrink-0">
            <Leaf className="w-10 h-10" />
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase bg-agri-100 text-agri-800 tracking-wider">
              {scan.crop}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-700 border border-slate-200">
              {scan.plantPart}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                scan.status === 'healthy'
                  ? 'bg-emerald-100 text-emerald-800'
                  : scan.severity === 'high'
                  ? 'bg-rose-100 text-rose-800'
                  : scan.severity === 'moderate'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {scan.status === 'healthy' ? 'Healthy' : `${scan.severity} Severity`}
            </span>
            {scan.status === 'pest_damage' && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-purple-100 text-purple-800 border border-purple-200">
                Pest Damage
              </span>
            )}
            {scan.status === 'diseased' && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-50 text-rose-800 border border-rose-200">
                Disease
              </span>
            )}
            {scan.status === 'nutrient_deficiency' && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-50 text-amber-800 border border-amber-200">
                Nutrient Deficiency
              </span>
            )}
          </div>

          <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-1.5 break-words">
            {scan.status === 'healthy' ? 'Healthy Plant' : scan.primaryDisease}
          </h3>
          {scan.scientificName && (
            <p className="text-xs italic text-slate-500 font-serif">{scan.scientificName}</p>
          )}
        </div>
      </div>

      {/* Confidence Gauge */}
      <div className={`p-4 rounded-2xl border-2 ${gaugeBg} space-y-2.5`}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-slate-700">
          <span>{t.scan.confidenceGauge}</span>
          <span className="text-sm font-black text-slate-900">
            {confidencePct}% ({confidenceLabel})
          </span>
        </div>

        {/* Visual Progress Bar */}
        <div className="w-full bg-slate-200 h-3.5 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-700 ${gaugeColor}`}
            style={{ width: `${Math.max(10, confidencePct)}%` }}
          />
        </div>

        {/* Uncalibrated confidence disclaimer */}
        <p className="text-[11px] text-slate-600">
          Note: Model confidence is an indicative estimate, not a laboratory confirmation.
        </p>

        {/* Low Confidence Warning */}
        {isLowConfidence && (
          <div className="mt-1 p-3 bg-rose-100 border border-rose-300 rounded-xl flex items-start gap-2 text-xs text-rose-900 font-semibold">
            <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
            <span>{t.scan.lowConfidenceWarning}</span>
          </div>
        )}

        <p className="text-xs text-slate-700 font-medium pt-1">
          <b>Visual Evidence:</b>{' '}
          {scan.evidence || 'Visual symptoms analyzed across the captured leaf area.'}
        </p>

        {scan.recommendedNextPhoto && (
          <div className="p-2.5 bg-white/80 rounded-xl border border-slate-200 flex items-start gap-2 text-xs text-slate-700">
            <Camera className="w-4 h-4 text-agri-700 shrink-0 mt-0.5" />
            <span>
              <b>Photo Tip:</b> {scan.recommendedNextPhoto}
            </span>
          </div>
        )}
      </div>

      {/* Healthy Verification Card */}
      {scan.status === 'healthy' && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl flex items-start gap-3 text-xs text-emerald-950">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <b className="block text-sm font-black">No Disease Symptoms Detected</b>
            <p className="mt-0.5">
              Continue preventive scouting every 4-5 days, water at root level rather than over leaves,
              and maintain balanced organic nutrition.
            </p>
          </div>
        </div>
      )}

      {/* Top 3 Candidate Diseases */}
      {scan.candidates && scan.candidates.length > 0 && scan.status !== 'healthy' && (
        <div className="space-y-2">
          <h4 className="text-xs uppercase font-extrabold text-slate-500 tracking-wider">
            {t.scan.candidatesTitle}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {scan.candidates.slice(0, 3).map((candidate, idx) => (
              <div
                key={idx}
                className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex sm:flex-col items-center sm:items-start justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-bold text-slate-800 block truncate">{candidate.disease}</span>
                  <span className="text-[10px] italic text-slate-500 truncate block">
                    {candidate.scientific_name}
                  </span>
                </div>
                <span className="font-mono font-black text-agri-800 bg-agri-100 px-2 py-0.5 rounded-md shrink-0">
                  {Math.round(candidate.confidence * 100)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Inline Control Measures Summary */}
      {matchedGuide && scan.status !== 'healthy' && (
        <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2.5 text-xs">
          <h4 className="text-xs uppercase font-extrabold text-emerald-900 tracking-wider">
            Recommended Control Measures
          </h4>
          {matchedGuide.controls.organicCultural.length > 0 && (
            <div>
              <span className="font-bold text-emerald-800 block mb-1">Organic &amp; Cultural:</span>
              <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                {matchedGuide.controls.organicCultural.slice(0, 3).map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}
          {matchedGuide.controls.chemicalOptions.length > 0 && (
            <div>
              <span className="font-bold text-amber-900 block mb-1">Targeted Chemical Option:</span>
              <p className="text-slate-700">
                <b>{matchedGuide.controls.chemicalOptions[0].activeIngredient}</b> —{' '}
                {matchedGuide.controls.chemicalOptions[0].dosage} ({matchedGuide.controls.chemicalOptions[0].sprayTiming})
              </p>
            </div>
          )}
        </div>
      )}

      {/* Voice Readout and Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
        <VoiceSpeaker
          textToSpeak={speechNarration}
          className="w-full justify-center min-h-[48px]"
        />

        {scan.status !== 'healthy' && (
          <button
            onClick={() => onViewTreatment && onViewTreatment(scan.primaryDisease, scan.crop)}
            className="w-full min-h-[48px] bg-agri-700 hover:bg-agri-800 text-white font-extrabold text-sm rounded-xl flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all"
          >
            <BookOpen className="w-5 h-5" />
            <span>{t.scan.viewTreatment}</span>
          </button>
        )}

        <button
          onClick={onReset}
          className={`${
            scan.status === 'healthy' ? '' : 'sm:col-span-2'
          } w-full min-h-[48px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm rounded-xl flex items-center justify-center gap-2 border border-slate-300 active:scale-95 transition-all`}
        >
          <RefreshCw className="w-4 h-4" />
          <span>{t.scan.retake}</span>
        </button>
      </div>
    </div>
  );
};
