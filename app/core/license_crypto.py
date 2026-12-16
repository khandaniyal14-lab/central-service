import hmac
import hashlib
import os
from dotenv import load_dotenv

load_dotenv()

SECRET = os.getenv("LICENSE_SECRET")

def generate_signature(data: str):
    print(f"Generating signature for data: {data} with secret: {SECRET}")
    return hmac.new(
        SECRET.encode(),
        data.encode(),
        hashlib.sha256
    ).hexdigest()