from fastapi import FastAPI, APIRouter, Request, HTTPException, Header, Depends, UploadFile, File, Form, Query
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
import httpx

from emergentintegrations.llm.chat import LlmChat, UserMessage
from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')
STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY', 'sk_test_emergent')
PAYPAL_CLIENT_ID = os.environ.get('PAYPAL_CLIENT_ID', '')
PAYPAL_SECRET = os.environ.get('PAYPAL_SECRET', '')
PAYPAL_MODE = os.environ.get('PAYPAL_MODE', 'sandbox')
PAYPAL_BASE = "https://api-m.paypal.com" if PAYPAL_MODE == "live" else "https://api-m.sandbox.paypal.com"

TWILIO_ACCOUNT_SID = os.environ.get('TWILIO_ACCOUNT_SID', '')
TWILIO_AUTH_TOKEN = os.environ.get('TWILIO_AUTH_TOKEN', '')
TWILIO_VERIFY_SERVICE = os.environ.get('TWILIO_VERIFY_SERVICE', '')
RESEND_API_KEY = os.environ.get('RESEND_API_KEY', '')
RESEND_FROM_EMAIL = os.environ.get('RESEND_FROM_EMAIL', 'StatPaw <onboarding@resend.dev>')

from motor.motor_asyncio import AsyncIOMotorGridFSBucket
gridfs_bucket = AsyncIOMotorGridFSBucket(db)

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("statpaw")


def now_ms() -> int:
    return int(datetime.now(timezone.utc).timestamp() * 1000)


def now_dt() -> datetime:
    return datetime.now(timezone.utc)


# ----------------------------- Email (Resend) -----------------------------
import resend as _resend
import asyncio


def _send_email_sync(to: str, subject: str, html: str):
    _resend.api_key = RESEND_API_KEY
    return _resend.Emails.send({
        "from": RESEND_FROM_EMAIL, "to": [to], "subject": subject, "html": html,
    })


async def send_email(to: Optional[str], subject: str, html: str, kind: str = "generic"):
    if not RESEND_API_KEY or not to:
        logger.info("Email skipped (kind=%s, configured=%s, to=%s)", kind, bool(RESEND_API_KEY), bool(to))
        return
    try:
        resp = await asyncio.to_thread(_send_email_sync, to, subject, html)
        await db.email_logs.insert_one({
            "kind": kind, "to": to, "subject": subject,
            "resend_id": resp.get("id") if isinstance(resp, dict) else str(resp),
            "created_at": now_dt(), "status": "sent",
        })
    except Exception:
        logger.exception("send_email failed kind=%s", kind)


def _wrap_email(title: str, body_html: str) -> str:
    return f"""<div style="font-family:-apple-system,Segoe UI,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#2D2A26;">
    <div style="text-align:center;font-size:32px;">🐾</div>
    <h1 style="color:#FF7A59;text-align:center;font-size:24px;margin:8px 0 16px;">{title}</h1>
    <div style="background:#F4F2EC;border-radius:16px;padding:20px;font-size:15px;line-height:1.6;">{body_html}</div>
    <p style="text-align:center;color:#7A7469;font-size:12px;margin-top:20px;">StatPaw · Made with love for pets</p>
    </div>"""


async def _send_receipt(user_id: str, method: str):
    u = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    if not u or not u.get("email"):
        return
    await send_email(
        u["email"], "Your StatPaw Premium receipt ⭐",
        _wrap_email("Payment received!",
                    f"<p>Thank you for upgrading to <b>StatPaw Premium</b>!</p>"
                    f"<p><b>Amount:</b> $5.00 USD<br/><b>Method:</b> {method}<br/><b>Product:</b> Premium Upgrade (unlimited pets + all species)</p>"
                    "<p>Your premium features are now unlocked. Enjoy! 🐾</p>"),
        kind="receipt",
    )


# ----------------------------- Auth -----------------------------
async def get_current_user(authorization: Optional[str] = Header(None)) -> Dict[str, Any]:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing token")
    token = authorization.split(" ", 1)[1]
    session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=401, detail="Invalid session")
    exp = session.get("expires_at")
    if isinstance(exp, datetime):
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if exp < now_dt():
            raise HTTPException(status_code=401, detail="Session expired")
    user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


class SessionRequest(BaseModel):
    session_id: str


@api_router.post("/auth/session")
async def create_session(body: SessionRequest):
    async with httpx.AsyncClient() as hc:
        r = await hc.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": body.session_id},
        )
    if r.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid session id")
    data = r.json()
    email = data["email"]
    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        name = data.get("name", "")
        await db.users.insert_one({
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": data.get("picture", ""),
            "premium": False,
            "created_at": now_ms(),
        })
        await send_email(
            email, "Welcome to StatPaw! 🐾",
            _wrap_email(f"Welcome, {name.split(' ')[0] if name else 'friend'}!",
                        "<p>We're so happy you're here. StatPaw helps you track feeding, walks, health, medications and more for all your pets.</p>"
                        "<p>Add your first pet to get started — your crew will thank you! 🐶🐱</p>"),
            kind="welcome",
        )
    session_token = data["session_token"]
    await db.user_sessions.insert_one({
        "session_token": session_token,
        "user_id": user_id,
        "expires_at": now_dt() + timedelta(days=7),
        "created_at": now_dt(),
    })
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return {"session_token": session_token, "user": user}


