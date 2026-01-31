from typing import Optional
from faster_whisper import WhisperModel
from faster_whisper.audio import decode_audio

# Models for different languages (hook for language-specific models)
_models = {
    "en": WhisperModel("base.en", device="cpu", compute_type="int8"),
    "default": WhisperModel("base", device="cpu", compute_type="int8"),
}


def transcribe_audio(audio_path: str, fallback_language: Optional[str] = None) -> tuple[str, str]:
    """
    Run local transcription using faster-whisper with language detection.
    Returns a tuple of (transcribed_text, detected_language).

    Args:
        audio_path: Path to the audio file to transcribe
        fallback_language: Language to use if detection fails (e.g., "en", "de")

    Returns:
        Tuple of (transcribed_text, detected_language)
    """
    # First, detect the language using the multilingual model
    model = WhisperModel("base", device="cpu", compute_type="int8")
    audio = decode_audio(audio_path, sampling_rate=16000, split_stereo=False)
    lang, prob, all_probs = model.detect_language(audio)

    # Check if language detection succeeded (< 80% threshold means detection failed)
    if prob < 0.8:
        lang = "en" if fallback_language is None else fallback_language

    # Use the appropriate model for the detected language
    model = _models.get(lang, _models["default"])

    # Transcribe with the appropriate model
    segments, _ = model.transcribe(audio, lang, beam_size=5)
    text_parts = [seg.text for seg in segments]
    text = " ".join(text_parts).strip()

    return text, lang
