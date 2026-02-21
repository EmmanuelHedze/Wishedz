from fastapi import FastAPI, APIRouter, HTTPException, Request, Depends, Response, UploadFile, File
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict
import uuid
from datetime import datetime, timezone, timedelta
import httpx
import base64
import io
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Developer Sandbox Configuration
DEV_MODE = os.environ.get("DEV_MODE", "true").lower() == "true"
USE_MOCK_DATA = os.environ.get("USE_MOCK_DATA", "false").lower() == "true"  # Use mock data to avoid API costs

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ============ MOCK DATA FOR DEVELOPER SANDBOX ============

MOCK_SONG_DATABASE = [
    {
        "title": "Bohemian Rhapsody",
        "artist": "Queen",
        "album": "A Night at the Opera",
        "language": "en",
        "description": "An iconic rock opera that weaves through ballad, opera, and hard rock sections. The song explores themes of guilt, fate, and existential crisis as the narrator confesses to a crime and faces cosmic judgment.",
        "keywords": ["mama", "just killed a man", "galileo", "bismillah", "rock", "opera", "queen"]
    },
    {
        "title": "Shape of You",
        "artist": "Ed Sheeran",
        "album": "÷ (Divide)",
        "language": "en",
        "description": "A dance-pop track about attraction and romance that develops over nights out. The song features a distinctive marimba-like riff and describes falling for someone's physical and personal charm.",
        "keywords": ["body", "love", "bar", "dance", "shape", "club", "ed sheeran"]
    },
    {
        "title": "Despacito",
        "artist": "Luis Fonsi ft. Daddy Yankee",
        "album": "Vida",
        "language": "es",
        "description": "A reggaeton-pop fusion about slowly falling in love. The Spanish lyrics describe passion and desire with a catchy tropical beat that became a global phenomenon.",
        "keywords": ["despacito", "puerto rico", "latin", "spanish", "reggaeton", "slowly", "love"]
    },
    {
        "title": "Hotel California",
        "artist": "Eagles",
        "album": "Hotel California",
        "language": "en",
        "description": "A mysterious rock ballad about a traveler checking into a surreal hotel. The song uses the hotel as a metaphor for excess and the dark side of the American dream, with iconic guitar solos.",
        "keywords": ["hotel", "california", "desert", "highway", "mirrors", "ceiling", "check out", "eagles"]
    },
    {
        "title": "Billie Jean",
        "artist": "Michael Jackson",
        "album": "Thriller",
        "language": "en",
        "description": "A funk-pop track about a woman claiming the narrator is the father of her child. Features an iconic bassline and explores themes of obsession, denial, and the pressures of fame.",
        "keywords": ["billie jean", "not my lover", "kid", "son", "michael jackson", "moonwalk", "thriller"]
    },
    {
        "title": "Symphony No. 5",
        "artist": "Ludwig van Beethoven",
        "album": "N/A",
        "language": "instrumental",
        "description": "The most recognizable classical piece ever, opening with the famous four-note 'da-da-da-DUM' motif. Represents fate knocking at the door, moving through struggle to triumphant victory.",
        "keywords": ["da da da dum", "classical", "beethoven", "symphony", "orchestra", "fate", "dramatic"]
    },
    {
        "title": "Twinkle Twinkle Little Star",
        "artist": "Traditional",
        "album": "Children's Songs",
        "language": "en",
        "description": "A beloved children's lullaby about wondering at a star in the night sky. The simple melody and lyrics have made it one of the most recognized songs worldwide.",
        "keywords": ["twinkle", "star", "sky", "night", "children", "lullaby", "nursery"]
    },
    {
        "title": "Yesterday",
        "artist": "The Beatles",
        "album": "Help!",
        "language": "en",
        "description": "A melancholic ballad about longing for the past after a relationship ends. Features Paul McCartney's vocals with a string quartet, creating an intimate atmosphere of regret and nostalgia.",
        "keywords": ["yesterday", "troubles", "far away", "beatles", "paul", "sad", "love"]
    }
]

def calculate_similarity(query: str, keywords: List[str], title: str, artist: str) -> float:
    """Calculate similarity score based on keyword matching and phonetic similarity"""
    query_lower = query.lower()
    score = 0.0
    
    # Exact title match
    if title.lower() in query_lower or query_lower in title.lower():
        score += 50
    
    # Artist match
    if artist.lower() in query_lower:
        score += 30
    
    # Keyword matching
    matched_keywords = sum(1 for kw in keywords if kw.lower() in query_lower)
    score += matched_keywords * 10
    
    # Partial word matching
    query_words = set(query_lower.split())
    for kw in keywords:
        kw_words = set(kw.lower().split())
        common = query_words.intersection(kw_words)
        score += len(common) * 5
    
    # Normalize to 0-100
    return min(score, 100)

