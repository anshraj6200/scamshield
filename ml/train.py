"""Train ScamShield's classifier and export it for the browser.

Model: TF-IDF (unigrams + bigrams, sublinear tf) -> Logistic Regression.
Why: fast, small enough to ship as JSON, and every prediction can be explained
word by word (coefficient x tf-idf weight).
"""
import csv
import json
import random

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix, f1_score, precision_score, recall_score
from sklearn.model_selection import train_test_split

from normalize import normalize, tokenize

random.seed(7)

# ---- load data -------------------------------------------------------------
uci = []
with open("uci_sms.tsv", encoding="utf-8") as f:
    for line in f:
        lab, txt = line.rstrip("\n").split("\t", 1)
        uci.append((txt, 1 if lab == "spam" else 0))

india = []
with open("india_synthetic.csv", encoding="utf-8") as f:
    for r in csv.DictReader(f):
        india.append((r["text"], 1 if r["label"] == "scam" else 0, r["template"]))

# UCI: stratified 80/20. India: hold out whole templates (20% per class) so the
# test set contains message *patterns* the model never saw.
uci_tr, uci_te = train_test_split(uci, test_size=0.2, stratify=[y for _, y in uci], random_state=7)
templates = sorted({t for *_, t in india})
held = set()
for cls in ("scam", "safe"):
    ts = [t for t in templates if t.startswith(cls)]
    random.shuffle(ts)
    held |= set(ts[: max(1, len(ts) // 5)])
ind_tr = [(x, y) for x, y, t in india if t not in held]
ind_te = [(x, y) for x, y, t in india if t in held]

train = uci_tr + ind_tr
Xtr, ytr = [x for x, _ in train], np.array([y for _, y in train])

vec = TfidfVectorizer(tokenizer=tokenize, lowercase=False, token_pattern=None, ngram_range=(1, 2),
                      sublinear_tf=True, min_df=2, max_features=6000)
Xt = vec.fit_transform(Xtr)
clf = LogisticRegression(C=8.0, class_weight="balanced", max_iter=2000)
clf.fit(Xt, ytr)


def evaluate(name, data):
    X, y = [x for x, _ in data], np.array([y for _, y in data])
    p = clf.predict(vec.transform(X))
    return {
        "set": name, "n": len(y),
        "precision": round(float(precision_score(y, p)), 3),
        "recall": round(float(recall_score(y, p)), 3),
        "f1": round(float(f1_score(y, p)), 3),
        "confusion": confusion_matrix(y, p).tolist(),
    }


metrics = [evaluate("UCI SMS test (20%)", uci_te), evaluate("India held-out templates", ind_te),
           evaluate("Combined test", uci_te + ind_te)]

# Grouped 5-fold CV over India templates: a steadier estimate than one split,
# because every fold tests on message patterns the model has never seen.
from sklearn.model_selection import GroupKFold
from sklearn.base import clone
ix, iy, ig = [x for x, _, _ in india], np.array([y for _, y, _ in india]), [t for *_, t in india]
f1s = []
for tr_i, te_i in GroupKFold(n_splits=5).split(ix, iy, ig):
    v2, c2 = clone(vec), clone(clf)
    Xa = [x for x, _ in uci_tr] + [ix[i] for i in tr_i]
    ya = np.concatenate([[y for _, y in uci_tr], iy[tr_i]])
    c2.fit(v2.fit_transform(Xa), ya)
    f1s.append(f1_score(iy[te_i], c2.predict(v2.transform([ix[i] for i in te_i]))))
metrics.append({"set": "India grouped 5-fold CV (F1 mean ± sd)", "f1": round(float(np.mean(f1s)), 3),
                "f1_sd": round(float(np.std(f1s)), 3)})
for m in metrics:
    print(m)
print(classification_report([y for _, y in uci_te + ind_te], clf.predict(vec.transform([x for x, _ in uci_te + ind_te])), digits=3))

# ---- export --------------------------------------------------------------
terms = vec.get_feature_names_out().tolist()
model = {
    "version": 1,
    "terms": terms,
    "idf": [round(float(v), 6) for v in vec.idf_],
    "coef": [round(float(v), 6) for v in clf.coef_[0]],
    "intercept": round(float(clf.intercept_[0]), 6),
    "ngram": [1, 2],
    "metrics": metrics,
    "trainSize": len(train),
}
with open("../src/model/model.json", "w") as f:
    json.dump(model, f, separators=(",", ":"))

# Reference predictions the TypeScript port must reproduce exactly.
samples = [x for x, _ in random.sample(uci_te, 20)] + [x for x, _ in random.sample(ind_te, 20)] + [
    "Your SBI account will be blocked today, update KYC now bit.ly/abc12",
    "bhai kal milte hai library me",
    "",
]
# Re-load the rounded model and score with it, exactly as the browser will.
m = json.load(open("../src/model/model.json"))
idx = {t: i for i, t in enumerate(m["terms"])}


def score(text):
    toks = tokenize(text)
    grams = toks + [f"{a} {b}" for a, b in zip(toks, toks[1:])]
    counts = {}
    for g in grams:
        if g in idx:
            counts[g] = counts.get(g, 0) + 1
    w = {g: (1 + np.log(c)) * m["idf"][idx[g]] for g, c in counts.items()}
    norm = np.sqrt(sum(v * v for v in w.values())) or 1.0
    z = m["intercept"] + sum(v / norm * m["coef"][idx[g]] for g, v in w.items())
    return 1 / (1 + np.exp(-z))


sk = clf.predict_proba(vec.transform(samples))[:, 1]
ref = [score(s) for s in samples]
assert max(abs(a - b) for a, b in zip(sk, ref)) < 1e-3, "manual scorer drifted from sklearn"
with open("../src/model/__tests__/reference.json", "w") as f:
    json.dump([{"text": s, "p": round(float(p), 6)} for s, p in zip(samples, ref)], f, ensure_ascii=False, indent=1)
print("exported", len(terms), "terms")
