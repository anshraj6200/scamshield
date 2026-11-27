import { useMemo, useState } from 'react'
import { modelInfo, predict, wordScores } from './model/classifier'
import { tokenize } from './model/normalize'
import { findRedFlags, scamType, verdict, type Verdict } from './model/redFlags'
import { SAMPLES } from './samples'

const COPY: Record<Verdict, { title: string; note: string }> = {
  scam: { title: 'Likely a scam', note: 'Do not click links, call back, pay, or share any code.' },
  suspicious: { title: 'Looks suspicious', note: 'Verify on the official app or website before you act.' },
  safe: { title: 'Looks safe', note: 'No strong scam signals found. Still, never share an OTP or PIN.' },
}

function Highlighted({ text, scores }: { text: string; scores: Map<string, number> }) {
  // Split on whitespace, keep the spaces, and colour each word by how much it
  // pushed the model towards "scam" (red) or "safe" (green).
  const parts = text.split(/(\s+)/)
  const per = parts.map((p) => tokenize(p).reduce((acc, t) => acc + (scores.get(t) ?? 0), 0))
  const max = Math.max(1e-6, ...per.map(Math.abs))
  return (
    <p className="highlight" aria-label="Message with words coloured by their effect on the score">
      {parts.map((p, i) => {
        if (/^\s+$/.test(p) || !p) return p
        const s = per[i]
        const a = Math.abs(s) / max // relative to the strongest word in this message
        if (a < 0.22) return <span key={i}>{p}</span>
        const bg = s > 0 ? `rgba(220, 38, 38, ${0.12 + a * 0.38})` : `rgba(22, 163, 74, ${0.1 + a * 0.3})`
        return <mark key={i} style={{ background: bg }} title={`${s > 0 ? '+' : ''}${s.toFixed(2)} towards ${s > 0 ? 'scam' : 'safe'}`}>{p}</mark>
      })}
    </p>
  )
}

