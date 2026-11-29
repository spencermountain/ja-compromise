import test from 'tape'
import nlp from '../../_lib.js'
const here = '[mama-shika] '
nlp.verbose(false)

const words = str => nlp(str).docs[0].map(t => t.text)

test('まま, しか:', function (t) {
  // まま is a word - not そのま|まで
  t.deepEqual(words('そのままでいい'), ['その', 'まま', 'で', 'いい'], here + 'そのままで')
  t.deepEqual(words('そのまま食べる'), ['その', 'まま', '食べる'], here + 'そのまま')
  t.deepEqual(words('五時まで待つ'), ['五', '時', 'まで', '待つ'], here + 'まで')
  // しか is a particle - not a form of 敷く
  t.deepEqual(words('水しかない'), ['水', 'しか', 'ない'], here + 'しかない')
  t.deepEqual(words('これしかなかった'), ['これ', 'しか', 'なかった'], here + 'しかなかった')
  t.equal(nlp('水しかない').has('#Noun #Particle #Negative'), true, here + 'しか is a particle')
  t.deepEqual(words('一つにしかない'), ['一つ', 'に', 'しか', 'ない'], here + 'にしかない')
  // ..but after を, or with nothing before it, it is 敷く
  t.deepEqual(words('布団をしかない'), ['布団', 'を', 'しかない'], here + 'をしかない')
  t.deepEqual(words('しかない'), ['しかない'], here + 'a lone しかない')
  // a particle before ない is still a particle
  t.equal(nlp('お金がない').has('#Noun #Particle #Negative'), true, here + 'が is a particle')
  t.equal(nlp('食べない').has('^#Verb$'), true, here + '食べない is one verb')
  t.end()
})
