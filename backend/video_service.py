
import os
import shutil
from pathlib import Path
from uuid import uuid4

from dotenv import load_dotenv
from magic_hour import Client

BASE_DIR = Path(__file__).resolve().parent
VIDEO_DIR = BASE_DIR / "generated_videos"

load_dotenv(BASE_DIR / ".env")


def create_video(
    prompt,
    image_path=None,
    video_path=None
):
    api_key = os.getenv("MAGIC_HOUR_API_KEY")

    if not api_key:
        raise RuntimeError(
            "MAGIC_HOUR_API_KEY is missing in backend/.env"
        )

    prompt = (prompt or "").strip()

    if len(prompt) < 5:
        raise ValueError("Please enter a detailed video prompt.")

    if image_path and video_path:
        raise ValueError(
            "Please upload either an image or a video, not both."
        )

    VIDEO_DIR.mkdir(parents=True, exist_ok=True)

    video_id = uuid4().hex
    client = Client(token=api_key)

    ad_prompt = (
        prompt
        + ". Create a professional advertisement. "
        "Follow the user's advertising instructions carefully. "
        "Use the uploaded product or location as the main subject. "
        "Show realistic movement, cinematic camera angles, "
        "premium lighting and smooth transitions. "
        "Make the result look like a polished commercial."
    )

    common_options = {
        "end_seconds": 10.0,
        "model": "ltx-2.5",
        "name": f"AdCraftAI-{video_id}",
        "resolution": "480p",
        "wait_for_completion": True,
        "download_outputs": True,
        "download_directory": str(VIDEO_DIR),
    }

    # CASE 1: Uploaded image + prompt
    if image_path:
        result = client.v1.image_to_video.generate(
            assets={
                "image_file_path": str(image_path)
            },
            style={
                "prompt": ad_prompt
            },
            aspect_ratio="9:16",
            audio=True,
            **common_options
        )

    # CASE 2: Uploaded video + prompt
    elif video_path:
        result = client.v1.video_to_video.generate(
            assets={
                "video_file_path": str(video_path),
                "video_source": "file",
            },
            start_seconds=0.0,
            style={
                "model": "default",
                "prompt": ad_prompt,
                "prompt_type": "default",
                "version": "default",
            },
            **common_options
        )

    # CASE 3: Only prompt
    else:
        result = client.v1.text_to_video.generate(
            style={
                "prompt": ad_prompt
            },
            aspect_ratio="9:16",
            audio=True,
            **common_options
        )

    downloaded = getattr(result, "downloaded_paths", None)

    if not downloaded:
        raise RuntimeError(
            "Video generation did not return a downloaded file. "
            f"Status: {getattr(result, 'status', 'unknown')}"
        )

    source_path = Path(downloaded[0])

    if not source_path.exists():
        raise RuntimeError("Generated video file was not found.")

    final_path = VIDEO_DIR / f"{video_id}.mp4"

    if source_path.resolve() != final_path.resolve():
        shutil.move(str(source_path), str(final_path))

    return str(final_path)