def get_mock_matches(query: str, language: str = "en") -> List[Dict]:
    """Get mock song matches ranked by similarity"""
    matches = []
    for song in MOCK_SONG_DATABASE:
        score = calculate_similarity(query, song["keywords"], song["title"], song["artist"])
        if score > 10:  # Minimum threshold
            matches.append({
                "song_id": f"mock_{uuid.uuid4().hex[:12]}",
                "title": song["title"],
                "artist": song["artist"],
                "album": song["album"],
                "language": song["language"],
                "lyrics": song["description"],
                "confidence": score,
                "is_favorite": False
            })
    
    # Sort by confidence descending
    matches.sort(key=lambda x: x["confidence"], reverse=True)
    return matches[:5]  # Return top 5

# ============ MODELS ============

class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    credits: int = 5  # Free credits on signup
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserSession(BaseModel):
    session_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Song(BaseModel):
    song_id: str = Field(default_factory=lambda: f"song_{uuid.uuid4().hex[:12]}")
    title: str
    artist: str
    album: Optional[str] = None
    language: str = "en"
    lyrics: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Favorite(BaseModel):
    favorite_id: str = Field(default_factory=lambda: f"fav_{uuid.uuid4().hex[:12]}")
    user_id: str
    song_id: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UsageHistory(BaseModel):
    usage_id: str = Field(default_factory=lambda: f"usage_{uuid.uuid4().hex[:12]}")
    user_id: str
    action: str  # "hum_identify", "lyrics_search", "sing_along"
    song_title: Optional[str] = None
    credits_used: int = 1
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PaymentTransaction(BaseModel):
    transaction_id: str = Field(default_factory=lambda: f"txn_{uuid.uuid4().hex[:12]}")
    user_id: Optional[str] = None
    email: Optional[str] = None
    session_id: str
    amount: float
    currency: str = "usd"
    credits: int
    status: str = "pending"  # pending, paid, failed, expired
    payment_status: str = "initiated"
    metadata: Optional[Dict] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Credit packages
CREDIT_PACKAGES = {
    "starter": {"credits": 10, "amount": 0.99, "name": "Starter Pack"},
    "popular": {"credits": 50, "amount": 3.99, "name": "Popular Pack"},
    "pro": {"credits": 150, "amount": 9.99, "name": "Pro Pack"}
}

# ============ AUTH HELPERS ============

