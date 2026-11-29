// rules for any word that has this tag, by the word or tag on either side of it.
// '_' is our word - '#Adjective _ -> !#Honorific' means 'after an Adjective, remove the Honorific tag'
// the syntax is in ./README.md
export default {
  '#Honorific': [
    // 新しい[先生] is 'a new teacher' - a title comes after a name, not after an adjective
    '#Adjective _ -> !#Honorific',
  ],
  '#NaAdjective': [
    // [健康]のために - before の, a な-adjective is being used as a noun
    '_ の -> #Noun',
  ],
}
