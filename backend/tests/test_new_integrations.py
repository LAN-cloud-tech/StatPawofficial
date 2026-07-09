"""Tests for iteration-3 new integrations: PayPal, Twilio phone auth, Resend email, GridFS media."""
import os
import io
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


_UNSET = object()

def _seed_user(premium=False, email=_UNSET):
    async def _do():
        cli = AsyncIOMotorClient(MONGO_URL)
        db = cli[DB_NAME]
        uid = f"user_TEST_{uuid.uuid4().hex[:10]}"
        tok = f"tok_TEST_{uuid.uuid4().hex}"
        u = {
            "user_id": uid,
            "name": "Test User",
            "premium": premium,
            "created_at": int(datetime.now(timezone.utc).timestamp() * 1000),
        }
        if email is _UNSET:
            u["email"] = f"TEST_{uid}@example.com"
        elif email is not None:
            u["email"] = email
        # else: omit email entirely
        await db.users.insert_one(u)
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
        await db.pet_media.delete_many({"owner_id": uid})
        await db.payment_transactions.delete_many({"user_id": uid})
        cli.close()
    asyncio.new_event_loop().run_until_complete(_do())


@pytest.fixture(scope="module")
def user_session():
    uid, tok = _seed_user(False)
    h = {"Authorization": f"Bearer {tok}"}
    yield uid, tok, h
    _cleanup(uid)


@pytest.fixture
def pet_id(user_session):
    uid, tok, h = user_session
    hj = {**h, "Content-Type": "application/json"}
    r = requests.post(f"{API}/pets", headers=hj, json={"name": "MediaPet", "species": "Dog"})
    pid = r.json()["id"]
    yield pid
    requests.delete(f"{API}/pets/{pid}", headers=h)


