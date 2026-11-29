import test from 'tape'
import nlp from '../../_lib.js'
import { compile } from '../../../src/02-two/leftRight/_lib.js'
const here = '[left-right] '
nlp.verbose(false)

// rules for one word - ./src/02-two/leftRight/by-word.js
test('by-word:', function (t) {
  const arr = [
    ['三時半', '(#Time && #Date)$'],
    ['一時間半', '(#Duration && #Date)$'],
  ]
  arr.forEach(function (a) {
    const [str, match] = a
    t.equal(nlp(str).has(match), true, here + `'${str}' has ${match}`)
  })
  t.end()
})

test('by-word, more:', function (t) {
  const arr = [
    ['三時ごろ帰ります', '#Time #AdverbialParticle'],
    ['五時頃', '#Time #AdverbialParticle'],
  ]
  arr.forEach(function (a) {
    const [str, match] = a
    t.equal(nlp(str).has(match), true, here + `'${str}' has ${match}`)
  })
  t.end()
})

// rules for a tag - ./src/02-two/leftRight/by-tag.js
test('by-tag:', function (t) {
  // 'a new teacher' is no title
  t.equal(nlp('新しい先生').has('#Honorific'), false, here + '新しい先生')
  t.equal(nlp('新しい先生').has('#Noun$'), true, here + '新しい先生 is a noun')
  t.equal(nlp('田中先生').has('#Honorific'), true, here + '田中先生')
  t.end()
})

test('a broken rule throws:', function (t) {
  const rule = compile({ 'foo|bar': ['^の _ (b|#Noun)$ -> #Adverb | !#Adjective'] }).bar[0]
  t.deepEqual(rule.actions, [{ tag: 'Adverb' }, { unTag: 'Adjective' }], here + 'actions')
  t.equal(rule.start, 1, here + 'start')
  t.equal(rule.end, 1, here + 'end')
  t.throws(() => compile({ foo: ['a _ #Adverb'] }), here + 'no arrow')
  t.throws(() => compile({ foo: ['a b _ -> #Adverb'] }), here + 'two words before')
  t.throws(() => compile({ foo: ['a -> #Adverb'] }), here + 'no target')
  t.throws(() => compile({ foo: ['a _ -> Adverb'] }), here + 'no hash')
  t.end()
})

test('quickSplit:', function (t) {
  const split = str => {
    const doc = nlp(str)
    return doc.methods.two.quickSplit(doc.docs)
  }
  t.equal(split('暑いので、帰ります').length, 2, here + 'two clauses')
  t.end()
})
