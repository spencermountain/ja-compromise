import test from 'tape'
import nlp from '../_lib.js'
import { checkSpec } from 'compromise/shared'
nlp.plugin(checkSpec)
const here = '[hmm/tagger] '

// one sentence per line, with one tag for each term, then its english translation.
// these are the tags we *want*, not the ones we get - a failing line is a tagger bug.
//
// the terms are the tokenizer's own, by the rules in ./gold/segmentation.js -
//  a particle, the copula, さん and a counter are each their own term (七|時, 四|人),
//  and a て-form and its helper verb are two terms (読んで|います).
//
// base tags only:
//  - Noun: nouns, pronouns (私, これ, ここ), さん, counters (時, 円, 人) and seasons
//  - Vb: every verb form, and the copula (です, でした, でしょう, ではありません)
//  - Adj: い-adjectives in any tense (高い, 高かった) and な-adjective stems (静か) - their な is a Particle
//  - Adv: adverbs, and the adverb-form of an adjective (早く, 静かに)
//  - Particle: every particle - は が を に で と の も から まで, and sentence-final か
//  - Det: この, その, あの     - Val: numbers     - Date: 今日, 来週, 月曜日, 毎朝 ...
//  - QuestionWord: 何, 誰, どこ, いつ, いくら, どう, どんな, どれ, なぜ, どうして
//  - in the negation section, a negated verb is Vb|Negative and a negated adjective is Adj|Negative
const spec = `
`

test('tagger:', function (t) {
  nlp.assertSpec(t, spec, here)
  t.end()
})
