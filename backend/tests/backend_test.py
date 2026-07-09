"""StatPaw backend API tests."""
import os
import uuid
import asyncio
from datetime import datetime, timezone, timedelta
from pathlib import Path

import pytest
import requests
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient

load_dotenv(Path(__file__).parent.parent / ".env")

load_dotenv("/app/frontend/.env")
BASE_URL = (os.environ.get("EXPO_BACKEND_URL") or os.environ["EXPO_PUBLIC_BACKEND_URL"]).rstrip("/")
API = f"{BASE_URL}/api"

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]


def _seed_user(premium=False):
    """Synchronously seed a test user + session via motor in a fresh loop."""
    async def _do():
        cli = AsyncIOMotorClient(MONGO_URL)
        db = cli[DB_NAME]
        uid = f"user_TEST_{uuid.uuid4().hex[:10]}"
        tok = f"tok_TEST_{uuid.uuid4().hex}"
        await db.users.insert_one({
            "user_id": uid,
            "email": f"TEST_{uid}@example.com",
            "name": "Test User",
            "premium": premium,
            "created_at": int(datetime.now(timezone.utc).timestamp() * 1000),
        })
        await db.user_sessions.insert_one({
            "session_token": tok,
            "user_id": uid,
            "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
            "created_at": datetime.now(timezone.utc),
        })
        cli.close()
        return uid, tok
    return asyncio.new_event_loop().run_until_complete(_do())


def _cleanup(uid):
    async def _do():
        cli = AsyncIOMotorClient(MONGO_URL)
        db = cli[DB_NAME]
        await db.users.delete_many({"user_id": uid})
        await db.user_sessions.delete_many({"user_id": uid})
        await db.pets.delete_many({"owner_id": uid})
        await db.chat_messages.delete_many({"session_id": f"{uid}_default"})
        await db.payment_transactions.delete_many({"user_id": uid})
        cli.close()
    asyncio.new_event_loop().run_until_complete(_do())


@pytest.fixture(scope="module")
def free_user():
    uid, tok = _seed_user(False)
    yield uid, tok, {"Authorization": f"Bearer {tok}", "Content-Type": "application/json"}
    _cleanup(uid)


@pytest.fixture(scope="module")
def premium_user():
    uid, tok = _seed_user(True)
    yield uid, tok, {"Authorization": f"Bearer {tok}", "Content-Type": "application/json"}
    _cleanup(uid)


# ---------------- Health / Auth ----------------
def test_root():
    r = requests.get(f"{API}/")
    assert r.status_code == 200
    assert r.json()["message"] == "StatPaw API"


def test_auth_me_no_token():
    r = requests.get(f"{API}/auth/me")
    assert r.status_code == 401


def test_auth_me_invalid_token():
    r = requests.get(f"{API}/auth/me", headers={"Authorization": "Bearer invalid"})
    assert r.status_code == 401


def test_auth_me_ok(free_user):
    uid, tok, h = free_user
    r = requests.get(f"{API}/auth/me", headers=h)
    assert r.status_code == 200, r.text
    assert r.json()["user_id"] == uid
    assert r.json()["premium"] is False


