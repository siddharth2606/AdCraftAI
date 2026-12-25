
import os
import httpx
from dotenv import load_dotenv

load_dotenv()

ACCOUNT_ID = os.getenv("CLOUDFLARE_ACCOUNT_ID")
API_TOKEN = os.getenv("CLOUDFLARE_API_TOKEN")

MODEL = os.getenv(
    "CLOUDFLARE_IMAGE_MODEL",
    "@cf/black-forest-labs/flux-2-klein-4b"
)


async def generate_image(
    prompt: str,
    image_bytes: bytes = None,
    image_content_type: str = "image/jpeg"
):
    if not ACCOUNT_ID or not API_TOKEN:
        raise ValueError("Cloudflare credentials are missing.")

    url = (
        f"https://api.cloudflare.com/client/v4/accounts/"
        f"{ACCOUNT_ID}/ai/run/{MODEL}"
    )

    headers = {
        "Authorization": f"Bearer {API_TOKEN}"
    }

    # Always send multipart form-data
    files = {
        "prompt": (None, prompt),
        "width": (None, "1024"),
        "height": (None, "1024")
    }

    if image_bytes:
        files["input_image_0"] = (
            "reference.jpg",
            image_bytes,
            image_content_type
        )

    async with httpx.AsyncClient(timeout=180.0) as client:
        response = await client.post(
            url,
            headers=headers,
            files=files
        )

        response.raise_for_status()
        result = response.json()

    if not result.get("success"):
        raise RuntimeError("Cloudflare image generation failed.")

    image_data = result["result"].get("image")

    if not image_data:
        raise RuntimeError("No image returned by Cloudflare.")

    return image_data
