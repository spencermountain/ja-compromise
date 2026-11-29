import { isKanji, isHiragana, isLowSurrogate, charAt } from '../lib.js'
import { canBeOkurigana } from '../okurigana.js'
import verbRule, { suruForm } from './verb-rule.js'
import { roots } from '../../../lexicon/lexicon.js'
import deconjugate from '../../../conjugate/deconjugate.js'
import { isNumeral } from '../../../numbers/kanji-number.js'
import { isSecondVerb } from '../../../conjugate/compound.js'

// a run of kanji is one word, unless we can account for every part of it.
//
// single kanji are nearly all words in their own right - 国, 人, 本 - so
// matching them greedily shatters any compound that isn't in the lexicon:
// 京都 → 京|都,  外国人参政権 → 外|国|人|参|政権.
// a compound left whole is a coarse answer.  a compound cut in the wrong
// places is a wrong one, and nothing downstream can repair it.
//
// so a run is only split when *known words of two or more kanji* cover all
// of it - 自然|言語|処理.  a single kanji may only stand alone where it is
// reliably a word:
//   - a number, and the counter after it     二十三|人,  令和|六|年
//   - a pronoun                              昨日|彼|は
//   - straight after a time-word             今日|本|を
//   - an honorific, closing the run          田中|様
//   - in front of a verb or adjective        雨|降る,  京都|行きます

const hasWord = Object.prototype.hasOwnProperty
const isWord = (lexicon, str) => hasWord.call(lexicon, str)

