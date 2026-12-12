/**
 * Web Speech API text-to-speech helper designed for farmers with low literacy.
 * Supports speaking disease diagnosis and emergency advice clearly in English or Hindi.
 */
export class SpeechService {
  private static synth = typeof window !== 'undefined' ? window.speechSynthesis : null;

  public static isSupported(): boolean {
    return !!this.synth;
  }

  public static speak(text: string, lang: 'en' | 'hi' = 'en'): void {
    if (!this.synth) return;

    // Cancel any ongoing speech
    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.9; // Slightly slower, clearer speech for comprehension
    utterance.pitch = 1.0;

    // Pick appropriate localized voice if available
    const voices = this.synth.getVoices();
    const voice = voices.find(v => v.lang.startsWith(lang));
    if (voice) {
      utterance.voice = voice;
    }

    this.synth.speak(utterance);
  }

  public static stop(): void {
    if (this.synth) {
      this.synth.cancel();
    }
  }
}