@api_router.get("/auth/me")
async def auth_me(user=Depends(get_current_user)):
    return user


@api_router.post("/auth/logout")
async def logout(authorization: Optional[str] = Header(None)):
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1]
        await db.user_sessions.delete_one({"session_token": token})
    return {"ok": True}


# ----------------------------- Phone Auth (Twilio Verify) -----------------------------
from twilio.rest import Client as TwilioClient


def _twilio_client():
    return TwilioClient(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)


class PhoneSendIn(BaseModel):
    phone: str


class PhoneVerifyIn(BaseModel):
    phone: str
    code: str
    name: Optional[str] = None


@api_router.post("/auth/phone/send")
async def phone_send(body: PhoneSendIn):
    if not (TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN and TWILIO_VERIFY_SERVICE):
        raise HTTPException(status_code=503, detail="Phone login is not configured yet.")
    phone = body.phone.strip().replace(" ", "")
    if not phone.startswith("+"):
        raise HTTPException(status_code=400, detail="Use international format, e.g. +14155552671")
    try:
        v = await asyncio.to_thread(
            lambda: _twilio_client().verify.v2.services(TWILIO_VERIFY_SERVICE)
            .verifications.create(to=phone, channel="sms")
        )
        return {"status": v.status}
    except Exception as e:
        logger.exception("twilio send error")
        raise HTTPException(status_code=502, detail=f"Could not send code: {e}")


@api_router.post("/auth/phone/verify")
async def phone_verify(body: PhoneVerifyIn):
    if not (TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN and TWILIO_VERIFY_SERVICE):
        raise HTTPException(status_code=503, detail="Phone login is not configured yet.")
    phone = body.phone.strip().replace(" ", "")
    try:
        check = await asyncio.to_thread(
            lambda: _twilio_client().verify.v2.services(TWILIO_VERIFY_SERVICE)
            .verification_checks.create(to=phone, code=body.code.strip())
        )
    except Exception as e:
        logger.exception("twilio verify error")
        raise HTTPException(status_code=502, detail=f"Verification failed: {e}")
    if check.status != "approved":
        raise HTTPException(status_code=400, detail="Invalid or expired code.")

    existing = await db.users.find_one({"phone": phone}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id,
            "phone": phone,
            "email": None,
            "name": body.name or "Pet Parent",
            "picture": "",
            "premium": False,
            "created_at": now_ms(),
        })
    session_token = f"sess_{uuid.uuid4().hex}"
    await db.user_sessions.insert_one({
        "session_token": session_token,
        "user_id": user_id,
        "expires_at": now_dt() + timedelta(days=7),
        "created_at": now_dt(),
    })
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return {"session_token": session_token, "user": user}


# ----------------------------- Pets -----------------------------
FREE_SPECIES = {"Dog", "Cat"}
FREE_PET_LIMIT = 2


class PetIn(BaseModel):
    name: str
    species: str
    breed: Optional[str] = None
    gender: Optional[str] = None
    age: Optional[float] = None
    weight: Optional[float] = None
    photo: Optional[str] = None  # base64
    microchip: Optional[str] = None
    insurance_provider: Optional[str] = None
    insurance_policy: Optional[str] = None
    allergies: Optional[str] = None
    emergency_contact: Optional[str] = None
    emergency_phone: Optional[str] = None
    color: Optional[str] = None
    markings: Optional[str] = None


ACTIVITY_FIELDS = {
    "Feed": "last_fed_at", "Walk": "last_walked_at", "Play": "last_played_at",
    "Water": "last_water_change_at", "Litter": "last_litter_change_at",
    "Cage": "last_cage_clean_at", "Bedding": "last_bedding_change_at",
    "Mist": "last_misted_at",
}


@api_router.get("/pets")
async def list_pets(user=Depends(get_current_user)):
    pets = await db.pets.find({"owner_id": user["user_id"]}, {"_id": 0}).sort("created_at", 1).to_list(200)
    return pets


@api_router.post("/pets")
async def create_pet(body: PetIn, user=Depends(get_current_user)):
    count = await db.pets.count_documents({"owner_id": user["user_id"]})
    is_premium = user.get("premium", False)
    if not is_premium:
        if count >= FREE_PET_LIMIT:
            raise HTTPException(status_code=402, detail="Free limit reached. Upgrade to Premium for unlimited pets.")
        if body.species not in FREE_SPECIES:
            raise HTTPException(status_code=402, detail=f"{body.species} is a Premium species. Upgrade to unlock all animals.")
    pet = body.dict()
    pet["id"] = str(uuid.uuid4())
    pet["owner_id"] = user["user_id"]
    pet["created_at"] = now_ms()
    for f in ACTIVITY_FIELDS.values():
        pet[f] = None
    await db.pets.insert_one(pet)
    pet.pop("_id", None)
    return pet


@api_router.get("/pets/{pet_id}")
async def get_pet(pet_id: str, user=Depends(get_current_user)):
    pet = await db.pets.find_one({"id": pet_id, "owner_id": user["user_id"]}, {"_id": 0})
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found")
    return pet


