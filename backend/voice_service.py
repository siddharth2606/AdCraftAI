
import os
import subprocess
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent
VOICE_DIR = BASE_DIR / "voices"

VOICE_MODELS = {
    "hindi_male": "hi_IN-pratham-medium.onnx",
    "hindi_female": "hi_IN-priyamvada-medium.onnx",
    "english_male": "en_US-lessac-medium.onnx",
    "english_female": "en_US-kristin-medium.onnx",
}


def detect_language(text: str) -> str:
    # Devanagari characters indicate Hindi or Hinglish.
    if any("\u0900" <= char <= "\u097F" for char in text):
        return "hindi"

    return "english"


def detect_gender(text: str) -> str:
    prompt = text.lower()

    female_words = [
        "female voice", "woman voice", "girl voice",
        "ladki ki voice", "mahila voice", "female narration",
        "female"
    ]

    male_words = [
        "male voice", "man voice", "boy voice",
        "ladke ki voice", "purush voice", "male narration",
        "male"
    ]

    if any(word in prompt for word in female_words):
        return "female"

    if any(word in prompt for word in male_words):
        return "male"

    # Default voice when gender is not specified.
    return "male"


def generate_voice(text: str, output_filename: str = "advertisement.wav",voice_gender: str = "auto",language: str = "auto"):
    
    if language == "auto":
        language = detect_language(text)

    if voice_gender in ["male", "female"]:
        gender = voice_gender
    else:
        gender = detect_gender(text)

    voice_key = f"{language}_{gender}"
    model_name = VOICE_MODELS[voice_key]
    model_path = VOICE_DIR / model_name

    if not model_path.exists():
        raise FileNotFoundError(f"Voice model not found: {model_path}")

    output_path = BASE_DIR / output_filename

    env = os.environ.copy()
    env["PYTHONIOENCODING"] = "utf-8"

    subprocess.run(
        [
            str(BASE_DIR / "venv" / "Scripts" / "python.exe"),
            "-m",
            "piper",
            "-m",
            str(model_path),
            "-f",
            str(output_path)
        ],
        input=text,
        text=True,
        encoding="utf-8",
        env=env,
        check=True
    )

    return {
        "language": language,
        "gender": gender,
        "voice": voice_key,
        "audio_file": str(output_path)
    }


