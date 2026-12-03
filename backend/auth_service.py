from datetime import datetime, timedelta, timezone
import os
import sqlite3
import jwt
from werkzeug.security import check_password_hash, generate_password_hash

SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "retail-sales-intelligence-secret-key")
TOKEN_EXPIRY_HOURS = 24


def register_user(conn, username: str, password: str, full_name: str = ""):
  clean_username = (username or "").strip().lower()
  clean_full_name = (full_name or "").strip()

  if len(clean_username) < 3:
    return {"error": "Username must be at least 3 characters long."}, 400
  if not password or len(password) < 6:
    return {"error": "Password must be at least 6 characters long."}, 400

  password_hash = generate_password_hash(password)
  created_at = datetime.now(timezone.utc).isoformat()

  try:
    cursor = conn.cursor()
    cursor.execute(
        """
            INSERT INTO users (username, full_name, password_hash, role, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
        (
            clean_username,
            clean_full_name or clean_username,
            password_hash,
            "user",
            created_at,
        ),
    )
    conn.commit()
    user_id = cursor.lastrowid
    token = create_token(user_id, clean_username, "user")
    return {
        "message": "Account created successfully.",
        "token": token,
        "user": {
            "id": user_id,
            "username": clean_username,
            "full_name": clean_full_name or clean_username,
            "role": "user",
        },
    }, 201
  except sqlite3.IntegrityError:
    return {"error": "Username already exists."}, 409


def authenticate_user(conn, username: str, password: str):
  clean_username = (username or "").strip().lower()
  if not clean_username or not password:
    return {"error": "Username and password are required."}, 400

  cursor = conn.cursor()
  cursor.execute(
      "SELECT id, username, full_name, password_hash, role FROM users WHERE username = ?",
      (clean_username,),
  )
  user = cursor.fetchone()

  if user is None or not check_password_hash(user["password_hash"], password):
    return {"error": "Invalid username or password."}, 401

  token = create_token(user["id"], user["username"], user["role"])
  return {
      "message": "Login successful.",
      "token": token,
      "user": {
          "id": user["id"],
          "username": user["username"],
          "full_name": user["full_name"],
          "role": user["role"],
      },
  }, 200


def create_token(user_id: int, username: str, role: str) -> str:
  payload = {
      "sub": str(user_id),
      "username": username,
      "role": role,
      "exp": datetime.now(timezone.utc) + timedelta(hours=TOKEN_EXPIRY_HOURS),
  }
  return jwt.encode(payload, SECRET_KEY, algorithm="HS256")


def decode_token(token: str):
  try:
    return jwt.decode(token, SECRET_KEY, algorithms=["HS256"]), None
  except jwt.ExpiredSignatureError:
    return None, "Token has expired."
  except jwt.InvalidTokenError:
    return None, "Invalid token."