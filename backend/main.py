
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from fastapi import UploadFile, File, Form
from fastapi.responses import FileResponse
from starlette.background import BackgroundTask
from pathlib import Path
from PIL import Image
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv
from pwdlib import PasswordHash
from uuid import uuid4

from database import engine, Base, SessionLocal
from email_service import send_confirmation_email
from cloudflare_service import generate_image
from voice_service import generate_voice
from video_service import create_video

import io
import models
import subprocess
import os
import jwt
import secrets


# Environment Variables
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

ADMIN_EMAIL = os.getenv("ADMIN_EMAIL")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD")
SECRET_KEY = os.getenv("SECRET_KEY")

password_hasher = PasswordHash.recommended()
security = HTTPBearer(auto_error=False)


app = FastAPI(
    title="AI Advertising Platform API",
    description="Backend API for our AI Advertising Platform",
    version="1.0.0"
)

Base.metadata.create_all(bind=engine)


# Frontend Connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://ad-craft-ai-self.vercel.app",
        "https://ad-craft-ai-git-main-siddharth2606.vercel.app",
    ],
    # Allow Vercel preview deployments as well as the production domain.
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Admin Authentication
def create_access_token(email: str):
    expire = datetime.now(timezone.utc) + timedelta(hours=8)

    payload = {
        "sub": email,
        "exp": expire
    }

    return jwt.encode(payload, SECRET_KEY, algorithm="HS256")


def get_current_admin(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Admin login required"
        )

    try:
        payload = jwt.decode(
            credentials.credentials,
            SECRET_KEY,
            algorithms=["HS256"]
        )

        email = payload.get("sub")

        if email != ADMIN_EMAIL:
            raise HTTPException(
                status_code=401,
                detail="Invalid admin token"
            )

        return email

    except jwt.PyJWTError:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )


# Request Models
class AdRequest(BaseModel):
    title: str = Field(min_length=1)
    brand: str = Field(min_length=1)
    adType: str
    platform: str
    description: str = Field(min_length=1)


class ContactRequest(BaseModel):
    name: str = Field(min_length=1)
    email: str = Field(min_length=1)
    phone: str = Field(min_length=1)
    business_name: str = ""
    requirements: str = Field(min_length=1)


class VoiceRequest(BaseModel):
    text: str = Field(min_length=2, max_length=5000)
    voice_gender: str = "auto"
    language: str = "auto"


class AdminLoginRequest(BaseModel):
    email: str
    password: str


