import { tokenize } from './normalize'
import raw from './model.json'

export interface ModelFile {
  terms: string[]
  idf: number[]
  coef: number[]
  intercept: number
  metrics: Array<Record<string, unknown>>
  trainSize: number
}

export interface Contribution {
  term: string
  weight: number // > 0 pushes towards scam, < 0 towards safe
}

export interface Prediction {
  probability: number
  contributions: Contribution[]
  knownTerms: number
}

const model = raw as unknown as ModelFile
const index = new Map<string, number>(model.terms.map((t, i) => [t, i]))

export const modelInfo = { metrics: model.metrics, trainSize: model.trainSize, vocabulary: model.terms.length }

/** Unigrams + bigrams, matching TfidfVectorizer(ngram_range=(1, 2)). */
export function ngrams(tokens: string[]): string[] {
  const out = [...tokens]
  for (let i = 0; i + 1 < tokens.length; i++) out.push(`${tokens[i]} ${tokens[i + 1]}`)
  return out
}

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z))

/**
 * TF-IDF (sublinear tf, l2-normalised) followed by logistic regression,
 * exactly as scikit-learn computes it. Each term's contribution to the score
 * is coef × normalised tf-idf, which is what makes the result explainable.
 */
export function predict(text: string): Prediction {
  const counts = new Map<string, number>()
  for (const g of ngrams(tokenize(text))) {
    if (index.has(g)) counts.set(g, (counts.get(g) ?? 0) + 1)
  }
  const weights: Array<[string, number]> = []
  let norm = 0
  for (const [g, c] of counts) {
    const w = (1 + Math.log(c)) * model.idf[index.get(g)!]
    weights.push([g, w])
    norm += w * w
  }
  norm = Math.sqrt(norm) || 1
  let z = model.intercept
  const contributions: Contribution[] = []
  for (const [g, w] of weights) {
    const c = (w / norm) * model.coef[index.get(g)!]
    z += c
    contributions.push({ term: g, weight: c })
  }
  contributions.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))
  return { probability: sigmoid(z), contributions, knownTerms: counts.size }
}

/** Per-word score for highlighting: unigram weight + half of each bigram it is part of. */
export function wordScores(pred: Prediction): Map<string, number> {
  const m = new Map<string, number>()
  for (const { term, weight } of pred.contributions) {
    const parts = term.split(' ')
    const share = parts.length === 1 ? weight : weight / 2
    for (const p of parts) m.set(p, (m.get(p) ?? 0) + share)
  }
  return m
}
