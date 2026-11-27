// Text normalisation. Mirrors ml/normalize.py rule for rule: the browser model
// only works if it sees text exactly the way the training pipeline did.
const RULES: Array<[RegExp, string]> = [
  [/(https?:\/\/\S+|www\.\S+|\b[a-z0-9-]+\.(?:ly|gy|gd|com|in|me|xyz|link|co)\/\S*)/gi, ' urltoken '],
  [/\b[\w.-]+@(?:ybl|okaxis|oksbi|okhdfcbank|okicici|paytm|upi|apl|ibl|axl)\b/gi, ' upitoken '],
  [/(?:rs\.?|inr|₹|£|\$)\s?\d[\d,]*(?:\.\d+)?/gi, ' moneytoken '],
  [/(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g, ' phonetoken '],
  [/\b\d{5,}\b/g, ' longnumtoken '],
  [/\d+/g, ' numtoken '],
]
const TOKEN = /[a-z_]{2,}/g

export function normalize(text: string): string {
  let t = text.toLowerCase()
  for (const [pat, rep] of RULES) t = t.replace(pat, rep)
  return t
}

export function tokenize(text: string): string[] {
  return normalize(text).match(TOKEN) ?? []
}
