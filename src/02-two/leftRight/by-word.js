// rules for one word, by the word or tag on either side of it.
// '_' is our word - '#TimeCounter _ -> #Time' means 'after a TimeCounter, tag this as a Time'
// the syntax is in ./README.md
export default {
  // 半 is the 'half' after a time - 三時[半], 一時間[半]
  半: ['#TimeCounter _ -> #Time | #Date', '#DurationCounter _ -> #Duration | #Date'],

  // 三時[ごろ] is 'around' a time, like ぐらい
  'ごろ|頃': ['(#Time|#TimeCounter) _ -> #AdverbialParticle'],

  // 大変 is 'very' before a word, but 'hard' before the copula - 仕事は[大変]です
  大変: [
    '_ #Copula -> #Adjective | #NaAdjective',
    '_ (な|だ|です|で) -> #Adjective | #NaAdjective',
    '_ $ -> #Adjective | #NaAdjective',
  ],

  // [なく]なる is 'to become none' - the adverb-form of ない, and not 泣く or 鳴く
  なく: ['_ (なる|なって|なった|なります|なりました|ならない|なれば|なったら) -> #Adverb | !#Infinitive | !#PresentTense'],

  // 机の[した]に is 下, 'under' - anywhere else, した is the past of する
  した: ['の _ (に|で|を|は|が|も|から|まで|へ) -> #Noun | !#PastTense'],
}
