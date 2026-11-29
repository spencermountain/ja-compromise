import test from 'tape'
import nlp from '../../_lib.js'
const here = '[compound-verbs] '
nlp.verbose(false)

const words = str => nlp(str).docs[0].map(t => t.text).join('|')

// a verb's stem, and a second verb, are one verb
test('stem + verb:', function (t) {
  const arr = [
    ['振り返ると誰もいなかった', '振り返る|と|誰|も|いなかった'],
    ['裁判所は判決を言い渡した', '裁判所|は|判決|を|言い渡した'],
    ['乗り遅れてしまった', '乗り遅れて|しまった'],
    ['組み立ててください', '組み立てて|ください'],
    ['取り消してください', '取り消して|ください'],
    ['付け加えると', '付け加える|と'],
    ['彼は走り去った', '彼|は|走り去った'],
    ['雨が降り続いている', '雨|が|降り続いて|いる'],
    // a one-kanji stem
    ['見直す必要がある', '見直す|必要|が|ある'],
    ['見続ける', '見続ける'],
    ['見始めた', '見始めた'],
    ['見かけた', '見かけた'],
    ['寝すぎた', '寝すぎた'],
    ['着替える', '着替える'],
    // the noun of a compound
    ['打ち合わせがあります', '打ち合わせ|が|あります'],
    ['呼びかけに応じた', '呼びかけ|に|応じた'],
    ['持ち帰りでお願いします', '持ち帰り|で|お願いします'],
  ]
  arr.forEach(function (a) {
    const [str, want] = a
    t.equal(words(str), want, here + str)
  })
  t.equal(nlp('裁判所は判決を言い渡した').has('#Verb$'), true, here + '言い渡した is a verb')
  t.equal(nlp('乗り遅れてしまった').has('^#Verb'), true, here + '乗り遅れて is a verb')
  t.end()
})

// a stem is not glued to whatever comes after it
test('not a compound:', function (t) {
  const arr = [
    ['本を読み音楽を聞く', '本|を|読み|音楽|を|聞く'],
    ['休み時間に遊ぶ', '休み|時間|に|遊ぶ'],
    ['帰り道で会った', '帰り|道|で|会った'],
    ['見に行く', '見|に|行く'],
    ['雨降る', '雨|降る'],
    ['京都行きます', '京都|行きます'],
    ['今日本を読む', '今日|本|を|読む'],
    ['見せてください', '見せて|ください'],
  ]
  arr.forEach(function (a) {
    const [str, want] = a
    t.equal(words(str), want, here + str)
  })
  t.end()
})