# Database Session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Video Advertisement API (Protected)
@app.post("/api/generate-video")
async def generate_video_ad(
    prompt: str = Form(..., min_length=5, max_length=10000),
    image: UploadFile | None = File(None),
    video: UploadFile | None = File(None),
    narration: str = Form(""),
    voice_gender: str = Form("male"),
    language: str = Form("auto"),
    admin_email: str = Depends(get_current_admin)
):
    import tempfile

    temp_files = []
    video_path = None
    audio_path = None

    try:
        if image and video:
            raise HTTPException(
                status_code=400,
                detail="Please upload either an image or a video."
            )

        image_path = None
        reference_video_path = None

        async def save_upload(upload, allowed_types, suffix):
            if upload.content_type not in allowed_types:
                raise HTTPException(
                    status_code=400,
                    detail="Unsupported uploaded file format."
                )

            content = await upload.read()

            if not content or len(content) > 50 * 1024 * 1024:
                raise HTTPException(
                    status_code=400,
                    detail="File is empty or larger than 50 MB."
                )

            temp = tempfile.NamedTemporaryFile(
                delete=False,
                suffix=suffix
            )
            temp.write(content)
            temp.close()

            temp_files.append(Path(temp.name))
            return temp.name

        if image:
            image_path = await save_upload(
                image,
                ["image/jpeg", "image/png", "image/webp"],
                Path(image.filename or "image.jpg").suffix or ".jpg"
            )

        if video:
            reference_video_path = await save_upload(
                video,
                ["video/mp4", "video/quicktime", "video/webm"],
                Path(video.filename or "video.mp4").suffix or ".mp4"
            )

        video_path = create_video(
            prompt=prompt,
            image_path=image_path,
            video_path=reference_video_path
        )

        if narration.strip():
            voice_result = generate_voice(
                text=narration.strip(),
                output_filename=f"video_voice_{uuid4().hex}.wav",
                voice_gender=voice_gender,
                language=language
            )
            audio_path = voice_result["audio_file"]

        if audio_path:
            original_video = Path(video_path)
            final_video = original_video.with_name(
                original_video.stem + "_with_voice.mp4"
            )

            subprocess.run(
                [
                    "ffmpeg", "-y",
                    "-i", str(original_video),
                    "-i", audio_path,
                    "-map", "0:v:0",
                    "-map", "1:a:0",
                    "-c:v", "copy",
                    "-c:a", "aac",
                    "-af", "apad",
                    "-shortest",
                    str(final_video)
                ],
                check=True
            )

            original_video.unlink()
            video_path = str(final_video)

        video_file = Path(video_path)

        return FileResponse(
            path=video_file,
            media_type="video/mp4",
            filename="AdCraftAI-Advertisement.mp4",
            background=BackgroundTask(
                lambda: video_file.unlink(missing_ok=True)
            )
        )

    except HTTPException:
        raise

    except Exception:
        import traceback
        print("\n========== VIDEO GENERATION ERROR ==========")
        traceback.print_exc()
        print("============================================")

        if video_path:
            Path(video_path).unlink(missing_ok=True)

        raise HTTPException(
            status_code=500,
            detail="Video generation failed. Please check backend terminal."
        )

    finally:
        if audio_path:
            Path(audio_path).unlink(missing_ok=True)

        for temp_file in temp_files:
            temp_file.unlink(missing_ok=True)