@api_router.put("/pets/{pet_id}")
async def update_pet(pet_id: str, body: Dict[str, Any], user=Depends(get_current_user)):
    body.pop("id", None); body.pop("owner_id", None); body.pop("_id", None)
    res = await db.pets.update_one({"id": pet_id, "owner_id": user["user_id"]}, {"$set": body})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Pet not found")
    return await db.pets.find_one({"id": pet_id}, {"_id": 0})


@api_router.delete("/pets/{pet_id}")
async def delete_pet(pet_id: str, user=Depends(get_current_user)):
    await db.pets.delete_one({"id": pet_id, "owner_id": user["user_id"]})
    await db.activity_logs.delete_many({"pet_id": pet_id})
    await db.weight_history.delete_many({"pet_id": pet_id})
    await db.medications.delete_many({"pet_id": pet_id})
    await db.appointments.delete_many({"pet_id": pet_id})
    await db.training.delete_many({"pet_id": pet_id})
    await db.pet_media.delete_many({"pet_id": pet_id})
    return {"ok": True}


# ----------------------------- Activities -----------------------------
class ActivityIn(BaseModel):
    pet_id: str
    activity: str
    duration: Optional[float] = None
    distance: Optional[float] = None
    amount: Optional[str] = None
    food_type: Optional[str] = None
    water_amount: Optional[str] = None
    notes: Optional[str] = None


@api_router.post("/activities")
async def log_activity(body: ActivityIn, user=Depends(get_current_user)):
    pet = await db.pets.find_one({"id": body.pet_id, "owner_id": user["user_id"]})
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found")
    log = body.dict()
    log["id"] = str(uuid.uuid4())
    log["timestamp"] = now_ms()
    await db.activity_logs.insert_one(log)
    field = ACTIVITY_FIELDS.get(body.activity)
    if field:
        await db.pets.update_one({"id": body.pet_id}, {"$set": {field: log["timestamp"]}})
    log.pop("_id", None)
    return log


@api_router.get("/activities/{pet_id}")
async def list_activities(pet_id: str, user=Depends(get_current_user)):
    logs = await db.activity_logs.find({"pet_id": pet_id}, {"_id": 0}).sort("timestamp", -1).to_list(200)
    return logs


# ----------------------------- Weight -----------------------------
class WeightIn(BaseModel):
    pet_id: str
    weight: float
    notes: Optional[str] = None


@api_router.post("/weights")
async def add_weight(body: WeightIn, user=Depends(get_current_user)):
    entry = body.dict()
    entry["id"] = str(uuid.uuid4())
    entry["date"] = now_ms()
    await db.weight_history.insert_one(entry)
    await db.pets.update_one({"id": body.pet_id, "owner_id": user["user_id"]}, {"$set": {"weight": body.weight}})
    entry.pop("_id", None)
    return entry


@api_router.get("/weights/{pet_id}")
async def list_weights(pet_id: str, user=Depends(get_current_user)):
    return await db.weight_history.find({"pet_id": pet_id}, {"_id": 0}).sort("date", 1).to_list(200)


# ----------------------------- Medications -----------------------------
class MedIn(BaseModel):
    pet_id: str
    name: str
    dosage: Optional[str] = ""
    frequency: Optional[str] = ""
    active: bool = True
    notes: Optional[str] = None


@api_router.post("/medications")
async def add_med(body: MedIn, user=Depends(get_current_user)):
    m = body.dict()
    m["id"] = str(uuid.uuid4())
    m["created_at"] = now_ms()
    await db.medications.insert_one(m)
    m.pop("_id", None)
    return m


@api_router.get("/medications/{pet_id}")
async def list_meds(pet_id: str, user=Depends(get_current_user)):
    return await db.medications.find({"pet_id": pet_id}, {"_id": 0}).sort("created_at", -1).to_list(200)


@api_router.delete("/medications/{med_id}")
async def del_med(med_id: str, user=Depends(get_current_user)):
    await db.medications.delete_one({"id": med_id})
    return {"ok": True}


KNOWN_INTERACTIONS = {
    'metformin': [{'interacts': ['nsaids', 'ibuprofen', 'carprofen', 'meloxicam'], 'severity': 'caution', 'reason': 'NSAIDs may reduce renal clearance of metformin, increasing risk of lactic acidosis.'}],
    'furosemide': [{'interacts': ['nsaids', 'ibuprofen', 'carprofen'], 'severity': 'caution', 'reason': 'NSAIDs may reduce diuretic effectiveness and increase dehydration risk.'}],
    'phenobarbital': [{'interacts': ['griseofulvin'], 'severity': 'caution', 'reason': 'May reduce anticonvulsant effectiveness.'}],
    'prednisone': [{'interacts': ['nsaids', 'ibuprofen', 'carprofen', 'meloxicam'], 'severity': 'danger', 'reason': 'Combining corticosteroids with NSAIDs significantly increases risk of GI ulcers and bleeding.'}],
    'prednisolone': [{'interacts': ['nsaids', 'ibuprofen', 'carprofen', 'meloxicam'], 'severity': 'danger', 'reason': 'Combining corticosteroids with NSAIDs significantly increases risk of GI ulcers and bleeding.'}],
    'amoxicillin': [{'interacts': ['doxycycline'], 'severity': 'caution', 'reason': 'May have antagonistic effects when used together.'}],
    'enrofloxacin': [{'interacts': ['doxycycline', 'sucralfate', 'antacids'], 'severity': 'caution', 'reason': 'Divalent cations and sucralfate reduce absorption. Space doses 2 hours apart.'}],
    'methimazole': [{'interacts': ['nsaids'], 'severity': 'caution', 'reason': 'May affect thyroid hormone levels and NSAID metabolism.'}],
    'gabapentin': [{'interacts': ['tramadol', 'opioids'], 'severity': 'caution', 'reason': 'May increase sedation. Monitor for excessive drowsiness.'}],
    'tramadol': [{'interacts': ['selegiline', 'maoi'], 'severity': 'danger', 'reason': 'Risk of serotonin syndrome with MAOIs.'}],
    'apoquel': [{'interacts': ['cyclosporine'], 'severity': 'caution', 'reason': 'Immunomodulators combined may increase infection risk.'}],
    'clavamox': [{'interacts': ['doxycycline'], 'severity': 'caution', 'reason': 'May have antagonistic effects.'}],
}


