from fastapi import FastAPI, HTTPException, Depends, status, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field, EmailStr
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timedelta, timezone
from typing import Optional, List
import os
import jwt
import bcrypt
from bson import ObjectId
import base64
import asyncio

app = FastAPI(title="VoxStage AI Karaoke API")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB connection
MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
# DB_NAME must be set by environment (Kubernetes secret in production)
# Fallback only for local development
DB_NAME = os.getenv("DB_NAME") or "test_database"

# Configure MongoDB client with Atlas-compatible settings
client = AsyncIOMotorClient(
    MONGO_URL,
    serverSelectionTimeoutMS=5000,
    connectTimeoutMS=10000,
    socketTimeoutMS=10000,
    retryWrites=True,
    retryReads=True,
    maxPoolSize=10,
    minPoolSize=1
)
db = client[DB_NAME]

# MongoDB connection helper with retry logic
async def ensure_db_connection(max_retries: int = 3, retry_delay: int = 2):
    """Ensure MongoDB connection with retry logic"""
    for attempt in range(max_retries):
        try:
            await client.admin.command('ping')
            return True
        except Exception as e:
            if attempt < max_retries - 1:
                print(f"MongoDB connection attempt {attempt + 1} failed: {e}. Retrying in {retry_delay}s...")
                await asyncio.sleep(retry_delay)
            else:
                print(f"MongoDB connection failed after {max_retries} attempts: {e}")
                return False
    return False

# Security
security = HTTPBearer()
JWT_SECRET = os.getenv("JWT_SECRET", "your-secret-key-change-in-production")
JWT_ALGORITHM = "HS256"

# Pydantic Models
class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class SongSearch(BaseModel):
    query: str
    limit: int = 20

class VoiceClone(BaseModel):
    name: str
    description: Optional[str] = None

class TranslationRequest(BaseModel):
    text: str
    target_language: str
    source_language: Optional[str] = None

class AudioCustomization(BaseModel):
    pitch: float = 1.0  # 0.5 to 2.0
    speed: float = 1.0  # 0.5 to 2.0
    harmony: Optional[str] = None

