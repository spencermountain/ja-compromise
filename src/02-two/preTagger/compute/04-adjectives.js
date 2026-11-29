import { isKanji } from '../../../01-one/tokenizer/methods/lib.js'
import lexicon from '../../../01-one/lexicon/lexicon.js'

const reason = 'adjSuffix'

// い-adjective endings.  the old rule was 'ends in い → Adjective', which
// swallowed every negative verb (行かない), every masu-stem noun (お願い),
// and 弟/はい/せい besides.
const looksAdjective = /[したなからわがばざさはまよるすつぬぶむぐゆろそおこのほもどぼぽごぞづべでげぜえけせてねへめれ]い$/
// endings that look like an い-adjective but aren't
const notAdjective = /(ない|たい|らしい|っぽい)$/

const adjSuffixes = function (terms, setTag, world) {
  terms.forEach(term => {
    const str = term.text
    if (term.tags.size > 1 || term.tags.has('Verb') || term.tags.has('Adjective')) {
      return
    }
    if (str.length < 3 || !str.endsWith('い')) {
      return
    }
    // ない/たい are verb endings, and are already handled as such
    if (notAdjective.test(str) && !term.tags.has('Adjective')) {
      return
    }
    // 美しい - kanji stem plus a hiragana tail is the classic shape
    if (isKanji(str[0]) && looksAdjective.test(str)) {
      setTag([term], 'Adjective', world, null, reason)
      setTag([term], 'IAdjective', world, null, reason)
    }
  })
}

// 〜さ nominalises an adjective (高さ), 〜たち pluralises a noun (子供たち)
const nounSuffixes = function (terms, setTag, world) {
  terms.forEach(term => {
    if (term.text.length > 2 && /(たち|達)$/.test(term.text)) {
      setTag([term], 'Plural', world, null, 'nounSuffix')
      setTag([term], 'Noun', world, null, 'nounSuffix')
    }
  })
}

// お元気, ご家族 - a word with an honorific prefix is whatever it was without one
const prefix = /^[おご御]/
const scriptOnly = new Set(['Kanji', 'Hiragana', 'Katakana', 'Ascii'])
const keep = ['Adjective', 'NaAdjective', 'IAdjective', 'SuruVerb']

const honorificPrefix = function (terms, setTag, world) {
  terms.forEach(term => {
    const str = term.text
    if (str.length < 2 || !prefix.test(str) || !isKanji(str[1]) || [...term.tags].some(t => !scriptOnly.has(t))) {
      return
    }
    const rest = str.slice(1)
    if (!Object.prototype.hasOwnProperty.call(lexicon, rest)) {
      return
    }
    const tags = [].concat(lexicon[rest])
    // お待ち, お願い - a verb's stem, with お on it, is a noun
    if (tags.includes('Verb') && !tags.includes('VerbStem')) {
      return
    }
    const found = keep.filter(tag => tags.includes(tag))
    if (found.length === 0 || tags.includes('Noun')) {
      found.push('Noun')
    }
    found.forEach(tag => setTag([term], tag, world, null, 'honorificPrefix'))
  })
}

export default { adjSuffixes, nounSuffixes, honorificPrefix }