class InteractionCheck(BaseModel):
    current_meds: List[str]
    new_med: str


@api_router.post("/medications/check")
async def check_interactions(body: InteractionCheck):
    new_med = body.new_med.lower().strip()
    if not new_med:
        return {"severity": "safe", "message": "Enter a medication name to check."}
    current = [m.lower().strip() for m in body.current_meds]
    interactions = KNOWN_INTERACTIONS.get(new_med)
    if not interactions:
        match = next((k for k in KNOWN_INTERACTIONS if new_med in k or k in new_med), None)
        interactions = KNOWN_INTERACTIONS.get(match) if match else None
    if interactions:
        for inter in interactions:
            conflict = next((c for c in current if any(i in c or c in i for i in inter['interacts'])), None)
            if conflict:
                sev = inter['severity']
                msg = (f"DANGER: {body.new_med} has a serious interaction with a current medication!"
                       if sev == 'danger' else f"CAUTION: {body.new_med} may interact with a current medication.")
                return {"severity": sev, "message": msg,
                        "details": f"{inter['reason']}\n\nConsult your veterinarian before administering {body.new_med}."}
    # Reverse lookup: a current medication may be the key that interacts with new_med
    for c in current:
        entry = KNOWN_INTERACTIONS.get(c)
        if not entry:
            match = next((k for k in KNOWN_INTERACTIONS if c in k or k in c), None)
            entry = KNOWN_INTERACTIONS.get(match) if match else None
        if not entry:
            continue
        for inter in entry:
            if any(i in new_med or new_med in i for i in inter['interacts']):
                sev = inter['severity']
                msg = (f"DANGER: {body.new_med} has a serious interaction with a current medication!"
                       if sev == 'danger' else f"CAUTION: {body.new_med} may interact with a current medication.")
                return {"severity": sev, "message": msg,
                        "details": f"{inter['reason']}\n\nConsult your veterinarian before administering {body.new_med}."}
    return {"severity": "safe",
            "message": f"No known interactions found between {body.new_med} and your pet's current medications.",
            "details": "This checker covers common veterinary medications. Always consult your vet before starting new medications."}


# ----------------------------- Appointments -----------------------------
class ApptIn(BaseModel):
    pet_id: str
    title: str
    type: Optional[str] = "vet"
    date: int  # ms
    notes: Optional[str] = None


@api_router.post("/appointments")
async def add_appt(body: ApptIn, user=Depends(get_current_user)):
    a = body.dict()
    a["id"] = str(uuid.uuid4())
    await db.appointments.insert_one(a)
    a.pop("_id", None)
    return a


@api_router.get("/appointments/{pet_id}")
async def list_appts(pet_id: str, user=Depends(get_current_user)):
    return await db.appointments.find({"pet_id": pet_id}, {"_id": 0}).sort("date", 1).to_list(200)


@api_router.delete("/appointments/{appt_id}")
async def del_appt(appt_id: str, user=Depends(get_current_user)):
    await db.appointments.delete_one({"id": appt_id})
    return {"ok": True}


# ----------------------------- Training -----------------------------
class TrainIn(BaseModel):
    pet_id: str
    skill: str
    level: int = 0  # 0-100 progress


@api_router.post("/training")
async def add_training(body: TrainIn, user=Depends(get_current_user)):
    existing = await db.training.find_one({"pet_id": body.pet_id, "skill": body.skill})
    if existing:
        await db.training.update_one({"id": existing["id"]}, {"$set": {"level": body.level}})
        return await db.training.find_one({"id": existing["id"]}, {"_id": 0})
    t = body.dict()
    t["id"] = str(uuid.uuid4())
    await db.training.insert_one(t)
    t.pop("_id", None)
    return t


@api_router.get("/training/{pet_id}")
async def list_training(pet_id: str, user=Depends(get_current_user)):
    return await db.training.find({"pet_id": pet_id}, {"_id": 0}).to_list(200)


@api_router.delete("/training/{tid}")
async def del_training(tid: str, user=Depends(get_current_user)):
    await db.training.delete_one({"id": tid})
    return {"ok": True}


# ----------------------------- Sparky AI Chat -----------------------------
SPARKY_SYSTEM = (
    "You are Sparky, a warm, upbeat, and knowledgeable pet-care assistant inside the StatPaw app. "
    "You help pet owners with feeding, training, grooming, behavior, and general health questions for dogs, cats, "
    "and other companion animals. Give concise, practical, friendly answers. Use simple language and occasional emojis. "
    "IMPORTANT: You are not a veterinarian. For any emergency, serious symptom, medication, or diagnosis question, "
    "clearly advise the owner to consult a licensed veterinarian. Never provide specific drug dosages."
)