# ---------------- Pets ----------------
def test_pets_crud_and_limits(free_user):
    uid, tok, h = free_user
    # start empty
    r = requests.get(f"{API}/pets", headers=h)
    assert r.status_code == 200 and r.json() == []

    # create dog
    p1 = requests.post(f"{API}/pets", headers=h, json={"name": "Rex", "species": "Dog"})
    assert p1.status_code == 200, p1.text
    pet1 = p1.json()
    assert pet1["name"] == "Rex" and "id" in pet1 and "_id" not in pet1

    # create cat
    p2 = requests.post(f"{API}/pets", headers=h, json={"name": "Mia", "species": "Cat"})
    assert p2.status_code == 200

    # non-Dog/Cat should be 402 for free
    p3 = requests.post(f"{API}/pets", headers=h, json={"name": "Tweety", "species": "Bird"})
    assert p3.status_code == 402

    # 3rd pet even Dog exceeds limit
    p4 = requests.post(f"{API}/pets", headers=h, json={"name": "Buddy", "species": "Dog"})
    assert p4.status_code == 402

    pid = pet1["id"]
    g = requests.get(f"{API}/pets/{pid}", headers=h)
    assert g.status_code == 200 and g.json()["name"] == "Rex"

    u = requests.put(f"{API}/pets/{pid}", headers=h, json={"breed": "Lab"})
    assert u.status_code == 200 and u.json()["breed"] == "Lab"

    d = requests.delete(f"{API}/pets/{pid}", headers=h)
    assert d.status_code == 200
    # cleanup pet2
    requests.delete(f"{API}/pets/{pet2_id(h)}", headers=h) if False else None
    # delete remaining
    for p in requests.get(f"{API}/pets", headers=h).json():
        requests.delete(f"{API}/pets/{p['id']}", headers=h)


def pet2_id(h):
    return ""


def test_premium_allows_bird_and_more(premium_user):
    uid, tok, h = premium_user
    for sp in ["Dog", "Cat", "Bird"]:
        r = requests.post(f"{API}/pets", headers=h, json={"name": f"P_{sp}", "species": sp})
        assert r.status_code == 200, r.text
    # cleanup
    for p in requests.get(f"{API}/pets", headers=h).json():
        requests.delete(f"{API}/pets/{p['id']}", headers=h)


# ---------------- Activities / Weight / Meds / Appts / Training ----------------
@pytest.fixture
def pet(free_user):
    uid, tok, h = free_user
    r = requests.post(f"{API}/pets", headers=h, json={"name": "TestDog", "species": "Dog"})
    pid = r.json()["id"]
    yield pid, h
    requests.delete(f"{API}/pets/{pid}", headers=h)


def test_activity_updates_pet(pet):
    pid, h = pet
    r = requests.post(f"{API}/activities", headers=h, json={"pet_id": pid, "activity": "Feed"})
    assert r.status_code == 200
    lst = requests.get(f"{API}/activities/{pid}", headers=h).json()
    assert len(lst) == 1 and lst[0]["activity"] == "Feed"
    pet_now = requests.get(f"{API}/pets/{pid}", headers=h).json()
    assert pet_now["last_fed_at"] is not None


def test_weight(pet):
    pid, h = pet
    r = requests.post(f"{API}/weights", headers=h, json={"pet_id": pid, "weight": 25.5})
    assert r.status_code == 200
    lst = requests.get(f"{API}/weights/{pid}", headers=h).json()
    assert lst and lst[0]["weight"] == 25.5
    assert requests.get(f"{API}/pets/{pid}", headers=h).json()["weight"] == 25.5


def test_medications_and_check(pet):
    pid, h = pet
    r = requests.post(f"{API}/medications", headers=h, json={"pet_id": pid, "name": "Prednisone", "dosage": "5mg"})
    assert r.status_code == 200
    mid = r.json()["id"]
    assert requests.get(f"{API}/medications/{pid}", headers=h).json()[0]["name"] == "Prednisone"

    # interaction danger
    c = requests.post(f"{API}/medications/check", json={"current_meds": ["prednisone"], "new_med": "ibuprofen"})
    assert c.status_code == 200 and c.json()["severity"] == "danger"

    # safe
    c2 = requests.post(f"{API}/medications/check", json={"current_meds": ["vitamin"], "new_med": "xyzunknown"})
    assert c2.status_code == 200 and c2.json()["severity"] == "safe"

    requests.delete(f"{API}/medications/{mid}", headers=h)


def test_appointments(pet):
    pid, h = pet
    r = requests.post(f"{API}/appointments", headers=h,
                     json={"pet_id": pid, "title": "Checkup", "date": 1900000000000})
    assert r.status_code == 200
    aid = r.json()["id"]
    assert len(requests.get(f"{API}/appointments/{pid}", headers=h).json()) == 1
    assert requests.delete(f"{API}/appointments/{aid}", headers=h).status_code == 200


