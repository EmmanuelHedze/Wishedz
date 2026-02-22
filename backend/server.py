from fastapi import FastAPI, APIRouter, HTTPException, Request
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict
import uuid
from datetime import datetime, timezone
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Stripe setup
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout, CheckoutSessionResponse, CheckoutStatusResponse, CheckoutSessionRequest
)
STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY', 'sk_test_emergent')

# LLM setup for translations
from emergentintegrations.llm.chat import LlmChat, UserMessage
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Radio Browser API base URL
RADIO_BROWSER_API = "https://de1.api.radio-browser.info/json"

# Premium packages
PREMIUM_PACKAGES = {
    "basic": {"price": 4.99, "name": "Nordic Basic", "features": ["Ad-free streaming", "Save favorites", "Basic translation"]},
    "pro": {"price": 9.99, "name": "Nordic Pro", "features": ["All Basic features", "HD streaming", "Unlimited translations", "Offline mode"]},
    "ultimate": {"price": 19.99, "name": "Nordic Ultimate", "features": ["All Pro features", "Priority support", "Early access", "Family sharing"]}
}

# Language codes for Scandinavian languages
LANGUAGES = {
    "en": "English",
    "is": "Icelandic",
    "kl": "Greenlandic",
    "fo": "Faroese",
    "sv": "Swedish",
    "da": "Danish",
    "no": "Norwegian"
}

# Country codes for Nordic region
NORDIC_COUNTRIES = ["IS", "GL", "FO", "SE", "DK", "NO", "FI"]

# Featured African countries
AFRICAN_COUNTRIES = ["GH", "NG", "KE", "ZA"]

# All featured countries
FEATURED_COUNTRIES = NORDIC_COUNTRIES + AFRICAN_COUNTRIES

# Demo access code for testing premium features
DEMO_ACCESS_CODE = "NORDIC2026"

# Admin credentials for permanent premium access across all products
ADMIN_CREDENTIALS = {
    "admin_codes": ["ADMIN2026", "NORDIC2026", "MASTERKEY"],
    "admin_emails": ["admin@nordicstream.com", "test@emergent.sh"]
}

# Pydantic Models
class Station(BaseModel):
    stationuuid: str
    name: str
    url: str
    url_resolved: Optional[str] = None
    homepage: Optional[str] = None
    favicon: Optional[str] = None
    country: Optional[str] = None
    countrycode: Optional[str] = None
    language: Optional[str] = None
    tags: Optional[str] = None
    votes: Optional[int] = 0
    codec: Optional[str] = None
    bitrate: Optional[int] = 0

class TranslationRequest(BaseModel):
    text: str
    source_language: str = "auto"
    target_language: str = "en"

class TranslationResponse(BaseModel):
    original_text: str
    translated_text: str
    source_language: str
    target_language: str

class FavoriteStation(BaseModel):
    station_id: str
    station_name: str
    station_url: str
    favicon: Optional[str] = None
    added_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserSettings(BaseModel):
    device_id: str
    preferred_language: str = "en"
    favorites: List[FavoriteStation] = []
    is_premium: bool = False
    premium_package: Optional[str] = None
    theme: str = "dark"

class PaymentRequest(BaseModel):
    package_id: str
    origin_url: str
    device_id: str

class PaymentResponse(BaseModel):
    checkout_url: str
    session_id: str

# Radio Browser API endpoints
@api_router.get("/stations/search")
async def search_stations(
    name: Optional[str] = None,
    country: Optional[str] = None,
    countrycode: Optional[str] = None,
    language: Optional[str] = None,
    tag: Optional[str] = None,
    limit: int = 50,
    offset: int = 0
):
    """Search for radio stations"""
    params = {
        "limit": limit,
        "offset": offset,
        "hidebroken": "true",
        "order": "votes",
        "reverse": "true"
    }
    
    if name:
        params["name"] = name
    if country:
        params["country"] = country
    if countrycode:
        params["countrycode"] = countrycode
    if language:
        params["language"] = language
    if tag:
        params["tag"] = tag
    
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(f"{RADIO_BROWSER_API}/stations/search", params=params, timeout=10)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            logger.error(f"Error searching stations: {e}")
            raise HTTPException(status_code=500, detail="Failed to fetch stations")

