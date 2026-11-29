import test from 'tape'
import nlp from '../../_lib.js'
const here = '[compounds] '
nlp.verbose(false)

const words = str => nlp(str).docs[0].map(t => t.text).join('|')

test('compound words:', function (t) {
  const arr = [
    // 向け and 向き are words - not 学生向|けの
    ['学生向けの本', '学生|向け|の|本'],
    ['初心者向けです', '初心者|向け|です'],
    ['日本人向けに作られた', '日本人|向け|に|作られた'],
    ['南向きの部屋', '南|向き|の|部屋'],
    // two verb-stems, as one word
    ['申し込みはこちら', '申し込み|は|こちら'],
    ['来週申し込みます', '来週|申し込みます'],
    ['お問い合わせください', 'お問い合わせ|ください'],
    ['取り扱い説明書', '取り扱い|説明書'],
    ['落ち着いてください', '落ち着いて|ください'],
    ['彼は落ち着いた人だ', '彼|は|落ち着いた|人|だ'],
  ]
  arr.forEach(function (a) {
    const [str, want] = a
    t.equal(words(str), want, here + str)
  })
  t.end()
})

test('katakana stays whole:', function (t) {
  const arr = [
    // マリ is a country - but マリア is a name
    ['マリアさんは元気です', 'マリア|さん|は|元気|です'],
    ['マリに行きたい', 'マリ|に|行きたい'],
    ['コーヒーカップを買う', 'コーヒーカップ|を|買う'],
    ['アンナさんとジョンさん', 'アンナ|さん|と|ジョン|さん'],
    ['東京タワーに登る', '東京|タワー|に|登る'],
  ]
  arr.forEach(function (a) {
    const [str, want] = a
    t.equal(words(str), want, here + str)
  })
  t.equal(nlp('マリアさん').has('^#Person #Honorific'), true, here + 'マリア is a person')
  t.equal(nlp('落ち着いてください').has('^#Verb #Imperative'), true, here + '落ち着いて is a verb')
  t.end()
})