# Helper Functions
def create_token(user_id: str) -> str:
    payload = {
        "user_id": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload["user_id"]
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def prepare_for_mongo(data: dict) -> dict:
    """Prepare data for MongoDB insertion"""
    result = {}
    for key, value in data.items():
        if key != "_id" and value is not None:
            result[key] = value
    return result

# Mock Service Providers (will be replaced with real APIs when keys are provided)
class MockSpotifyService:
    async def search_songs(self, query: str, limit: int = 20):
        # Mock data for demonstration
        return {
            "songs": [
                {
                    "id": "mock_1",
                    "title": "Bohemian Rhapsody",
                    "artist": "Queen",
                    "album": "A Night at the Opera",
                    "duration": 354,
                    "image": "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400",
                    "spotify_uri": "spotify:track:mock_1"
                },
                {
                    "id": "mock_2",
                    "title": "Shape of You",
                    "artist": "Ed Sheeran",
                    "album": "÷ (Divide)",
                    "duration": 233,
                    "image": "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=400",
                    "spotify_uri": "spotify:track:mock_2"
                },
                {
                    "id": "mock_3",
                    "title": "Blinding Lights",
                    "artist": "The Weeknd",
                    "album": "After Hours",
                    "duration": 200,
                    "image": "https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=400",
                    "spotify_uri": "spotify:track:mock_3"
                }
            ],
            "total": 3
        }
    
    async def get_song(self, song_id: str):
        songs = await self.search_songs("")
        for song in songs["songs"]:
            if song["id"] == song_id:
                return song
        return None

class MockLyricsService:
    async def get_lyrics(self, song_title: str, artist: str):
        return {
            "lyrics": "This is a sample lyric line 1\\nThis is a sample lyric line 2\\nThis is a sample lyric line 3\\nSample chorus repeating\\nThis is a sample lyric line 4",
            "synced_lyrics": [
                {"time": 0, "text": "This is a sample lyric line 1"},
                {"time": 5, "text": "This is a sample lyric line 2"},
                {"time": 10, "text": "This is a sample lyric line 3"},
                {"time": 15, "text": "Sample chorus repeating"},
                {"time": 20, "text": "This is a sample lyric line 4"}
            ]
        }

class MockVoiceService:
    async def clone_voice(self, audio_file: bytes, voice_name: str):
        return {
            "voice_id": f"voice_{voice_name}_{datetime.now(timezone.utc).timestamp()}",
            "name": voice_name,
            "status": "ready",
            "provider": "elevenlabs"
        }
    
    async def generate_speech(self, text: str, voice_id: str):
        # Return mock audio data
        return {
            "audio_data": "mock_audio_base64_data",
            "duration": 10.5
        }

class MockTranslationService:
    async def translate(self, text: str, target_lang: str, source_lang: Optional[str] = None):
        return {
            "translated_text": f"[{target_lang}] {text}",
            "source_language": source_lang or "en",
            "target_language": target_lang,
            "provider": "google"
        }

# Initialize services
spotify_service = MockSpotifyService()
lyrics_service = MockLyricsService()
voice_service = MockVoiceService()
translation_service = MockTranslationService()

# Startup and Shutdown Events
@app.on_event("startup")
async def startup_db_client():
    """Initialize MongoDB connection on startup with retry logic"""
    print(f"Connecting to MongoDB database: {DB_NAME}...")
    connected = await ensure_db_connection(max_retries=5, retry_delay=3)
    if connected:
        print(f"✓ Successfully connected to MongoDB: {DB_NAME}")
    else:
        print(f"⚠ MongoDB connection failed, but app will continue. Health checks will show database status.")

@app.on_event("shutdown")
async def shutdown_db_client():
    """Close MongoDB connection on shutdown"""
    client.close()
    print("✓ MongoDB connection closed")

# Routes

@app.get("/api/health")
async def health_check():
    """Health check endpoint with MongoDB connectivity verification"""
    health_status = {
        "status": "healthy",
        "service": "VoxStage API",
        "database": "disconnected"
    }
    
    try:
        # Check MongoDB connection
        await client.admin.command('ping')
        health_status["database"] = "connected"
    except Exception as e:
        health_status["database"] = "disconnected"
        health_status["database_error"] = str(e)
    
    return health_status

@app.get("/health")
async def root_health_check():
    """Root health check for Kubernetes probes"""
    try:
        await client.admin.command('ping')
        return {"status": "ok"}
    except Exception:
        raise HTTPException(status_code=503, detail="Database unavailable")

# Auth Routes
@app.post("/api/auth/register")
async def register(user_data: UserRegister):
    # Check if user exists (optimized query with projection)
    existing_user = await db.users.find_one(
        {"email": user_data.email},
        {"_id": 1}
    )
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Hash password
    hashed_password = bcrypt.hashpw(user_data.password.encode('utf-8'), bcrypt.gensalt())
    
    # Create user
    user_doc = {
        "email": user_data.email,
        "password": hashed_password.decode('utf-8'),
        "name": user_data.name,
        "subscription_tier": "free",
        "created_at": datetime.now(timezone.utc),
        "voice_profiles": []
    }
    
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    
    token = create_token(user_id)
    
    return {
        "token": token,
        "user": {
            "id": user_id,
            "email": user_data.email,
            "name": user_data.name,
            "subscription_tier": "free"
        }
    }

@app.post("/api/auth/login")
async def login(credentials: UserLogin):
    # Fetch only required fields for login (optimized query)
    user = await db.users.find_one(
        {"email": credentials.email},
        {"_id": 1, "email": 1, "password": 1, "name": 1, "subscription_tier": 1}
    )
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Verify password
    if not bcrypt.checkpw(credentials.password.encode('utf-8'), user["password"].encode('utf-8')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user_id = str(user["_id"])
    token = create_token(user_id)
    
    return {
        "token": token,
        "user": {
            "id": user_id,
            "email": user["email"],
            "name": user["name"],
            "subscription_tier": user.get("subscription_tier", "free")
        }
    }

@app.get("/api/auth/me")
async def get_current_user(user_id: str = Depends(verify_token)):
    # Fetch only needed fields (optimized query)
    user = await db.users.find_one(
        {"_id": ObjectId(user_id)},
        {"_id": 1, "email": 1, "name": 1, "subscription_tier": 1, "voice_profiles": 1}
    )
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {
        "id": str(user["_id"]),
        "email": user["email"],
        "name": user["name"],
        "subscription_tier": user.get("subscription_tier", "free"),
        "voice_profiles": user.get("voice_profiles", [])
    }

# Song Routes
@app.post("/api/songs/search")
async def search_songs(search: SongSearch, user_id: str = Depends(verify_token)):
    result = await spotify_service.search_songs(search.query, search.limit)
    return result

@app.get("/api/songs/{song_id}")
async def get_song(song_id: str, user_id: str = Depends(verify_token)):
    song = await spotify_service.get_song(song_id)
    if not song:
        raise HTTPException(status_code=404, detail="Song not found")
    return song

@app.get("/api/songs/trending")
async def get_trending_songs():
    # Return mock trending songs
    result = await spotify_service.search_songs("trending")
    return result

# Lyrics Routes
@app.get("/api/lyrics/{song_id}")
async def get_lyrics(song_id: str, user_id: str = Depends(verify_token)):
    # Get song info first
    song = await spotify_service.get_song(song_id)
    if not song:
        raise HTTPException(status_code=404, detail="Song not found")
    
    # Check if lyrics exist in DB
    db_lyrics = await db.lyrics.find_one({"song_id": song_id})
    if db_lyrics:
        return {
            "song_id": song_id,
            "lyrics": db_lyrics["lyrics"],
            "synced_lyrics": db_lyrics.get("synced_lyrics", [])
        }
    
    # Fetch from service
    lyrics_data = await lyrics_service.get_lyrics(song["title"], song["artist"])
    
    # Store in DB
    lyrics_doc = {
        "song_id": song_id,
        "lyrics": lyrics_data["lyrics"],
        "synced_lyrics": lyrics_data.get("synced_lyrics", []),
        "fetched_at": datetime.now(timezone.utc)
    }
    await db.lyrics.insert_one(lyrics_doc)
    
    return {
        "song_id": song_id,
        "lyrics": lyrics_data["lyrics"],
        "synced_lyrics": lyrics_data.get("synced_lyrics", [])
    }

@app.post("/api/lyrics/translate")
async def translate_lyrics(request: TranslationRequest, user_id: str = Depends(verify_token)):
    result = await translation_service.translate(
        request.text,
        request.target_language,
        request.source_language
    )
    return result

# Voice Cloning Routes
@app.post("/api/voice/clone")
async def clone_voice(
    name: str,
    description: Optional[str] = None,
    audio_file: UploadFile = File(...),
    user_id: str = Depends(verify_token)
):
    # Read audio file
    audio_data = await audio_file.read()
    
    # Clone voice
    voice_data = await voice_service.clone_voice(audio_data, name)
    
    # Store in user's profile
    voice_profile = {
        "voice_id": voice_data["voice_id"],
        "name": name,
        "description": description,
        "provider": voice_data["provider"],
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$push": {"voice_profiles": voice_profile}}
    )
    
    return voice_profile

@app.get("/api/voice/list")
async def list_voices(user_id: str = Depends(verify_token)):
    # Fetch only voice_profiles field (optimized query)
    user = await db.users.find_one(
        {"_id": ObjectId(user_id)},
        {"_id": 1, "voice_profiles": 1}
    )
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"voices": user.get("voice_profiles", [])}

@app.post("/api/voice/generate")
async def generate_voice(
    text: str,
    voice_id: str,
    user_id: str = Depends(verify_token)
):
    result = await voice_service.generate_speech(text, voice_id)
    return result

# Audio Processing Routes
@app.post("/api/audio/customize")
async def customize_audio(
    customization: AudioCustomization,
    user_id: str = Depends(verify_token)
):
    # Mock audio processing
    return {
        "status": "success",
        "settings": {
            "pitch": customization.pitch,
            "speed": customization.speed,
            "harmony": customization.harmony
        }
    }

# User Profile Routes
@app.get("/api/user/stats")
async def get_user_stats(user_id: str = Depends(verify_token)):
    # Mock user statistics
    return {
        "total_songs_sung": 42,
        "total_voices_cloned": 3,
        "total_time_minutes": 128,
        "favorite_genres": ["Pop", "Rock", "R&B"]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