# =================== PayPal (sandbox, real keys) ===================
class TestPayPal:
    def test_paypal_create_returns_approve_url(self, user_session):
        uid, tok, h = user_session
        r = requests.post(
            f"{API}/payments/paypal/create",
            headers={**h, "Content-Type": "application/json"},
            json={"redirect_uri": "statpaw://payment-success"},
            timeout=30,
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert "approve_url" in data and data["approve_url"], data
        assert "order_id" in data and data["order_id"], data
        assert "paypal.com" in data["approve_url"]

    def test_paypal_return_html_redirects_with_provider_and_order_id(self):
        # The return endpoint is public (no auth) — used as browser bridge
        order = "TESTORDER"
        redirect = "statpaw://payment-success"
        r = requests.get(
            f"{API}/payments/paypal/return",
            params={"rt": redirect, "token": order},
            timeout=15,
        )
        assert r.status_code == 200, r.text
        html = r.text
        assert "provider=paypal" in html, html
        assert order in html, html
        # window.location.replace exists
        assert "window.location.replace" in html

    def test_paypal_capture_on_bogus_order_does_not_crash(self, user_session):
        uid, tok, h = user_session
        r = requests.post(
            f"{API}/payments/paypal/capture",
            headers={**h, "Content-Type": "application/json"},
            json={"order_id": "BOGUS_ORDER_ID_1234"},
            timeout=30,
        )
        # Should NOT crash; either 200 with non-COMPLETED status or handled error
        assert r.status_code in (200, 400, 404, 422, 502), r.text
        if r.status_code == 200:
            data = r.json()
            assert data.get("status") != "COMPLETED"
            assert data.get("premium") in (False, None)


# =================== Twilio phone auth (unconfigured -> 503) ===================
class TestPhoneAuth:
    def test_phone_send_unconfigured_returns_503(self):
        r = requests.post(f"{API}/auth/phone/send", json={"phone": "+14155552671"})
        assert r.status_code == 503, r.text
        assert "not configured" in r.json().get("detail", "").lower()

    def test_phone_verify_unconfigured_returns_503(self):
        r = requests.post(
            f"{API}/auth/phone/verify",
            json={"phone": "+14155552671", "code": "123456"},
        )
        assert r.status_code == 503, r.text
        assert "not configured" in r.json().get("detail", "").lower()


# =================== Resend email (unconfigured -> ok, sent:false) ===================
class TestResendEmail:
    def test_reminder_email_skipped_when_unconfigured(self):
        # Seed user WITH email
        uid, tok = _seed_user(False, email=f"TEST_reminder_{uuid.uuid4().hex[:6]}@example.com")
        h = {"Authorization": f"Bearer {tok}"}
        try:
            r = requests.post(f"{API}/reminders/email", headers=h, timeout=15)
            assert r.status_code == 200, r.text
            data = r.json()
            assert data.get("ok") is True
            assert data.get("sent") is False
        finally:
            _cleanup(uid)

    def test_reminder_email_400_when_no_email_on_account(self):
        uid, tok = _seed_user(False, email=None)
        h = {"Authorization": f"Bearer {tok}"}
        try:
            r = requests.post(f"{API}/reminders/email", headers=h, timeout=15)
            assert r.status_code == 400, r.text
        finally:
            _cleanup(uid)


# =================== GridFS Media Upload / Download / Delete ===================
# Minimal 1x1 PNG bytes
_PNG_BYTES = bytes.fromhex(
    "89504E470D0A1A0A0000000D49484452000000010000000108060000001F15C489"
    "0000000A49444154789C6300010000000500010D0A2DB40000000049454E44AE426082"
)
_PDF_BYTES = b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"


class TestMedia:
    def test_media_upload_png(self, user_session, pet_id):
        uid, tok, h = user_session
        files = {"file": ("test.png", _PNG_BYTES, "image/png")}
        data = {"pet_id": pet_id, "kind": "image", "title": "Test PNG"}
        r = requests.post(f"{API}/media/upload", headers=h, files=files, data=data, timeout=20)
        assert r.status_code == 200, r.text
        j = r.json()
        assert "id" in j and "url" in j
        assert j["content_type"] == "image/png"
        assert j["url"].endswith(f"/api/media/{j['id']}")

    def test_media_upload_pdf(self, user_session, pet_id):
        uid, tok, h = user_session
        files = {"file": ("test.pdf", _PDF_BYTES, "application/pdf")}
        data = {"pet_id": pet_id, "kind": "document", "title": "Test PDF"}
        r = requests.post(f"{API}/media/upload", headers=h, files=files, data=data, timeout=20)
        assert r.status_code == 200, r.text
        assert r.json()["content_type"] == "application/pdf"

    def test_media_upload_rejects_text_plain(self, user_session, pet_id):
        uid, tok, h = user_session
        files = {"file": ("bad.txt", b"hello", "text/plain")}
        data = {"pet_id": pet_id, "kind": "document"}
        r = requests.post(f"{API}/media/upload", headers=h, files=files, data=data, timeout=20)
        assert r.status_code == 400, r.text

    def test_media_upload_pet_not_owned(self, user_session):
        uid, tok, h = user_session
        files = {"file": ("x.png", _PNG_BYTES, "image/png")}
        data = {"pet_id": "not-a-real-pet", "kind": "image"}
        r = requests.post(f"{API}/media/upload", headers=h, files=files, data=data, timeout=20)
        assert r.status_code == 404, r.text

    def test_media_list_and_download_and_delete_flow(self, user_session, pet_id):
        uid, tok, h = user_session
        # Upload
        files = {"file": ("flow.png", _PNG_BYTES, "image/png")}
        data = {"pet_id": pet_id, "kind": "image", "title": "Flow"}
        up = requests.post(f"{API}/media/upload", headers=h, files=files, data=data, timeout=20)
        assert up.status_code == 200
        mid = up.json()["id"]

        # List
        lst = requests.get(f"{API}/pets/{pet_id}/media", headers=h, timeout=15)
        assert lst.status_code == 200
        items = lst.json()
        assert any(it["id"] == mid for it in items)

        # Download with Bearer
        dw = requests.get(f"{API}/media/{mid}", headers=h, timeout=15)
        assert dw.status_code == 200, dw.text
        assert dw.headers.get("content-type", "").startswith("image/png")
        assert dw.content == _PNG_BYTES

        # Download with ?token=
        dw2 = requests.get(f"{API}/media/{mid}", params={"token": tok}, timeout=15)
        assert dw2.status_code == 200
        assert dw2.headers.get("content-type", "").startswith("image/png")
        assert dw2.content == _PNG_BYTES

        # Unauthorized (no bearer, no token)
        na = requests.get(f"{API}/media/{mid}", timeout=15)
        assert na.status_code == 401

        # Delete
        de = requests.delete(f"{API}/media/{mid}", headers=h, timeout=15)
        assert de.status_code == 200

        # Verify list no longer contains it
        lst2 = requests.get(f"{API}/pets/{pet_id}/media", headers=h, timeout=15).json()
        assert not any(it["id"] == mid for it in lst2)

        # GET after delete -> 404
        gone = requests.get(f"{API}/media/{mid}", headers=h, timeout=15)
        assert gone.status_code == 404


# =================== Regression: sparse email index -> two null-email users ===================
class TestSparseIndexes:
    def test_two_users_without_phone_no_dup_key(self):
        """Two Google-style users (email present, phone field absent) must NOT
        raise duplicate-key errors thanks to sparse-unique index on users.phone."""
        async def _make_two():
            cli = AsyncIOMotorClient(MONGO_URL)
            db = cli[DB_NAME]
            uid1 = f"user_TEST_{uuid.uuid4().hex[:10]}"
            uid2 = f"user_TEST_{uuid.uuid4().hex[:10]}"
            # Google-style: email present, no phone field
            await db.users.insert_one({
                "user_id": uid1, "email": f"TEST_g1_{uuid.uuid4().hex[:8]}@ex.com",
                "name": "GoogleA", "premium": False,
                "created_at": int(datetime.now(timezone.utc).timestamp() * 1000),
            })
            await db.users.insert_one({
                "user_id": uid2, "email": f"TEST_g2_{uuid.uuid4().hex[:8]}@ex.com",
                "name": "GoogleB", "premium": False,
                "created_at": int(datetime.now(timezone.utc).timestamp() * 1000),
            })
            cli.close()
            return uid1, uid2

        uid1, uid2 = asyncio.new_event_loop().run_until_complete(_make_two())
        try:
            async def _count():
                cli = AsyncIOMotorClient(MONGO_URL)
                db = cli[DB_NAME]
                n = await db.users.count_documents({"user_id": {"$in": [uid1, uid2]}})
                cli.close()
                return n
            n = asyncio.new_event_loop().run_until_complete(_count())
            assert n == 2
        finally:
            _cleanup(uid1)
            _cleanup(uid2)

    def test_two_phone_only_users_email_null_currently_conflicts(self):
        """POTENTIAL BUG: server.py sets email=None (null) for phone-verified users.
        MongoDB sparse index treats null as a value → second insert fails with
        DuplicateKeyError. Documents this behavior; if Twilio is enabled this MUST
        be fixed either by omitting the email field or by using a partialFilterExpression."""
        from pymongo.errors import DuplicateKeyError

        async def _try_two_null_emails():
            cli = AsyncIOMotorClient(MONGO_URL)
            db = cli[DB_NAME]
            uid1 = f"user_TEST_{uuid.uuid4().hex[:10]}"
            uid2 = f"user_TEST_{uuid.uuid4().hex[:10]}"
            base = {"name": "Phone", "premium": False,
                    "created_at": int(datetime.now(timezone.utc).timestamp() * 1000),
                    "email": None}
            await db.users.insert_one({**base, "user_id": uid1,
                                       "phone": f"+1888{uuid.uuid4().hex[:7]}"})
            try:
                await db.users.insert_one({**base, "user_id": uid2,
                                           "phone": f"+1888{uuid.uuid4().hex[:7]}"})
                cli.close()
                return uid1, uid2, None
            except DuplicateKeyError as e:
                cli.close()
                return uid1, uid2, str(e)

        uid1, uid2, err = asyncio.new_event_loop().run_until_complete(_try_two_null_emails())
        try:
            # This test documents the bug — we EXPECT a dup-key with the current
            # sparse index. If this ever passes without error, the bug has been
            # fixed and this xfail-style assertion should be updated.
            assert err is not None and "duplicate key" in err.lower(), (
                "Sparse index no longer conflicts on email=null — good, update test."
            )
        finally:
            _cleanup(uid1)
            _cleanup(uid2)