class ChatIn(BaseModel):
    message: str
    session_id: Optional[str] = None


@api_router.post("/sparky/chat")
async def sparky_chat(body: ChatIn, user=Depends(get_current_user)):
    session_id = body.session_id or f"{user['user_id']}_default"
    # load history for context
    history = await db.chat_messages.find(
        {"session_id": session_id}, {"_id": 0}
    ).sort("ts", 1).to_list(50)

    await db.chat_messages.insert_one({
        "id": str(uuid.uuid4()), "session_id": session_id, "role": "user",
        "content": body.message, "ts": now_ms(),
    })

    chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=session_id, system_message=SPARKY_SYSTEM).with_model("openai", "gpt-5.5")
    # rebuild prior context into the system so multi-turn works across requests
    context = "\n".join([f"{m['role']}: {m['content']}" for m in history[-10:]])

    async def gen():
        full = ""
        prompt = body.message
        if context:
            prompt = f"Conversation so far:\n{context}\n\nUser: {body.message}"
        try:
            from emergentintegrations.llm.chat import TextDelta, StreamDone
            async for ev in chat.stream_message(UserMessage(text=prompt)):
                if isinstance(ev, TextDelta):
                    full += ev.content
                    yield ev.content
                elif isinstance(ev, StreamDone):
                    break
        except Exception as e:
            logger.exception("sparky stream error")
            if not full:
                yield "Sorry, I had trouble responding. Please try again."
        await db.chat_messages.insert_one({
            "id": str(uuid.uuid4()), "session_id": session_id, "role": "assistant",
            "content": full, "ts": now_ms(),
        })

    return StreamingResponse(gen(), media_type="text/plain",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@api_router.get("/sparky/history")
async def sparky_history(user=Depends(get_current_user)):
    session_id = f"{user['user_id']}_default"
    return await db.chat_messages.find({"session_id": session_id}, {"_id": 0}).sort("ts", 1).to_list(200)


@api_router.delete("/sparky/history")
async def clear_sparky(user=Depends(get_current_user)):
    await db.chat_messages.delete_many({"session_id": f"{user['user_id']}_default"})
    return {"ok": True}


# ----------------------------- Media & Documents (GridFS) -----------------------------
import io
from bson import ObjectId

ALLOWED_MEDIA = {"image/jpeg", "image/png", "image/webp", "image/heic", "application/pdf"}
MAX_MEDIA_BYTES = 15 * 1024 * 1024


async def _user_from_token_value(token: Optional[str]) -> Optional[Dict[str, Any]]:
    if not token:
        return None
    session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session:
        return None
    return await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})


@api_router.post("/media/upload")
async def upload_media(
    file: UploadFile = File(...),
    pet_id: str = Form(...),
    kind: str = Form("document"),
    title: Optional[str] = Form(None),
    user=Depends(get_current_user),
):
    pet = await db.pets.find_one({"id": pet_id, "owner_id": user["user_id"]})
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found")
    ct = file.content_type or "application/octet-stream"
    if ct not in ALLOWED_MEDIA:
        raise HTTPException(status_code=400, detail="Only images and PDF files are allowed.")
    blob = await file.read()
    if len(blob) > MAX_MEDIA_BYTES:
        raise HTTPException(status_code=413, detail="File too large (max 15MB).")
    gid = await gridfs_bucket.upload_from_stream(
        file.filename or "upload",
        io.BytesIO(blob),
        metadata={"content_type": ct, "pet_id": pet_id, "owner_id": user["user_id"]},
    )
    media_id = str(uuid.uuid4())
    doc = {
        "id": media_id,
        "gridfs_id": str(gid),
        "pet_id": pet_id,
        "owner_id": user["user_id"],
        "kind": kind,
        "title": title or file.filename or "Document",
        "original_name": file.filename,
        "content_type": ct,
        "size": len(blob),
        "created_at": now_ms(),
    }
    await db.pet_media.insert_one(doc)
    doc.pop("_id", None)
    doc["url"] = f"/api/media/{media_id}"
    return doc


