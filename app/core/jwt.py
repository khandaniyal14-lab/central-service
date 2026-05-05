from jose import jwt
import datetime

SECRET = "supersecret"

def create_token(user):
    payload = {
        "user_id": user.id,
        "client_id": user.client_id,
        "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=8)
    }

    return jwt.encode(payload, SECRET, algorithm="HS256")