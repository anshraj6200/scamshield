"""Text normalisation shared (rule for rule) with src/model/normalize.ts.

Replacing URLs, phone numbers, money amounts and UPI IDs with placeholder tokens
lets the model learn "a message with a short link" instead of memorising one link.
"""
import re

RULES = [
    (re.compile(r"(https?://\S+|www\.\S+|\b[a-z0-9-]+\.(?:ly|gy|gd|com|in|me|xyz|link|co)/\S*)", re.I), " urltoken "),
    (re.compile(r"\b[\w.-]+@(?:ybl|okaxis|oksbi|okhdfcbank|okicici|paytm|upi|apl|ibl|axl)\b", re.I), " upitoken "),
    (re.compile(r"(?:rs\.?|inr|₹|£|\$)\s?\d[\d,]*(?:\.\d+)?", re.I), " moneytoken "),
    (re.compile(r"(?:\+91[\s-]?)?\b[6-9]\d{9}\b"), " phonetoken "),
    (re.compile(r"\b\d{5,}\b"), " longnumtoken "),
    (re.compile(r"\d+"), " numtoken "),
]
TOKEN = re.compile(r"[a-z_]{2,}")


def normalize(text: str) -> str:
    t = text.lower()
    for pat, rep in RULES:
        t = pat.sub(rep, t)
    return t


def tokenize(text: str):
    return TOKEN.findall(normalize(text))