@api_router.get("/stations/nordic")
async def get_nordic_stations(limit: int = 100):
    """Get stations from Nordic countries"""
    all_stations = []
    
    async with httpx.AsyncClient() as client:
        for country_code in NORDIC_COUNTRIES:
            try:
                response = await client.get(
                    f"{RADIO_BROWSER_API}/stations/bycountrycodeexact/{country_code}",
                    params={"limit": limit // len(NORDIC_COUNTRIES), "hidebroken": "true", "order": "votes", "reverse": "true"},
                    timeout=10
                )
                if response.status_code == 200:
                    all_stations.extend(response.json())
            except Exception as e:
                logger.error(f"Error fetching stations for {country_code}: {e}")
    
    # Sort by votes
    all_stations.sort(key=lambda x: x.get("votes", 0), reverse=True)
    return all_stations[:limit]

@api_router.get("/stations/african")
async def get_african_stations(limit: int = 100):
    """Get stations from African countries (Ghana, Nigeria, Kenya, South Africa)"""
    all_stations = []
    
    async with httpx.AsyncClient() as client:
        for country_code in AFRICAN_COUNTRIES:
            try:
                response = await client.get(
                    f"{RADIO_BROWSER_API}/stations/bycountrycodeexact/{country_code}",
                    params={"limit": limit // len(AFRICAN_COUNTRIES), "hidebroken": "true", "order": "votes", "reverse": "true"},
                    timeout=10
                )
                if response.status_code == 200:
                    all_stations.extend(response.json())
            except Exception as e:
                logger.error(f"Error fetching stations for {country_code}: {e}")
    
    # Sort by votes
    all_stations.sort(key=lambda x: x.get("votes", 0), reverse=True)
    return all_stations[:limit]

@api_router.get("/stations/featured")
async def get_featured_stations(limit: int = 100):
    """Get stations from all featured countries (Nordic + African)"""
    all_stations = []
    
    async with httpx.AsyncClient() as client:
        for country_code in FEATURED_COUNTRIES:
            try:
                response = await client.get(
                    f"{RADIO_BROWSER_API}/stations/bycountrycodeexact/{country_code}",
                    params={"limit": limit // len(FEATURED_COUNTRIES), "hidebroken": "true", "order": "votes", "reverse": "true"},
                    timeout=10
                )
                if response.status_code == 200:
                    all_stations.extend(response.json())
            except Exception as e:
                logger.error(f"Error fetching stations for {country_code}: {e}")
    
    # Sort by votes
    all_stations.sort(key=lambda x: x.get("votes", 0), reverse=True)
    return all_stations[:limit]

@api_router.get("/stations/top")
async def get_top_stations(limit: int = 20):
    """Get top voted stations globally"""
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(
                f"{RADIO_BROWSER_API}/stations/topvote/{limit}",
                params={"hidebroken": "true"},
                timeout=10
            )
            response.raise_for_status()
            return response.json()
        except Exception as e:
            logger.error(f"Error fetching top stations: {e}")
            raise HTTPException(status_code=500, detail="Failed to fetch top stations")

@api_router.get("/stations/by-language/{language}")
async def get_stations_by_language(language: str, limit: int = 50):
    """Get stations by language"""
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(
                f"{RADIO_BROWSER_API}/stations/bylanguage/{language}",
                params={"limit": limit, "hidebroken": "true", "order": "votes", "reverse": "true"},
                timeout=10
            )
            response.raise_for_status()
            return response.json()
        except Exception as e:
            logger.error(f"Error fetching stations by language: {e}")
            raise HTTPException(status_code=500, detail="Failed to fetch stations")

@api_router.get("/stations/countries")
async def get_countries():
    """Get list of all countries with station counts"""
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(f"{RADIO_BROWSER_API}/countries", timeout=10)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            logger.error(f"Error fetching countries: {e}")
            raise HTTPException(status_code=500, detail="Failed to fetch countries")

@api_router.get("/stations/languages")
async def get_languages():
    """Get list of all languages with station counts"""
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(f"{RADIO_BROWSER_API}/languages", timeout=10)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            logger.error(f"Error fetching languages: {e}")
            raise HTTPException(status_code=500, detail="Failed to fetch languages")

# Translation endpoint
@api_router.post("/translate", response_model=TranslationResponse)
async def translate_text(request: TranslationRequest):
    """Translate text using AI"""
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="Translation service not configured")
    
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"translate-{uuid.uuid4()}",
            system_message=f"""You are a professional translator specializing in Nordic languages. 
            Translate the following text to {LANGUAGES.get(request.target_language, request.target_language)}.
            Only respond with the translation, no explanations or additional text."""
        ).with_model("openai", "gpt-5.2")
        
        source_lang_name = LANGUAGES.get(request.source_language, request.source_language)
        prompt = f"Translate this text from {source_lang_name}: {request.text}"
        
        user_message = UserMessage(text=prompt)
        translated = await chat.send_message(user_message)
        
        return TranslationResponse(
            original_text=request.text,
            translated_text=translated,
            source_language=request.source_language,
            target_language=request.target_language
        )
    except Exception as e:
        logger.error(f"Translation error: {e}")
        raise HTTPException(status_code=500, detail="Translation failed")

# User settings endpoints
@api_router.get("/settings/{device_id}")
async def get_user_settings(device_id: str):
    """Get user settings by device ID"""
    settings = await db.user_settings.find_one({"device_id": device_id}, {"_id": 0})
    if not settings:
        # Create default settings
        default_settings = UserSettings(device_id=device_id)
        settings_dict = default_settings.model_dump()
        settings_dict["favorites"] = []
        await db.user_settings.insert_one(settings_dict)
        return default_settings.model_dump()
    return settings

@api_router.put("/settings/{device_id}")
async def update_user_settings(device_id: str, settings: Dict):
    """Update user settings"""
    await db.user_settings.update_one(
        {"device_id": device_id},
        {"$set": settings},
        upsert=True
    )
    return {"success": True}

@api_router.post("/favorites/{device_id}")
async def add_favorite(device_id: str, station: FavoriteStation):
    """Add a station to favorites"""
    station_dict = station.model_dump()
    station_dict["added_at"] = station_dict["added_at"].isoformat()
    
    await db.user_settings.update_one(
        {"device_id": device_id},
        {"$push": {"favorites": station_dict}},
        upsert=True
    )
    return {"success": True}

@api_router.delete("/favorites/{device_id}/{station_id}")
async def remove_favorite(device_id: str, station_id: str):
    """Remove a station from favorites"""
    await db.user_settings.update_one(
        {"device_id": device_id},
        {"$pull": {"favorites": {"station_id": station_id}}}
    )
    return {"success": True}

# Demo Access endpoint
class DemoAccessRequest(BaseModel):
    device_id: str
    access_code: str

@api_router.post("/demo-access")
async def activate_demo_access(request: DemoAccessRequest):
    """Activate demo/free tier access for testing premium features"""
    code_upper = request.access_code.upper()
    
    # Check if it's an admin code (permanent access)
    is_admin = code_upper in [c.upper() for c in ADMIN_CREDENTIALS["admin_codes"]]
    
    if not is_admin and code_upper != DEMO_ACCESS_CODE:
        raise HTTPException(status_code=400, detail="Invalid access code")
    
    # Determine access type
    access_type = "admin" if is_admin else "demo"
    
    # Grant premium access
    await db.user_settings.update_one(
        {"device_id": request.device_id},
        {"$set": {
            "is_premium": True,
            "is_admin": is_admin,
            "premium_package": access_type,
            "access_activated_at": datetime.now(timezone.utc).isoformat(),
            "permanent_access": is_admin  # Admin access never expires
        }},
        upsert=True
    )
    
    message = "Admin access activated! Permanent premium access granted." if is_admin else "Demo access activated! Enjoy all premium features."
    
    return {
        "success": True,
        "message": message,
        "premium_package": access_type,
        "is_admin": is_admin,
        "permanent": is_admin
    }

@api_router.post("/demo-access/deactivate/{device_id}")
async def deactivate_demo_access(device_id: str):
    """Deactivate demo access (admin access cannot be deactivated)"""
    settings = await db.user_settings.find_one({"device_id": device_id}, {"_id": 0})
    
    if settings and settings.get("is_admin"):
        return {"success": False, "message": "Admin access cannot be deactivated"}
    
    await db.user_settings.update_one(
        {"device_id": device_id},
        {"$set": {"is_premium": False, "premium_package": None, "is_admin": False}}
    )
    return {"success": True, "message": "Demo access deactivated"}

# Payment endpoints
@api_router.get("/packages")
async def get_premium_packages():
    """Get available premium packages"""
    return PREMIUM_PACKAGES

@api_router.post("/checkout/create", response_model=PaymentResponse)
async def create_checkout_session(request: Request, payment: PaymentRequest):
    """Create a Stripe checkout session"""
    if payment.package_id not in PREMIUM_PACKAGES:
        raise HTTPException(status_code=400, detail="Invalid package")
    
    package = PREMIUM_PACKAGES[payment.package_id]
    amount = package["price"]
    
    # Build URLs from provided origin
    success_url = f"{payment.origin_url}/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{payment.origin_url}/premium"
    
    # Initialize Stripe checkout
    host_url = str(request.base_url)
    webhook_url = f"{host_url}api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    checkout_request = CheckoutSessionRequest(
        amount=float(amount),
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "package_id": payment.package_id,
            "device_id": payment.device_id,
            "package_name": package["name"]
        }
    )
    
    try:
        session: CheckoutSessionResponse = await stripe_checkout.create_checkout_session(checkout_request)
        
        # Store transaction record
        transaction = {
            "session_id": session.session_id,
            "device_id": payment.device_id,
            "package_id": payment.package_id,
            "amount": amount,
            "currency": "usd",
            "status": "pending",
            "payment_status": "initiated",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.payment_transactions.insert_one(transaction)
        
        return PaymentResponse(checkout_url=session.url, session_id=session.session_id)
    except Exception as e:
        logger.error(f"Checkout error: {e}")
        raise HTTPException(status_code=500, detail="Failed to create checkout session")

@api_router.get("/checkout/status/{session_id}")
async def get_checkout_status(session_id: str):
    """Get checkout session status"""
    # Check if already processed
    transaction = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    
    if transaction and transaction.get("payment_status") == "paid":
        return {"status": "complete", "payment_status": "paid", "already_processed": True}
    
    try:
        stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url="")
        status: CheckoutStatusResponse = await stripe_checkout.get_checkout_status(session_id)
        
        # Update transaction status
        if status.payment_status == "paid":
            await db.payment_transactions.update_one(
                {"session_id": session_id},
                {"$set": {"status": "complete", "payment_status": "paid", "completed_at": datetime.now(timezone.utc).isoformat()}}
            )
            
            # Update user premium status
            if transaction:
                await db.user_settings.update_one(
                    {"device_id": transaction["device_id"]},
                    {"$set": {"is_premium": True, "premium_package": transaction["package_id"]}},
                    upsert=True
                )
        
        return {
            "status": status.status,
            "payment_status": status.payment_status,
            "amount_total": status.amount_total,
            "currency": status.currency
        }
    except Exception as e:
        logger.error(f"Status check error: {e}")
        raise HTTPException(status_code=500, detail="Failed to check status")

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    """Handle Stripe webhooks"""
    body = await request.body()
    signature = request.headers.get("Stripe-Signature", "")
    
    try:
        stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url="")
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        if webhook_response.payment_status == "paid":
            await db.payment_transactions.update_one(
                {"session_id": webhook_response.session_id},
                {"$set": {"status": "complete", "payment_status": "paid"}}
            )
            
            # Get device_id from metadata
            device_id = webhook_response.metadata.get("device_id")
            package_id = webhook_response.metadata.get("package_id")
            if device_id:
                await db.user_settings.update_one(
                    {"device_id": device_id},
                    {"$set": {"is_premium": True, "premium_package": package_id}},
                    upsert=True
                )
        
        return {"status": "processed"}
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        return {"status": "error", "message": str(e)}

@api_router.get("/")
async def root():
    return {"message": "Nordic Stream API", "version": "1.0.0"}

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
