# ScamShield 🛡️

**Paste a suspicious SMS or WhatsApp message and find out if it is a scam, and why.**

**Live demo:** https://anshraj6200.github.io/scamshield/

Message scams are everywhere in India: fake KYC alerts, "your electricity will be cut tonight", wrong-transfer UPI refunds, part-time task jobs and "digital arrest" calls. Most people are not sure what to look for. ScamShield gives an instant verdict, highlights the words that triggered it, and explains each red flag in plain language. It works on English and Hinglish messages.

It runs **100% in the browser**. The message is never sent to a server, which matters when people paste bank alerts.

## Features

- **Scam score** from a machine-learning model (TF-IDF + logistic regression)
- **Explainable**: every word is coloured by how much it pushed the score towards scam or safe
- **10 red-flag rules** (asks for OTP, short links, urgency, threats, KYC, prize, task job, UPI request, unknown number, upfront fee) catch known tricks even in new wording
- **Scam pattern** label (KYC, electricity bill, digital arrest, UPI refund, job, investment, loan, parcel…)
- **What to do next**: helpline 1930 and cybercrime.gov.in when a message looks risky
- Works offline once loaded; mobile friendly

## How it works

```
message ─► normalise ─► tokens + word pairs ─► TF-IDF ─► logistic regression ─► probability
            (links, phone numbers, ₹ amounts,                     │
             UPI IDs → placeholder tokens)                        └─► per-word contributions (highlighting)
message ─► regex red-flag rules ─────────────────────────────────────► flags + scam type
probability + flags ─► verdict: Likely scam / Suspicious / Looks safe
```

1. **Training (Python, `ml/`)**: `make_india_data.py` generates Indian-context messages from 76 templates. `train.py` combines them with the public [UCI SMS Spam Collection](https://archive.ics.uci.edu/dataset/228/sms+spam+collection), fits a scikit-learn `TfidfVectorizer` + `LogisticRegression`, evaluates it, and exports the vocabulary, IDF weights and coefficients to `src/model/model.json` (~170 KB).
2. **Inference (TypeScript, `src/model/`)**: `classifier.ts` re-implements TF-IDF (sublinear tf, L2 norm) and the logistic function. Because the model is linear, each term's contribution is just `coefficient × weight`, which powers the highlighting.
3. **Parity tests**: `train.py` also writes reference scores for 43 messages, and the Vitest suite checks that the browser gives the same probability as scikit-learn (to 4 decimal places).

## Evaluation

| Test set | Precision | Recall | F1 |
|---|---|---|---|
| UCI SMS test (20%) | 1.0 | 0.953 | 0.976 |
| India held-out templates | 0.778 | 1.0 | 0.875 |
| Combined test | 0.831 | 0.986 | 0.902 |
| India grouped 5-fold CV (F1 mean ± sd) | – | – | 0.869 ± 0.085 |

- The Indian test set holds out **whole templates**, so the model is scored on message patterns it has never seen. Splitting randomly would leak near-duplicate messages and inflate the score.
- Grouped 5-fold cross-validation gives a steadier estimate than a single split.
- Known weakness: some genuine bank alerts (e.g. "salary credited") look like scams to the model. The app uses a middle "Suspicious" band and shows the reasons instead of a bare yes/no.
- The Indian data is synthetic. Real labelled Indian scam messages would be the next improvement.

## Tech stack

React 19 · TypeScript · Vite · Vitest · Python · scikit-learn · GitHub Actions · GitHub Pages

## Run it locally

```bash
npm install
npm run dev        # http://localhost:5173/scamshield/
npm test           # unit + parity tests
npm run train      # retrain the model (needs: pip install -r ml/requirements.txt)
```

## Project structure

```
ml/                     Python: data generation, training, evaluation, export
src/model/normalize.ts  text cleaning (mirrors ml/normalize.py)
src/model/classifier.ts TF-IDF + logistic regression + explanations
src/model/redFlags.ts   rule-based red flags, scam type, final verdict
src/App.tsx             UI
.github/workflows/      test → build → deploy to GitHub Pages on every push
```

## Disclaimer

A learning project, not a guarantee. If a message is about your money, contact your bank through its official app or the number on your card.

---
Built by [Ansh Raj](https://anshraj6200.github.io) · MIT License
