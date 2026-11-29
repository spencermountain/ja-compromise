const reason = 'honorific'

// 田中さん - an honorific proves the word before it is a person
const tagPeople = function (terms, setTag, world) {
  for (let i = 0; i < terms.length; i += 1) {
    const t = terms[i]
    if (!t.tags.has('Honorific')) {
      continue
    }
    const prev = terms[i - 1]
    // 新しい|先生 is no name - only a noun, or a word we don't know, can be
    const notName = ['Verb', 'Particle', 'Adjective', 'Adverb', 'Determiner', 'Conjunction', 'Expression', 'Value', 'Date', 'Pronoun']
    if (prev && !notName.some(tag => prev.tags.has(tag))) {
      setTag([prev], 'Person', world, null, reason)
    }
  }
  // 田中さん may have tokenized as one word - the suffix is still a signal
  terms.forEach(term => {
    if (term.text.length > 2 && /(さん|様|さま|ちゃん|くん|氏)$/.test(term.text) && term.tags.size <= 1) {
      setTag([term], 'Person', world, null, reason)
    }
  })
}
export default tagPeople