async def get_current_user(request: Request) -> Optional[User]:
    """Get current user from session token in cookie or header"""
    session_token = request.cookies.get("session_token")
    if not session_token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header.split(" ")[1]
    
    if not session_token:
        return None
    
    session = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
    if not session:
        return None
    
    # Check expiry
    expires_at = session["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        return None
    
    user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
    if not user:
        return None
    
    return User(**user)

async def require_auth(request: Request) -> User:
    """Require authenticated user"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user

async def require_credits(request: Request) -> User:
    """Require authenticated user with credits"""
    user = await require_auth(request)
    if not DEV_MODE and user.credits <= 0:
        raise HTTPException(status_code=402, detail="Insufficient credits")
    return user

async def optional_credits(request: Request) -> Optional[User]:
    """Get user if authenticated, works in dev mode without auth"""
    user = await get_current_user(request)
    if DEV_MODE:
        return user  # Allow None in dev mode
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    if user.credits <= 0:
        raise HTTPException(status_code=402, detail="Insufficient credits")
    return user

async def deduct_credit(user_id: str, action: str, song_title: Optional[str] = None):
    """Deduct 1 credit and log usage"""
    await db.users.update_one({"user_id": user_id}, {"$inc": {"credits": -1}})
    usage = UsageHistory(user_id=user_id, action=action, song_title=song_title)
    await db.usage_history.insert_one(usage.model_dump())

# ============ AUTH ENDPOINTS ============

class SessionRequest(BaseModel):
    session_id: str

@api_router.post("/auth/session")
async def exchange_session(request: Request, body: SessionRequest, response: Response):
    """Exchange Emergent Auth session_id for user data and set cookie"""
    try:
        async with httpx.AsyncClient() as client_http:
            resp = await client_http.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": body.session_id}
            )
            if resp.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid session")
            
            data = resp.json()
    except Exception as e:
        logger.error(f"Auth error: {e}")
        raise HTTPException(status_code=401, detail="Authentication failed")
    
    # Check if user exists
    existing_user = await db.users.find_one({"email": data["email"]}, {"_id": 0})
    
    if existing_user:
        user_id = existing_user["user_id"]
        # Update user info
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": data["name"], "picture": data.get("picture")}}
        )
    else:
        # Create new user with 5 free credits
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        new_user = User(
            user_id=user_id,
            email=data["email"],
            name=data["name"],
            picture=data.get("picture"),
            credits=5
        )
        user_doc = new_user.model_dump()
        user_doc["created_at"] = user_doc["created_at"].isoformat()
        await db.users.insert_one(user_doc)
    
    # Create session
    session_token = data.get("session_token", str(uuid.uuid4()))
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    
    session = UserSession(
        user_id=user_id,
        session_token=session_token,
        expires_at=expires_at
    )
    session_doc = session.model_dump()
    session_doc["created_at"] = session_doc["created_at"].isoformat()
    session_doc["expires_at"] = session_doc["expires_at"].isoformat()
    await db.user_sessions.insert_one(session_doc)
    
    # Set cookie
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7 * 24 * 60 * 60
    )
    
    # Get updated user
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return user

@api_router.get("/auth/me")
async def get_me(user: User = Depends(get_current_user)):
    """Get current user info"""
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user.model_dump()

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    """Logout and clear session"""
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    response.delete_cookie(key="session_token", path="/")
    return {"message": "Logged out"}

# ============ SONG IDENTIFICATION ============

class HumRequest(BaseModel):
    description: str  # User's description of the hummed melody

class LyricsSearchRequest(BaseModel):
    query: str  # Song name, artist, or lyrics snippet
    language: Optional[str] = "en"

class SongResponse(BaseModel):
    song_id: str
    title: str
    artist: str
    album: Optional[str] = None
    language: str
    lyrics: str
    is_favorite: bool = False

class SongMatch(BaseModel):
    song_id: str
    title: str
    artist: str
    album: Optional[str] = None
    language: str
    lyrics: str  # Song description/snippet
    confidence: float  # 0-100 confidence score
    is_favorite: bool = False

class IdentifyResponse(BaseModel):
    """Response with confidence score and alternatives when confidence < 80%"""
    primary_match: SongMatch
    needs_confirmation: bool = False  # True if confidence < 80%
    alternatives: List[SongMatch] = []  # Top 3-5 alternatives if needs_confirmation
    message: str = ""

async def get_optional_user(request: Request) -> Optional[User]:
    """Get current user if authenticated, None otherwise"""
    return await get_current_user(request)

# ============ SONG IDENTIFICATION WITH CONFIDENCE & ALTERNATIVES ============

@api_router.post("/songs/identify-with-alternatives", response_model=IdentifyResponse)
async def identify_song_with_alternatives(body: HumRequest, request: Request, user: Optional[User] = Depends(get_optional_user)):
    """Identify song with confidence score and alternatives when confidence < 80%"""
    
    # Use mock data in developer sandbox mode
    if USE_MOCK_DATA:
        matches = get_mock_matches(body.description)
        if not matches:
            raise HTTPException(status_code=404, detail="No songs found matching your description")
        
        primary = matches[0]
        needs_confirmation = primary["confidence"] < 80
        alternatives = matches[1:5] if needs_confirmation else []
        
        return IdentifyResponse(
            primary_match=SongMatch(**primary),
            needs_confirmation=needs_confirmation,
            alternatives=[SongMatch(**m) for m in alternatives],
            message="Select the correct song or try again" if needs_confirmation else "High confidence match found!"
        )
    
    # Use AI for real identification
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    try:
        chat = LlmChat(
            api_key=os.environ.get("EMERGENT_LLM_KEY"),
            session_id=f"identify_alt_{uuid.uuid4().hex[:8]}",
            system_message="""You are a music expert. Based on the user's description, identify the most likely song AND provide 4 alternative possibilities.

            IMPORTANT: Provide a confidence score (0-100) for each match based on how well it matches the description.

            Respond ONLY in this exact JSON format:
            {
                "matches": [
                    {
                        "title": "Most Likely Song Title",
                        "artist": "Artist Name",
                        "album": "Album Name",
                        "language": "en",
                        "description": "Detailed description of the song - theme, mood, musical elements, structure",
                        "confidence": 85
                    },
                    {
                        "title": "Second Choice",
                        "artist": "Artist",
                        "album": "Album",
                        "language": "en", 
                        "description": "Description",
                        "confidence": 60
                    }
                ]
            }
            
            Provide exactly 5 song matches ranked by confidence. Be honest about confidence - if the description is vague, use lower scores."""
        ).with_model("openai", "gpt-5.2")
        
        message = UserMessage(text=f"The user hummed/described: {body.description}")
        response = await chat.send_message(message)
        
        # Parse response
        response_text = response.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.startswith("```"):
            response_text = response_text[3:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
        
        data = json.loads(response_text.strip())
        matches = data.get("matches", [])
        
        if not matches:
            raise HTTPException(status_code=404, detail="No songs found")
        
        # Build response
        song_matches = []
        for m in matches:
            song_id = f"song_{uuid.uuid4().hex[:12]}"
            song_matches.append(SongMatch(
                song_id=song_id,
                title=m.get("title", "Unknown"),
                artist=m.get("artist", "Unknown"),
                album=m.get("album"),
                language=m.get("language", "en"),
                lyrics=m.get("description", ""),
                confidence=float(m.get("confidence", 50)),
                is_favorite=False
            ))
        
        primary = song_matches[0]
        needs_confirmation = primary.confidence < 80
        alternatives = song_matches[1:5] if needs_confirmation else []
        
        # Deduct credit only if user is logged in and not in dev mode
        if user and not DEV_MODE and user.credits > 0:
            await deduct_credit(user.user_id, "hum_identify", primary.title)
        
        return IdentifyResponse(
            primary_match=primary,
            needs_confirmation=needs_confirmation,
            alternatives=alternatives,
            message="Please confirm the correct song" if needs_confirmation else "High confidence match!"
        )
        
    except json.JSONDecodeError as e:
        logger.error(f"JSON parse error: {e}")
        raise HTTPException(status_code=500, detail="Failed to parse AI response")
    except Exception as e:
        logger.error(f"Identify error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/songs/confirm-selection")
async def confirm_song_selection(song_id: str, request: Request, user: Optional[User] = Depends(get_optional_user)):
    """Confirm user's song selection from alternatives - used for sing-along sync"""
    # Store confirmed selection in session/user preferences
    if user:
        await db.users.update_one(
            {"user_id": user.user_id},
            {"$set": {"confirmed_song_id": song_id, "confirmed_at": datetime.now(timezone.utc).isoformat()}}
        )
    return {"confirmed": True, "song_id": song_id}

@api_router.post("/songs/identify-demo", response_model=SongResponse)
async def identify_song_demo(body: HumRequest, request: Request, user: Optional[User] = Depends(get_optional_user)):
    """Identify a song - works without auth for demo"""
    
    # Use mock data in developer sandbox mode
    if USE_MOCK_DATA:
        matches = get_mock_matches(body.description)
        if matches:
            m = matches[0]
            return SongResponse(
                song_id=m["song_id"],
                title=m["title"],
                artist=m["artist"],
                album=m["album"],
                language=m["language"],
                lyrics=m["lyrics"],
                is_favorite=False
            )
        # Default mock response
        return SongResponse(
            song_id=f"mock_{uuid.uuid4().hex[:12]}",
            title="Unknown Song",
            artist="Unknown Artist",
            album=None,
            language="en",
            lyrics="Could not identify the song from the description. Please try again with more details.",
            is_favorite=False
        )
    
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    try:
        chat = LlmChat(
            api_key=os.environ.get("EMERGENT_LLM_KEY"),
            session_id=f"identify_demo_{uuid.uuid4().hex[:8]}",
            system_message="""You are a music expert. Based on the user's description of a melody, humming sounds, or song clues, identify the song.
            
            Respond ONLY in this exact JSON format (no other text):
            {
                "title": "Song Title",
                "artist": "Artist Name", 
                "album": "Album Name (if known)",
                "language": "en",
                "lyrics": "Provide a detailed description of the song including: the theme, mood, what the song is about, notable musical elements, and key phrases or imagery from the song. Make it helpful for someone wanting to sing along by describing the song structure (verse, chorus, bridge) and emotional arc."
            }
            
            Describe the song's content, themes, and structure in detail to help users understand and enjoy the song."""
        ).with_model("openai", "gpt-5.2")
        
        message = UserMessage(text=f"The user hummed/described: {body.description}")
        response = await chat.send_message(message)
        
        import json
        response_text = response.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.startswith("```"):
            response_text = response_text[3:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
        
        song_data = json.loads(response_text.strip())
        
        song_id = f"song_{uuid.uuid4().hex[:12]}"
        
        # Only save to DB and deduct credits if user is logged in
        if user:
            existing = await db.songs.find_one(
                {"title": song_data["title"], "artist": song_data["artist"]},
                {"_id": 0}
            )
            if existing:
                song_id = existing["song_id"]
            else:
                song = Song(
                    song_id=song_id,
                    title=song_data["title"],
                    artist=song_data["artist"],
                    album=song_data.get("album"),
                    language=song_data.get("language", "en"),
                    lyrics=song_data["lyrics"]
                )
                song_doc = song.model_dump()
                song_doc["created_at"] = song_doc["created_at"].isoformat()
                await db.songs.insert_one(song_doc)
            
            if user.credits > 0:
                await deduct_credit(user.user_id, "hum_identify", song_data["title"])
        
        return SongResponse(
            song_id=song_id,
            title=song_data["title"],
            artist=song_data["artist"],
            album=song_data.get("album"),
            language=song_data.get("language", "en"),
            lyrics=song_data["lyrics"],
            is_favorite=False
        )
        
    except json.JSONDecodeError as e:
        logger.error(f"JSON parse error: {e}")
        raise HTTPException(status_code=500, detail="Failed to parse AI response")
    except Exception as e:
        logger.error(f"Identify demo error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/songs/identify", response_model=SongResponse)
async def identify_song(body: HumRequest, user: User = Depends(require_credits)):
    """Identify a song from humming description using AI"""
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    try:
        chat = LlmChat(
            api_key=os.environ.get("EMERGENT_LLM_KEY"),
            session_id=f"identify_{uuid.uuid4().hex[:8]}",
            system_message="""You are a music expert. Based on the user's description of a melody, humming sounds, or song clues, identify the song.
            
            Respond ONLY in this exact JSON format (no other text):
            {
                "title": "Song Title",
                "artist": "Artist Name",
                "album": "Album Name (if known)",
                "language": "en",
                "lyrics": "Provide a detailed description of the song including: the theme, mood, what the song is about, notable musical elements, and key phrases or imagery from the song. Make it helpful for someone wanting to sing along by describing the song structure (verse, chorus, bridge) and emotional arc."
            }
            
            Describe the song's content, themes, and structure in detail to help users understand and enjoy the song."""
        ).with_model("openai", "gpt-5.2")
        
        message = UserMessage(text=f"The user hummed/described: {body.description}")
        response = await chat.send_message(message)
        
        # Parse response
        import json
        # Clean response if needed
        response_text = response.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.startswith("```"):
            response_text = response_text[3:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
        
        song_data = json.loads(response_text.strip())
        
        # Create or find song
        existing = await db.songs.find_one(
            {"title": song_data["title"], "artist": song_data["artist"]},
            {"_id": 0}
        )
        
        if existing:
            song_id = existing["song_id"]
        else:
            song_id = f"song_{uuid.uuid4().hex[:12]}"
            song = Song(
                song_id=song_id,
                title=song_data["title"],
                artist=song_data["artist"],
                album=song_data.get("album"),
                language=song_data.get("language", "en"),
                lyrics=song_data["lyrics"]
            )
            song_doc = song.model_dump()
            song_doc["created_at"] = song_doc["created_at"].isoformat()
            await db.songs.insert_one(song_doc)
        
        # Deduct credit
        await deduct_credit(user.user_id, "hum_identify", song_data["title"])
        
        # Check if favorite
        fav = await db.favorites.find_one({"user_id": user.user_id, "song_id": song_id})
        
        return SongResponse(
            song_id=song_id,
            title=song_data["title"],
            artist=song_data["artist"],
            album=song_data.get("album"),
            language=song_data.get("language", "en"),
            lyrics=song_data["lyrics"],
            is_favorite=fav is not None
        )
        
    except json.JSONDecodeError as e:
        logger.error(f"JSON parse error: {e}, response: {response}")
        raise HTTPException(status_code=500, detail="Failed to parse AI response")
    except Exception as e:
        logger.error(f"Identify error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/songs/search-demo", response_model=SongResponse)
async def search_lyrics_demo(body: LyricsSearchRequest, request: Request, user: Optional[User] = Depends(get_optional_user)):
    """Search for lyrics - works without auth for demo"""
    
    # Use mock data in developer sandbox mode
    if USE_MOCK_DATA:
        matches = get_mock_matches(body.query)
        if matches:
            m = matches[0]
            return SongResponse(
                song_id=m["song_id"],
                title=m["title"],
                artist=m["artist"],
                album=m["album"],
                language=m["language"],
                lyrics=m["lyrics"],
                is_favorite=False
            )
        # Default mock response
        return SongResponse(
            song_id=f"mock_{uuid.uuid4().hex[:12]}",
            title="Unknown Song",
            artist="Unknown Artist",
            album=None,
            language=body.language,
            lyrics="Could not find the song. Please try a different search query.",
            is_favorite=False
        )
    
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    try:
        chat = LlmChat(
            api_key=os.environ.get("EMERGENT_LLM_KEY"),
            session_id=f"search_demo_{uuid.uuid4().hex[:8]}",
            system_message=f"""You are a music expert. Find the song based on the user's query.
            
            Respond ONLY in this exact JSON format (no other text):
            {{
                "title": "Song Title",
                "artist": "Artist Name",
                "album": "Album Name (if known)",
                "language": "{body.language}",
                "lyrics": "Provide a detailed description of the song in {body.language} including: the theme, mood, what the song is about, notable musical elements, the emotional journey, and song structure (verses, chorus, bridge). Help the user understand and connect with the song."
            }}
            
            Describe the song's content, themes, and structure in {body.language} to help users understand and enjoy the song."""
        ).with_model("openai", "gpt-5.2")
        
        message = UserMessage(text=f"Find lyrics for: {body.query}")
        response = await chat.send_message(message)
        
        import json
        response_text = response.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.startswith("```"):
            response_text = response_text[3:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
        
        song_data = json.loads(response_text.strip())
        
        song_id = f"song_{uuid.uuid4().hex[:12]}"
        
        # Only save to DB and deduct credits if user is logged in
        if user:
            existing = await db.songs.find_one(
                {"title": song_data["title"], "artist": song_data["artist"]},
                {"_id": 0}
            )
            if existing:
                song_id = existing["song_id"]
            else:
                song = Song(
                    song_id=song_id,
                    title=song_data["title"],
                    artist=song_data["artist"],
                    album=song_data.get("album"),
                    language=body.language,
                    lyrics=song_data["lyrics"]
                )
                song_doc = song.model_dump()
                song_doc["created_at"] = song_doc["created_at"].isoformat()
                await db.songs.insert_one(song_doc)
            
            if user.credits > 0:
                await deduct_credit(user.user_id, "lyrics_search", song_data["title"])
        
        return SongResponse(
            song_id=song_id,
            title=song_data["title"],
            artist=song_data["artist"],
            album=song_data.get("album"),
            language=body.language,
            lyrics=song_data["lyrics"],
            is_favorite=False
        )
        
    except json.JSONDecodeError as e:
        logger.error(f"JSON parse error: {e}")
        raise HTTPException(status_code=500, detail="Failed to parse AI response")
    except Exception as e:
        logger.error(f"Search demo error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/songs/search", response_model=SongResponse)
async def search_lyrics(body: LyricsSearchRequest, user: User = Depends(require_credits)):
    """Search for song lyrics by name, artist, or snippet"""
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    try:
        chat = LlmChat(
            api_key=os.environ.get("EMERGENT_LLM_KEY"),
            session_id=f"search_{uuid.uuid4().hex[:8]}",
            system_message=f"""You are a music expert. Find the song based on the user's query.
            
            Respond ONLY in this exact JSON format (no other text):
            {{
                "title": "Song Title",
                "artist": "Artist Name",
                "album": "Album Name (if known)",
                "language": "{body.language}",
                "lyrics": "Provide a detailed description of the song in {body.language} including: the theme, mood, what the song is about, notable musical elements, the emotional journey, and song structure (verses, chorus, bridge). Help the user understand and connect with the song."
            }}
            
            Describe the song's content, themes, and structure in {body.language} to help users understand and enjoy the song."""
        ).with_model("openai", "gpt-5.2")
        
        message = UserMessage(text=f"Find lyrics for: {body.query}")
        response = await chat.send_message(message)
        
        # Parse response
        import json
        response_text = response.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.startswith("```"):
            response_text = response_text[3:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
        
        song_data = json.loads(response_text.strip())
        
        # Create or find song
        existing = await db.songs.find_one(
            {"title": song_data["title"], "artist": song_data["artist"]},
            {"_id": 0}
        )
        
        if existing:
            song_id = existing["song_id"]
            # Update lyrics if language changed
            if existing.get("language") != body.language:
                await db.songs.update_one(
                    {"song_id": song_id},
                    {"$set": {"lyrics": song_data["lyrics"], "language": body.language}}
                )
        else:
            song_id = f"song_{uuid.uuid4().hex[:12]}"
            song = Song(
                song_id=song_id,
                title=song_data["title"],
                artist=song_data["artist"],
                album=song_data.get("album"),
                language=body.language,
                lyrics=song_data["lyrics"]
            )
            song_doc = song.model_dump()
            song_doc["created_at"] = song_doc["created_at"].isoformat()
            await db.songs.insert_one(song_doc)
        
        # Deduct credit
        await deduct_credit(user.user_id, "lyrics_search", song_data["title"])
        
        # Check if favorite
        fav = await db.favorites.find_one({"user_id": user.user_id, "song_id": song_id})
        
        return SongResponse(
            song_id=song_id,
            title=song_data["title"],
            artist=song_data["artist"],
            album=song_data.get("album"),
            language=body.language,
            lyrics=song_data["lyrics"],
            is_favorite=fav is not None
        )
        
    except json.JSONDecodeError as e:
        logger.error(f"JSON parse error: {e}")
        raise HTTPException(status_code=500, detail="Failed to parse AI response")
    except Exception as e:
        logger.error(f"Search error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ============ AI SING-ALONG (TTS) ============

class SingAlongRequest(BaseModel):
    lyrics: str
    voice: str = "nova"  # alloy, ash, coral, echo, fable, nova, onyx, sage, shimmer
    speed: float = 1.0

@api_router.post("/songs/sing-along")
async def generate_sing_along(body: SingAlongRequest, user: User = Depends(require_credits)):
    """Generate AI voice sing-along for lyrics"""
    from emergentintegrations.llm.openai import OpenAITextToSpeech
    
    try:
        # Limit lyrics length
        lyrics_text = body.lyrics[:4000]  # TTS limit is 4096
        
        tts = OpenAITextToSpeech(api_key=os.environ.get("EMERGENT_LLM_KEY"))
        
        audio_bytes = await tts.generate_speech(
            text=lyrics_text,
            model="tts-1",
            voice=body.voice,
            speed=body.speed,
            response_format="mp3"
        )
        
        # Deduct credit
        await deduct_credit(user.user_id, "sing_along")
        
        # Return as audio stream
        return StreamingResponse(
            io.BytesIO(audio_bytes),
            media_type="audio/mpeg",
            headers={"Content-Disposition": "attachment; filename=sing-along.mp3"}
        )
        
    except Exception as e:
        logger.error(f"TTS error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/songs/sing-along-base64")
async def generate_sing_along_base64(body: SingAlongRequest, user: User = Depends(require_credits)):
    """Generate AI voice sing-along and return as base64"""
    from emergentintegrations.llm.openai import OpenAITextToSpeech
    
    try:
        lyrics_text = body.lyrics[:4000]
        
        tts = OpenAITextToSpeech(api_key=os.environ.get("EMERGENT_LLM_KEY"))
        
        audio_base64 = await tts.generate_speech_base64(
            text=lyrics_text,
            model="tts-1",
            voice=body.voice,
            speed=body.speed
        )
        
        # Deduct credit
        await deduct_credit(user.user_id, "sing_along")
        
        return {"audio": audio_base64, "format": "mp3"}
        
    except Exception as e:
        logger.error(f"TTS error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ============ FAVORITES ============

@api_router.post("/favorites/{song_id}")
async def add_favorite(song_id: str, user: User = Depends(require_auth)):
    """Add song to favorites"""
    existing = await db.favorites.find_one({"user_id": user.user_id, "song_id": song_id})
    if existing:
        return {"message": "Already in favorites"}
    
    fav = Favorite(user_id=user.user_id, song_id=song_id)
    fav_doc = fav.model_dump()
    fav_doc["created_at"] = fav_doc["created_at"].isoformat()
    await db.favorites.insert_one(fav_doc)
    return {"message": "Added to favorites"}

@api_router.delete("/favorites/{song_id}")
async def remove_favorite(song_id: str, user: User = Depends(require_auth)):
    """Remove song from favorites"""
    await db.favorites.delete_one({"user_id": user.user_id, "song_id": song_id})
    return {"message": "Removed from favorites"}

@api_router.get("/favorites", response_model=List[SongResponse])
async def get_favorites(user: User = Depends(require_auth)):
    """Get user's favorite songs"""
    favorites = await db.favorites.find({"user_id": user.user_id}, {"_id": 0}).to_list(100)
    songs = []
    for fav in favorites:
        song = await db.songs.find_one({"song_id": fav["song_id"]}, {"_id": 0})
        if song:
            songs.append(SongResponse(**song, is_favorite=True))
    return songs

# ============ HISTORY ============

@api_router.get("/history")
async def get_history(user: User = Depends(require_auth)):
    """Get user's usage history"""
    history = await db.usage_history.find(
        {"user_id": user.user_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    
    for item in history:
        if isinstance(item.get("created_at"), str):
            item["created_at"] = datetime.fromisoformat(item["created_at"])
    
    return history

# ============ PAYMENTS ============

@api_router.get("/packages")
async def get_packages():
    """Get available credit packages"""
    return CREDIT_PACKAGES

class CheckoutRequest(BaseModel):
    package_id: str
    origin_url: str

@api_router.post("/checkout")
async def create_checkout(body: CheckoutRequest, request: Request, user: User = Depends(require_auth)):
    """Create Stripe checkout session"""
    from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest
    
    if body.package_id not in CREDIT_PACKAGES:
        raise HTTPException(status_code=400, detail="Invalid package")
    
    package = CREDIT_PACKAGES[body.package_id]
    
    # Build URLs
    success_url = f"{body.origin_url}/payment/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{body.origin_url}/pricing"
    
    # Initialize Stripe
    host_url = str(request.base_url).rstrip("/")
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(
        api_key=os.environ.get("STRIPE_API_KEY"),
        webhook_url=webhook_url
    )
    
    checkout_request = CheckoutSessionRequest(
        amount=float(package["amount"]),
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "user_id": user.user_id,
            "package_id": body.package_id,
            "credits": str(package["credits"])
        }
    )
    
    session = await stripe_checkout.create_checkout_session(checkout_request)
    
    # Create payment transaction
    txn = PaymentTransaction(
        user_id=user.user_id,
        email=user.email,
        session_id=session.session_id,
        amount=float(package["amount"]),
        credits=package["credits"],
        metadata={"package_id": body.package_id}
    )
    txn_doc = txn.model_dump()
    txn_doc["created_at"] = txn_doc["created_at"].isoformat()
    await db.payment_transactions.insert_one(txn_doc)
    
    return {"url": session.url, "session_id": session.session_id}

@api_router.get("/checkout/status/{session_id}")
async def get_checkout_status(session_id: str, user: User = Depends(require_auth)):
    """Check checkout session status and add credits if paid"""
    from emergentintegrations.payments.stripe.checkout import StripeCheckout
    
    stripe_checkout = StripeCheckout(
        api_key=os.environ.get("STRIPE_API_KEY"),
        webhook_url=""
    )
    
    status = await stripe_checkout.get_checkout_status(session_id)
    
    # Get transaction
    txn = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    # If paid and not already processed
    if status.payment_status == "paid" and txn["status"] != "paid":
        # Add credits
        credits_to_add = int(txn["credits"])
        await db.users.update_one(
            {"user_id": user.user_id},
            {"$inc": {"credits": credits_to_add}}
        )
        
        # Update transaction
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": {"status": "paid", "payment_status": "paid"}}
        )
    elif status.status == "expired":
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": {"status": "expired", "payment_status": "expired"}}
        )
    
    # Get updated user
    updated_user = await db.users.find_one({"user_id": user.user_id}, {"_id": 0})
    
    return {
        "status": status.status,
        "payment_status": status.payment_status,
        "credits": updated_user["credits"] if updated_user else 0
    }

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    """Handle Stripe webhooks"""
    from emergentintegrations.payments.stripe.checkout import StripeCheckout
    
    body = await request.body()
    signature = request.headers.get("Stripe-Signature")
    
    stripe_checkout = StripeCheckout(
        api_key=os.environ.get("STRIPE_API_KEY"),
        webhook_url=""
    )
    
    try:
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        if webhook_response.payment_status == "paid":
            session_id = webhook_response.session_id
            
            txn = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
            if txn and txn["status"] != "paid":
                # Add credits
                await db.users.update_one(
                    {"user_id": txn["user_id"]},
                    {"$inc": {"credits": int(txn["credits"])}}
                )
                await db.payment_transactions.update_one(
                    {"session_id": session_id},
                    {"$set": {"status": "paid", "payment_status": "paid"}}
                )
        
        return {"received": True}
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        return {"received": True}

# ============ ROOT ENDPOINT ============

@api_router.get("/")
async def root():
    return {
        "message": "Hum to Lyrics API", 
        "version": "1.0.0", 
        "dev_mode": DEV_MODE,
        "use_mock_data": USE_MOCK_DATA
    }

@api_router.get("/dev-status")
async def dev_status():
    """Check developer sandbox status"""
    return {
        "dev_mode": DEV_MODE,
        "use_mock_data": USE_MOCK_DATA,
        "description": "Dev mode bypasses credits. Mock data avoids API costs."
    }

# ============ AUDIO TRANSCRIPTION ============

@api_router.post("/audio/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):
    """Transcribe hummed audio to text description"""
    
    # In mock data mode, return a simulated transcription
    if USE_MOCK_DATA:
        return {
            "transcription": "A hummed melody with a catchy rhythm, sounds like da da da",
            "success": True,
            "mock": True
        }
    
    try:
        audio_bytes = await file.read()
        
        # Try using emergentintegrations for speech recognition
        from emergentintegrations.llm.openai import OpenAISpeechToText
        
        stt = OpenAISpeechToText(api_key=os.environ.get("EMERGENT_LLM_KEY"))
        
        transcription = await stt.transcribe(
            audio_bytes=audio_bytes,
            model="whisper-1",
            prompt="This is someone humming, singing, or describing a melody."
        )
        
        return {"transcription": transcription, "success": True}
        
    except Exception as e:
        logger.error(f"Transcription error: {e}")
        # Fallback: return empty transcription but don't fail completely
        return {
            "transcription": "",
            "success": False,
            "error": "Audio transcription unavailable. Please use 'Describe Melody' tab instead."
        }

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