const hasTag = function (lexicon, str, want) {
  const tags = lexicon[str]
  if (typeof tags === 'string') {
    return want.has(tags.replace(/^#/, ''))
  }
  return Array.isArray(tags) && tags.some(t => want.has(t))
}
const timeTags = new Set(['Date', 'Time', 'WeekDay', 'Season', 'AmPm', 'Duration'])
const placeTags = new Set(['City', 'Country'])
const negators = new Set('不無未非')
// 東京 + 都, 大阪 + 府, 京都 + 市, 中国 + 人 - what a place-name can end in
const placeSuffix = new Set('都府県市区町村駅港人語製産内')
// what a time-word can end in - 来年|度, 今週|末, 午前|中
const timeSuffix = new Set('度末中間分頃後前内来初旬半号付版代目')
const pronoun = new Set(['Pronoun'])
const adverb = new Set(['Adverb'])
const lastName = new Set(['LastName'])
// 山田 + 家, 田中 + 屋 - what a family-name can end in, that isn't a given-name
const nameSuffix = new Set('家屋氏君様邸宅組派側')
const honorific = new Set(['Honorific'])
const verbStem = new Set(['VerbStem'])
// what a word can end in - 温暖|化, 感染|者, 可能|性
const wordSuffix = new Set('化者数的性用式型力率権界法費料員局省庁所館場党制感観論額量品機器線系層別版客店長賞')
// ..and begin with - 元|首相, 副|社長, 再|検討
const wordPrefix = new Set('元前副各全新再総現故両')

// 京 is 10^16, but it never begins a number - 京都 is a city
const startsNumber = (c) => isNumeral(c) && c !== '京'

// where does the run of kanji beginning at i end?
const runEnd = function (txt, i) {
  let end = i
  while (end < txt.length) {
    // 𠮷 is two units long
    const c = charAt(txt, end)
    if (!isKanji(c)) {
      break
    }
    end += c.length
  }
  return end
}

// no word begins with one of these, so no word ends just before one -
// 学生じゃない is not 学 + 生じ (生じる) + ゃない
const cantStart = new Set('ぁぃぅぇぉっゃゅょゎんー')

// 東京大学行きます - the last kanji of a run may belong to a word that
// carries on into the kana.  list them, earliest (so, longest) first.
const findTails = function (txt, start, end, lexicon, maxLen) {
  const tails = []
  for (let s = start; s < end; s += 1) {
    const max = Math.min(maxLen, txt.length - s)
    for (let len = max; len > end - s; len -= 1) {
      const str = txt.substr(s, len)
      if (isWord(lexicon, str) && !cantStart.has(txt[s + len])) {
        tails.push({ at: s, word: str })
        break
      }
    }
    // 勉強しなければ - a known verb, in a form the lexicon doesn't list
    const last = tails[tails.length - 1]
    const listed = last !== undefined && last.at === s ? s + last.word.length : end
    const str = verbRule(txt, s, lexicon, listed)
    if (str !== null) {
      if (last !== undefined && last.at === s) {
        tails.pop()
      }
      tails.push({ at: s, word: str })
    }
  }
  return tails
}

// split txt[start, end) into known pieces, using as few as possible.
// returns null if some part of it can't be accounted for.
const cover = function (txt, start, end, lexicon, opts = {}) {
  const { first = 'start', plain = false } = opts
  const memo = {}
  const walk = function (p, prev) {
    if (p === end) {
      return []
    }
    const key = p + prev
    if (memo[key] !== undefined) {
      return memo[key]
    }
    let best = null
    const consider = function (piece, type) {
      const rest = walk(p + piece.length, type)
      if (rest !== null && (best === null || rest.length + 1 < best.length)) {
        best = [piece].concat(rest)
      }
    }
    // known words, of two or more kanji
    for (let j = end; j >= p + 2; j -= 1) {
      const str = txt.slice(p, j)
      // 三|時|十|分 - after an hour, 十分 is ten minutes, and not 'enough'
      if (prev === 'counter' && txt[p - 1] === '時' && startsNumber(str[0]) && str.endsWith('分')) {
        continue
      }
      if (isWord(lexicon, str)) {
        if (prev === 'number') {
          // 1|時間|半
          consider(str, 'counter')
        } else if (j < end && placeSuffix.has(txt[j]) && hasTag(lexicon, str, placeTags)) {
          consider(str + txt[j], 'word')
          consider(str, 'word')
        } else {
          // (an adverb is no part of a compound either - 一番|背)
          const isTime = hasTag(lexicon, str, timeTags) || hasTag(lexicon, str, adverb)
          consider(str, isTime ? 'time' : 'word')
          // 温暖化, 感染者数 - a suffix or two on the end of it
          if (!plain && !isTime && j < end && wordSuffix.has(txt[j])) {
            consider(str + txt[j], 'word')
            if (j + 1 < end && wordSuffix.has(txt[j + 1])) {
              consider(str + txt[j] + txt[j + 1], 'word')
            }
          }
        }
      }
    }
    // 元首相, 副社長 - a prefix on the front of a word
    if (!plain && wordPrefix.has(txt[p]) && prev !== 'number') {
      for (let j = end; j >= p + 3; j -= 1) {
        const str = txt.slice(p + 1, j)
        if (isWord(lexicon, str) && !hasTag(lexicon, str, timeTags)) {
          consider(txt[p] + str, 'word')
        }
      }
    }
    // a whole number - 二十三
    if (prev !== 'number' && startsNumber(txt[p])) {
      let j = p + 1
      while (j < end && isNumeral(txt[j])) {
        j += 1
      }
      consider(txt.slice(p, j), 'number')
    }
    // one kanji, on its own
    const c = txt[p]
    if (c === '第' && p + 1 < end && startsNumber(txt[p + 1])) {
      // 第|三|回
      consider(c, 'single')
    } else if (c === '何' && prev !== 'number') {
      // 何|冊 - 'how many' stands in for a number
      consider(c, 'number')
    } else if (c === '半' && prev === 'counter') {
      // 一|時間|半
      consider(c, 'single')
    } else if (isWord(lexicon, c) && !startsNumber(c)) {
      const next = txt[p + 1]
      if (prev === 'number' || prev === 'counter') {
        // 三|人,  五|日|間
        consider(c, prev === 'number' ? 'counter' : 'single')
      } else if (prev === 'time' || hasTag(lexicon, c, pronoun)) {
        consider(c, 'single')
      } else if (p + 1 < end && (startsNumber(next) || (next === '何' && c === '今'))) {
        // 第|三|回,  今|何|時
        consider(c, 'single')
      } else if (p === end - 1 && prev === 'word' && hasTag(lexicon, c, honorific)) {
        consider(c, 'single')
      }
    }
    memo[key] = best
    return best
  }
  return walk(start, first)
}

// the part of a run that isn't an inflected word's stem
const splitBody = function (txt, start, end, lexicon) {
  // is this the counter of a number written in digits? - 3時間
  const first = isNumeral(txt[start - 1] || '') ? 'number' : 'start'
  if (end - start === 0) {
    return []
  }
  if (end - start === 1) {
    return [txt[start]]
  }
  const found = cover(txt, start, end, lexicon, { first })
  if (found !== null) {
    return found
  }
  // 100|円|玉 - the lexicon knows every counter
  if (first === 'number' && isWord(lexicon, txt[start])) {
    return [txt[start]].concat(splitBody(txt, start + 1, end, lexicon))
  }
  // a number is still a number, whatever comes after it - 三匹目
  if (startsNumber(txt[start])) {
    let j = start + 1
    while (j < end && isNumeral(txt[j])) {
      j += 1
    }
    if (j < end) {
      const rest = cover(txt, j, end, lexicon)
      // 三|匹|目 - the lexicon knows every counter
      if (rest === null && isWord(lexicon, txt[j])) {
        return [txt.slice(start, j), txt[j]].concat(splitBody(txt, j + 1, end, lexicon))
      }
      return [txt.slice(start, j)].concat(rest || [txt.slice(j, end)])
    }
  }
  // 毎日|外泊 - a time-word in front of a compound we don't know is its own word
  for (let j = end - 2; j >= start + 2; j -= 1) {
    const str = txt.slice(start, j)
    if (!isWord(lexicon, str) || !hasTag(lexicon, str, timeTags)) {
      continue
    }
    if (!timeSuffix.has(txt[j])) {
      return [str].concat(splitBody(txt, j, end, lexicon))
    }
    // 来年度 and 今週末 are words of their own - so the suffix goes with the
    // time-word, when that still leaves a whole word after it - 来年度|外泊
    if (end - (j + 1) >= 2) {
      return [str + txt[j]].concat(splitBody(txt, j + 1, end, lexicon))
    }
  }
  // 田中|太郎 - a family-name, and the given-name after it, are two words.
  // a given-name is two or three kanji, and may have a title behind it - 安倍|晋三|首相
  for (let j = Math.min(end - 1, start + 3); j >= start + 2; j -= 1) {
    const str = txt.slice(start, j)
    if (!isWord(lexicon, str) || !hasTag(lexicon, str, lastName)) {
      continue
    }
    const rest = end - j
    // 佐藤|健 - a one-kanji name, but only one that isn't a word, or a suffix - 山田|家, 石川|県
    if (rest === 1 && (isWord(lexicon, txt[j]) || placeSuffix.has(txt[j]) || nameSuffix.has(txt[j]))) {
      continue
    }
    if (rest <= 3 && !placeSuffix.has(txt[end - 1])) {
      return [str, txt.slice(j, end)]
    }
    for (let given = 2; given <= 3 && j + given < end; given += 1) {
      const title = cover(txt, j + given, end, lexicon)
      if (title !== null) {
        return [str, txt.slice(j, j + given)].concat(title)
      }
    }
  }
  // 国際|宇宙|基地 - one word of two kanji that we don't know, when plain words that we do know are all the rest.
  // (大学院生 is not 大学|院生 - the kanji on either side of the cut may not make a longer word that we know)
  if (end - start >= 4) {
    for (let g = start; g + 2 <= end; g += 1) {
      const before = g === start ? [] : cover(txt, start, g, lexicon, { first, plain: true })
      const after = g + 2 === end ? [] : cover(txt, g + 2, end, lexicon, { plain: true })
      if (before === null || after === null || before.length + after.length === 0) {
        continue
      }
      const last = before[before.length - 1]
      const joinsBack = last !== undefined && isWord(lexicon, last + txt[g])
      const joinsOn = after.length > 0 && isWord(lexicon, txt[g + 1] + after[0])
      if (!joinsBack && !joinsOn) {
        return before.concat(txt.slice(g, g + 2), after)
      }
    }
  }
  // an unknown compound stays whole
  return [txt.slice(start, end)]
}

const MAX_OKURI = 6

// 手紙届きました - 届く isn't in the lexicon, but its ending gives it away.
// is the last kanji of this run the stem of a verb we don't know?
const isUnknownStem = function (txt, end, lexicon) {
  const stem = txt[end - 1]
  if (isLowSurrogate(stem)) {
    return false
  }
  if (isWord(lexicon, stem) || cantStart.has(txt[end]) || !canBeOkurigana(txt.slice(end, end + 2))) {
    return false
  }
  let stop = end
  while (stop < txt.length && stop - end < MAX_OKURI && isHiragana(txt[stop])) {
    stop += 1
  }
  for (let j = stop; j >= end + 2; j -= 1) {
    if (deconjugate(txt.slice(end - 1, j))) {
      return true
    }
  }
  return false
}

/**
 * segment the kanji run that begins at i.
 * returns null when there's no run here (fewer than two kanji), or the
 * pieces and where they end - which may be past the run, in the kana.
 */
// 十分 is 'enough' - but it's also ten minutes, when something takes that long
const takesTime = /^(?:も|は)?(?:かか|ほど|ぐらい|くらい|待|遅れ|休)/
const isMinutes = function (txt, i, end) {
  return txt[end - 1] === '分' && isNumeral(txt[end - 2]) && (txt[i - 1] === '時' || takesTime.test(txt.slice(end, end + 5)))
}

const kanjiRun = function (txt, i, lexicon, maxLen) {
  const end = runEnd(txt, i)
  if (end - i < 2) {
    return null
  }
  // 歩いて|十|分|かかります
  if (startsNumber(txt[i]) && isMinutes(txt, i, end)) {
    let j = i
    while (j < end - 1 && isNumeral(txt[j])) {
      j += 1
    }
    if (j === end - 1) {
      return { pieces: [txt.slice(i, j), '分'], end }
    }
  }
  const tails = findTails(txt, i, end, lexicon, maxLen)
  let tail = tails[0]
  // if the run is made of known words, a tail may not cut one in half -
  // 学生|じゃない, not 学|生じ|ゃない
  const whole = cover(txt, i, end, lexicon)
  if (whole !== null) {
    const edges = new Set()
    let at = i
    whole.forEach(str => {
      edges.add(at)
      at += str.length
    })
    tail = tails.find(o => edges.has(o.at))
  }
  if (tail === undefined) {
    // 外泊 + します - a compound we don't know, and its する, are one verb
    // (再検討 + する - a word we only know by its prefix or suffix is one too)
    const suru = suruForm(txt, end, lexicon, roots)
    if (suru !== null) {
      const pieces = splitBody(txt, i, end, lexicon)
      const last = pieces[pieces.length - 1]
      if (last.length >= 2 && !isWord(lexicon, last)) {
        pieces[pieces.length - 1] = last + suru
        return { pieces, end: end + suru.length }
      }
    }
    // leave an unknown verb's stem on its own, to collect its okurigana later
    if (whole === null && isUnknownStem(txt, end, lexicon)) {
      return { pieces: splitBody(txt, i, end - 1, lexicon).concat(txt[end - 1]), end }
    }
    return { pieces: splitBody(txt, i, end, lexicon), end }
  }
  // 不適切に - 不 turns the word after it around, and can't be left on its own
  if (tail.at === i + 1 && negators.has(txt[i])) {
    return { pieces: [txt.slice(i, end)], end }
  }
  // 見 + 直す, 着 + 替える - a one-kanji stem, and a second verb, are one verb
  if (tail.at === i + 1 && hasTag(lexicon, txt[i], verbStem) && isSecondVerb(roots[tail.word] || tail.word)) {
    return { pieces: [txt[i] + tail.word], end: tail.at + tail.word.length }
  }
  const pieces = splitBody(txt, i, tail.at, lexicon)
  pieces.push(tail.word)
  return { pieces, end: tail.at + tail.word.length }
}

export default kanjiRun
