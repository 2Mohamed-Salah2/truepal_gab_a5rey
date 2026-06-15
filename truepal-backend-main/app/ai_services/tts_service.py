import os
from typing import Iterator
from elevenlabs.client import ElevenLabs

# بيجيب المفتاح من ملف .env
api_key = os.getenv("ELEVENLABS_API_KEY")
client = ElevenLabs(api_key=api_key)

def stream_elevenlabs_audio(text: str, gender: str = None) -> Iterator[bytes]:
    """
    بيولد الصوت كـ Stream باستخدام ElevenLabs للسرعة (بدون الحفظ على القرص).
    """
    # 1. Clean the gender input safely
    if gender is None:
        cleaned_gender = ""
    else:
        cleaned_gender = str(gender).strip().lower()
    
    print(f"[TTS Debug] Original gender input: '{gender}', Cleaned gender: '{cleaned_gender}'")

    # 2. Assign Voice ID based strictly on 'male' or 'female'
    if cleaned_gender == 'female':
        voice_id = "cgSgspJ2msm6clMCkdW9"
    elif cleaned_gender == 'male':
        voice_id = "Yn3HUfwQrVReh5DYjy4T"
    else:
        print(f"[TTS Error] Invalid or unrecognized gender: '{cleaned_gender}'. Aborting TTS generation.")
        raise ValueError(f"Invalid or unrecognized gender: '{cleaned_gender}'")

    print(f"[TTS Debug] Selected Voice ID: {voice_id}")

    def _generate() -> Iterator[bytes]:
        try:
            print("[TTS Debug] Sending request to ElevenLabs API for streaming...")
            audio_stream = client.text_to_speech.convert(
                text=text,
                voice_id=voice_id,
                model_id="eleven_multilingual_v2",
                optimize_streaming_latency=3
            )
            
            for chunk in audio_stream:
                if chunk:
                    yield chunk
            
            print("[TTS Debug] Successfully finished streaming audio.")

        except Exception as e:
            print(f"❌ ElevenLabs TTS Stream Error: {e}")

    return _generate()