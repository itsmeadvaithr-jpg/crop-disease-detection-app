import React, { useState, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Camera,
  Image,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  Sun,
  Leaf,
  CheckCircle2
} from 'lucide-react';
import { processAndCompressImage, ImageQualityResult } from '../../utils/imageUtils';
import { GeminiService } from '../../services/gemini';
import { ResultCard } from './ResultCard';
import { db } from '../../services/db';
import { GeoService } from '../../services/geo';
import { ScanRecord } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';
import { APP_CONFIG } from '../../config/appConfig';
import { ApiKeyPromptBanner } from '../../components/common/ApiKeyPromptBanner';

interface ScanViewProps {
  onNavigateToTreatment?: (diseaseName: string, cropName?: string) => void;
}

const CROP_OPTIONS = [
  'Auto',
  'Cardamom',
  'Cowpea',
  'Bitter Gourd',
  'Nutmeg',
  'Tomato',
  'Potato',
  'Banana',
  'Chilli'
];

export const ScanView: React.FC<ScanViewProps> = ({ onNavigateToTreatment }) => {
  const { t } = useLanguage();
  const fileInputCameraRef = useRef<HTMLInputElement>(null);
  const fileInputGalleryRef = useRef<HTMLInputElement>(null);

  const [previewBase64, setPreviewBase64] = useState<string | null>(null);
  const [thumbnailBase64, setThumbnailBase64] = useState<string | null>(null);
  const [qualityCheck, setQualityCheck] = useState<ImageQualityResult | null>(null);
  const [selectedCrop, setSelectedCrop] = useState<string>('Auto');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeScan, setActiveScan] = useState<ScanRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const recentScans = useLiveQuery(() => db.scans.orderBy('createdAt').reverse().limit(3).toArray(), []) || [];

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    try {
      const maxDim = settings?.lowDataMode ? 640 : 1024;
      const jpegQuality = settings?.lowDataMode ? 0.65 : 0.8;
      const processed = await processAndCompressImage(file, maxDim, jpegQuality);
      setPreviewBase64(processed.compressedBase64);
      setThumbnailBase64(processed.thumbnailBase64);
      setQualityCheck(processed.qualityCheck);
    } catch (err: any) {
      setErrorMessage(`Failed to process image: ${err.message}`);
    } finally {
      e.target.value = '';
    }
  };

  const handleRunAnalysis = async (overrideApiKey?: string) => {
    if (!previewBase64) return;
    setIsAnalyzing(true);
    setErrorMessage(null);
    setQuotaExceeded(false);

    let location = settings?.farmLocation
      ? {
          latitude: settings.farmLocation.latitude,
          longitude: settings.farmLocation.longitude
        }
      : undefined;

    try {
      const livePos = await GeoService.getCurrentPosition();
      location = {
        latitude: livePos.latitude,
        longitude: livePos.longitude
      };
    } catch {
      // Keep saved farm location fallback
    }

    const apiKey = overrideApiKey || settings?.geminiApiKeyEncrypted || APP_CONFIG.defaultGeminiApiKey;
    const isOnline = navigator.onLine;
    const cropHint = selectedCrop === 'Auto' ? undefined : selectedCrop;

    try {
      const outcome = await GeminiService.analyzeCropImageWithSource(
        apiKey,
        previewBase64,
        settings?.geminiModel || APP_CONFIG.defaultModel,
        cropHint
      );

      const res = outcome.response;
      if (outcome.quotaExceeded) {
        setQuotaExceeded(true);
      }

      if (!res.is_plant) {
        setErrorMessage(
          res.image_quality_issues?.[0]
            ? `${t.scan.notAPlant} (${res.image_quality_issues[0]})`
            : t.scan.notAPlant
        );
        setIsAnalyzing(false);
        return;
      }

      const topPrediction = res.predictions[0] || {
        disease: res.status === 'healthy' ? 'Healthy Plant' : 'Unspecified Symptom',
        scientific_name: res.status === 'healthy' ? 'No pathogen detected' : '',
        confidence: res.status === 'healthy' ? 0.90 : 0.45,
        evidence:
          res.status === 'healthy'
            ? 'Normal healthy green foliar appearance'
            : 'Requires closer inspection'
      };

      const isProvisional = outcome.source === 'on-device-fallback';

      const scanResult: ScanRecord = {
        uuid: `scan_${Date.now()}`,
        createdAt: Date.now(),
        thumbnailBase64: thumbnailBase64 || previewBase64,
        crop: res.crop,
        plantPart: res.plant_part,
        status: res.status,
        primaryDisease: topPrediction.disease,
        scientificName: topPrediction.scientific_name,
        confidence: topPrediction.confidence,
        severity: res.severity,
        candidates: res.predictions,
        evidence: topPrediction.evidence,
        imageQualityIssues: res.image_quality_issues,
        recommendedNextPhoto: res.recommended_next_photo || null,
        location,
        isSynced: !isProvisional,
        isProvisional,
        source: outcome.source
      };

      // If offline and a real cloud key is available (or waiting for sync), enqueue for later sync
      if (isProvisional && (!isOnline || GeminiService.hasUsableCloudKey(apiKey))) {
        await db.syncQueue.put({
          uuid: scanResult.uuid,
          imageDataBase64: previewBase64,
          location,
          timestamp: Date.now(),
          attempts: 0
        });
      }

      await db.scans.put(scanResult);
      setActiveScan(scanResult);
    } catch (err: any) {
      console.error('Diagnosis failed:', err);
      setErrorMessage(err.message || 'Diagnosis failed. Please retake the photo and try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setPreviewBase64(null);
    setThumbnailBase64(null);
    setQualityCheck(null);
    setActiveScan(null);
    setErrorMessage(null);
    setQuotaExceeded(false);
  };

  const loadSampleLeaf = (type: 'diseased' | 'healthy') => {
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 400;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Rich natural green leaf surface
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(0, 0, 400, 400);

      // Subtle leaf venation for realistic edge contrast
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(200, 20);
      ctx.lineTo(200, 380);
      for (let y = 70; y <= 330; y += 65) {
        ctx.moveTo(200, y);
        ctx.lineTo(60, y - 30);
        ctx.moveTo(200, y);
        ctx.lineTo(340, y - 30);
      }
      ctx.stroke();

      if (type === 'diseased') {
        // Early blight necrotic brown lesions + chlorotic yellow halos
        const spots = [
          { x: 155, y: 155, r: 42 },
          { x: 255, y: 225, r: 34 },
          { x: 140, y: 280, r: 24 }
        ];
        spots.forEach((s) => {
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r + 14, 0, 2 * Math.PI);
          ctx.fill();

          ctx.fillStyle = '#78350f';
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, 2 * Math.PI);
          ctx.fill();

          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 0.55, 0, 2 * Math.PI);
          ctx.stroke();
        });
        setSelectedCrop('Tomato');
      } else {
        setSelectedCrop('Tomato');
      }
    }

    const demoData = canvas.toDataURL('image/jpeg', 0.85);
    setPreviewBase64(demoData);
    setThumbnailBase64(demoData);
    setQualityCheck({ isAcceptable: true, isTooDark: false, isBlurry: false, issues: [] });
    setErrorMessage(null);
  };

  if (activeScan) {
    return (
      <div className="p-3 sm:p-6 max-w-3xl mx-auto space-y-4">
        {quotaExceeded && (
          <ApiKeyPromptBanner
            onKeySaved={(newKey) => {
              setQuotaExceeded(false);
              handleRunAnalysis(newKey);
            }}
            onDismiss={() => setQuotaExceeded(false)}
          />
        )}
        <ResultCard
          scan={activeScan}
          confidenceThreshold={settings?.confidenceThreshold ?? 0.60}
          onReset={handleReset}
          onViewTreatment={onNavigateToTreatment}
        />
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-6 max-w-6xl mx-auto">
      {/* Hidden File Inputs */}
      <input
        type="file"
        ref={fileInputCameraRef}
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        type="file"
        ref={fileInputGalleryRef}
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left/Main Scanner Column */}
        <div className="lg:col-span-7 space-y-4">
          {!previewBase64 ? (
            <div className="bg-white p-5 sm:p-7 rounded-3xl shadow-sm border-2 border-agri-200 text-center space-y-5">
              <div className="w-16 h-16 bg-agri-100 rounded-full flex items-center justify-center mx-auto text-agri-700 shadow-inner">
                <Camera className="w-8 h-8" />
              </div>

              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-800">{t.scan.title}</h2>
                <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                  Photograph a single crop leaf showing spots or discoloration in bright daylight for reliable diagnosis.
                </p>
              </div>

              {/* Optional Crop Selection Strip */}
              <div className="text-left space-y-1.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 block">
                  Select Crop (improves accuracy)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {CROP_OPTIONS.map((crop) => (
                    <button
                      key={crop}
                      type="button"
                      onClick={() => setSelectedCrop(crop)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                        selectedCrop === crop
                          ? 'bg-agri-700 text-white shadow-sm'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {crop}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  onClick={() => fileInputCameraRef.current?.click()}
                  className="min-h-[54px] bg-agri-700 hover:bg-agri-800 text-white font-extrabold text-base sm:text-lg rounded-2xl flex items-center justify-center gap-2.5 shadow-md active:scale-95 transition-all"
                >
                  <Camera className="w-6 h-6 shrink-0" />
                  <span>{t.scan.takePhoto}</span>
                </button>

                <button
                  onClick={() => fileInputGalleryRef.current?.click()}
                  className="min-h-[54px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-base rounded-2xl flex items-center justify-center gap-2.5 border-2 border-slate-300 active:scale-95 transition-all"
                >
                  <Image className="w-6 h-6 text-slate-600 shrink-0" />
                  <span>{t.scan.chooseGallery}</span>
                </button>
              </div>

              {/* Sample quick-test images */}
              <div className="pt-3 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-400 block mb-2">
                  Quick test samples:
                </span>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    onClick={() => loadSampleLeaf('diseased')}
                    className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-xs font-bold text-amber-900 hover:bg-amber-100"
                  >
                    🍂 Diseased Tomato Leaf
                  </button>
                  <button
                    onClick={() => loadSampleLeaf('healthy')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-300 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
                  >
                    🌱 Healthy Leaf
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Image Preview & Quality Validation */
            <div className="bg-white p-4 sm:p-6 rounded-3xl shadow-md border-2 border-slate-200 space-y-4">
              <div className="relative rounded-2xl overflow-hidden border-2 border-slate-300 bg-slate-900 aspect-video sm:aspect-square max-h-[380px] mx-auto">
                <img
                  src={previewBase64}
                  alt="Crop Leaf Preview"
                  className="w-full h-full object-contain"
                />
              </div>

              {/* Crop Selector before running analysis */}
              <div className="space-y-1.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 block">
                  Crop Type
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {CROP_OPTIONS.map((crop) => (
                    <button
                      key={crop}
                      type="button"
                      onClick={() => setSelectedCrop(crop)}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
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

              {/* Image Quality Warning (Blur / Darkness) */}
              {qualityCheck && !qualityCheck.isAcceptable && (
                <div className="p-4 bg-amber-50 border-2 border-amber-300 rounded-2xl space-y-1.5">
                  <div className="flex items-center gap-2 text-amber-900 font-extrabold text-sm">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                    <span>{t.scan.qualityIssueTitle}</span>
                  </div>
                  <p className="text-xs text-amber-800">{t.scan.lowLightWarning}</p>
                  <ul className="list-disc ml-4 space-y-0.5 text-xs text-amber-950">
                    {qualityCheck.issues.map((issue, idx) => (
                      <li key={idx}>{issue}</li>
                    ))}
                  </ul>
                </div>
              )}

              {errorMessage && (
                <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl text-xs font-bold text-rose-800">
                  {errorMessage}
                </div>
              )}

              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  onClick={() => handleRunAnalysis()}
                  disabled={isAnalyzing}
                  className="min-h-[52px] bg-agri-700 hover:bg-agri-800 text-white font-black text-base rounded-2xl flex items-center justify-center gap-2.5 shadow-md active:scale-95 transition-all disabled:opacity-50"
                >
                  <Sparkles className={`w-5 h-5 ${isAnalyzing ? 'animate-spin' : ''}`} />
                  <span>{isAnalyzing ? t.scan.scanning : t.scan.confirmScan}</span>
                </button>

                <button
                  onClick={handleReset}
                  disabled={isAnalyzing}
                  className="min-h-[52px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm rounded-2xl flex items-center justify-center gap-2 border border-slate-300 active:scale-95 transition-all"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>{t.scan.retake}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Side Column: Best-Practice Tips & Recent Scans */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
              <Sun className="w-5 h-5 text-amber-500" />
              <span>How to Get Accurate Scans</span>
            </h3>
            <ul className="space-y-2 text-xs text-slate-600">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-agri-600 shrink-0 mt-0.5" />
                <span>Hold your phone <b>15-25 cm</b> from a single leaf in clear natural daylight.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-agri-600 shrink-0 mt-0.5" />
                <span>Avoid harsh shadows, wet glare, or blurry hand motion.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-agri-600 shrink-0 mt-0.5" />
                <span>Select the crop name above if known — this prevents cross-crop misidentification.</span>
              </li>
            </ul>
          </div>

          {recentScans.length > 0 && (
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
              <h3 className="text-sm font-black text-slate-800">Latest Scans</h3>
              <div className="space-y-2">
                {recentScans.map((scan) => (
                  <button
                    key={scan.uuid}
                    onClick={() => setActiveScan(scan)}
                    className="w-full text-left p-2.5 rounded-xl border border-slate-200 hover:border-agri-400 bg-slate-50 flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {scan.thumbnailBase64 ? (
                        <img
                          src={scan.thumbnailBase64}
                          alt={scan.crop}
                          className="w-10 h-10 rounded-lg object-cover border shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-agri-100 flex items-center justify-center text-agri-700 shrink-0">
                          <Leaf className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <span className="text-xs font-extrabold text-slate-800 block truncate">
                          {scan.primaryDisease}
                        </span>
                        <span className="text-[11px] text-slate-500 block">
                          {scan.crop} • {Math.round(scan.confidence * 100)}%
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 shrink-0">
                      {scan.status === 'healthy' ? 'Healthy' : scan.severity}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