@api_router.get("/pets/{pet_id}/media")
async def list_media(pet_id: str, user=Depends(get_current_user)):
    items = await db.pet_media.find({"pet_id": pet_id, "owner_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    for it in items:
        it["url"] = f"/api/media/{it['id']}"
    return items


@api_router.get("/media/{media_id}")
async def get_media(
    media_id: str,
    authorization: Optional[str] = Header(None),
    token: Optional[str] = Query(None),
):
    bearer = authorization.split(" ", 1)[1] if authorization and authorization.startswith("Bearer ") else None
    user = await _user_from_token_value(bearer or token)
    if not user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    doc = await db.pet_media.find_one({"id": media_id, "owner_id": user["user_id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    stream = await gridfs_bucket.open_download_stream(ObjectId(doc["gridfs_id"]))
    data = await stream.read()
    return StreamingResponse(
        io.BytesIO(data),
        media_type=doc["content_type"],
        headers={"Content-Disposition": f'inline; filename="{doc.get("original_name") or "file"}"'},
    )


@api_router.delete("/media/{media_id}")
async def delete_media(media_id: str, user=Depends(get_current_user)):
    doc = await db.pet_media.find_one({"id": media_id, "owner_id": user["user_id"]})
    if doc:
        try:
            await gridfs_bucket.delete(ObjectId(doc["gridfs_id"]))
        except Exception:
            pass
        await db.pet_media.delete_one({"id": media_id})
    return {"ok": True}


@api_router.post("/reminders/email")
async def send_reminder_email_endpoint(user=Depends(get_current_user)):
    """Emails the signed-in user a summary of overdue care and upcoming appointments."""
    if not user.get("email"):
        raise HTTPException(status_code=400, detail="No email on file for this account.")
    pets = await db.pets.find({"owner_id": user["user_id"]}, {"_id": 0}).to_list(200)
    checks = [("Feed", "last_fed_at", 12), ("Walk", "last_walked_at", 12), ("Play", "last_played_at", 12),
              ("Water", "last_water_change_at", 24), ("Litter", "last_litter_change_at", 24), ("Clean", "last_cage_clean_at", 24)]
    overdue_lines = []
    for p in pets:
        for label, field, hours in checks:
            ts = p.get(field)
            if ts and (now_ms() - ts) > hours * 3600000:
                overdue_lines.append(f"<li>{p['name']}: <b>{label}</b> overdue</li>")
    pet_ids = [p["id"] for p in pets]
    appts = await db.appointments.find({"pet_id": {"$in": pet_ids}, "date": {"$gte": now_ms()}}, {"_id": 0}).sort("date", 1).to_list(50)
    appt_lines = [f"<li>{a['title']} — {datetime.fromtimestamp(a['date']/1000, tz=timezone.utc).strftime('%b %d, %Y')}</li>" for a in appts[:10]]
    body = ""
    body += f"<p><b>Overdue care:</b></p><ul>{''.join(overdue_lines)}</ul>" if overdue_lines else "<p>✅ No overdue care — great job!</p>"
    body += f"<p><b>Upcoming appointments:</b></p><ul>{''.join(appt_lines)}</ul>" if appt_lines else ""
    await send_email(user["email"], "🐾 Your StatPaw care reminder", _wrap_email("Care reminder", body), kind="reminder")
    return {"ok": True, "sent": bool(RESEND_API_KEY)}


# ----------------------------- Stats / Gamification -----------------------------
@api_router.get("/stats")
async def get_stats(user=Depends(get_current_user)):
    pets = await db.pets.find({"owner_id": user["user_id"]}, {"id": 1, "_id": 0}).to_list(200)
    pet_ids = [p["id"] for p in pets]
    if not pet_ids:
        return {"streak": 0, "weekly": {}, "totals": {}, "badges": [], "total_activities": 0}
    logs = await db.activity_logs.find({"pet_id": {"$in": pet_ids}}, {"_id": 0}).to_list(5000)
    week_ago = now_ms() - 7 * 86400000
    weekly: Dict[str, int] = {}
    totals: Dict[str, int] = {}
    day_set = set()
    for l in logs:
        act = l.get("activity", "?")
        totals[act] = totals.get(act, 0) + 1
        ts = l.get("timestamp", 0)
        if ts >= week_ago:
            weekly[act] = weekly.get(act, 0) + 1
        day_set.add(datetime.fromtimestamp(ts / 1000, tz=timezone.utc).date().toordinal())
    # streak: consecutive days ending today/yesterday
    today = datetime.now(timezone.utc).date().toordinal()
    streak = 0
    cursor = today if today in day_set else (today - 1 if (today - 1) in day_set else None)
    if cursor is not None:
        while cursor in day_set:
            streak += 1
            cursor -= 1
    fed = totals.get("Feed", 0)
    walked = totals.get("Walk", 0)
    total_activities = sum(totals.values())
    badges = []
    if len(pet_ids) >= 1:
        badges.append({"id": "pet-parent", "icon": "🐾", "label": "Pet Parent"})
    if fed >= 5:
        badges.append({"id": "well-fed", "icon": "🍽️", "label": "Well Fed"})
    if walked >= 10:
        badges.append({"id": "walker", "icon": "🚶", "label": "Walker"})
    if streak >= 3:
        badges.append({"id": "on-a-roll", "icon": "🔥", "label": "On a Roll"})
    if total_activities >= 50:
        badges.append({"id": "super-carer", "icon": "🌟", "label": "Super Carer"})
    return {"streak": streak, "weekly": weekly, "totals": totals, "badges": badges, "total_activities": total_activities}


# ----------------------------- Explore / Knowledge base -----------------------------
EXPLORE_GUIDES = [
    {"id": "dog-nutrition", "category": "Dogs", "title": "Complete Dog Nutrition Guide", "premium": False,
     "image": "https://images.pexels.com/photos/7516801/pexels-photo-7516801.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
     "summary": "How much and how often to feed your dog by age and size.",
     "body": "Puppies (2-6 months) need 3-4 meals a day. Adult dogs do well on 2 meals daily. Portion by weight: roughly 2-3% of body weight in quality food. Always provide fresh water. Avoid chocolate, grapes, xylitol, onions and garlic — these are toxic."},
    {"id": "cat-care", "category": "Cats", "title": "Indoor Cat Care Essentials", "premium": False,
     "image": "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=800",
     "summary": "Litter, enrichment, and feeding for a happy indoor cat.",
     "body": "Scoop the litter box daily and fully change weekly. Cats need vertical space and daily play. Feed measured portions to prevent obesity. Fresh water fountains encourage hydration."},
    {"id": "puppy-training", "category": "Training", "title": "Puppy Training 101", "premium": False,
     "image": "https://images.unsplash.com/photo-1601758228041-f3b2795255f1?w=800",
     "summary": "Positive reinforcement basics for a well-behaved pup.",
     "body": "Use reward-based training with small treats. Keep sessions short (5-10 min). Teach sit, stay, come. Consistency and timing of the reward are key. Never punish — redirect instead."},
    {"id": "vaccine-schedule", "category": "Health", "title": "Vaccination Schedule", "premium": True,
     "image": "https://images.pexels.com/photos/7468978/pexels-photo-7468978.jpeg",
     "summary": "Core vaccine timelines for dogs and cats.",
     "body": "Core puppy vaccines start at 6-8 weeks, boostered every 3-4 weeks until 16 weeks. Rabies typically at 12-16 weeks. Adults need regular boosters — confirm exact schedule with your vet."},
    {"id": "bird-basics", "category": "Birds", "title": "Pet Bird Basics", "premium": True,
     "image": "https://images.unsplash.com/photo-1552728089-57bdde30beb3?w=800",
     "summary": "Diet, cage size and social needs for pet birds.",
     "body": "Birds need a varied diet beyond seeds — include pellets and fresh veg. Provide the largest cage possible and daily out-of-cage time. Birds are highly social and need interaction."},
    {"id": "senior-pet", "category": "Health", "title": "Caring for Senior Pets", "premium": True,
     "image": "https://images.unsplash.com/photo-1477884213360-7e9d7dcc1e48?w=800",
     "summary": "Joint care, diet and comfort for aging pets.",
     "body": "Senior pets benefit from softer bedding, joint supplements, and more frequent vet checks. Watch weight closely and adjust diet. Keep gentle daily exercise."},
]


@api_router.get("/explore")
async def explore():
    return EXPLORE_GUIDES


# ----------------------------- Stripe Payments -----------------------------
PREMIUM_AMOUNT = 5.0


class CheckoutIn(BaseModel):
    origin_url: str


@api_router.post("/payments/checkout")
async def create_checkout(body: CheckoutIn, request: Request, user=Depends(get_current_user)):
    host_url = str(request.base_url)
    webhook_url = f"{host_url}api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    success_url = f"{body.origin_url}/payment-success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{body.origin_url}/paywall"
    req = CheckoutSessionRequest(
        amount=PREMIUM_AMOUNT, currency="usd",
        success_url=success_url, cancel_url=cancel_url,
        metadata={"user_id": user["user_id"], "product": "premium_upgrade"},
    )
    session = await stripe_checkout.create_checkout_session(req)
    await db.payment_transactions.insert_one({
        "id": str(uuid.uuid4()),
        "session_id": session.session_id,
        "user_id": user["user_id"],
        "amount": PREMIUM_AMOUNT,
        "currency": "usd",
        "product": "premium_upgrade",
        "payment_status": "initiated",
        "created_at": now_ms(),
    })
    return {"url": session.url, "session_id": session.session_id}


@api_router.get("/payments/status/{session_id}")
async def payment_status(session_id: str, user=Depends(get_current_user)):
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY)
    status = await stripe_checkout.get_checkout_status(session_id)
    tx = await db.payment_transactions.find_one({"session_id": session_id})
    if tx and status.payment_status == "paid" and tx.get("payment_status") != "paid":
        await db.payment_transactions.update_one({"session_id": session_id}, {"$set": {"payment_status": "paid"}})
        await db.users.update_one({"user_id": tx["user_id"]}, {"$set": {"premium": True}})
        await _send_receipt(tx["user_id"], "Card")
    is_premium = (await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0})).get("premium", False)
    return {"status": status.status, "payment_status": status.payment_status, "premium": is_premium}


@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    sig = request.headers.get("Stripe-Signature")
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY)
    try:
        event = await stripe_checkout.handle_webhook(body, sig)
    except Exception as e:
        logger.exception("webhook error")
        return {"ok": False}
    if event.payment_status == "paid" and event.session_id:
        tx = await db.payment_transactions.find_one({"session_id": event.session_id})
        if tx:
            await db.payment_transactions.update_one({"session_id": event.session_id}, {"$set": {"payment_status": "paid"}})
            await db.users.update_one({"user_id": tx["user_id"]}, {"$set": {"premium": True}})
    return {"ok": True}


# ----------------------------- PayPal Payments -----------------------------
from fastapi.responses import HTMLResponse
from urllib.parse import quote, unquote


async def paypal_access_token() -> str:
    async with httpx.AsyncClient() as hc:
        r = await hc.post(
            f"{PAYPAL_BASE}/v1/oauth2/token",
            data={"grant_type": "client_credentials"},
            auth=(PAYPAL_CLIENT_ID, PAYPAL_SECRET),
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
    if r.status_code != 200:
        logger.error("paypal token error %s %s", r.status_code, r.text)
        raise HTTPException(status_code=502, detail="PayPal auth failed. Check credentials.")
    return r.json()["access_token"]


class PayPalCreateIn(BaseModel):
    redirect_uri: str


@api_router.post("/payments/paypal/create")
async def paypal_create(body: PayPalCreateIn, request: Request, user=Depends(get_current_user)):
    if not PAYPAL_CLIENT_ID or not PAYPAL_SECRET:
        raise HTTPException(status_code=503, detail="PayPal is not configured yet.")
    token = await paypal_access_token()
    host_url = str(request.base_url)  # e.g. https://host/
    return_bridge = f"{host_url}api/payments/paypal/return?rt={quote(body.redirect_uri, safe='')}"
    cancel_bridge = f"{host_url}api/payments/paypal/return?rt={quote(body.redirect_uri, safe='')}&cancel=1"
    async with httpx.AsyncClient() as hc:
        r = await hc.post(
            f"{PAYPAL_BASE}/v2/checkout/orders",
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
            json={
                "intent": "CAPTURE",
                "purchase_units": [{
                    "reference_id": user["user_id"],
                    "description": "StatPaw Premium Upgrade",
                    "amount": {"currency_code": "USD", "value": f"{PREMIUM_AMOUNT:.2f}"},
                }],
                "application_context": {
                    "brand_name": "StatPaw",
                    "user_action": "PAY_NOW",
                    "return_url": return_bridge,
                    "cancel_url": cancel_bridge,
                },
            },
        )
    if r.status_code not in (200, 201):
        logger.error("paypal create error %s %s", r.status_code, r.text)
        raise HTTPException(status_code=502, detail="Could not create PayPal order.")
    data = r.json()
    order_id = data["id"]
    approve_url = next((l["href"] for l in data.get("links", []) if l["rel"] == "approve"), None)
    await db.payment_transactions.insert_one({
        "id": str(uuid.uuid4()),
        "session_id": order_id,
        "provider": "paypal",
        "user_id": user["user_id"],
        "amount": PREMIUM_AMOUNT,
        "currency": "usd",
        "product": "premium_upgrade",
        "payment_status": "initiated",
        "created_at": now_ms(),
    })
    return {"approve_url": approve_url, "order_id": order_id}


@api_router.get("/payments/paypal/return", response_class=HTMLResponse)
async def paypal_return(request: Request):
    params = request.query_params
    rt = unquote(params.get("rt", ""))
    order_id = params.get("token", "")
    cancelled = params.get("cancel", "")
    sep = "&" if "?" in rt else "?"
    if cancelled:
        target = f"{rt}{sep}paypal_cancel=1"
    else:
        target = f"{rt}{sep}provider=paypal&order_id={order_id}"
    html = f"""<!DOCTYPE html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Returning to StatPaw…</title>
<script>window.location.replace({target!r});</script>
</head><body style="font-family:-apple-system,sans-serif;text-align:center;padding-top:80px;color:#5C574F;">
<p>Returning to StatPaw…</p>
<p><a href="{target}" style="color:#FF7A59;font-weight:bold;">Tap here if not redirected</a></p>
</body></html>"""
    return HTMLResponse(content=html)


class PayPalCaptureIn(BaseModel):
    order_id: str


@api_router.post("/payments/paypal/capture")
async def paypal_capture(body: PayPalCaptureIn, user=Depends(get_current_user)):
    if not PAYPAL_CLIENT_ID or not PAYPAL_SECRET:
        raise HTTPException(status_code=503, detail="PayPal is not configured yet.")
    token = await paypal_access_token()
    async with httpx.AsyncClient() as hc:
        r = await hc.post(
            f"{PAYPAL_BASE}/v2/checkout/orders/{body.order_id}/capture",
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
        )
    data = r.json() if r.content else {}
    status = data.get("status", "")
    if r.status_code in (200, 201) and status == "COMPLETED":
        tx = await db.payment_transactions.find_one({"session_id": body.order_id})
        if tx and tx.get("payment_status") != "paid":
            await db.payment_transactions.update_one({"session_id": body.order_id}, {"$set": {"payment_status": "paid"}})
            await db.users.update_one({"user_id": tx["user_id"]}, {"$set": {"premium": True}})
            await _send_receipt(tx["user_id"], "PayPal")
        return {"status": "COMPLETED", "premium": True}
    logger.error("paypal capture not completed %s %s", r.status_code, r.text)
    is_premium = (await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0})).get("premium", False)
    return {"status": status or "PENDING", "premium": is_premium}


@api_router.get("/")
async def root():
    return {"message": "StatPaw API"}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    # email/phone are optional depending on login method -> sparse unique
    async def ensure_index(coll, keys, **opts):
        try:
            await coll.create_index(keys, **opts)
        except Exception:
            try:
                name = await coll.create_index(keys)  # find existing
            except Exception:
                return
            try:
                await coll.drop_index(name)
                await coll.create_index(keys, **opts)
            except Exception:
                logger.warning("could not recreate index on %s", keys)

    await ensure_index(db.users, "email", unique=True, sparse=True)
    await ensure_index(db.users, "phone", unique=True, sparse=True)
    await db.users.create_index("user_id", unique=True)
    await db.user_sessions.create_index("session_token", unique=True)
    await db.user_sessions.create_index("expires_at", expireAfterSeconds=0)
    await db.pets.create_index("owner_id")
    await db.pet_media.create_index("pet_id")


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
