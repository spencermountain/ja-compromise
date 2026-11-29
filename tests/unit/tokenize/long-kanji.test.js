import test from 'tape'
import nlp from '../../_lib.js'
const here = '[long-kanji] '
nlp.verbose(false)

const words = str => nlp(str).docs[0].map(t => t.text).join('|')

test('a long run of kanji is cut into its words:', function (t) {
  const arr = [
    // a suffix on the end of a word - 化, 者, 率
    ['地球温暖化対策', '地球|温暖化|対策'],
    ['少子高齢化が深刻だ', '少子|高齢化|が|深刻|だ'],
    ['高齢者人口が増えた', '高齢者|人口|が|増えた'],
    ['経済成長率が下がった', '経済|成長率|が|下がった'],
    // a prefix on the front of one - 元, 副, 再
    ['安倍晋三元首相', '安倍|晋三|元首相'],
    ['田中元首相', '田中|元首相'],
    ['副社長が来た', '副社長|が|来た'],
    ['再検討する', '再検討する'],
    ['外国人観光客', '外国人|観光客'],
    ['日本料理店', '日本|料理店'],
    // one word that we don't know, beside words that we do
    ['国際宇宙基地は遠い', '国際|宇宙|基地|は|遠い'],
    ['交通事故現場', '交通|事故|現場'],
    ['情報処理技術者', '情報|処理|技術者'],
    ['自動運転技術の開発', '自動|運転|技術|の|開発'],
    ['有罪判決を言い渡した', '有罪|判決|を|言い渡した'],
    ['株式会社トヨタ自動車', '株式会社|トヨタ|自動車'],
  ]
  arr.forEach(function (a) {
    const [str, want] = a
    t.equal(words(str), want, here + str)
  })
  t.end()
})

test('..but a compound we know nothing about stays whole:', function (t) {
  const arr = [
    ['光合成反応', '光合成反応'],
    // a cut may not break a longer word that we know - not 大学|院生, 研究|所長
    ['大学院生です', '大学院生|です'],
    ['研究所長', '研究所長'],
    ['映画館長', '映画館長'],
    ['消費者物価指数', '消費者物価指数'],
    ['大学生', '大学生'],
    ['京都', '京都'],
    ['山田太郎', '山田|太郎'],
    ['鈴木一郎首相', '鈴木|一郎|首相'],
  ]
  arr.forEach(function (a) {
    const [str, want] = a
    t.equal(words(str), want, here + str)
  })
  t.end()
})
