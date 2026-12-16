# Backend Fixes Required for Frontend Integration

This document outlines the required backend changes for the React frontend to function properly.

## Critical Issues

### 1. Missing User Router Registration

**Status:** ❌ CRITICAL

The user router is not included in `app/main.py`. This means login and user creation endpoints are unreachable.

**Fix:**

In `app/main.py`, add the user router import and registration:

```python
from app.routes import user  # Add this import

# In the router registration section, add:
app.include_router(user.router, prefix="/user")
```

**Current state:** User routes exist in `app/routes/user.py` but are not mounted.

**Impact:** Login will fail; frontend cannot authenticate users.

---

### 2. Missing CORS Configuration

**Status:** ⚠️ REQUIRED

The backend has no visible CORS handling. The frontend (running on `http://localhost:4173` by default) will receive CORS errors when calling the backend API.

**Fix:**

Add CORS middleware to `app/main.py`:

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:4173",
        "http://localhost:3000",
        "http://127.0.0.1:4173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

**Impact:** API calls from the frontend will fail with CORS errors.

---

## Recommended Enhancements

### 3. List/Read Endpoints

**Status:** 📋 RECOMMENDED

The frontend currently requires manual ID input because the backend lacks list endpoints. Adding these endpoints will improve UX significantly.

**Suggested endpoints:**

```python
# clients route
@router.get("/list")
def list_clients(db: Session = Depends(get_db)):
    clients = db.query(Client).all()
    return [{"id": c.id, "name": c.name, "email": c.email} for c in clients]

# plans route
@router.get("/list")
def list_plans(db: Session = Depends(get_db)):
    plans = db.query(Plan).all()
    return [{"id": p.id, "name": p.name, "price": p.price} for p in plans]

# subscriptions route
@router.get("/list")
def list_subscriptions(db: Session = Depends(get_db)):
    subs = db.query(Subscription).all()
    return [
        {
            "id": s.id,
            "client_id": s.client_id,
            "plan_id": s.plan_id,
            "status": s.status,
            "expires_at": s.expires_at.isoformat()
        }
        for s in subs
    ]

# Similar for payment_requests and projects
```

**Benefit:** Frontend can show dropdowns instead of requiring manual ID entry.

---

### 4. Token-Based Authentication

**Status:** 🔐 RECOMMENDED

The current login endpoint returns user info but doesn't provide a token. For secure API access, implement JWT tokens.

**Suggested approach:**

```python
from datetime import timedelta
from fastapi import Depends
from fastapi.security import HTTPBearer

# Generate token on login
@router.post("/login")
def login(username: str, password: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == username).first()
    if not user or not bcrypt.verify(password, user.password_hash):
        raise HTTPException(401, "Invalid credentials")
    
    token = create_access_token(
        data={"user_id": user.id, "client_id": user.client_id, "role": user.role},
        expires_delta=timedelta(hours=24)
    )
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user_id": user.id,
        "client_id": user.client_id,
        "role": user.role
    }

# Protect routes with token verification
async def get_current_user(token: str = Depends(HTTPBearer())):
    # Verify token and return user
    payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
    return payload
```

**Benefit:** More secure API access; allows stateless authentication.

---

### 5. Update/Delete Endpoints

**Status:** 🔄 OPTIONAL

Currently, only create endpoints exist. Add ability to update and delete resources.

**Suggested:**

```python
@router.put("/clients/{client_id}")
def update_client(client_id: int, name: str = None, email: str = None, db: Session = Depends(get_db)):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(404, "Client not found")
    if name:
        client.name = name
    if email:
        client.email = email
    db.commit()
    return {"message": "Client updated"}

@router.delete("/clients/{client_id}")
def delete_client(client_id: int, db: Session = Depends(get_db)):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(404, "Client not found")
    db.delete(client)
    db.commit()
    return {"message": "Client deleted"}
```

**Benefit:** Full CRUD operations instead of create-only.

---

### 6. Input Validation

**Status:** ✔️ OPTIONAL

Add Pydantic schemas for request body validation instead of string parameters.

**Example:**

```python
from pydantic import BaseModel, EmailStr

class ClientCreate(BaseModel):
    name: str
    email: EmailStr = None

@router.post("/create")
def create_client(payload: ClientCreate, db: Session = Depends(get_db)):
    client = Client(name=payload.name, email=payload.email)
    db.add(client)
    db.commit()
    db.refresh(client)
    return {"client_id": client.id, "name": client.name}
```

**Benefit:** Better validation and API documentation.

---

## Priority Checklist

- [ ] **CRITICAL:** Add user router to `app.include_router()` in `app/main.py`
- [ ] **CRITICAL:** Add CORS middleware to backend
- [ ] **High:** Add list endpoints for clients, plans, subscriptions, payment requests, projects
- [ ] **Medium:** Implement JWT token-based auth
- [ ] **Medium:** Add update/delete endpoints
- [ ] **Low:** Refactor endpoints to use Pydantic schemas

---

## Testing Backend Integration

Once fixes are applied, test the frontend integration:

1. Start backend: `python -m uvicorn app.main:app --reload` (from backend folder)
2. Start frontend: `npm run dev` (from frontend folder)
3. Open browser to `http://localhost:4173`
4. Test login with valid credentials
5. Verify each page can call its corresponding backend endpoint
6. Check browser console for any CORS or API errors

---

## Questions or Issues?

If you encounter errors while testing the frontend:

1. Check backend logs for error details
2. Use browser DevTools Network tab to inspect API requests/responses
3. Verify `.env` file has correct `VITE_API_BASE_URL`
4. Ensure CORS middleware is properly configured
5. Confirm user router is registered in `app/main.py`