def test_training_upsert(pet):
    pid, h = pet
    r = requests.post(f"{API}/training", headers=h, json={"pet_id": pid, "skill": "Sit", "level": 30})
    assert r.status_code == 200
    tid = r.json()["id"]
    r2 = requests.post(f"{API}/training", headers=h, json={"pet_id": pid, "skill": "Sit", "level": 80})
    assert r2.status_code == 200 and r2.json()["level"] == 80
    assert len(requests.get(f"{API}/training/{pid}", headers=h).json()) == 1
    requests.delete(f"{API}/training/{tid}", headers=h)


# ---------------- Explore ----------------
def test_explore():
    r = requests.get(f"{API}/explore")
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list) and len(data) >= 3


# ---------------- Sparky AI ----------------
def test_sparky_chat_and_history(free_user):
    uid, tok, h = free_user
    r = requests.post(f"{API}/sparky/chat", headers=h,
                     json={"message": "Say hi in one short sentence."}, stream=True, timeout=60)
    assert r.status_code == 200
    text = ""
    for chunk in r.iter_content(chunk_size=None):
        if chunk:
            text += chunk.decode("utf-8", errors="ignore")
    assert len(text) > 0, "Sparky returned empty"
    # allow a moment for insert
    import time; time.sleep(1)
    hist = requests.get(f"{API}/sparky/history", headers=h).json()
    assert any(m["role"] == "user" for m in hist)
    assert any(m["role"] == "assistant" for m in hist)
    # clear
    assert requests.delete(f"{API}/sparky/history", headers=h).status_code == 200
    assert requests.get(f"{API}/sparky/history", headers=h).json() == []


# ---------------- Stripe ----------------
def test_stripe_checkout(free_user):
    uid, tok, h = free_user
    r = requests.post(f"{API}/payments/checkout", headers=h,
                     json={"origin_url": "https://example.com"})
    assert r.status_code == 200, r.text
    data = r.json()
    assert "url" in data and "session_id" in data
    assert data["url"].startswith("http")

    s = requests.get(f"{API}/payments/status/{data['session_id']}", headers=h)
    assert s.status_code == 200
    sd = s.json()
    assert "payment_status" in sd


# ---------------- Bidirectional interaction check ----------------
def test_interaction_bidirectional_and_unknown():
    # ordering A: prednisone current, ibuprofen new
    a = requests.post(f"{API}/medications/check",
                     json={"current_meds": ["prednisone"], "new_med": "ibuprofen"})
    assert a.status_code == 200 and a.json()["severity"] == "danger"
    # ordering B: ibuprofen current, prednisone new (reverse lookup)
    b = requests.post(f"{API}/medications/check",
                     json={"current_meds": ["ibuprofen"], "new_med": "prednisone"})
    assert b.status_code == 200 and b.json()["severity"] == "danger"
    # unknown combo -> safe
    u = requests.post(f"{API}/medications/check",
                     json={"current_meds": ["foobar"], "new_med": "bazqux"})
    assert u.status_code == 200 and u.json()["severity"] == "safe"


