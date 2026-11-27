import { describe, expect, it } from 'vitest'
import { predict, ngrams } from '../classifier'
import { tokenize } from '../normalize'
import { findRedFlags, scamType, verdict } from '../redFlags'
import reference from './reference.json'

describe('normalize + tokenize', () => {
  it('replaces links, UPI IDs, money and phone numbers with placeholder tokens', () => {
    expect(tokenize('Send Rs. 4,999 to rohit12@ybl or call 9876543210 bit.ly/x1')).toEqual([
      'send', 'moneytoken', 'to', 'upitoken', 'or', 'call', 'phonetoken', 'urltoken',
    ])
  })
  it('builds unigrams and bigrams like scikit-learn', () => {
    expect(ngrams(['a', 'b', 'c'])).toEqual(['a', 'b', 'c', 'a b', 'b c'])
  })
})

describe('browser model matches the Python model', () => {
  it.each(reference as Array<{ text: string; p: number }>)('scores "%s" the same', ({ text, p }) => {
    expect(predict(text).probability).toBeCloseTo(p, 4)
  })
})

describe('end-to-end verdicts', () => {
  it('flags a classic KYC scam', () => {
    const t = 'Dear customer your SBI account will be blocked today. Update KYC now http://bit.ly/kyc77'
    const flags = findRedFlags(t)
    expect(verdict(predict(t).probability, flags)).toBe('scam')
    expect(flags.map((f) => f.id)).toEqual(expect.arrayContaining(['link', 'urgent', 'threat', 'kyc']))
    expect(scamType(t)).toBe('Fake KYC / bank alert')
  })
  it('lets an ordinary chat message through', () => {
    const t = 'Bhai kal library me milte hai 5 baje'
    expect(verdict(predict(t).probability, findRedFlags(t))).toBe('safe')
  })
  it('handles empty input', () => {
    expect(predict('').knownTerms).toBe(0)
  })
})
