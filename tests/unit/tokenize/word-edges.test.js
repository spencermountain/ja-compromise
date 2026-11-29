import test from 'tape'
import nlp from '../../_lib.js'
const here = '[word-edges] '

const terms = (str) => nlp(str).json()[0].terms.map(t => t.text)
const check = function (t, arr) {
  arr.forEach(([str, want]) => {
    t.deepEqual(terms(str), want, here + str)
  })
}

test('a place or a time, and its particle, are two terms:', function (t) {
  check(t, [
    ['寝る前に歯を磨く', ['寝る', '前', 'に', '歯', 'を', '磨く']],
    ['後で話します', ['後', 'で', '話します']],
    ['仕事の後に飲みます', ['仕事', 'の', '後', 'に', '飲みます']],
    ['次に砂糖を入れる', ['次', 'に', '砂糖', 'を', '入れる']],
    ['最後に火を消す', ['最後', 'に', '火', 'を', '消す']],
    ['最初に手を洗う', ['最初', 'に', '手', 'を', '洗う']],
    ['先に帰ります', ['先', 'に', '帰ります']],
    ['母と一緒に行く', ['母', 'と', '一緒', 'に', '行く']],
  ])
  t.end()
})

test('…but an adverb that ends in に is one:', function (t) {
  check(t, [
    ['本当に寒い', ['本当に', '寒い']],
    ['特に夏が好き', ['特に', '夏', 'が', '好き']],
    ['急に止まった', ['急に', '止まった']],
    ['すぐに行きます', ['すぐに', '行きます']],
    ['たまに会います', ['たまに', '会います']],
    ['静かに歩く', ['静かに', '歩く']],
  ])
  const doc = nlp('急に止まった')
  t.ok(doc.match('急に').has('#Adverb'), here + '急に is an adverb')
  t.ok(nlp('後で話します').match('後').has('#Noun'), here + '後 is a noun')
  t.end()
})

test('a determiner is not part of its noun:', function (t) {
  check(t, [
    ['あの人は医者です', ['あの', '人', 'は', '医者', 'です']],
    ['あのひとはせんせいです', ['あの', 'ひと', 'は', 'せんせい', 'です']],
    ['あの方はどなたですか', ['あの', '方', 'は', 'どなた', 'です', 'か']],
  ])
  t.end()
})

test('sentence-final particles each stand alone:', function (t) {
  check(t, [
    ['寒いね。', ['寒い', 'ね']],
    ['雨だね。', ['雨', 'だ', 'ね']],
    ['そうですね。', ['そう', 'です', 'ね']],
    ['高いですよね', ['高い', 'です', 'よ', 'ね']],
    ['行くかどうか知らない', ['行く', 'か', 'どう', 'か', '知らない']],
    ['高いかどうか聞きます', ['高い', 'か', 'どう', 'か', '聞きます']],
  ])
  t.end()
})

test('a family-name and a given-name are two terms:', function (t) {
  check(t, [
    ['山本一郎は学生だ', ['山本', '一郎', 'は', '学生', 'だ']],
    ['鈴木花子さん', ['鈴木', '花子', 'さん']],
    ['伊藤博文首相', ['伊藤', '博文', '首相']],
    ['佐藤健さん', ['佐藤', '健', 'さん']],
    // …but a family-name isn't always followed by one
    ['山田さん', ['山田', 'さん']],
    ['田中先生', ['田中', '先生']],
    ['石川県', ['石川県']],
  ])
  t.ok(nlp('山本一郎は学生だ').match('山本').has('#LastName'), here + '山本 is a family-name')
  t.end()
})

test('ten minutes is not enough:', function (t) {
  check(t, [
    ['十分かかります', ['十', '分', 'かかります']],
    ['二時十分に出ます', ['二', '時', '十', '分', 'に', '出ます']],
    ['十分ほど待ちました', ['十', '分', 'ほど', '待ちました']],
    ['時間は十分あります', ['時間', 'は', '十分', 'あります']],
  ])
  t.end()
})

test('kana verbs:', function (t) {
  check(t, [
    // a verb we know
    ['なまえをかきません', ['なまえ', 'を', 'かきません']],
    ['ともだちにあいました', ['ともだち', 'に', 'あいました']],
    // a する-noun we know
    ['まいにちべんきょうします', ['まいにち', 'べんきょうします']],
    ['へやをそうじしました', ['へや', 'を', 'そうじしました']],
    // a verb we don't, by its polite ending
    ['ごみをひろいます', ['ごみ', 'を', 'ひろいます']],
    // a て-form and its helper are still two terms
    ['ほんをよんでいます', ['ほん', 'を', 'よんで', 'います']],
    ['何をしていますか', ['何', 'を', 'して', 'います', 'か']],
  ])
  t.ok(nlp('ごみをひろいます').match('ひろいます').has('#Verb'), here + 'an unknown polite verb is a verb')
  t.ok(nlp('まいにちべんきょうします').match('べんきょうします').has('#Verb'), here + 'a kana する-verb is a verb')
  t.end()
})

test('the way of doing something is one noun:', function (t) {
  check(t, [
    ['漢字の書き方', ['漢字', 'の', '書き方']],
    ['切符の買い方を聞く', ['切符', 'の', '買い方', 'を', '聞く']],
  ])
  t.ok(nlp('漢字の書き方').match('書き方').has('#Noun'), here + '書き方 is a noun')
  t.end()
})

test('a time-word comes off the front of a compound:', function (t) {
  check(t, [
    ['毎週外泊します', ['毎週', '外泊します']],
    ['来年度外泊します', ['来年度', '外泊します']],
  ])
  t.end()
})