# ---------------- Photo & Profile fields on pets ----------------
def test_pet_photo_and_profile_fields(free_user):
    uid, tok, h = free_user
    # cleanup first to start fresh
    for p in requests.get(f"{API}/pets", headers=h).json():
        requests.delete(f"{API}/pets/{p['id']}", headers=h)
    photo_uri = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
    r = requests.post(f"{API}/pets", headers=h, json={
        "name": "Photodog", "species": "Dog", "photo": photo_uri,
        "breed": "Shiba", "age": 3, "gender": "Male",
        "microchip": "985141001234567", "allergies": "peanuts",
        "insurance_provider": "PetCo", "emergency_contact": "Jane",
        "emergency_phone": "555-0100",
    })
    assert r.status_code == 200, r.text
    pet = r.json()
    pid = pet["id"]
    assert pet["photo"] == photo_uri
    assert pet["microchip"] == "985141001234567"
    assert pet["allergies"] == "peanuts"

    # GET to verify persistence
    got = requests.get(f"{API}/pets/{pid}", headers=h).json()
    assert got["photo"] == photo_uri
    assert got["breed"] == "Shiba"
    assert got["gender"] == "Male"
    assert got["insurance_provider"] == "PetCo"
    assert got["emergency_contact"] == "Jane"
    assert got["emergency_phone"] == "555-0100"

    # PUT update photo + profile fields
    new_photo = "data:image/png;base64,AAAA"
    u = requests.put(f"{API}/pets/{pid}", headers=h, json={
        "photo": new_photo, "microchip": "999", "allergies": "none",
        "insurance_provider": "NewIns", "emergency_contact": "Bob",
        "emergency_phone": "555-0101", "breed": "Akita",
        "age": 4, "gender": "Female",
    })
    assert u.status_code == 200
    got2 = requests.get(f"{API}/pets/{pid}", headers=h).json()
    assert got2["photo"] == new_photo
    assert got2["microchip"] == "999"
    assert got2["breed"] == "Akita"
    assert got2["gender"] == "Female"
    assert got2["age"] == 4

    requests.delete(f"{API}/pets/{pid}", headers=h)


# ---------------- Stats / Gamification ----------------
def test_stats_no_pets_returns_zeros():
    uid, tok = _seed_user(False)
    h = {"Authorization": f"Bearer {tok}", "Content-Type": "application/json"}
    try:
        r = requests.get(f"{API}/stats", headers=h)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["streak"] == 0
        assert d["weekly"] == {}
        assert d["totals"] == {}
        assert d["badges"] == []
        assert d["total_activities"] == 0
    finally:
        _cleanup(uid)


def test_stats_with_activities_and_badges():
    uid, tok = _seed_user(False)
    h = {"Authorization": f"Bearer {tok}", "Content-Type": "application/json"}
    try:
        # create pet -> pet-parent badge
        p = requests.post(f"{API}/pets", headers=h, json={"name": "Statty", "species": "Dog"})
        pid = p.json()["id"]

        # log activities
        for _ in range(5):
            requests.post(f"{API}/activities", headers=h,
                         json={"pet_id": pid, "activity": "Feed"})
        for _ in range(2):
            requests.post(f"{API}/activities", headers=h,
                         json={"pet_id": pid, "activity": "Walk"})

        r = requests.get(f"{API}/stats", headers=h)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["total_activities"] >= 7
        assert d["totals"].get("Feed") == 5
        assert d["totals"].get("Walk") == 2
        assert d["weekly"].get("Feed") == 5
        assert d["streak"] >= 1

        badge_ids = {b["id"] for b in d["badges"]}
        assert "pet-parent" in badge_ids
        assert "well-fed" in badge_ids  # Feed>=5
    finally:
        _cleanup(uid)


# ---------------- Metro bundler regression (expo-image-picker fix) ----------------
@pytest.mark.parametrize("platform", ["web", "android"])
def test_metro_bundle_does_not_500(platform):
    url = ("http://localhost:3000/node_modules/expo-router/entry.bundle"
           f"?platform={platform}&dev=true&transform.routerRoot=app")
    r = requests.get(url, timeout=180)
    assert r.status_code == 200, f"Metro returned {r.status_code}: {r.text[:400]}"
    body = r.text[:500]
    assert body.startswith("var __BUNDLE_START_TIME__"), (
        f"Bundle didn't start with JS marker. First 400 chars: {body[:400]}"
    )
    assert "expo-image-picker" not in body or "Unable to resolve" not in r.text[:2000]


# ---------------- Logout ----------------
def test_logout_invalidates(free_user):
    # use separate user so we don't affect earlier tests order
    uid, tok = _seed_user(False)
    h = {"Authorization": f"Bearer {tok}", "Content-Type": "application/json"}
    assert requests.get(f"{API}/auth/me", headers=h).status_code == 200
    assert requests.post(f"{API}/auth/logout", headers=h).status_code == 200
    assert requests.get(f"{API}/auth/me", headers=h).status_code == 401
    _cleanup(uid)
