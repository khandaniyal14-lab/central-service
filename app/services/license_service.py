from app.core.license_crypto import generate_signature
from datetime import datetime
def build_license_string(plan, features, expires_at):

    # normalize features
    if isinstance(features, list):
        features = ",".join(sorted(features))
    else:
        features = ",".join(sorted(features.split(",")))

    # normalize datetime
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)

    expires_at = expires_at.strftime("%Y-%m-%d %H:%M:%S")

    return f"{plan}|{features}|{expires_at}"

def create_license(plan, features, expires_at):

    data = build_license_string(plan, features, expires_at)

    print("SIGN DATA:", repr(data))

    signature = generate_signature(data)

    print("SIGNATURE:", signature)

    return {
        "plan": plan,
        "features": features,
        "expires_at": expires_at,
        "signature": signature
    }