# Image Advertisement API (Protected)
@app.post("/api/generate-image")
async def generate_image_ad(
    prompt: str = Form(..., min_length=5, max_length=2000),
    image: UploadFile | None = File(None),
    admin_email: str = Depends(get_current_admin)
):
    try:
        image_bytes = None

        if image:
            if image.content_type not in [
                "image/jpeg",
                "image/png",
                "image/webp"
            ]:
                raise HTTPException(
                    status_code=400,
                    detail="Only JPG, PNG and WEBP images are supported."
                )

            original_bytes = await image.read()

            if len(original_bytes) > 10 * 1024 * 1024:
                raise HTTPException(
                    status_code=400,
                    detail="Image size must be under 10 MB."
                )

            try:
                with Image.open(io.BytesIO(original_bytes)) as img:
                    img = img.convert("RGB")
                    img.thumbnail((511, 511))

                    output = io.BytesIO()
                    img.save(output, format="JPEG")
                    image_bytes = output.getvalue()

            except Exception:
                raise HTTPException(
                    status_code=400,
                    detail="Invalid image file."
                )

        image_data = await generate_image(
            prompt,
            image_bytes=image_bytes,
            image_content_type="image/jpeg"
        )

        return {
            "status": "success",
            "image": f"data:image/jpeg;base64,{image_data}"
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Image Generation Error:", error)

        raise HTTPException(
            status_code=500,
            detail="Image generation failed. Please try again."
        )


# Voice Generation API (Protected)
@app.post("/api/generate-voice")
def generate_voice_api(
    request: VoiceRequest,
    admin_email: str = Depends(get_current_admin)
):
    try:
        filename = f"voice_{uuid4().hex}.wav"

        result = generate_voice(
            request.text,
            filename,
            request.voice_gender,
            request.language
        )

        audio_path = Path(result["audio_file"])

        return FileResponse(
            path=audio_path,
            media_type="audio/wav",
            filename="AdCraftAI-Voice.wav",
            background=BackgroundTask(
                lambda: audio_path.unlink(missing_ok=True)
            ),
            headers={
                "X-Voice-Language": result["language"],
                "X-Voice-Gender": result["gender"],
                "X-Voice-Model": result["voice"]
            }
        )

    except Exception as error:
        print("Voice Generation Error:", error)
        raise HTTPException(
            status_code=500,
            detail="Voice generation failed. Please try again."
        )


# Home API (Public)
@app.get("/")
def home():
    return {
        "message": "Welcome to AI Advertising Platform Backend",
        "status": "Running"
    }


# Health Check API (Public)
@app.get("/api/health")
def health_check():
    return {
        "status": "Healthy",
        "project": "AI Advertising Platform"
    }


# Text Advertisement API (Protected)
@app.post("/api/generate-ad")
def generate_ad(
    request: AdRequest,
    admin_email: str = Depends(get_current_admin)
):
    generated_ad = {
        "headline": f"Discover {request.brand} Today!",
        "body": (
            f"{request.description} "
            f"Choose {request.brand} and experience the difference."
        ),
        "call_to_action": "Shop Now"
    }

    return {
        "status": "success",
        "message": "Advertisement draft created successfully",
        "ad_details": {
            "title": request.title,
            "brand": request.brand,
            "ad_type": request.adType,
            "platform": request.platform
        },
        "generated_ad": generated_ad
    }


# Admin Login API (Public)
@app.post("/api/admin/login")
def admin_login(data: AdminLoginRequest):

    if not ADMIN_EMAIL or not ADMIN_PASSWORD or not SECRET_KEY:
        raise HTTPException(
            status_code=500,
            detail="Admin authentication is not configured"
        )

    if data.email != ADMIN_EMAIL or data.password != ADMIN_PASSWORD:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    token = create_access_token(data.email)

    return {
        "access_token": token,
        "token_type": "bearer"
    }


# Contact Form API (Public)
@app.post("/api/contact")
def submit_contact(
    request: ContactRequest,
    db: Session = Depends(get_db)
):
    new_enquiry = models.ContactEnquiry(
        name=request.name,
        email=request.email,
        phone=request.phone,
        business_name=request.business_name,
        requirements=request.requirements
    )

    db.add(new_enquiry)
    db.commit()
    db.refresh(new_enquiry)

    return {
        "status": "success",
        "message": "Contact enquiry submitted successfully",
        "enquiry_id": new_enquiry.id
    }


# Get All Contact Enquiries (Protected)
@app.get("/api/contacts")
def get_contacts(
    db: Session = Depends(get_db),
    admin_email: str = Depends(get_current_admin)
):
    enquiries = (
        db.query(models.ContactEnquiry)
        .order_by(models.ContactEnquiry.id.desc())
        .all()
    )

    return enquiries


# Delete Contact Enquiry (Protected)
@app.delete("/api/contacts/{contact_id}")
def delete_contact(
    contact_id: int,
    db: Session = Depends(get_db),
    admin_email: str = Depends(get_current_admin)
):
    contact = db.query(models.ContactEnquiry).filter(
        models.ContactEnquiry.id == contact_id
    ).first()

    if not contact:
        raise HTTPException(
            status_code=404,
            detail="Contact enquiry not found"
        )

    db.delete(contact)
    db.commit()

    return {
        "message": "Contact enquiry deleted successfully"
    }


# Confirm Contact Enquiry (Protected)
@app.post("/api/contacts/{contact_id}/confirm")
def confirm_contact(
    contact_id: int,
    db: Session = Depends(get_db),
    admin_email: str = Depends(get_current_admin)
):
    contact = (
        db.query(models.ContactEnquiry)
        .filter(models.ContactEnquiry.id == contact_id)
        .first()
    )

    if not contact:
        raise HTTPException(
            status_code=404,
            detail="Contact enquiry not found"
        )

    if contact.status == "Confirmed":
        raise HTTPException(
            status_code=400,
            detail="This enquiry is already confirmed"
        )

    try:
        send_confirmation_email(
            client_email=contact.email,
            client_name=contact.name
        )

        contact.status = "Confirmed"
        db.commit()
        db.refresh(contact)

        return {
            "status": "success",
            "message": "Confirmation email sent successfully",
            "contact_id": contact.id
        }

    except Exception as error:
        db.rollback()
        print("Confirmation error:", error)

        raise HTTPException(
            status_code=500,
            detail="Email could not be sent. Contact status was not changed."
        )
