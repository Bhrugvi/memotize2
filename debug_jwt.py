#!/usr/bin/env python3

import requests
import json
from jose import jwt, JWTError
import os
from dotenv import load_dotenv

# Load environment
load_dotenv('/app/backend/.env')

BACKEND_URL = "https://qna-generator-1.preview.emergentagent.com"
API_BASE = f"{BACKEND_URL}/api"
SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "memotize-secret-key-change-in-production-2024")

def test_jwt_debug():
    """Debug JWT token generation and validation"""
    
    # 1. Test Registration
    print("🔍 Testing Registration...")
    test_email = f"debug_test_fixed@example.com"
    
    register_response = requests.post(f"{API_BASE}/auth/register", json={
        "email": test_email,
        "password": "TestPassword123!"
    })
    
    print(f"Registration Status: {register_response.status_code}")
    if register_response.status_code == 200:
        register_data = register_response.json()
        token = register_data.get('token')
        print(f"Token received: {token[:50]}...")
        
        # 2. Decode the token manually
        print("\n🔓 Decoding token manually...")
        try:
            # Decode without verification first
            unverified_payload = jwt.get_unverified_claims(token)
            print(f"Unverified payload: {json.dumps(unverified_payload, indent=2)}")
            
            # Decode with verification
            verified_payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
            print(f"Verified payload: {json.dumps(verified_payload, indent=2)}")
            
        except JWTError as e:
            print(f"JWT Error: {e}")
        
        # 3. Test using the token
        print("\n🚀 Testing token with /auth/me endpoint...")
        headers = {'Authorization': f'Bearer {token}'}
        me_response = requests.get(f"{API_BASE}/auth/me", headers=headers)
        
        print(f"Auth/me Status: {me_response.status_code}")
        print(f"Auth/me Response: {json.dumps(me_response.json(), indent=2)}")
        
        # 4. Check if credentials are being passed correctly
        print(f"\nRequest Headers: {dict(headers)}")
        
    else:
        print(f"Registration failed: {register_response.json()}")

if __name__ == "__main__":
    test_jwt_debug()