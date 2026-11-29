import test from 'tape'
import nlp from '../../_lib.js'
const here = '[level-two] '

const terms = (str) => nlp(str).json()[0].terms.map(t => t.text)
const check = function (t, arr) {
  arr.forEach(([str, want]) => {
    t.deepEqual(terms(str), want, here + str)
  })
}
// the tags of the one term with this text
const has = (str, word, tag) => nlp(str).match(word).has('#' + tag)

test('the copula, and a particle after it, are two terms:', function (t) {
  check(t, [
    ['学生だから安い', ['学生', 'だ', 'から', '安い']],
    ['静かだが寒い', ['静か', 'だ', 'が', '寒い']],
    ['これは便利だけど高い', ['これ', 'は', '便利', 'だ', 'けど', '高い']],
    ['父は七十歳ですが元気です', ['父', 'は', '七十', '歳', 'です', 'が', '元気', 'です']],
    ['きれいですけど高い', ['きれい', 'です', 'けど', '高い']],
    ['魚が好きなのでよく食べる', ['魚', 'が', '好き', 'な', 'ので', 'よく', '食べる']],
    ['元気なのに休んだ', ['元気', 'な', 'のに', '休んだ']],
    // …but not when they begin a sentence, or a clause
    ['だから行かない', ['だから', '行かない']],
    ['だけど行きます', ['だけど', '行きます']],
    ['なので帰ります', ['なので', '帰ります']],
    ['今日は寒い、だけど行く', ['今日', 'は', '寒い', 'だけど', '行く']],
    // …and not inside a word
    ['からだが痛い', ['からだ', 'が', '痛い']],
    ['学生ではない', ['学生', 'ではない']],
  ])
  t.end()
})

test('a stack of particles is one term each:', function (t) {
  check(t, [
    ['五時までに帰る', ['五', '時', 'まで', 'に', '帰る']],
    ['公園では遊ばない', ['公園', 'で', 'は', '遊ばない']],
    ['健康のために歩く', ['健康', 'の', 'ため', 'に', '歩く']],
    ['では、始めましょう', ['では', '始めましょう']],
    ['それでは行きます', ['それでは', '行きます']],
    // の is 'the one', and に is where the change goes
    ['大きいのに替えました', ['大きい', 'の', 'に', '替えました']],
    ['高いのにします', ['高い', 'の', 'に', 'します']],
    // …but before any other verb, のに is 'even though'
    ['眠いのに働く', ['眠い', 'のに', '働く']],
    ['忙しいのに来てくれた', ['忙しい', 'のに', '来て', 'くれた']],
  ])
  t.ok(has('健康のために歩く', '健康', 'Noun'), here + '健康 is a noun before の')
  t.ok(has('健康な人', '健康', 'Adjective'), here + '健康 is an adjective before な')
  t.end()
})

test('a て-form never swallows its helper:', function (t) {
  check(t, [
    ['話をしてくれました', ['話', 'を', 'して', 'くれました']],
    ['友達が勧めてくれた', ['友達', 'が', '勧めて', 'くれた']],
    ['先生に褒めてもらいました', ['先生', 'に', '褒めて', 'もらいました']],
    ['壁に貼ってあります', ['壁', 'に', '貼って', 'あります']],
    ['全部忘れてしまった', ['全部', '忘れて', 'しまった']],
    ['行ったことはまだありません', ['行った', 'こと', 'は', 'まだ', 'ありません']],
    // an unknown kana verb is still found by its ending
    ['ごみをひろいます', ['ごみ', 'を', 'ひろいます']],
  ])
  t.end()
})

test('inflected words stay whole:', function (t) {
  check(t, [
    ['音がうるさくて眠れない', ['音', 'が', 'うるさくて', '眠れない']],
    ['野菜を細かく切る', ['野菜', 'を', '細かく', '切る']],
    ['久しぶりに会う', ['久しぶりに', '会う']],
    ['みんなに好かれている', ['みんな', 'に', '好かれて', 'いる']],
    ['この靴は歩きやすい', ['この', '靴', 'は', '歩きやすい']],
    ['この本は読みにくかった', ['この', '本', 'は', '読みにくかった']],
    ['焼き鳥を食べる', ['焼き鳥', 'を', '食べる']],
    ['天ぷらを食べる', ['天ぷら', 'を', '食べる']],
    ['クラスで一番背が高い', ['クラス', 'で', '一番', '背', 'が', '高い']],
    ['毎朝波の音が聞こえる', ['毎朝', '波', 'の', '音', 'が', '聞こえる']],
  ])
  t.ok(has('この靴は歩きやすい', '歩きやすい', 'Adjective'), here + '歩きやすい is an adjective')
  t.ok(has('この本は読みにくかった', '読みにくかった', 'Adjective'), here + '読みにくかった is an adjective')
  t.ok(has('この本は読みにくかった', '読みにくかった', 'PastTense'), here + '…in the past tense')
  t.ok(has('野菜を細かく切る', '細かく', 'Adverb'), here + '細かく is an adverb')
  t.end()
})

test('tags, by the word beside them:', function (t) {
  const arr = [
    // 'everyone' is a noun
    ['家族みんなで行く', 'みんな', 'Noun'],
    ['みんな疲れた', 'みんな', 'Noun'],
    // an adverb stays one, before の and より
    ['たくさんの人が来る', 'たくさん', 'Adverb'],
    ['いつもより寒い', 'いつも', 'Adverb'],
    ['もし雨が降ったら帰る', 'もし', 'Adverb'],
    // an adjective's conditional is still an adjective
    ['安ければ買う', '安ければ', 'Adjective'],
    ['行けば分かる', '行けば', 'Verb'],
    // 大変 is 'hard' before the copula, and 'very' before anything else
    ['仕事は大変です', '大変', 'Adjective'],
    ['大変な仕事', '大変', 'Adjective'],
    ['大変おいしい', '大変', 'Adverb'],
    ['バスのほうが楽です', '楽', 'Adjective'],
    ['バスのほうが楽です', 'ほう', 'Noun'],
    ['どちらがいいですか', 'どちら', 'QuestionWord'],
    ['どなたですか', 'どなた', 'QuestionWord'],
    ['すみませんが、水をください', 'すみません', 'Expression'],
    // した is the past of する - but 下, after の
    ['スキーをしたとき転んだ', 'した', 'Verb'],
    ['机のしたにある', 'した', 'Noun'],
    // なく|なる is 'to become none'
    ['お金がなくなった', 'なく', 'Adverb'],
    // X が N で、 - the copula, closing its clause
    ['読むのが趣味で、よく本を買う', 'で', 'Copula'],
    ['公園で遊ぶ', 'で', 'Particle'],
    ['時間がない', 'ない', 'Verb'],
  ]
  arr.forEach(([str, word, tag]) => {
    t.ok(has(str, word, tag), here + `${word} is #${tag} in ${str}`)
  })
  t.end()
})
