# Left-right tagger

Rules that change the tags of one word, by looking at the word before it and the word after it.

It goes through the text once, so it is much faster than a list of `.match().tag()` calls.
It is the same idea, and the same rule-format, as the left-right tagger in [compromise](https://github.com/spencermountain/compromise).

- `by-word.js` - rules for one word - `半`
- `by-tag.js` - rules for any word with a tag - `#Honorific`
- `_lib.js` - reads the rules, and runs them. There is no language in this file.

## A rule

```js
// by-word.js
半: ['#TimeCounter _ -> #Time | #Date'],

// by-tag.js
'#Honorific': ['#Adjective _ -> !#Honorific'],
```

The `_` is our word. Only this word is tagged.

| Rule | Meaning |
| --- | --- |
| `の _` | the word before is `の` |
| `_ #Noun` | the word after has the `Noun` tag |
| `_ (は\|が\|#Value)` | the word after is any of these |
| `^ _` | our word is the first one |
| `_ $` | our word is the last one |
| `^の _` | `の` is the first word, and ours is the second |
| `_ #Noun$` | the noun is the last word, and ours is before it |

After the `->` is what to do. Each `|` is one more thing to do, and all of them are done, in order:

```js
'の _ -> #Noun'             // add a tag
'の _ -> !#Verb'            // remove a tag
'の _ -> #Noun | #Plural'   // add two tags
```

A key can be many words, like `'さん|様': [..]`.

## Things to know

- Words are as they are in `term.normal`.
- The start `^` and the end `$` are the start and end of a clause. A sentence is split on its commas, by `methods.two.quickSplit`.
- Every rule looks at the tags as they were before this step. One rule can not use the result of another rule.
- This step runs near the end of the preTagger, after the dates and before the names. A rule here can use the tags of the steps before it.
- There is one word at most on each side. A rule that needs more than that is a `.match()` rule.
- No `?`, `*`, `+`, regex, or `!` in the words around it.
- A rule that is written wrongly throws an error when the library loads.
