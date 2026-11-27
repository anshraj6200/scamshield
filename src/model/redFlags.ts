// Rule-based checks that run alongside the ML model. They catch well-known
// tricks even in message styles the model has never seen, and they give the
// user a plain-language reason for the verdict.
export interface RedFlag {
  id: string
  label: string
  why: string
}

interface Rule extends RedFlag {
  test: RegExp
}

const RULES: Rule[] = [
  { id: 'otp', label: 'Asks for OTP, PIN or password', why: 'Banks, UPI apps and the government never ask for these.', test: /\b(otp|upi pin|pin|cvv|password)\b.*\b(share|send|enter|tell|batao|bhejo)\b|\b(share|send|enter|tell)\b.*\b(otp|upi pin|cvv|password)\b|enter (your )?upi pin to receive/i },
  { id: 'link', label: 'Contains a link', why: 'Scam links copy real sites to steal your details. Shortened links hide where they really go.', test: /(https?:\/\/|www\.|\b(bit\.ly|tinyurl\.com|cutt\.ly|rb\.gy|is\.gd|t\.me)\b|\b[a-z0-9-]+\.(xyz|top|click|link)\b)/i },
  { id: 'urgent', label: 'Creates urgency', why: 'Pressure like "today" or "within 24 hrs" stops you from thinking.', test: /\b(urgent|urgently|immediately|turant|abhi|today|tonight|within \d+ ?(hrs?|hours|minutes|mins)|last chance|final notice|expires? today)\b/i },
  { id: 'threat', label: 'Threatens a penalty', why: 'Fear of a blocked account, a cut connection or arrest is a classic lever.', test: /\b(block(ed)?|suspend(ed)?|deactivat(ed|e)|disconnect(ed|ion)?|band ho|kaat|arrest|legal action|court case|police|frozen|seized|penalty)\b/i },
  { id: 'kyc', label: 'Asks to update KYC, PAN or Aadhaar', why: 'KYC is updated only in your bank branch or official app, never through a link or call.', test: /\b(kyc|pan card|aadhaar|aadhar|e-?kyc)\b/i },
  { id: 'prize', label: 'Promises a prize, refund or easy money', why: 'If you did not enter a lottery, you did not win one.', test: /\b(won|winner|lottery|lucky draw|prize|jeeta|inaam|cashback|reward points|refund|double return|guaranteed|free iphone)\b/i },
  { id: 'job', label: 'Work-from-home or task job offer', why: 'Real employers do not pay you to like videos or rate hotels.', test: /\b(part[- ]time|work from home|ghar baithe|earn .* (daily|per day|per task|roz)|telegram task|like youtube|rate hotels)\b/i },
  { id: 'upi', label: 'Asks you to send money to a UPI ID', why: 'A stranger "returning" money or asking for a fee is almost always a scam.', test: /(@(ybl|okaxis|oksbi|okhdfcbank|okicici|paytm|upi|apl|ibl|axl)\b|\b(send|pay|bhej|wapas)\b.*\b(upi|qr code|paytm|phonepe|gpay)\b)/i },
  { id: 'call', label: 'Asks you to call an unknown number', why: 'Scammers pose as officers. Call only numbers from official websites.', test: /\b(call|contact|whatsapp|baat kare)\b[^.]*\b[6-9]\d{9}\b|press 1/i },
  { id: 'fee', label: 'Asks for a fee to release money or a parcel', why: 'Genuine prizes and parcels never need an upfront "processing" fee.', test: /\b(processing fee|clearance fee|delivery charge|redelivery fee|registration fee|fee bhejein)\b/i },
]

export function findRedFlags(text: string): RedFlag[] {
  return RULES.filter((r) => r.test.test(text)).map(({ id, label, why }) => ({ id, label, why }))
}

const TYPES: Array<[string, RegExp]> = [
  ['Fake KYC / bank alert', /\b(kyc|pan|aadhaar|account (will be )?(blocked|suspended))\b/i],
  ['Electricity bill scam', /\b(electricity|bijli|power (will be )?cut|disconnect)\b/i],
  ['"Digital arrest" / fake police', /\b(cbi|police|digital arrest|money laundering|drugs|trai officer|cyber cell)\b/i],
  ['Wrong-transfer / UPI refund scam', /\b(by mistake|galti se|wapas|collect request|refund to)\b/i],
  ['Lottery / prize scam', /\b(lottery|lucky draw|won|jeeta|prize|free iphone)\b/i],
  ['Job / task scam', /\b(part[- ]time|work from home|ghar baithe|task|hiring)\b/i],
  ['Investment scam', /\b(crypto|ipo|double return|returns|invest)\b/i],
  ['Loan app scam', /\b(instant loan|loan approved)\b/i],
  ['Parcel / customs scam', /\b(parcel|customs|courier|shipment seized)\b/i],
  ['Friend or family in trouble', /\b(old friend|lost my phone|new number|stuck at)\b/i],
]

export function scamType(text: string): string | null {
  for (const [name, re] of TYPES) if (re.test(text)) return name
  return null
}

export type Verdict = 'scam' | 'suspicious' | 'safe'

/** Combine the model's probability with the rule-based flags. */
export function verdict(probability: number, flags: RedFlag[]): Verdict {
  const strong = flags.filter((f) => ['otp', 'upi', 'fee', 'kyc', 'threat'].includes(f.id)).length
  if (probability >= 0.75 || (probability >= 0.5 && strong >= 1) || strong >= 3) return 'scam'
  if (probability >= 0.4 || flags.length >= 2) return 'suspicious'
  return 'safe'
}
