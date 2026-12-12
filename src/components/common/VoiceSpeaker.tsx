import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { SpeechService } from '../../services/tts';
import { useLanguage } from '../../i18n/LanguageContext';

interface VoiceSpeakerProps {
  textToSpeak: string;
  label?: string;
  className?: string;
}

export const VoiceSpeaker: React.FC<VoiceSpeakerProps> = ({ textToSpeak, label, className = '' }) => {
  const { language, t } = useLanguage();
  const [isSpeaking, setIsSpeaking] = React.useState(false);

  const handleSpeak = () => {
    if (isSpeaking) {
      SpeechService.stop();
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      SpeechService.speak(textToSpeak, language);
      
      // Auto reset state after speaking approximation
      const estimatedTime = (textToSpeak.length / 10) * 1000;
      setTimeout(() => {
        setIsSpeaking(false);
      }, Math.max(2500, Math.min(estimatedTime, 20000)));
    }
  };

  if (!SpeechService.isSupported()) {
    return null;
  }

  return (
    <button
      onClick={handleSpeak}
      className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl font-bold text-sm bg-agri-100 hover:bg-agri-200 text-agri-800 border-2 border-agri-400 active:scale-95 transition-all shadow-sm ${className}`}
      aria-label="Speak text aloud for farmer audio assistance"
    >
      {isSpeaking ? (
        <>
          <VolumeX className="w-5 h-5 text-rose-700 animate-pulse" />
          <span>Stop Audio</span>
        </>
      ) : (
        <>
          <Volume2 className="w-5 h-5 text-agri-700" />
          <span>{label || t.scan.speechPrompt}</span>
        </>
      )}
    </button>
  );
};