export default function App() {
  const [text, setText] = useState('')
  const [submitted, setSubmitted] = useState('')

  const result = useMemo(() => {
    if (!submitted.trim()) return null
    const pred = predict(submitted)
    const flags = findRedFlags(submitted)
    const v = verdict(pred.probability, flags)
    return { pred, flags, v, type: v === 'safe' ? null : scamType(submitted), scores: wordScores(pred) }
  }, [submitted])

  const ucI = modelInfo.metrics.find((m) => String(m.set).startsWith('UCI')) as { precision: number; recall: number; f1: number } | undefined
  const cv = modelInfo.metrics.find((m) => String(m.set).includes('5-fold')) as { f1: number; f1_sd: number } | undefined

  return (
    <div className="page">
      <header className="top">
        <div className="brand">
          <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2 4 7v8c0 7.5 5 13.3 12 15 7-1.7 12-7.5 12-15V7L16 2Z" /><path className="tick" d="m10.5 16.5 4 4 7-8" /></svg>
          <span>ScamShield</span>
        </div>
        <a className="gh" href="https://github.com/anshraj6200/scamshield" target="_blank" rel="noopener">Source on GitHub</a>
      </header>

      <main>
        <section className="intro">
          <h1>Is this message a scam?</h1>
          <p>Paste any SMS, WhatsApp or email message. ScamShield checks it with a machine-learning model and a set of red-flag rules, then shows you <em>why</em>. It works in English and Hinglish.</p>
          <p className="privacy">🔒 Everything runs in your browser. Your message is never uploaded.</p>
        </section>

        <form
          className="analyzer"
          onSubmit={(e) => { e.preventDefault(); setSubmitted(text) }}
        >
          <label htmlFor="msg" className="sr">Message to check</label>
          <textarea
            id="msg"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste the message here…"
            rows={5}
          />
          <div className="row">
            <div className="samples" role="group" aria-label="Try a sample message">
              <span>Try:</span>
              {SAMPLES.map((s) => (
                <button type="button" key={s.label} onClick={() => { setText(s.text); setSubmitted(s.text) }}>{s.label}</button>
              ))}
            </div>
            <div className="actions">
              {text && <button type="button" className="ghost" onClick={() => { setText(''); setSubmitted('') }}>Clear</button>}
              <button type="submit" className="primary" disabled={!text.trim()}>Check message</button>
            </div>
          </div>
        </form>

        {result && (
          <section className={`result ${result.v}`} aria-live="polite">
            <div className="verdict">
              <div className="meter" style={{ ['--p' as string]: result.pred.probability }}>
                <span>{Math.round(result.pred.probability * 100)}%</span>
                <small>scam score</small>
              </div>
              <div>
                <h2>{COPY[result.v].title}</h2>
                {result.type && <p className="type">Pattern: {result.type}</p>}
                <p>{COPY[result.v].note}</p>
              </div>
            </div>

            <div className="grid">
              <div className="panel">
                <h3>What the model looked at</h3>
                <Highlighted text={submitted} scores={result.scores} />
                <p className="legend"><mark className="lg-scam">red</mark> pushed towards scam · <mark className="lg-safe">green</mark> towards safe</p>
                {result.pred.knownTerms === 0 && <p className="muted">None of these words appear in the training data, so the score relies on the rules below.</p>}
              </div>
              <div className="panel">
                <h3>Red flags {result.flags.length > 0 && <span className="count">{result.flags.length}</span>}</h3>
                {result.flags.length === 0 ? (
                  <p className="muted">No red-flag patterns found.</p>
                ) : (
                  <ul className="flags">
                    {result.flags.map((f) => (
                      <li key={f.id}><strong>{f.label}</strong><span>{f.why}</span></li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {result.v !== 'safe' && (
              <div className="help">
                <h3>If you already clicked, paid or shared a code</h3>
                <ol>
                  <li>Call your bank on the number printed on your card or passbook and block the account or card.</li>
                  <li>Call the national cybercrime helpline <a href="tel:1930">1930</a> as soon as possible.</li>
                  <li>File a complaint at <a href="https://cybercrime.gov.in" target="_blank" rel="noopener">cybercrime.gov.in</a>.</li>
                </ol>
              </div>
            )}
          </section>
        )}

        <section className="how">
          <h2>How it works</h2>
          <ol className="steps">
            <li><b>Clean the text.</b> Links, phone numbers, money amounts and UPI IDs become placeholder tokens, so the model learns “a message with a short link”, not one specific link.</li>
            <li><b>Turn words into numbers.</b> TF-IDF scores each word and word pair by how much it says about this message.</li>
            <li><b>Score it.</b> A logistic regression model, trained in Python with scikit-learn on {modelInfo.trainSize.toLocaleString()} messages, gives a scam probability. The model ships as a JSON file and runs in TypeScript, and tests check it matches the Python version.</li>
            <li><b>Explain it.</b> Each word’s contribution is shown, and ten red-flag rules catch well-known tricks the model may not have seen.</li>
          </ol>
          <div className="stats">
            {ucI && <div><strong>{ucI.precision.toFixed(2)}</strong><span>precision on held-out public SMS data</span></div>}
            {ucI && <div><strong>{ucI.recall.toFixed(2)}</strong><span>recall on held-out public SMS data</span></div>}
            {cv && <div><strong>{cv.f1.toFixed(2)}</strong><span>F1 on unseen Indian scam patterns (grouped 5-fold CV)</span></div>}
            <div><strong>{modelInfo.vocabulary.toLocaleString()}</strong><span>words and word pairs in the model</span></div>
          </div>
          <p className="muted small">Training data: the public UCI SMS Spam Collection plus synthetic Indian-context messages generated from templates (KYC, UPI refund, electricity bill, task jobs, “digital arrest” and more). It is a learning project, not a guarantee. When in doubt, check with your bank.</p>
        </section>
      </main>

      <footer className="foot">
        Built by <a href="https://anshraj6200.github.io" target="_blank" rel="noopener">Ansh Raj</a> · React, TypeScript, scikit-learn
      </footer>
    </div>
  )
}
