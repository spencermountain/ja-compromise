(function (global, factory) {
  typeof exports === 'object' && typeof module !== 'undefined' ? module.exports = factory() :
  typeof define === 'function' && define.amd ? define(factory) :
  (global = typeof globalThis !== 'undefined' ? globalThis : global || self, global.jaCompromise = factory());
})(this, (function () { 'use strict';

  const methods$p = {
    one: {},
    two: {},
    three: {},
    four: {},
  };

  const model$4 = {
    one: {},
    two: {},
    three: {},
  };
  const compute$8 = {};
  const hooks = [];

  var tmpWrld = { methods: methods$p, model: model$4, compute: compute$8, hooks };

  const fns$4 = {
    /** add metadata to term objects */
    compute: function (input, options) {
      const { world } = this;
      const compute = world.compute;
      // do one method
      if (typeof input === 'string' && Object.hasOwn(compute, input)) {
        compute[input](this, options);
      }
      // allow a list of methods
      else if (Array.isArray(input)) {
        input.forEach(name => {
          if (Object.hasOwn(world.compute, name)) {
            compute[name](this, options);
          } else {
            console.warn('no compute:', input); // eslint-disable-line
          }
        });
      }
      // allow a custom compute function
      else if (typeof input === 'function') {
        input(this, options);
      } else {
        console.warn('no compute:', input); // eslint-disable-line
      }
      return this
    },
  };

  // wrappers for loops in javascript arrays

  // call the callback with a one-match view
  const wrap$3 = (view, cb) => (ptr, i) => cb(view.update([ptr]), i);

  const forEach = function (cb) {
    this.fullPointer.forEach(wrap$3(this, cb));
    return this
  };

  const map = function (cb, empty) {
    const run = wrap$3(this, cb);
    const res = this.fullPointer.map((ptr, i) => {
      const out = run(ptr, i);
      // if we returned nothing, return a view
      if (out === undefined) {
        return this.none()
      }
      return out
    });
    if (res.length === 0) {
      return empty || this.update([])
    }
    // return an array of values, or View objects?
    // user can return either from their callback
    if (res[0] !== undefined) {
      // array of strings
      if (typeof res[0] === 'string') {
        return res
      }
      // array of objects
      if (typeof res[0] === 'object' && (res[0] === null || !res[0].isView)) {
        return res
      }
    }
    // return a View object
    let all = [];
    res.forEach(ptr => {
      all = all.concat(ptr.fullPointer);
    });
    return this.toView(all)
  };

  const filter = function (cb) {
    return this.update(this.fullPointer.filter(wrap$3(this, cb)))
  };

  const find$1 = function (cb) {
    const found = this.fullPointer.find(wrap$3(this, cb));
    if (found === undefined) {
      return this.update([])
    }
    return this.update([found])
  };

  const some$1 = function (cb) {
    return this.fullPointer.some(wrap$3(this, cb))
  };

  const random = function (n = 1) {
    let ptrs = this.fullPointer;
    let r = Math.floor(Math.random() * ptrs.length);
    //prevent it from going over the end
    if (r + n > this.length) {
      r = this.length - n;
      r = r < 0 ? 0 : r;
    }
    ptrs = ptrs.slice(r, r + n);
    return this.update(ptrs)
  };
  var loops = { forEach, map, filter, find: find$1, some: some$1, random };

  // small helpers shared by the View class and its methods

  // the pointer, or one per sentence for a full document
  const rawPointer = view => view.pointer || view.docs.map((_d, n) => [n]);

  // tag new terms, if the tagger is loaded
  const retag = function (view, computes) {
    view.compute([...computes, 'freeze', 'lexicon']);
    if (view.world.compute.preTagger) {
      view.compute('preTagger');
    }
    view.compute('unfreeze');
    return view
  };

  const utils = {
    /** */
    termList: function () {
      return this.methods.one.termList(this.docs)
    },
    /** return individual terms*/
    terms: function (n) {
      const m = this.match('.');
      // this is a bit faster than .match('.') 
      // let ptrs = []
      // this.docs.forEach((terms) => {
      //   terms.forEach((term) => {
      //     let [y, x] = term.index || []
      //     ptrs.push([y, x, x + 1])
      //   })
      // })
      // let m = this.update(ptrs)
      return typeof n === 'number' ? m.eq(n) : m
    },

    /** */
    groups: function (group) {
      if (group || group === 0) {
        return this.update(this._groups[group] || [])
      }
      // return an object of Views
      const res = {};
      Object.keys(this._groups).forEach(k => {
        res[k] = this.update(this._groups[k]);
      });
      // this._groups = null
      return res
    },
    /** */
    eq: function (n) {
      const ptr = rawPointer(this);
      if (ptr[n]) {
        return this.update([ptr[n]])
      }
      return this.none()
    },
    /** */
    first: function () {
      return this.eq(0)
    },
    /** */
    last: function () {
      const n = this.fullPointer.length - 1;
      return this.eq(n)
    },

    /** grab term[0] for every match */
    firstTerms: function () {
      return this.match('^.')
    },

    /** grab the last term for every match  */
    lastTerms: function () {
      return this.match('.$')
    },

    /** */
    slice: function (min, max) {
      return this.update(rawPointer(this).slice(min, max))
    },

    /** return a view of the entire document */
    all: function () {
      return this.update().toView()
    },
    /**  */
    fullSentences: function () {
      const ptrs = this.fullPointer.map(a => [a[0]]); //lazy!
      return this.update(ptrs).toView()
    },
    /** return a view of no parts of the document */
    none: function () {
      return this.update([])
    },

    /** are these two views looking at the same words? */
    isDoc: function (b) {
      if (!b || !b.isView) {
        return false
      }
      const aPtr = this.fullPointer;
      const bPtr = b.fullPointer;
      if (aPtr.length !== bPtr.length) {
        return false
      }
      // ensure [n, start, end] are all the same
      return aPtr.every((ptr, i) => bPtr[i] && ptr[0] === bPtr[i][0] && ptr[1] === bPtr[i][1] && ptr[2] === bPtr[i][2])
    },

    /** how many seperate terms does the document have? */
    wordCount: function () {
      return this.docs.reduce((count, terms) => {
        count += terms.filter(t => t.text !== '').length;
        return count
      }, 0)
    },

    // is the pointer the full sentence?
    isFull: function () {
      const ptrs = this.pointer;
      if (!ptrs) {
        return true
      }
      // must start at beginning
      if (ptrs.length === 0 || ptrs[0][0] !== 0) {
        return false
      }
      let wantTerms = 0;
      let haveTerms = 0;
      this.document.forEach(terms => wantTerms += terms.length);
      this.docs.forEach(terms => haveTerms += terms.length);
      return wantTerms === haveTerms
      // for (let i = 0; i < ptrs.length; i += 1) {
      //   let [n, start, end] = ptrs[i]
      //   // it's not the start
      //   if (n !== i || start !== 0) {
      //     return false
      //   }
      //   // it's too short
      //   if (document[n].length > end) {
      //     return false
      //   }
      // }
      // return true
    },

    // return the nth elem of a doc
    getNth: function (n) {
      if (typeof n === 'number') {
        return this.eq(n)
      } else if (typeof n === 'string') {
        return this.if(n)
      }
      return this
    }

  };
  utils.group = utils.groups;
  utils.fullSentence = utils.fullSentences;
  utils.sentence = utils.fullSentences;
  utils.lastTerm = utils.lastTerms;
  utils.firstTerm = utils.firstTerms;

  const methods$o = { ...utils, ...fns$4, ...loops };

  // aliases
  methods$o.get = methods$o.eq;

  class View {
    constructor(document, pointer, groups = {}) {
      // invisible props
      const props = [
        ['document', document],
        ['world', tmpWrld],
        ['_groups', groups],
        ['_cache', null],
      ];
      props.forEach(a => {
        Object.defineProperty(this, a[0], {
          value: a[1],
          writable: true,
        });
      });
      this.ptrs = pointer;
    }
    /* getters:  */
    get docs() {
      let docs = this.document;
      if (this.ptrs) {
        docs = tmpWrld.methods.one.getDoc(this.ptrs, this.document);
      }
      return docs
    }
    get pointer() {
      return this.ptrs
    }
    get methods() {
      return this.world.methods
    }
    get model() {
      return this.world.model
    }
    get hooks() {
      return this.world.hooks
    }
    get isView() {
      return true //this comes in handy sometimes
    }
    // is the view not-empty?
    get found() {
      return this.docs.length > 0
    }
    // how many matches we have
    get length() {
      return this.docs.length
    }
    // return a more-hackable pointer
    get fullPointer() {
      const { docs, ptrs, document } = this;
      // compute a proper pointer, from docs
      const pointers = ptrs || docs.map((_d, n) => [n]);
      // do we need to repair it, first?
      return pointers.map(a => {
        // eslint-disable-next-line prefer-const
        let [n, start, end, id, endId] = a;
        start ||= 0;
        end ||= (document[n] || []).length;
        //add frozen id, for good-measure
        if (document[n]?.[start]) {
          id ||= document[n][start].id;
          if (document[n][end - 1]) {
            endId ||= document[n][end - 1].id;
          }
        }
        return [n, start, end, id, endId]
      })
    }
    // create a new View, from this one
    update(pointer) {
      const m = new View(this.document, pointer);
      // send the cache down, too?
      if (this._cache && pointer?.length > 0) {
        // only keep cache if it's a full-sentence
        const cache = [];
        pointer.forEach((ptr, i) => {
          const [n, start, end] = ptr;
          if (ptr.length === 1) {
            cache[i] = this._cache[n];
          } else if (start === 0 && this.document[n].length === end) {
            cache[i] = this._cache[n];
          }
        });
        if (cache.length > 0) {
          m._cache = cache;
        }
      }
      m.world = this.world;
      return m
    }
    // create a new View, from this one
    toView(pointer) {
      return new View(this.document, pointer || this.pointer)
    }
    fromText(input) {
      const { methods } = this;
      //assume ./01-tokenize is installed
      const document = methods.one.tokenize.fromString(input, this.world);
      const doc = new View(document);
      doc.world = this.world;
      return retag(doc, ['normal'])
    }
    clone() {
      // clone the whole document
      let document = this.document.slice(0); //node 17: structuredClone(document);
      document = document.map(terms => {
        return terms.map(term => {
          term = { ...term };
          term.tags = new Set(term.tags);
          return term
        })
      });
      // clone only sub-document ?
      const m = this.update(this.pointer);
      m.document = document;
      m._cache = this._cache; //clone this too?
      return m
    }
  }
  Object.assign(View.prototype, methods$o);
  // subclasses set their own name on their prototype
  View.prototype.viewType = 'View';

  var version$1 = '14.21.0';

  const isObject$1 = function (item) {
    return item && typeof item === 'object' && !Array.isArray(item)
  };

  const isUnsafeKey = key => key === '__proto__' || key === 'constructor' || key === 'prototype';

  // recursive merge of objects
  function mergeDeep(model, plugin) {
    if (isObject$1(plugin)) {
      for (const key in plugin) {
        // prevent prototype pollution
        if (isUnsafeKey(key)) {
          continue
        }
        if (isObject$1(plugin[key])) {
          if (!model[key]) {
            model[key] = {};
          }
          mergeDeep(model[key], plugin[key]); //recursion
        } else if (Array.isArray(plugin[key]) && Array.isArray(model[key])) {
          // a list, like model.one.contractions, is added to - not replaced
          model[key] = model[key].concat(plugin[key]);
        } else {
          model[key] = plugin[key];
        }
      }
    }
    return model
  }
  // const merged = mergeDeep({ a: 1 }, { b: { c: { d: { e: 12345 } } } })
  // console.dir(merged, { depth: 5 })

  // vroom
  function mergeQuick(model, plugin) {
    for (const key in plugin) {
      if (isUnsafeKey(key)) continue
      model[key] ||= {};
      Object.assign(model[key], plugin[key]);
    }
    return model
  }

  // verb forms, then adjective forms
  const irregularForms = [
    ['pastTense', 'Past'],
    ['presentTense', 'Present'],
    ['gerund', 'Gerund'],
    ['comparative', 'Comparative'],
    ['superlative', 'Superlative'],
  ];

  const addIrregulars = function (model, conj) {
    const m = model.two.models || {};
    Object.keys(conj).forEach(k => {
      irregularForms.forEach(([prop, name]) => {
        const form = conj[k][prop];
        if (!form) {
          return
        }
        if (m['to' + name]) {
          m['to' + name].ex[k] = form;
        }
        if (m['from' + name]) {
          m['from' + name].ex[form] = k;
        }
      });
    });
  };

  const extend = function (plugin, world, View, nlp) {
    // support array of plugins
    if (Array.isArray(plugin)) {
      plugin.forEach(p => extend(p, world, View, nlp));
      return
    }
    const { methods, model, compute, hooks } = world;
    if (plugin.methods) {
      mergeQuick(methods, plugin.methods);
    }
    if (plugin.model) {
      mergeDeep(model, plugin.model);
    }
    if (plugin.irregulars) {
      addIrregulars(model, plugin.irregulars);
    }
    // shallow-merge compute
    if (plugin.compute) {
      Object.assign(compute, plugin.compute);
    }
    // append new hooks
    if (hooks) {
      world.hooks = hooks.concat(plugin.hooks || []);
    }
    // Notify plugins when replacement creates new terms.
    if (plugin.onReplace) {
      methods.one.onReplace = (methods.one.onReplace || []).concat(plugin.onReplace);
    }
    // assign new class methods
    if (plugin.api) {
      plugin.api(View);
    }
    if (plugin.lib) {
      Object.keys(plugin.lib).forEach(k => (nlp[k] = plugin.lib[k]));
    }
    if (plugin.tags) {
      nlp.addTags(plugin.tags);
    }
    if (plugin.words) {
      nlp.addWords(plugin.words);
    }
    if (plugin.frozen) {
      nlp.addWords(plugin.frozen, true);
    }
    if (plugin.mutate) {
      plugin.mutate(world, nlp);
    }
  };

  // Shared CLI colors and styles. Plain text when NO_COLOR is set, as the convention asks
  const off = typeof process !== 'undefined' && Object.hasOwn(process.env || {}, 'NO_COLOR');
  const color = code => s => (off ? s : '\x1b[' + code + 'm' + s + '\x1b[0m');

  const green = color(32);
  const red = color(31);
  const blue = color(34);
  const cyan = color(36);
  const yellow = color(33);
  // used by name, from the tagset colors
  const magenta = color(35);
  const dim = color(2);
  const i$1 = color(3);
  const b = color(1);
  const ul = color(4);
  const grey = color(90);

  var cli$1 = /*#__PURE__*/Object.freeze({
    __proto__: null,
    b: b,
    blue: blue,
    cyan: cyan,
    dim: dim,
    green: green,
    grey: grey,
    i: i$1,
    magenta: magenta,
    red: red,
    ul: ul,
    yellow: yellow
  });

  const env = globalThis.process?.env ?? globalThis.env ?? {};
  const debug$3 = { tags: Boolean(env.DEBUG_TAGS) };

  // Capture only the requested terms, and only while tracing.
  const before = term => {
    if (debug$3.tags && (!debug$3.word || debug$3.word === (term.normal || term.text || term.implicit || '').toLowerCase())) {
      return [...term.tags]
    }
    return null
  };

  // Show actual changes, including conflict removals.
  const log = (term, previous, reason = '') => {
    if (!previous) {
      return
    }
    const added = [...term.tags].filter(tag => !previous.includes(tag));
    const removed = previous.filter(tag => !term.tags.has(tag));
    if (!added.length && !removed.length) {
      return
    }
    const text = term.text || term.implicit || '';
    const index = term.index?.join(':') || '?';
    const prefix = debug$3.prefix || '   ';
    if (debug$3.rule !== reason) {
      const headingPrefix = debug$3.prefix ? prefix.replace('│  ', '│ ') : '  ';
      console.log(`${headingPrefix}${dim((reason || 'tag change') + ':')}`); // eslint-disable-line no-console
      debug$3.rule = reason;
    }
    const print = (tags, sign, color) => {
      if (!tags.length) {
        return
      }
      const word = color(`'${text}'`);
      const changes = tags.map(tag => color(`#${tag}`)).join(' ');
      console.log(`${prefix}${color(sign)} ${word} ${dim(index.padEnd(9))} ${changes}`); // eslint-disable-line no-console
    };
    print(removed, '−', red);
    print(added, '+', green);
  };

  debug$3.before = before;
  debug$3.log = log;

  // Install only while verbose matching is enabled; restore the original hot path.
  const matchDebug = (world, options) => {
    const one = world.methods.one;
    const match = one.match;
    const parse = one.parseMatch;
    const sources = new WeakMap();
    const word = options.word?.toLowerCase();
    const includesWord = terms =>
      !word || terms.some(term => (term.normal || term.text || term.implicit || '').toLowerCase() === word);

    const parseLogged = function (...args) {
      const regs = parse.apply(this, args);
      sources.set(regs, String(args[0]));
      return regs
    };
    const matchLogged = function (docs, todo, cache) {
      const result = match.call(this, docs, todo, cache);
      const pattern = todo.match || sources.get(todo.regs) || '[parsed pattern]';
      if (options.pattern !== undefined && pattern !== options.pattern) {
        return result
      }
      if (word && !docs.some(includesWord)) {
        return result
      }
      const matches = result.ptrs
        .map(([n, start, end]) => docs[n].slice(start, end))
        .filter(includesWord);
      if (word && result.ptrs.length && !matches.length) {
        return result
      }
      debug$3.rule = undefined;
      const status = result.ptrs.length ? green('✓') : red('✗');
      const spans = matches.map(terms => {
        const text = terms.map(term => term.text || term.implicit).join(' ');
        return `${green("'" + text + "'")} ${dim(terms[0]?.index?.join(':') || '?')}`
      }).join(', ');
      const rule = pattern.length > 80 ? pattern.slice(0, 79) + '…' : pattern;
      const words = spans ? spans + '  ' : ' ---         ';
      console.log(`${debug$3.prefix || '   '}${status} ${words}${dim(i$1(rule))}`); // eslint-disable-line no-console
      return result
    };
    one.parseMatch = parseLogged;
    one.match = matchLogged;
    return () => {
      // Do not overwrite a plugin's replacement installed during tracing.
      if (one.parseMatch === parseLogged) {
        one.parseMatch = parse;
      }
      if (one.match === matchLogged) {
        one.match = match;
      }
    }
  };

  const colorSpec = doc => {
    return doc.docs
      .map((terms, index) => {
        const plain = terms.map(t => t.pre + t.text + t.post).join('').trim();
        const text = dim("'" + plain + "'");
        const spec = doc.update([[index]]).out('spec');
        return text + grey(i$1(spec.slice(plain.length)))
      })
      .join('\n')
  };

  // Trace the actual pipeline once, including the initial tokenized document.
  const hooksDebug = headings => (doc, hooks) => {
    const width = Math.max('tokenize'.length, ...hooks.map(hook => hook.length));
    const snapshot = (hook, nested = false) => {
      const output = colorSpec(doc);
      output.split('\n').forEach((line, index, lines) => {
        if (nested) {
          const branch = index === lines.length - 1 ? ' ╰─' : '│ ';
          console.log(`  ${dim(branch)} ${line}`); // eslint-disable-line no-console
          return
        }
        const label = (index === 0 ? hook : '').padEnd(width);
        console.log(`  ${dim(label)}  ${line}`); // eslint-disable-line no-console
      });
    };
    snapshot('tokenize');
    hooks.forEach(hook => {
      const nested = headings;
      const prefix = debug$3.prefix;
      const rule = debug$3.rule;
      debug$3.rule = undefined;
      if (nested) {
        console.log(`  ${blue(b(ul(hook + ':')))}`); // eslint-disable-line no-console
        debug$3.prefix = dim('   │  ');
      }
      // Restore the log prefix even when a plugin hook throws.
      try {
        doc.compute(hook);
        snapshot(hook, nested);
      } finally {
        debug$3.prefix = prefix;
        debug$3.rule = rule;
      }
    });
  };

  let restoreMatch;

  /** log the decision-making to console */
  const verbose = function (set = true, options = {}) {
    restoreMatch?.();
    restoreMatch = undefined;
    if (set === 'match' || set === true) {
      restoreMatch = matchDebug(this._world, options);
    }
    debug$3.hooks = set === 'hooks' || set === true ? hooksDebug(set === true) : undefined;
    debug$3.word = options.word?.toLowerCase();
    debug$3.contractions = set === 'contractions' || set === true;
    debug$3.rule = undefined;
    debug$3.tags = set === 'tagger' || set === true;
    debug$3.spec = set === 'spec' || set === true;
    return this
  };

  // a plain object - not an array, null, or class instance
  const isObject = val => Object.prototype.toString.call(val) === '[object Object]';

  // internal Term objects are slightly different
  const fromJson = function (json) {
    return json.map(o => {
      return o.terms.map(term => {
        if (Array.isArray(term.tags)) {
          term.tags = new Set(term.tags);
        }
        return term
      })
    })
  };

  // interpret an array-of-arrays
  const preTokenized = function (arr) {
    return arr.map((a) => {
      return a.map(str => {
        return {
          text: str,
          normal: str,//cleanup
          pre: '',
          post: ' ',
          tags: new Set()
        }
      })
    })
  };

  const inputs = function (input, View, world) {
    const { methods } = world;
    const doc = new View([]);
    doc.world = world;
    // support a number
    if (typeof input === 'number') {
      input = String(input);
    }
    // return empty doc
    if (!input) {
      return doc
    }
    // parse a string
    if (typeof input === 'string') {
      const document = methods.one.tokenize.fromString(input, world);
      return new View(document)
    }
    // handle compromise View
    if (isObject(input) && input.isView) {
      return new View(input.document, input.ptrs)
    }
    // handle json input
    if (Array.isArray(input)) {
      // pre-tokenized array-of-arrays 
      if (Array.isArray(input[0])) {
        const document = preTokenized(input);
        return new View(document)
      }
      // handle json output
      const document = fromJson(input);
      return new View(document)
    }
    return doc
  };

  const world = { ...tmpWrld };
  // the steps to run before (or without) the tagger
  const preTag = ['alias', 'normal', 'machine', 'contractions'];

  const nlp = function nlp(input, lex) {
    if (lex) {
      nlp.addWords(lex);
    }
    const doc = inputs(input, View, world);
    if (input) {
      if (debug$3.hooks) {
        debug$3.hooks(doc, world.hooks);
      } else {
        doc.compute(world.hooks);
      }
    }
    return doc
  };
  Object.defineProperty(nlp, '_world', {
    value: world,
    writable: true,
  });

  /** don't run the POS-tagger */
  nlp.tokenize = function (input, lex) {
    const { compute } = this._world;
    // add user-given words to lexicon
    if (lex) {
      nlp.addWords(lex);
    }
    // run the tokenizer
    const doc = inputs(input, View, world);
    // give contractions a shot, at least
    if (debug$3.hooks) {
      debug$3.hooks(doc, compute.contractions ? preTag : []);
    } else if (compute.contractions) {
      doc.compute(preTag); //run it if we've got it
    }
    return doc
  };

  /** extend compromise functionality */
  nlp.plugin = function (plugin) {
    extend(plugin, this._world, View, this);
    return this
  };
  nlp.extend = nlp.plugin;

  /** reach-into compromise internals */
  nlp.world = function () {
    return this._world
  };
  nlp.model = function () {
    return this._world.model
  };
  nlp.methods = function () {
    return this._world.methods
  };
  nlp.hooks = function () {
    return this._world.hooks
  };

  // log the decision-making to console
  nlp.verbose = verbose;
  // current library release version
  nlp.version = version$1;

  const createCache = function (document) {
    const cache = document.map(terms => {
      const items = new Set();
      terms.forEach(term => {
        // add words
        if (term.normal !== '') {
          items.add(term.normal);
        }
        // cache switch-status - '%Noun|Verb%'
        if (term.switch) {
          items.add(`%${term.switch}%`);
        }
        // cache implicit words, too
        if (term.implicit) {
          items.add(term.implicit);
        }
        if (term.machine) {
          items.add(term.machine);
        }
        if (term.root) {
          items.add(term.root);
        }
        // cache slashes words, etc
        if (term.alias) {
          term.alias.forEach(str => items.add(str));
        }
        term.tags.forEach(tag => {
          items.add('#' + tag);
        });
      });
      return items
    });
    return cache
  };

  var methods$n = {
    one: {
      cacheDoc: createCache,
    },
  };

  const methods$m = {
    /** */
    cache: function () {
      this._cache = this.methods.one.cacheDoc(this.document);
      return this
    },
    /** */
    uncache: function () {
      this._cache = null;
      return this
    },
  };
  const addAPI$3 = function (View) {
    Object.assign(View.prototype, methods$m);
  };

  var compute$7 = {
    cache: function (view) {
      view._cache = view.methods.one.cacheDoc(view.document);
    }
  };

  var cache$1 = {
    api: addAPI$3,
    compute: compute$7,
    methods: methods$n,
  };

  // visit every term of a nested document: fn(term, terms, t, n)
  const eachTerm = (docs, fn) => {
    for (let n = 0; n < docs.length; n += 1) {
      const terms = docs[n];
      for (let t = 0; t < terms.length; t += 1) {
        fn(terms[t], terms, t, n);
      }
    }
  };

  // uppercase the first letter - todo: support unicode?
  const titleCase$1 = str => str.replace(/^ *[a-z\u00C0-\u00FF]/, x => x.toUpperCase());

  // change the text of every term
  const mapText = function (view, fn) {
    view.termList().forEach(t => {
      t.text = fn(t.text);
    });
    return view
  };

  var caseFns = {
    /** */
    toLowerCase: function () {
      return mapText(this, str => str.toLowerCase())
    },
    /** */
    toUpperCase: function () {
      return mapText(this, str => str.toUpperCase())
    },
    /** */
    toTitleCase: function () {
      return mapText(this, titleCase$1)
    },
    /** */
    toCamelCase: function () {
      eachTerm(this.docs, (t, terms, i) => {
        if (i !== 0) {
          t.text = titleCase$1(t.text);
        }
        if (i !== terms.length - 1) {
          t.post = '';
        }
      });
      return this
    },
  };

  // case logic for the first character of a word
  const isTitleCase = str => /^\p{Lu}[\p{Ll}'’]/u.test(str) || /^\p{Lu}$/u.test(str);
  const toTitleCase = str => str.replace(/^\p{Ll}/u, x => x.toUpperCase());
  const toLowerCase = str => str.replace(/^\p{Lu}/u, x => x.toLowerCase());

  // give a new word the case of the one it replaced: 'Danes' -> 'Dane', 'DANES' -> 'DANE'
  const matchCase = (original, str) => {
    if (original.length > 1 && original === original.toUpperCase() && original !== original.toLowerCase()) {
      return str.toUpperCase()
    }
    return /^\p{Lu}/u.test(original) ? toTitleCase(str) : str
  };

  // Heal the edges of a sentence, when its first or last words change.
  // Shared by insert and remove, and by the noun and verb conversions.

  // a capital of its own, not the sentence's - 'Spencer', 'NASA', 'I', or 'Plan B'
  const ownsCapital = function (term) {
    if (term.tags.has('ProperNoun') || term.tags.has('Acronym')) {
      return true
    }
    return term.text.length === 1 || !isTitleCase(term.text)
  };

  // the first word of a sentence lends its capital to a new first word
  const passCapital = function (from, to, drop) {
    if (!/^\p{Lu}/u.test(from.text)) {
      return
    }
    to.text = toTitleCase(to.text);
    if (drop && !ownsCapital(from)) {
      from.text = toLowerCase(from.text);
    }
  };

  // quotes, brackets and newlines open a phrase, so they stay in front of it
  const passOpening = function (from, to) {
    to.pre = from.pre + to.pre;
    from.pre = '';
  };

  // a bare hyphen joins two words - 'well-fed'
  const isJoiner = post => /^[-–]$/.test(post);

  // "dogs' bowls" - with no opening quote before it, an apostrophe belongs to its word
  const isPossessive = function (terms, i) {
    if (!/^['’]/.test(terms[i].post)) {
      return false
    }
    return !terms.slice(0, i + 1).some(term => /['‘]/.test(term.pre))
  };

  // periods, commas, closing quotes and brackets end a phrase, so they stay behind it
  const passClosing = function (terms, i, to) {
    const from = terms[i];
    // nothing to move, or it is part of the word
    if (!from.post || isJoiner(from.post) || isPossessive(terms, i)) {
      return false
    }
    let post = from.post;
    // the new words may bring their own ending - 'loudly!'
    if (/[.?!…]/.test(to.post)) {
      post = post.replace(/^[.?!…]+/, '');
    }
    to.post = to.post.trimEnd() + post;
    from.post = ' ';
    return true
  };

  // splice an array into an array
  const spliceArr = (parent, index, child) => {
    // tag them as dirty
    child.forEach(term => term.dirty = true);
    if (parent) {
      parent.splice(index, 0, ...child);
    }
    return parent
  };

  // add a space at end, if required
  const endSpace$1 = function (terms) {
    const hasSpace = / $/;
    const hasDash = /[-–—]/;
    const lastTerm = terms.at(-1);
    if (lastTerm && !hasSpace.test(lastTerm.post) && !hasDash.test(lastTerm.post)) {
      lastTerm.post += ' ';
    }
  };

  // put these words before the others
  const cleanPrepend = function (home, ptr, needle, document, agree) {
    const [n, start, end] = ptr;
    // introduce spaces appropriately
    if (start === 0) {
      // at start - need space in insert
      endSpace$1(needle);
    } else if (end === document[n].length) {
      // at end - need space in home
      endSpace$1(needle);
    } else {
      // in middle - need space in home and insert
      endSpace$1(needle);
      endSpace$1([home[ptr[1]]]);
    }
    if (agree) {
      // '"dogs' -> '"the dogs'
      passOpening(home[start], needle[0]);
      // 'Dogs' -> 'The dogs'
      if (start === 0) {
        passCapital(home[start], needle[0], true);
      }
    }
    spliceArr(home, start, needle);
  };

  const cleanAppend = function (home, ptr, needle, document, agree) {
    const [n, , end] = ptr;
    const total = (document[n] || []).length;
    // 'bark.' -> 'bark loudly.'
    const moved = agree && home[end - 1] && passClosing(home, end - 1, needle.at(-1));
    if (!moved && end < total) {
      // in the middle - add trailing space on self
      endSpace$1(needle);
    } else if (!moved) {
      // at the end - add a space to predecessor
      endSpace$1(home);
      // is there another sentence after?
      if (document[n + 1]) {
        needle.at(-1).post += ' ';
      }
    }
    spliceArr(home, ptr[2], needle);
    // set new endId
    ptr[4] = needle.at(-1).id;
  };

  /*
  unique & ordered term ids, based on time & term index

  Base 36 (numbers+ascii)
    3 digit 4,600
    2 digit 1,200
    1 digit 36

    TTT|NNN|II|R

  TTT -> 46 terms since load
  NNN -> 46 thousand sentences (>1 inf-jest)
  II  -> 1,200 words in a sentence (nuts)
  R   -> 1-36 random number 

  novels: 
    avg 80,000 words
      15 words per sentence
    5,000 sentences

  Infinite Jest:
    36,247 sentences
    https://en.wikipedia.org/wiki/List_of_longest_novels

  collisions are more-likely after
      46 seconds have passed,
    and 
      after 46-thousand sentences

  */
  let index$1 = 0;

  const pad3 = str => str.padStart(3, '0');

  const toId = function (term) {
    let [n, i] = term.index || [0, 0];
    index$1 += 1;

    //don't overflow index
    index$1 = index$1 > 46655 ? 0 : index$1;
    //don't overflow sentences
    n = n > 46655 ? 0 : n;
    // //don't overflow terms
    i = i > 1294 ? 0 : i;

    // 3 digits for time
    let id = pad3(index$1.toString(36));
    // 3 digit  for sentence index (46k)
    id += pad3(n.toString(36));

    // 1 digit for term index (36)
    id += i.toString(36).padStart(2, '0');

    // 1 digit random number
    const r = parseInt(Math.random() * 36, 10);
    id += (r).toString(36);

    return term.normal + '|' + id.toUpperCase()
  };

  // setInterval(() => console.log(toId(4, 12)), 100)

  // are we changing part of a contraction? expand it first
  const expandContraction = function (m) {
    if (m.has('@hasContraction') && m.contractions) {
      m.grow('@hasContraction').contractions().expand();
    }
  };

  // set new ids for each terms
  const addIds$2 = function (terms) {
    terms = terms.map(term => {
      term.id = toId(term);
      return term
    });
    return terms
  };

  const getTerms = function (input, world) {
    const { methods } = world;
    // create our terms from a string
    if (typeof input === 'string') {
      return methods.one.tokenize.fromString(input, world)[0] //assume one sentence
    }
    //allow a view object
    if (typeof input === 'object' && input.isView) {
      return input.clone().docs[0] || [] //assume one sentence
    }
    //allow an array of terms, too
    if (Array.isArray(input)) {
      return Array.isArray(input[0]) ? input[0] : input
    }
    return []
  };

  // {agree: false} skips moving any capitals or punctuation
  const insert = function (input, view, prepend, opts = {}) {
    const agree = opts.agree !== false;
    const { document, world } = view;
    view.uncache();
    // insert words at end of each doc
    const ptrs = view.fullPointer;
    const selfPtrs = view.fullPointer;
    view.forEach((m, i) => {
      const ptr = m.fullPointer[0];
      const [n] = ptr;
      // add-in the words
      const home = document[n];
      let terms = getTerms(input, world);
      // are we inserting nothing?
      if (terms.length === 0) {
        return
      }
      terms = addIds$2(terms);
      if (prepend) {
        expandContraction(view.update([ptr]).firstTerm());
        cleanPrepend(home, ptr, terms, document, agree);
      } else {
        expandContraction(view.update([ptr]).lastTerm());
        cleanAppend(home, ptr, terms, document, agree);
      }
      // harden the pointer
      if (document[n]?.[ptr[1]]) {
        ptr[3] = document[n][ptr[1]].id;
      }
      // change self backwards by len
      selfPtrs[i] = ptr;
      // extend the pointer
      ptr[2] += terms.length;
      ptrs[i] = ptr;
    });
    const doc = view.toView(ptrs);
    // shift our self pointer, if necessary
    view.ptrs = selfPtrs;
    // try to tag them, too
    return retag(doc, ['id', 'index'])
  };

  const fns$3 = {
    insertAfter: function (input, opts) {
      return insert(input, this, false, opts)
    },
    insertBefore: function (input, opts) {
      return insert(input, this, true, opts)
    },
  };
  fns$3.append = fns$3.insertAfter;
  fns$3.prepend = fns$3.insertBefore;
  fns$3.insert = fns$3.insertAfter;

  const dollarStub = /\$[0-9a-z]+/g;
  const fns$2 = {};

  // doc.replace('foo', (m)=>{})
  const replaceByFn = function (main, fn, keep) {
    const ptrs = [];
    main.forEach((m, i) => {
      const out = m.replaceWith(fn(m, i), keep);
      ptrs.push(...out.fullPointer);
    });
    // a full document needs no new pointer
    if (main.ptrs) {
      main.ptrs = ptrs;
    }
    return main
  };

  // support 'foo $0' replacements, using this match's own groups
  const subDollarSign = function (input, main, [n, start, end]) {
    const groups = main._groups;
    return input.replace(dollarStub, a => {
      const name = a.replace(/\$/, '');
      const ptrs = Object.hasOwn(groups, name) ? groups[name] : [];
      const found = ptrs.find(ptr => ptr[0] === n && ptr[1] >= start && ptr[2] <= end);
      if (found) {
        // any end-punctuation will be moved over from the original
        return main.update([found]).text({ keepEndPunct: false })
      }
      return a
    })
  };

  // remember each match, before we change it
  const getOriginal = function (terms) {
    const last = terms.at(-1);
    return {
      pre: terms[0].pre,
      post: last.post,
      isTitleCase: isTitleCase(terms[0].text),
      text: terms[0].text,
      isPossessive: last.tags.has('Possessive'),
      tags: terms.map(term => Array.from(term.tags)),
    }
  };

  // keep any punctuation, and "John's"
  const restoreOriginal = function (terms, original, keep) {
    const last = terms.at(-1);
    if (keep.possessives && original.isPossessive && !last.tags.has('Possessive')) {
      last.text += "'s";
      last.normal += "'s";
      last.tags.add('Possessive');
    }
    // try to keep some pre-punctuation
    if (original.pre) {
      terms[0].pre = original.pre;
    }
    // try to keep any post-punctuation
    if (original.post) {
      // the punctuation may have moved here without its spaces - ' - '
      const post = last.post.trim();
      if (!post || post === original.post.trim()) {
        last.post = original.post;
      }
    }
  };

  fns$2.replaceWith = function (input, keep = {}) {
    // support keep-all option
    if (keep === true) {
      keep = {
        tags: true,
        case: true,
        possessives: true,
      };
    }
    const main = this;
    this.uncache();
    if (!main.found) {
      return main
    }
    if (typeof input === 'function') {
      return replaceByFn(main, input, keep)
    }
    // each match has its own '$0' text
    if (typeof input === 'string' && input.includes('$') && Object.keys(main._groups).length > 0) {
      const strs = main.fullPointer.map(ptr => subDollarSign(input, main, ptr));
      return replaceByFn(main, (_m, i) => strs[i], keep)
    }
    const originals = main.docs.map(getOriginal);
    // Preserve old Term identities for plugins before insertion/deletion changes the view.
    const replacements =
      this.world.methods.one.onReplace &&
      this.fullPointer.map(([n, start, end]) => ({
        sentence: this.document[n],
        before: new Set(this.document[n]),
        oldTerms: this.document[n].slice(start, end),
      }));
    const original = this.update(this.fullPointer);
    // slide this in
    if (typeof input === 'string') {
      input = this.fromText(input).compute('id');
    }
    // {agree: false} swaps the words, and nothing else
    const agree = keep.agree !== false;
    main.insertAfter(input, { agree });
    // New terms follow each old match; stop at an existing term to separate nearby matches.
    if (replacements) {
      replacements.forEach(group => {
        const start = group.sentence.indexOf(group.oldTerms.at(-1)) + 1;
        group.newTerms = [];
        for (let i = start; i < group.sentence.length && !group.before.has(group.sentence[i]); i += 1) {
          group.newTerms.push(group.sentence[i]);
        }
      });
    }
    // are we replacing part of a contraction?
    if (original.has('@hasContraction') && main.contractions) {
      const more = main.grow('@hasContraction+');
      more.contractions().expand();
    }
    // delete the original terms
    // (we restore the start of the phrase ourselves, below)
    // the new words take the sentence's capital, unless {case: false}
    // (we restore the punctuation ourselves, below)
    main.delete(original, { agree, start: keep.case !== false, end: false }); //science.

    // main now points at only the new terms
    if (agree) {
      main.docs.forEach((terms, i) => restoreOriginal(terms, originals[i], keep));
    }

    // what should we return?
    const m = retag(main.toView(), ['index']);
    // replace any old tags
    if (keep.tags) {
      m.forEach((match, i) => {
        match.terms().forEach((term, k) => term.tagSafe(originals[i].tags[k]));
      });
    }
    // try to co-erce case, too
    if (keep.case) {
      m.docs.forEach((terms, i) => {
        const transformCase = originals[i].isTitleCase ? toTitleCase : toLowerCase;
        // 'DOGS' -> 'CATS'
        terms[0].text = matchCase(originals[i].text, transformCase(terms[0].text));
      });
    }
    // Transfer plugin metadata after replacement text, punctuation, and case are finalized.
    if (m.world.methods.one.onReplace) {
      replacements.forEach(({ oldTerms, newTerms }) => {
        m.world.methods.one.onReplace.forEach(fn => fn({ oldTerms, newTerms, document: m.document }));
      });
    }
    return m
  };

  fns$2.replace = function (match, input, keep) {
    if (match && input === undefined) {
      return this.replaceWith(match, keep)
    }
    const m = this.match(match);
    if (!m.found) {
      return this
    }
    this.soften();
    return m.replaceWith(input, keep)
  };

  // Remove only the first qualifying run, matching String.replace without /g.
  const removeRunBefore = (str, run, following) => {
    let i = 0;
    while (i < str.length) {
      if (!run.includes(str[i])) {
        i++;
        continue
      }
      const start = i;
      while (i < str.length && run.includes(str[i])) i++;
      if (i < str.length && following.includes(str[i])) {
        return str.slice(0, start) + str.slice(i)
      }
    }
    return str
  };

  // transfer sentence-ending punctuation
  const repairPunct = function (terms, len) {
    const last = terms.length - 1;
    const from = terms[last];
    const to = terms[last - len];
    if (to && from) {
      to.post += from.post; //this isn't perfect.
      to.post = removeRunBefore(to.post, ' ', '.?!,;:"”)]');
      // don't allow any silly punctuation outcomes like ',!'
      to.post = removeRunBefore(to.post, ',;:', '.?!');
    }
  };

  const pairs$1 = { '(': ')', '[': ']', '"': '"', '“': '”', '‘': '’' };

  // a quote or bracket that opens and closes on the removed words leaves with them - '(loudly)'
  const dropPairs = function (terms, start, end) {
    const first = terms[start];
    const last = terms[end - 1];
    Object.keys(pairs$1).forEach(open => {
      if (first.pre.includes(open) && last.post.includes(pairs$1[open])) {
        first.pre = first.pre.replace(open, '');
        last.post = last.post.replace(pairs$1[open], '');
      }
    });
  };

  // the word before us becomes the end of the phrase - 'bark loudly, and' -> 'bark, and'
  const repairEnd = function (terms, start, end) {
    const prev = terms[start - 1];
    const post = terms[end - 1].post;
    // is there anything to keep, and room to keep it?
    if (prev && /\S/.test(post) && !/\S/.test(prev.post)) {
      prev.post = post;
    }
  };

  // the words after us become the start of the phrase
  const repairStart = function (terms, start, end) {
    const next = terms[end];
    if (!next) {
      return
    }
    // '"the dogs' -> '"dogs'
    passOpening(terms[start], next);
    // 'The dogs' -> 'Dogs'
    if (start === 0) {
      passCapital(terms[start], next);
    }
  };

  // remove terms from document json
  const pluckOut = function (document, nots, opts = {}) {
    nots.forEach(ptr => {
      const [n, start, end] = ptr;
      const len = end - start;
      if (!document[n]) {
        return // weird!
      }
      if (opts.agree !== false) {
        dropPairs(document[n], start, end);
        if (end === document[n].length && end > 1) {
          repairPunct(document[n], len);
        } else if (opts.end !== false) {
          repairEnd(document[n], start, end);
        }
        if (opts.start !== false) {
          repairStart(document[n], start, end);
        }
      }
      document[n].splice(start, len); // replaces len terms at index start
    });
    // remove any now-empty sentences
    // (foreach + splice = 'mutable filter')
    for (let i = document.length - 1; i >= 0; i -= 1) {
      if (document[i].length === 0) {
        document.splice(i, 1);
        // remove any trailing whitespace before our removed sentence
        if (i === document.length && document[i - 1]) {
          const terms = document[i - 1];
          const lastTerm = terms.at(-1);
          if (lastTerm) {
            lastTerm.post = lastTerm.post.trimEnd();
          }
        }
        // repair any downstream indexes
        // for (let k = i; k < document.length; k += 1) {
        //   document[k].forEach(term => term.index[0] -= 1)
        // }
      }
    }
    return document
  };

  // which sentences will have no terms left?
  const getEmptied = function (gonePtrs, document) {
    return Object.keys(gonePtrs).map(Number).filter(n => {
      const count = gonePtrs[n].reduce((sum, no) => sum + no[2] - no[1], 0);
      return document[n] && count >= document[n].length
    })
  };

  // gonePtrs must run from last-to-first, in each sentence
  const fixPointers$1 = function (ptrs, gonePtrs, emptied) {
    ptrs = ptrs.map(ptr => {
      const [n] = ptr;
      const gone = gonePtrs[n] || [];
      gone.forEach(no => {
        const len = no[2] - no[1];
        // does it effect our pointer?
        if (ptr[1] <= no[1] && ptr[2] >= no[2]) {
          ptr[2] -= len;
        } else if (ptr[1] >= no[2]) {
          // terms before our pointer are gone
          ptr[1] -= len;
          ptr[2] -= len;
        }
      });
      // sentences before our pointer are gone
      ptr[0] -= emptied.filter(k => k < n).length;
      // remove old hard-pointers
      ptr[3] = null;
      ptr[4] = null;
      return ptr
    });
    // remove any now-empty pointers
    return ptrs.filter(ptr => ptr[2] - ptr[1] > 0)
  };

  const methods$l = {
    // {agree: false} skips moving any capitals or punctuation
    remove: function (reg, opts) {
      const { indexN } = this.methods.one.pointer;
      // allow .remove({agree: false})
      if (reg && Object.hasOwn(reg, 'agree')) {
        opts = reg;
        reg = undefined;
      }
      this.uncache();
      // two modes:
      //  - a. remove self, from full parent
      let self = this.all();
      let not = this;
      //  - b. remove a match, from self
      if (reg) {
        self = this;
        not = this.match(reg);
      }
      const isFull = !self.ptrs;
      // is it part of a contraction?
      expandContraction(not);

      let ptrs = self.fullPointer;
      const nots = not.fullPointer.reverse();
      const gonePtrs = indexN(nots);
      const emptied = getEmptied(gonePtrs, this.document);
      // remove them from the actual document)
      const document = pluckOut(this.document, nots, opts);
      // repair our pointers
      ptrs = fixPointers$1(ptrs, gonePtrs, emptied);
      // clean up our original inputs
      self.ptrs = ptrs;
      self.document = document;
      self.compute('index');
      // if we started zoomed-out, try to end zoomed-out
      if (isFull) {
        self.ptrs = undefined;
      }
      if (!reg) {
        this.ptrs = [];
        return self.none()
      }
      const res = self.toView(ptrs); //return new document
      return res
    },
  };

  // aliases
  methods$l.delete = methods$l.remove;

  // set or append the pre/post of the first/last term of each match
  const setSide = function (view, side, str, concat) {
    view.docs.forEach(terms => {
      const term = side === 'pre' ? terms[0] : terms.at(-1);
      if (concat === true) {
        term[side] += str;
      } else {
        term[side] = str;
      }
    });
    return view
  };

  // put these characters around each match
  const wrap$2 = function (view, start, end) {
    view.docs.forEach(terms => {
      terms[0].pre = start + terms[0].pre;
      const last = terms.at(-1);
      last.post = end + last.post;
    });
    return view
  };

  const methods$k = {
    /** add this punctuation or whitespace before each match: */
    pre: function (str, concat) {
      if (str === undefined && this.found) {
        return this.docs[0][0].pre
      }
      return setSide(this, 'pre', str, concat)
    },

    /** add this punctuation or whitespace after each match: */
    post: function (str, concat) {
      if (str === undefined) {
        const last = this.docs.at(-1);
        return last.at(-1).post
      }
      return setSide(this, 'post', str, concat)
    },

    /** remove whitespace from start/end */
    trim: function () {
      if (!this.found) {
        return this
      }
      const docs = this.docs;
      const start = docs[0][0];
      start.pre = start.pre.trimStart();
      const last = docs.at(-1);
      const end = last.at(-1);
      end.post = end.post.trimEnd();
      return this
    },

    /** connect words with hyphen, and remove whitespace */
    hyphenate: function () {
      //remove whitespace
      eachTerm(this.docs, (t, terms, i) => {
        if (i !== 0) {
          t.pre = '';
        }
        if (terms[i + 1]) {
          t.post = '-';
        }
      });
      return this
    },

    /** remove hyphens between words, and set whitespace */
    dehyphenate: function () {
      const hasHyphen = /[-–—]/;
      //remove whitespace
      eachTerm(this.docs, t => {
        if (hasHyphen.test(t.post)) {
          t.post = ' ';
        }
      });
      return this
    },

    /** add quotations around these matches */
    toQuotations: function (start, end) {
      return wrap$2(this, start || '"', end || '"')
    },

    /** add brackets around these matches */
    toParentheses: function (start, end) {
      return wrap$2(this, start || '(', end || ')')
    },
  };

  // aliases
  methods$k.deHyphenate = methods$k.dehyphenate;
  methods$k.toQuotation = methods$k.toQuotations;

  /** alphabetical order */
  const alpha = (a, b) => {
    if (a.normal < b.normal) {
      return -1
    }
    if (a.normal > b.normal) {
      return 1
    }
    return 0
  };

  /** count the # of characters of each match - longest first */
  const length = (a, b) => b.normal.trim().length - a.normal.trim().length;

  /** count the # of terms in each match - most first */
  const wordCount$1 = (a, b) => b.words - a.words;

  /** document order - sentence, then start, then end of each match */
  const sequential = (a, b) => a.pointer[0] - b.pointer[0] || a.pointer[1] - b.pointer[1] || a.pointer[2] - b.pointer[2];

  /** sort by # of duplicates in the document*/
  const byFreq = function (arr) {
    const counts = Object.create(null);
    arr.forEach(o => {
      counts[o.normal] ??= 0;
      counts[o.normal] += 1;
    });
    // sort by freq - most first
    arr.sort((a, b) => counts[b.normal] - counts[a.normal]);
    return arr
  };

  var methods$j = { alpha, length, wordCount: wordCount$1, sequential, byFreq };

  // aliases
  const seqNames = new Set(['index', 'sequence', 'seq', 'sequential', 'chron', 'chronological']);
  const freqNames = new Set(['freq', 'frequency', 'topk', 'repeats']);
  const alphaNames = new Set(['alpha', 'alphabetical']);

  // support function as parameter
  const customSort = function (view, fn) {
    let ptrs = view.fullPointer;
    ptrs = ptrs.sort((a, b) => {
      a = view.update([a]);
      b = view.update([b]);
      return fn(a, b)
    });
    view.ptrs = ptrs; //mutate original
    return view
  };

  /** re-arrange the order of the matches (in place) */
  const sort = function (input) {
    const { docs } = this;
    this.uncache();
    if (typeof input === 'function') {
      return customSort(this, input)
    }
    input ||= 'alpha';
    const ptrs = rawPointer(this);
    let arr = docs.map((terms, n) => {
      return {
        index: n,
        words: terms.length,
        normal: terms.map(t => t.machine || t.normal || '').join(' '),
        pointer: ptrs[n],
      }
    });
    // 'chronological' sorting
    if (seqNames.has(input)) {
      input = 'sequential';
    }
    // alphabetical sorting
    if (alphaNames.has(input)) {
      input = 'alpha';
    }
    // sort by frequency
    if (freqNames.has(input)) {
      arr = methods$j.byFreq(arr);
      return this.update(arr.map(o => o.pointer))
    }
    // apply sort method on each phrase
    if (typeof methods$j[input] === 'function') {
      arr = arr.sort(methods$j[input]);
      return this.update(arr.map(o => o.pointer))
    }
    return this
  };

  /** reverse the order of the matches, but not the words or index */
  const reverse = function () {
    const ptrs = [].concat(rawPointer(this)).reverse();
    if (this._cache) {
      this._cache = this._cache.reverse();
    }
    return this.update(ptrs)
  };

  /** remove any duplicate matches */
  const unique = function () {
    const already = new Set();
    const res = this.filter(m => {
      const txt = m.text('machine');
      if (already.has(txt)) {
        return false
      }
      already.add(txt);
      return true
    });
    // this.ptrs = res.ptrs //mutate original?
    return res//.compute('index')
  };

  var sort$1 = { unique, reverse, sort };

  // append a new document, somehow
  const combineDocs = function (homeDocs, inputDocs) {
    if (homeDocs.length > 0) {
      // add a space
      const end = homeDocs.at(-1);
      const last = end.at(-1);
      if (!/ /.test(last.post)) {
        last.post += ' ';
      }
    }
    homeDocs = homeDocs.concat(inputDocs);
    return homeDocs
  };

  const combineViews = function (home, input) {
    // is it a view from the same document?
    if (home.document === input.document) {
      const ptrs = home.fullPointer.concat(input.fullPointer);
      return home.toView(ptrs).compute('index')
    }
    // update n of new pointer, to end of our pointer
    const ptrs = input.fullPointer;
    ptrs.forEach(a => {
      a[0] += home.document.length;
    });
    home.document = combineDocs(home.document, input.docs);
    return home.all()
  };

  var concat = {
    // add string as new match/sentence
    concat: function (input) {
      // parse and splice-in new terms
      if (typeof input === 'string') {
        const more = this.fromText(input);
        // easy concat
        if (!this.found || !this.ptrs) {
          this.document = this.document.concat(more.document);
        } else {
          // if we are in the middle, this is actually a splice operation
          const ptrs = this.fullPointer;
          const at = ptrs.at(-1)[0];
          this.document.splice(at, 0, ...more.document);
        }
        // put the docs
        return this.all().compute('index')
      }
      // plop some view objects together
      if (typeof input === 'object' && input.isView) {
        return combineViews(this, input)
      }
      // assume it's an array of terms
      if (Array.isArray(input)) {
        const docs = combineDocs(this.document, input);
        this.document = docs;
        return this.all()
      }
      return this
    },
  };

  // add indexes to pointers
  const harden = function () {
    this.ptrs = this.fullPointer;
    return this
  };
  // remove indexes from pointers
  const soften = function () {
    let ptr = this.ptrs;
    if (!ptr || ptr.length === 0) {
      return this
    }
    ptr = ptr.map(a => a.slice(0, 3));
    this.ptrs = ptr;
    return this
  };
  var harden$1 = { harden, soften };

  const methods$i = { ...caseFns, ...fns$3, ...fns$2, ...methods$l, ...methods$k, ...sort$1, ...concat, ...harden$1 };

  const addAPI$2 = function (View) {
    Object.assign(View.prototype, methods$i);
  };

  const compute$6 = {
    id: function (view) {
      eachTerm(view.docs, term => {
        term.id ||= toId(term);
      });
    }
  };

  var change = {
    api: addAPI$2,
    compute: compute$6,
  };

  // one 'word:out words' per line - decoded once into { [key]: word, out: [...] }
  const parse$6 = (str, key) =>
    str
      .trim()
      .split('\n')
      .map(s => {
        const [k, out] = s.trim().split(':');
        return { [key]: k, out: out.split(' ') }
      });

  var contractions$1 = [
    // that's and let's are decided here, before any tagging
    // (step 1 of the 's decision - the list is in 2-two/contraction-two/compute/index.js)
    // simple mappings
    ...parse$6(
      `
@:at
arent:are not
alot:a lot
brb:be right back
cannot:can not
dun:do not
can't:can not
shan't:should not
won't:will not
that's:that is
what's:what is
let's:let us
dunno:do not know
gonna:going to
gotta:have got to
gimme:give me
outta:out of
tryna:trying to
gtg:got to go
im:i am
imma:I will
imo:in my opinion
irl:in real life
ive:i have
rn:right now
tbh:to be honest
wanna:want to
c'mere:come here
c'mon:come on
shoulda:should have
coulda:could have
woulda:would have
musta:must have
tis:it is
twas:it was
y'know:you know
ne'er:never
o'er:over
  `,
      'word'
    ),
    // contraction-part mappings
    ...parse$6(
      `
ll:will
ve:have
re:are
m:am
  `,
      'after'
    ),
    // french contractions - t'aime
    ...parse$6(
      `
c:ce
m:me
n:ne
qu:que
s:se
t:tu
  `,
      'before'
    ),
    // missing apostrophes, apostrophe-d
    ...parse$6(
      `
shouldnt:should not
couldnt:could not
wouldnt:would not
hasnt:has not
wasnt:was not
isnt:is not
cant:can not
dont:do not
wont:will not
howd:how did
whatd:what did
whend:when did
whered:where did
  `,
      'word'
    ),
  ];

  // one entry per line, in a template string
  const toList = str => str.trim().split('\n').map(s => s.trim());

  // ['a', 'b'] → { a: true, b: true }
  const toHash = list => Object.fromEntries(list.map(s => [s, true]));

  // number suffixes that are not units
  // s=1990s, e=18e french/spanish ordinal, er=french 1er, ère/ème=french 2ème
  var numberSuffixes = toHash(toList(`
st
nd
rd
th
am
pm
max
°
s
e
er
ère
ème
`));

  var model$3 = {
    one: {
      contractions: contractions$1,
      numberSuffixes
    }
  };

  // Log decisions before splicing replaces the original term.
  const contractionDebug = (term, expansion) => {
    if (!debug$3.contractions || (debug$3.word && debug$3.word !== (term.normal || term.text).toLowerCase())) {
      return
    }
    debug$3.rule = undefined;
    const result = expansion ? '[' + expansion.map(word => yellow(`'${word}'`)).join(', ') + ']' : 'possessive (kept)';
    console.log(`${debug$3.prefix || '   '}${yellow(JSON.stringify(term.text))} →  ${result}`); // eslint-disable-line no-console
  };

  // put n new words where 1 word was
  const insertContraction = function (document, point, words) {
    const [n, w] = point;
    if (!words || words.length === 0) {
      return
    }
    words = words.map((word, i) => {
      word.implicit = word.text;
      word.machine = word.text;
      word.pre = '';
      word.post = '';
      word.text = '';
      word.normal = '';
      word.index = [n, w + i];
      return word
    });
    if (words[0]) {
      // move whitespace over
      words[0].pre = document[n][w].pre;
      words[words.length - 1].post = document[n][w].post;
      // add the text/normal to the first term
      words[0].text = document[n][w].text;
      words[0].normal = document[n][w].normal; // move tags too?
    }
    // do the splice
    document[n].splice(w, 1, ...words);
  };

  const hasContraction$1 = /'/;
  //look for a past-tense verb
  // const hasPastTense = (terms, i) => {
  //   let after = terms.slice(i + 1, i + 3)
  //   return after.some(t => t.tags.has('PastTense'))
  // }
  // he'd walked -> had
  // how'd -> did
  // he'd go -> would

  const alwaysDid = new Set([
    'what',
    'how',
    'when',
    'where',
    'why',
  ]);

  // after-words
  const useWould = new Set([
    'be',
    'go',
    'start',
    'think',
    'need',
  ]);

  const useHad = new Set([
    'been',
    'gone'
  ]);
  // they'd gone
  // they'd go


  // he'd been
  //    he had been
  //    he would been

  const _apostropheD = function (terms, i) {
    const before = terms[i].normal.split(hasContraction$1)[0];

    // what'd, how'd
    if (alwaysDid.has(before)) {
      return [before, 'did']
    }
    if (terms[i + 1]) {
      // they'd gone
      if (useHad.has(terms[i + 1].normal)) {
        return [before, 'had']
      }
      // they'd go
      if (useWould.has(terms[i + 1].normal)) {
        return [before, 'would']
      }
    }
    return null
    //   if (hasPastTense(terms, i) === true) {
    //     return [before, 'had']
    //   }
    //   // had/would/did
    //   return [before, 'would']
  };

  //ain't -> are/is not
  const apostropheT = function (terms, i) {
    if (terms[i].normal === "ain't" || terms[i].normal === 'aint') {
      return null //do this in ./two/
    }
    const before = terms[i].normal.replace(/n't/, '');
    return [before, 'not']
  };

  const twoApostrophes = /^(.+)'(t|d|ll)'ve$/;

  // wouldn't've -> would not have,  i'd've -> i would have
  const doubled = function (terms, i) {
    const m = terms[i].normal.match(twoApostrophes);
    if (m === null) {
      return null
    }
    const head = m[1];
    if (m[2] === 'd') {
      return [head, 'would', 'have']
    }
    if (m[2] === 'll') {
      return [head, 'will', 'have']
    }
    // n't've - but can't've, won't've
    if (head === 'can') {
      return ['can', 'not', 'have']
    }
    if (head === 'won') {
      return ['will', 'not', 'have']
    }
    return [head.replace(/n$/, ''), 'not', 'have']
  };

  const hasContraction = /'/;
  const isFeminine = /(e|é|aison|sion|tion)$/;
  const isMasculine = /(age|isme|acle|ege|oire)$/;
  // l' words that end in e, but take le - accents are already stripped
  const masculineE = new Set(['homme', 'arbre', 'espace', 'exemple', 'ordre', 'ange', 'etre', 'ete', 'empire', 'oncle', 'angle', 'article', 'orchestre', 'insecte', 'episode']);
  // l' words that take la, without ending in e
  const feminineEnd = /(eau|tion|sion)$/;
  // the word after the apostrophe
  const getAfter = (terms, i) => terms[i].normal.split(hasContraction)[1];

  // l'amour, l'homme, l'eau
  const preL = (terms, i) => {
    // le/la
    const after = getAfter(terms, i);
    // quick french gender disambig (rough)
    if (after && ((after.endsWith('e') && !masculineE.has(after)) || feminineEnd.test(after))) {
      return ['la', after]
    }
    return ['le', after]
  };

  // d'amerique
  const preD = (terms, i) => {
    const after = getAfter(terms, i);
    // quick guess for noun-agreement (rough)
    if (after && isFeminine.test(after) && !isMasculine.test(after)) {
      return ['du', after]
    } else if (after && after.endsWith('s')) {
      return ['des', after]
    }
    return ['de', after]
  };

  // j'aime
  const preJ = (terms, i) => ['je', getAfter(terms, i)];

  var french = {
    preJ,
    preL,
    preD,
  };

  const isRange = /^([0-9.]{1,4}[a-z]{0,2}) ?[-–—] ?([0-9]{1,4}[a-z]{0,2})$/i;
  const timeRange = /^([0-9]{1,2}(:[0-9][0-9])?(am|pm)?) ?[-–—] ?([0-9]{1,2}(:[0-9][0-9])?(am|pm)?)$/i;
  const phoneNum = /^[0-9]{3}-[0-9]{4}$/;

  const numberRange = function (terms, i) {
    const term = terms[i];
    let parts = term.text.match(isRange);
    if (parts !== null) {
      // 123-1234 is a phone number, not a number-range
      if (term.tags.has('PhoneNumber') || phoneNum.test(term.text)) {
        return null
      }
      return [parts[1], 'to', parts[2]]
    } else {
      parts = term.text.match(timeRange);
      if (parts !== null) {
        return [parts[1], 'to', parts[4]]
      }
    }
    return null
  };

  const numUnit = /^([+-]?[0-9][.,0-9]*)([a-z°²³µ/]+)$/; //(must be lowercase)

  const numberUnit = function (terms, i, world) {
    const notUnit = world.model.one.numberSuffixes || {};
    const term = terms[i];
    const parts = term.text.match(numUnit);
    if (parts !== null) {
      // is it a recognized unit, like 'km'?
      const unit = parts[2].toLowerCase().trim();
      // don't split '3rd'
      if (Object.hasOwn(notUnit, unit)) {
        return null
      }
      return [parts[1], unit] //split it
    }
    return null
  };

  const byApostrophe = /'/;
  const numDash = /^[0-9][^-–—]*[-–—].*?[0-9]/;

  // poor-mans reindexing of this sentence only
  const reIndex = function (terms) {
    terms.forEach((t, i) => {
      if (t.index) {
        t.index[1] = i;
      }
    });
  };

  const byEnd = {
    // ain't
    t: apostropheT,
    // how'd
    d: _apostropheD,
  };

  const byStart = {
    // j'aime
    j: french.preJ,
    // l'amour
    l: french.preL,
    // d'amerique
    d: french.preD,
  };

  // pull-apart known contractions from model
  const knownOnes = function (list, term, before, after) {
    for (let i = 0; i < list.length; i += 1) {
      const o = list[i];
      // look for word-word match (cannot-> [can, not])
      if (o.word === term.normal) {
        return o.out
      }
      // look for after-match ('re -> [_, are])
      else if (after !== null && after === o.after) {
        return [before].concat(o.out)
      }
      // look for before-match (l' -> [le, _])
      else if (before !== null && before === o.before && after && after.length > 2) {
        return o.out.concat(after)
        // return [o.out, after] //typeof o.out === 'string' ? [o.out, after] : o.out(terms, i)
      }
    }
    return null
  };

  // turn the words into terms, and put them where the contraction was
  const expand$1 = function (words, view, document, n, i) {
    contractionDebug(document[n][i], words);
    const doc = view.fromText(words.join(' '));
    doc.compute(['id', 'alias']);
    words = doc.docs[0];
    insertContraction(document, [n, i], words);
    return words
  };

  // there's is usually [there, is]
  // but can be 'there has' for 'there has (..) been'
  const thereHas = function (terms, i) {
    for (let k = i + 1; k < 5; k += 1) {
      if (!terms[k]) {
        break
      }
      if (terms[k].normal === 'been') {
        return ['there', 'has']
      }
    }
    return ['there', 'is']
  };

  //really easy ones
  const contractions = view => {
    const { world, document } = view;
    const { model, methods } = world;
    const list = model.one.contractions || [];
    // let units = new Set(model.one.units || [])
    // each sentence
    document.forEach((terms, n) => {
      const len = terms.length;
      // loop through terms backwards
      for (let i = terms.length - 1; i >= 0; i -= 1) {
        // already expanded - this runs on the whole document, and must be re-runnable
        if (terms[i].implicit) {
          continue
        }
        let before = null;
        let after = null;
        if (byApostrophe.test(terms[i].normal)) {
          const res = terms[i].normal.split(byApostrophe);
          before = res[0];
          after = res[1];
        }
        // wouldn't've, then any known-ones, like 'dunno'
        let words = doubled(terms, i) || knownOnes(list, terms[i], before, after);
        // ['foo', 's']
        if (!words && Object.hasOwn(byEnd, after)) {
          words = byEnd[after](terms, i, world);
        }
        // ['j', 'aime']
        if (!words && Object.hasOwn(byStart, before)) {
          words = byStart[before](terms, i);
        }
        // 'there is' vs 'there has'
        if (before === 'there' && after === 's') {
          words = thereHas(terms, i);
        }
        // actually insert the new terms
        if (words) {
          expand$1(words, view, document, n, i);
          continue
        }
        // '44-2' has special care
        if (numDash.test(terms[i].normal)) {
          words = numberRange(terms, i);
          if (words) {
            words = expand$1(words, view, document, n, i);
            methods.one.setTag(words, 'NumberRange', world); //add custom tag
            // is it a time-range, like '5-9pm'
            if (words[2] && words[2].tags.has('Time')) {
              methods.one.setTag([words[0]], 'Time', world, null, 'time-range');
            }
          }
          continue
        }
        // split-apart '4km'
        words = numberUnit(terms, i, world);
        if (words) {
          words = expand$1(words, view, document, n, i);
          methods.one.setTag([words[1]], 'Unit', world, null, 'contraction-unit');
        }
      }
      // new terms shift the indexes of any terms after them
      if (terms.length !== len) {
        reIndex(terms);
      }
    });
  };

  var compute$5 = { contractions };

  const plugin = {
    model: model$3,
    compute: compute$5,
    hooks: ['contractions'],
  };

  const freeze$1 = function (view) {
    const world = view.world;
    const { model, methods } = view.world;
    const setTag = methods.one.setTag;
    const { frozenLex } = model.one;
    const multi = model.one._multiCache || {};

    eachTerm(view.docs, (t, terms, i) => {
      // basic lexicon lookup
      const word = t.machine || t.normal;

      // test a multi-word
      if (multi[word] !== undefined && terms[i + 1]) {
        const end = i + multi[word] - 1;
        for (let k = end; k > i; k -= 1) {
          const words = terms.slice(i, k + 1);
          const str = words.map(term => term.machine || term.normal).join(' ');
          // lookup frozen lexicon
          if (Object.hasOwn(frozenLex, str)) {
            setTag(words, frozenLex[str], world, false, '1-frozen-multi-lexicon');
            words.forEach(term => (term.frozen = true));
          }
        }
      }
      // test single word
      if (frozenLex[word] !== undefined && Object.hasOwn(frozenLex, word)) {
        setTag([t], frozenLex[word], world, false, '1-freeze-lexicon');
        t.frozen = true;
      }
    });
  };

  const unfreeze = function (view) {
    eachTerm(view.docs, term => {
      delete term.frozen;
    });
    return view
  };
  var compute$4 = { frozen: freeze$1, freeze: freeze$1, unfreeze };

  var freeze = {
    // add .compute('freeze')
    compute: compute$4,

    mutate: world => {
      const methods = world.methods.one;
      // add @isFrozen method
      methods.termMethods.isFrozen = term => term.frozen === true;
      // `.debug('frozen')` is the tags view, which marks frozen terms
      methods.debug.freeze = view => methods.debug.tags(view);
      methods.debug.frozen = methods.debug.freeze;
    },

    api: function (View) {
      // set all terms to reject any desctructive tags
      View.prototype.freeze = function () {
        eachTerm(this.docs, term => {
          term.frozen = true;
        });
        return this
      };
      // reset all terms to allow  any desctructive tags
      View.prototype.unfreeze = function () {
        this.compute('unfreeze');
      };
      // return all frozen terms
      View.prototype.isFrozen = function () {
        return this.match('@isFrozen+')
      };
    },
    // run it in init
    hooks: ['freeze'],
  };

  // scan-ahead to match multiple-word terms - 'jack rabbit'
  const multiWord = function (terms, start_i, world) {
    const { model, methods } = world;
    const setTag = methods.one.setTag;
    const multi = model.one._multiCache || {};
    const { lexicon } = model.one || {};
    const t = terms[start_i];
    const word = t.machine || t.normal;

    // found a word to scan-ahead on
    if (multi[word] !== undefined && terms[start_i + 1]) {
      const end = start_i + multi[word] - 1;
      for (let i = end; i > start_i; i -= 1) {
        const words = terms.slice(start_i, i + 1);
        if (words.length <= 1) {
          return false
        }
        const str = words.map(term => term.machine || term.normal).join(' ');
        // lookup regular lexicon
        if (Object.hasOwn(lexicon, str)) {
          const tag = lexicon[str];
          // 'is off-white' is not the phrasal verb 'is off'.
          if (tag && tag.includes('PhrasalVerb') && words[words.length - 1].post === '-') {
            continue
          }
          setTag(words, tag, world, false, '1-multi-lexicon');
          // special case for phrasal-verbs - 2nd word is a #Particle
          if (tag && tag.length === 2 && (tag[0] === 'PhrasalVerb' || tag[1] === 'PhrasalVerb')) {
            setTag([words[1]], 'Particle', world, false, '1-phrasal-particle');
          }
          return true
        }
      }
      return false
    }
    return null
  };

  const prefix$3 = /^(under|over|mis|re|un|dis|semi|pre|post)-?/;
  // anti|non|extra|inter|intra|over
  const allowPrefix = new Set(['Verb', 'Infinitive', 'PastTense', 'Gerund', 'PresentTense', 'Adjective', 'Participle']);

  // tag any words in our lexicon
  const checkLexicon = function (terms, i, world) {
    const { model, methods } = world;
    // const fastTag = methods.one.fastTag
    const setTag = methods.one.setTag;
    const { lexicon } = model.one;

    // basic lexicon lookup
    const t = terms[i];
    const word = t.machine || t.normal;
    // normal lexicon lookup
    if (lexicon[word] !== undefined && Object.hasOwn(lexicon, word)) {
      setTag([t], lexicon[word], world, false, '1-lexicon');
      return true
    }
    // '#gojetsgo' can be in the lexicon with its hash
    if (t.machine && Object.hasOwn(lexicon, t.normal)) {
      setTag([t], lexicon[t.normal], world, false, '1-lexicon-normal');
      return true
    }
    // lookup aliases in the lexicon
    if (t.alias) {
      const found = t.alias.find(str => Object.hasOwn(lexicon, str));
      if (found) {
        setTag([t], lexicon[found], world, false, '1-lexicon-alias');
        return true
      }
    }
    // prefixing for verbs/adjectives
    if (prefix$3.test(word)) {
      const stem = word.replace(prefix$3, '');
      if (Object.hasOwn(lexicon, stem) && stem.length > 3) {
        // only allow prefixes for verbs/adjectives
        if (allowPrefix.has(lexicon[stem])) {
          // console.log('->', word, stem, lexicon[stem])
          setTag([t], lexicon[stem], world, false, '1-lexicon-prefix');
          return true
        }
      }
    }
    return null
  };

  // tag any words in our lexicon - even if it hasn't been filled-up yet
  // rest of pre-tagger is in ./two/preTagger
  const lexicon$4 = function (view) {
    const world = view.world;
    // loop through our terms
    eachTerm(view.docs, (term, terms, i) => {
      if (term.tags.size === 0) {
        let found = null;
        found ||= multiWord(terms, i, world);
        // lookup known words
        found ||= checkLexicon(terms, i, world);
      }
    });
  };

  var compute$3 = {
    lexicon: lexicon$4,
  };

  // derive clever things from our lexicon key-value pairs
  const expand = function (words) {
    // const { methods, model } = world
    const lex = {};
    // console.log('start:', Object.keys(lex).length)
    const _multi = {};
    // go through each word in this key-value obj:
    Object.keys(words).forEach(word => {
      const tag = words[word];
      // normalize lexicon a little bit
      word = word.toLowerCase().trim();
      word = word.replace(/'s\b/, '');
      // cache multi-word terms
      const split = word.split(/ /);
      if (split.length > 1) {
        // prefer longer ones
        if (_multi[split[0]] === undefined || split.length > _multi[split[0]]) {
          _multi[split[0]] = split.length;
        }
      }
      lex[word] ||= tag;
    });
    // cleanup
    delete lex[''];
    delete lex[null];
    delete lex[' '];
    return { lex, _multi }
  };

  var methods$h = {
    one: {
      expandLexicon: expand,
    }
  };

  /** insert new words/phrases into the lexicon */
  const addWords = function (words, isFrozen = false) {
    const world = this.world();
    const { methods, model } = world;
    if (!words) {
      return
    }
    // normalize tag vals
    Object.entries(words).forEach(([k, v]) => {
      if (typeof v === 'string' && v.startsWith('#')) {
        words[k] = v.replace(/^#/, '');
      }
    });
    // these words go into a seperate lexicon
    if (isFrozen === true) {
      const { lex, _multi } = methods.one.expandLexicon(words, world);
      Object.assign(model.one._multiCache, _multi);
      Object.assign(model.one.frozenLex, lex);
      return
    }
    // add some words to our lexicon
    if (methods.two.expandLexicon) {
      // do fancy ./two version
      const { lex, _multi } = methods.two.expandLexicon(words, world);
      Object.assign(model.one.lexicon, lex);
      Object.assign(model.one._multiCache, _multi);
    }
    // do basic ./one version
    const { lex, _multi } = methods.one.expandLexicon(words, world);
    Object.assign(model.one.lexicon, lex);
    Object.assign(model.one._multiCache, _multi);
  };

  var lib$5 = { addWords };

  const model$2 = {
    one: {
      lexicon: {}, //setup blank lexicon
      _multiCache: {},
      frozenLex: {}, //2nd lexicon
    },
  };

  var lexicon$3 = {
    model: model$2,
    methods: methods$h,
    compute: compute$3,
    lib: lib$5,
    hooks: ['lexicon'],
  };

  // edited by Spencer Kelly
  // credit to https://github.com/BrunoRB/ahocorasick by Bruno Roberto Búrigo.

  const tokenize$3 = function (phrase, world) {
    const { methods, model } = world;
    const terms = methods.one.tokenize.splitTerms(phrase, model).map(t => methods.one.tokenize.splitWhitespace(t, model));
    return terms.map(term => term.text.toLowerCase())
  };

  // turn an array or object into a compressed aho-corasick structure
  const buildTrie = function (phrases, world) {

    // const tokenize=methods.one.
    const goNext = [{}];
    const endAs = [null];
    const failTo = [0];

    const xs = [];
    let n = 0;
    phrases.forEach(function (phrase) {
      let curr = 0;
      // let wordsB = phrase.split(/ /g).filter(w => w)
      const words = tokenize$3(phrase, world);
      for (let i = 0; i < words.length; i++) {
        const word = words[i];
        if (goNext[curr] && Object.hasOwn(goNext[curr], word)) {
          curr = goNext[curr][word];
        } else {
          n++;
          goNext[curr][word] = n;
          goNext[n] = {};
          curr = n;
          endAs[n] = null;
        }
      }
      endAs[curr] = [words.length];
    });
    // f(s) = 0 for all states of depth 1 (the ones from which the 0 state can transition to)
    for (const word in goNext[0]) {
      n = goNext[0][word];
      failTo[n] = 0;
      xs.push(n);
    }

    while (xs.length > 0) {
      const r = xs.shift();
      // for each symbol a such that g(r, a) = s
      const keys = Object.keys(goNext[r]);
      for (let i = 0; i < keys.length; i += 1) {
        const word = keys[i];
        const s = goNext[r][word];
        xs.push(s);
        // set state = f(r)
        n = failTo[r];
        while (n > 0 && !Object.hasOwn(goNext[n], word)) {
          n = failTo[n];
        }
        if (Object.hasOwn(goNext, n)) {
          const fs = goNext[n][word];
          failTo[s] = fs;
          if (endAs[fs]) {
            endAs[s] ||= [];
            endAs[s] = endAs[s].concat(endAs[fs]);
          }
        } else {
          failTo[s] = 0;
        }
      }
    }
    return { goNext, endAs, failTo }
  };

  // console.log(buildTrie(['smart and cool', 'smart and nice']))

  // follow our trie structure
  const scanWords = function (terms, trie, opts) {
    let n = 0;
    const results = [];
    for (let i = 0; i < terms.length; i++) {
      const word = terms[i][opts.form] || terms[i].normal;
      // main match-logic loop:
      while (n > 0 && (trie.goNext[n] === undefined || !Object.hasOwn(trie.goNext[n], word))) {
        n = trie.failTo[n] || 0; // (usually back to 0)
      }
      // did we fail?
      if (!Object.hasOwn(trie.goNext[n], word)) {
        continue
      }
      n = trie.goNext[n][word];
      if (trie.endAs[n]) {
        const arr = trie.endAs[n];
        for (let o = 0; o < arr.length; o++) {
          const len = arr[o];
          const term = terms[i - len + 1];
          const [no, start] = term.index;
          results.push([no, start, start + len, term.id]);
        }
      }
    }
    return results
  };

  const cacheMiss = function (words, cache) {
    for (let i = 0; i < words.length; i += 1) {
      if (cache.has(words[i])) {
        return false
      }
    }
    return true
  };

  const scan = function (view, trie, opts) {
    let results = [];
    opts.form ||= 'normal';
    const docs = view.docs;
    if (!trie.goNext || !trie.goNext[0]) {
      console.error('Compromise invalid lookup trie');//eslint-disable-line
      return view.none()
    }
    const firstWords = Object.keys(trie.goNext[0]);
    // do each phrase
    for (let i = 0; i < docs.length; i++) {
      // can we skip the phrase, all together?
      if (view._cache && view._cache[i] && cacheMiss(firstWords, view._cache[i]) === true) {
        continue
      }
      const terms = docs[i];
      const found = scanWords(terms, trie, opts);
      if (found.length > 0) {
        results = results.concat(found);
      }
    }
    return view.update(results)
  };

  function api$8 (View) {

    /** find all matches in this document */
    View.prototype.lookup = function (input, opts = {}) {
      if (!input) {
        return this.none()
      }
      if (typeof input === 'string') {
        input = [input];
      }
      const trie = isObject(input) ? input : buildTrie(input, this.world);
      let res = scan(this, trie, opts);
      res = res.settle();
      return res
    };
  }

  // chop-off tail of redundant vals at end of array
  const truncate = (list, val) => {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      if (list[i] !== val) {
        list = list.slice(0, i + 1);
        return list
      }
    }
    return list
  };

  // prune trie a bit
  const compress = function (trie) {
    trie.goNext = trie.goNext.map(o => {
      if (Object.keys(o).length === 0) {
        return undefined
      }
      return o
    });
    // chop-off tail of undefined vals in goNext array
    trie.goNext = truncate(trie.goNext, undefined);
    // chop-off tail of zeros in failTo array
    trie.failTo = truncate(trie.failTo, 0);
    // chop-off tail of nulls in endAs array
    trie.endAs = truncate(trie.endAs, null);
    return trie
  };

  /** pre-compile a list of matches to lookup */
  const lib$4 = {
    /** turn an array or object into a compressed trie*/
    buildTrie: function (input) {
      const trie = buildTrie(input, this.world());
      return compress(trie)
    }
  };
  // add alias
  lib$4.compile = lib$4.buildTrie;

  var lookup = {
    api: api$8,
    lib: lib$4
  };

  const relPointer = function (ptrs, parent) {
    if (!parent) {
      return ptrs
    }
    ptrs.forEach(ptr => {
      const n = ptr[0];
      if (parent[n]) {
        ptr[0] = parent[n][0]; //n
        ptr[1] += parent[n][1]; //start
        ptr[2] += parent[n][1]; //end
      }
    });
    return ptrs
  };

  // make match-result relative to whole document
  const fixPointers = function (res, parent) {
    let { ptrs } = res;
    const { byGroup } = res;
    ptrs = relPointer(ptrs, parent);
    Object.keys(byGroup).forEach(k => {
      byGroup[k] = relPointer(byGroup[k], parent);
    });
    return { ptrs, byGroup }
  };

  // turn any matchable input intp a list of matches
  const parseRegs = function (regs, opts, world) {
    const one = world.methods.one;
    if (typeof regs === 'number') {
      regs = String(regs);
    }
    // support param as string
    if (typeof regs === 'string') {
      regs = one.killUnicode(regs, world);
      regs = one.parseMatch(regs, opts, world);
    }
    return regs
  };

  // did they pass-in a compromise object?
  const isView = val => val && isObject(val) && val.isView === true;

  const isNet = val => val && isObject(val) && val.isNet === true;

  // sweep options when only finding, not tagging
  const noTag = { tagger: false };

  // parse the match-syntax, then run it over the docs
  const doMatch = (view, regs, group, opts, justOne) => {
    regs = parseRegs(regs, opts, view.world);
    return view.methods.one.match(view.docs, { regs, group, justOne }, view._cache)
  };

  // turn match results into a view
  const asView = (view, res) => {
    const { ptrs, byGroup } = fixPointers(res, view.fullPointer);
    const out = view.toView(ptrs);
    out._groups = byGroup;
    return out
  };

  const match$1 = function (regs, group, opts) {
    // support param as view object
    if (isView(regs)) {
      return this.intersection(regs)
    }
    // support a compiled set of matches
    if (isNet(regs)) {
      return this.sweep(regs, noTag).view.settle()
    }
    return asView(this, doMatch(this, regs, group, opts))
  };

  const matchOne = function (regs, group, opts) {
    // support at view as a param
    if (isView(regs)) {
      return this.intersection(regs).eq(0)
    }
    // support a compiled set of matches
    if (isNet(regs)) {
      return this.sweep(regs, { tagger: false, matchOne: true }).view
    }
    return asView(this, doMatch(this, regs, group, opts, true))
  };

  const has = function (regs, group, opts) {
    // support view as input
    if (isView(regs)) {
      return this.intersection(regs).fullPointer.length > 0
    }
    // support a compiled set of matches
    if (isNet(regs)) {
      return this.sweep(regs, noTag).view.found
    }
    return doMatch(this, regs, group, opts, true).ptrs.length > 0
  };

  // keep only the matches that do (or don't) contain this match
  const ifBy = want => function (regs, group, opts) {
    // support view as input
    if (isView(regs)) {
      return this.filter(m => m.intersection(regs).found === want)
    }
    // support a compiled set of matches
    if (isNet(regs)) {
      const m = this.sweep(regs, noTag).view.settle();
      return this.filter(v => v.intersection(m).found === want)
    }
    // otherwise parse the match string
    regs = parseRegs(regs, opts, this.world);
    const todo = { regs, group, justOne: true };
    const cache = this._cache || [];
    const view = this.filter((m, i) => {
      return (this.methods.one.match(m.docs, todo, cache[i]).ptrs.length > 0) === want
    });
    // try to reconstruct the cache
    if (this._cache) {
      view._cache = view.ptrs.map(ptr => cache[ptr[0]]);
    }
    return view
  };

  var match$2 = { matchOne, match: match$1, has, if: ifBy(true), ifNo: ifBy(false) };

  // the words before (or after) each match, in its sentence
  const lookaround = function (view, isAfter, regs, group, opts) {
    const { indexN } = view.methods.one.pointer;
    const { document } = view;
    const dir = isAfter ? -1 : 1;
    const ptrs = [];
    const byN = indexN(view.fullPointer);
    Object.keys(byN).forEach(k => {
      // check only the earliest (or latest) match in the sentence
      const [n, start, end] = byN[k].sort((a, b) => (a[1] > b[1] ? dir : -dir))[0];
      if (isAfter) {
        if (end < document[n].length) {
          ptrs.push([n, end, document[n].length]);
        }
      } else if (start > 0) {
        ptrs.push([n, 0, start]);
      }
    });
    const words = view.toView(ptrs);
    if (!regs) {
      return words
    }
    return words.match(regs, group, opts)
  };

  // extend each match left (or right), while the terms beside it match
  const growSide = function (view, isRight, regs, group, opts) {
    if (typeof regs === 'string') {
      regs = view.world.methods.one.parseMatch(regs, opts, view.world);
    }
    // ensure matches are beside us
    if (isRight) {
      regs[0].start = true;
    } else {
      regs[regs.length - 1].end = true;
    }
    const ptrs = view.fullPointer;
    view.forEach((m, n) => {
      const more = isRight ? m.after(regs, group) : m.before(regs, group);
      if (more.found) {
        const terms = more.terms();
        if (isRight) {
          ptrs[n][2] += terms.length;
          ptrs[n][4] = null; //remove end-id
        } else {
          ptrs[n][1] -= terms.length;
          ptrs[n][3] = terms.docs[0][0].id;
        }
      }
    });
    return view.update(ptrs)
  };

  // bind a direction to a method
  const side = (fn, flag) => function (regs, group, opts) {
    return fn(this, flag, regs, group, opts)
  };

  const grow = function (regs, group, opts) {
    return this.growRight(regs, group, opts).growLeft(regs, group, opts)
  };

  var lookaround$1 = {
    before: side(lookaround, false),
    after: side(lookaround, true),
    growLeft: side(growSide, false),
    growRight: side(growSide, true),
    grow,
  };

  // do the pointers intersect?
  const doesOverlap = function (a, b) {
    if (a[0] !== b[0]) {
      return false
    }
    const [, startA, endA] = a;
    const [, startB, endB] = b;
    // [a,a,a,-,-,-,]
    // [-,-,b,b,b,-,]
    if (startA <= startB && endA > startB) {
      return true
    }
    // [-,-,-,a,a,-,]
    // [-,-,b,b,b,-,]
    if (startB <= startA && endB > startA) {
      return true
    }
    return false
  };

  // get widest min/max
  const getExtent = function (ptrs) {
    let min = ptrs[0][1];
    let max = ptrs[0][2];
    ptrs.forEach(ptr => {
      if (ptr[1] < min) {
        min = ptr[1];
      }
      if (ptr[2] > max) {
        max = ptr[2];
      }
    });
    return [ptrs[0][0], min, max]
  };

  // collect pointers by sentence number
  const indexN = function (ptrs) {
    const byN = {};
    ptrs.forEach(ref => {
      byN[ref[0]] ||= [];
      byN[ref[0]].push(ref);
    });
    return byN
  };

  // remove exact duplicates
  const uniquePtrs = function (arr) {
    const obj = {};
    for (let i = 0; i < arr.length; i += 1) {
      obj[arr[i].join(',')] = arr[i];
    }
    return Object.values(obj)
  };

  // turn a match-string, array, or view into a view
  const getDoc$1 = (reg, view, group) => {
    if (typeof reg === 'string' || Array.isArray(reg)) {
      return view.match(reg, group)
    }
    if (!reg) {
      return view.none()
    }
    // support pre-parsed reg object
    return reg
  };

  // a before b
  // console.log(doesOverlap([0, 0, 4], [0, 2, 5]))
  // // b before a
  // console.log(doesOverlap([0, 3, 4], [0, 1, 5]))
  // // disjoint
  // console.log(doesOverlap([0, 0, 3], [0, 4, 5]))
  // neighbours
  // console.log(doesOverlap([0, 1, 3], [0, 3, 5]))
  // console.log(doesOverlap([0, 3, 5], [0, 1, 3]))

  // console.log(
  //   getExtent([
  //     [0, 3, 4],
  //     [0, 4, 5],
  //     [0, 1, 2],
  //   ])
  // )

  const combine = function (left, right) {
    return [left[0], left[1], right[2]]
  };

  const addIds$1 = function (ptr, view) {
    const [n, start, end] = ptr;
    if (view.document[n]?.[start]) {
      ptr[3] ||= view.document[n][start].id;
      if (view.document[n][end - 1]) {
        ptr[4] ||= view.document[n][end - 1].id;
      }
    }
    return ptr
  };

  // split each match, then collect the pieces into pointers
  const split = function (view, m, group, collect) {
    const { splitAll } = view.methods.one.pointer;
    const splits = getDoc$1(m, view, group).fullPointer;
    const all = splitAll(view.fullPointer, splits);
    const res = collect(all).filter(p => p).map(p => addIds$1(p, view));
    return view.update(res)
  };

  const methods$g = {};
  // [before], [match], [after]
  methods$g.splitOn = function (m, group) {
    return split(this, m, group, all => all.flatMap(o => [o.passthrough, o.before, o.match, o.after]))
  };

  // [before], [match after]
  methods$g.splitBefore = function (m, group) {
    return split(this, m, group, all => {
      // repair matches to favor [match, after]
      // - instead of [before, match]
      for (let i = 0; i < all.length; i += 1) {
        // move a before to a preceding after
        if (!all[i].after && all[i + 1]?.before) {
          // ensure it's from the same original sentence
          if (all[i].match && all[i].match[0] === all[i + 1].before[0]) {
            all[i].after = all[i + 1].before;
            delete all[i + 1].before;
          }
        }
      }
      return all.flatMap(o => {
        // a, [x, b]
        if (o.match && o.after) {
          return [o.passthrough, o.before, combine(o.match, o.after)]
        }
        // a, [x], b
        return [o.passthrough, o.before, o.match]
      })
    })
  };

  // [before match], [after]
  methods$g.splitAfter = function (m, group) {
    return split(this, m, group, all => all.flatMap(o => {
      if (o.before && o.match) {
        return [o.passthrough, combine(o.before, o.match), o.after]
      }
      return [o.passthrough, o.before, o.match, o.after]
    }))
  };
  methods$g.split = methods$g.splitAfter;

  // check if two pointers are perfectly consecutive
  const isNeighbour = function (ptrL, ptrR) {
    // validate
    if (!ptrL || !ptrR) {
      return false
    }
    // same sentence
    if (ptrL[0] !== ptrR[0]) {
      return false
    }
    // ensure R starts where L ends
    return ptrL[2] === ptrR[1]
  };

  // join two neighbouring words, if they both match
  const mergeIf = function (doc, lMatch, rMatch) {
    const world = doc.world;
    const parseMatch = world.methods.one.parseMatch;
    lMatch ||= '.$'; //defaults
    rMatch ||= '^.';
    const leftMatch = parseMatch(lMatch, {}, world);
    const rightMatch = parseMatch(rMatch, {}, world);
    // ensure end-requirement to left-match, start-requiremnts to right match
    leftMatch[leftMatch.length - 1].end = true;
    rightMatch[0].start = true;
    // let's get going.
    const ptrs = doc.fullPointer;
    const res = [ptrs[0]];
    for (let i = 1; i < ptrs.length; i += 1) {
      const ptrL = res[res.length - 1];
      const ptrR = ptrs[i];
      const left = doc.update([ptrL]);
      const right = doc.update([ptrR]);
      // should we marge left+right?
      if (isNeighbour(ptrL, ptrR) && left.has(leftMatch) && right.has(rightMatch)) {
        // merge right ptr into existing result
        res[res.length - 1] = [ptrL[0], ptrL[1], ptrR[2], ptrL[3], ptrR[4]];
      } else {
        res.push(ptrR);
      }
    }
    // return new pointers
    return doc.update(res)
  };

  const methods$f = {
    //  merge only if conditions are met
    joinIf: function (lMatch, rMatch) {
      return mergeIf(this, lMatch, rMatch)
    },
    // merge all neighbouring matches
    join: function () {
      return mergeIf(this)
    },
  };

  const methods$e = { ...match$2, ...lookaround$1, ...methods$g, ...methods$f };
  // aliases
  methods$e.lookBehind = methods$e.before;
  methods$e.lookBefore = methods$e.before;

  methods$e.lookAhead = methods$e.after;
  methods$e.lookAfter = methods$e.after;

  methods$e.notIf = methods$e.ifNo;
  const matchAPI = function (View) {
    Object.assign(View.prototype, methods$e);
  };

  // Split parenthesized match blocks without retrying long rejected prefixes or
  // bodies. Preserve the original grammar, including its greedy capture header.
  const prefix$2 = new Set('!~[^');
  const suffix$2 = new Set('?]+*$~{},0123456789');
  const whitespace$3 = /\s/;

  const splitGroups = str => {
    if (!str.includes('(') || !str.includes(')')) return [str]
    const length = str.length;
    const afterSuffix = new Uint32Array(length + 1);
    const bodyEnd = new Uint32Array(length);
    const captureEnd = new Uint32Array(length);
    afterSuffix[length] = length;
    let close = -1;
    let capture = 0;
    for (let i = length - 1; i >= 0; i--) {
      afterSuffix[i] = suffix$2.has(str[i]) ? afterSuffix[i + 1] : i;
      if (str[i] === ')') close = i;
      if (str[i] === '(' && close >= i + 3 && str[close - 1] !== '\\') {
        const end = afterSuffix[close + 1];
        if (end === length || whitespace$3.test(str[end])) bodyEnd[i] = end;
      }
      // The optional <...> header cannot cross another '<', and prefers the
      // rightmost '>' which is followed by a valid parenthesized block.
      if (str[i] === '<') {
        captureEnd[i] = capture;
        capture = 0;
      } else if (str[i] === '>' && !capture) {
        // the block may be negative - [<name>!(a|b)]
        capture = bodyEnd[str[i + 1] === '!' ? i + 2 : i + 1] || 0;
      }
    }
    const parts = [];
    let previous = 0;
    let i = 0;
    while (i < length) {
      const start = i;
      while (i < length && prefix$2.has(str[i])) i++;
      const end = str[i] === '<' ? captureEnd[i] : bodyEnd[i];
      if (end) {
        parts.push(str.slice(previous, start), str.slice(start, end));
        // The old delimiter consumes one following whitespace character.
        i = end < length ? end + 1 : end;
        previous = i;
      } else if (i === start) {
        i++;
      }
    }
    parts.push(str.slice(previous));
    return parts
  };

  // Split out /regex/ tokens - 'foo /yes/' and not 'foo/no/bar' - in linear time.
  // Has the grammar of this pattern, which rescans the line for each rejected opener:
  // (?:^|\s)([![^]*(?:<[^<]*>)?\/.*?[^\\/]\/[?\]+*$~]*)(?=\s|$)
  const prefix$1 = new Set('![^');
  const suffix$1 = new Set('?]+*$~');
  const newline = new Set('\n\r  '); // what '.' can't cross
  const whitespace$2 = /\s/;

  const splitRegs = str => {
    if (!str.includes('/')) {
      return [str]
    }
    const length = str.length;
    const afterSuffix = new Uint32Array(length + 1);
    const ends = new Uint32Array(length); // a token's end, by its opening '/' or '<'
    afterSuffix[length] = length;
    let close = 0; // the nearest valid closing, for a body starting at i+1
    let capture = 0; // the rightmost valid '>' wins, and it can't cross another '<'
    for (let i = length - 1; i >= 0; i--) {
      if (str[i] === '/') {
        ends[i] = close;
      }
      afterSuffix[i] = suffix$1.has(str[i]) ? afterSuffix[i + 1] : i;
      if (newline.has(str[i])) {
        close = 0;
      }
      if (str[i + 1] === '/' && str[i] !== '/' && str[i] !== '\\') {
        const end = afterSuffix[i + 2];
        if (end === length || whitespace$2.test(str[end])) {
          close = end;
        }
      }
      if (str[i] === '<') {
        ends[i] = capture;
        capture = 0;
      } else if (str[i] === '>' && !capture && str[i + 1] === '/') {
        capture = ends[i + 1];
      }
    }
    const parts = [];
    let previous = 0;
    // -1 stands in for the '^' start
    for (let i = -1; i < length; i++) {
      if (i === -1 || whitespace$2.test(str[i])) {
        let start = i + 1;
        while (prefix$1.has(str[start])) {
          start++;
        }
        const end = ends[start];
        if (end) {
          parts.push(str.slice(previous, Math.max(i, 0)), str.slice(i + 1, end));
          // the whitespace after this token can also open the next one
          previous = end + 1;
          i = end - 1;
        }
      }
    }
    parts.push(str.slice(previous));
    return parts
  };

  // any whitespace separates terms, the same as the tokenizer
  const byWord$1 = /\s+/;

  const isBlock = str => {
    return /^[![^]*(<[^<]*>)?!?\(/.test(str) && /\)[?\]+*$~{},0-9]*$/.test(str)
  };
  const isReg = str => {
    return /^[![^]*(<[^<]*>)?\//.test(str) && /\/[?\]+*$~]*$/.test(str)
  };
  const never$1 = () => false;

  const cleanUp = function (arr) {
    arr = arr.map(str => str.trim());
    arr = arr.filter(str => str);
    return arr
  };

  const parseBlocks = function (txt, opts = {}) {
    // {noRegex} - slashes are plain characters
    const isRegex = opts.noRegex ? never$1 : isReg;
    // parse by /regex/ first
    const arr = opts.noRegex ? [txt] : splitRegs(txt);
    let res = [];
    // parse by (blocks), next
    arr.forEach(str => {
      if (isRegex(str)) {
        res.push(str);
        return
      }
      res = res.concat(splitGroups(str));
    });
    res = cleanUp(res);
    // split by spaces, now - but not inside (blocks) or /regexes/
    const final = res.flatMap(str => {
      if (isBlock(str) || isRegex(str)) {
        return str
      }
      return str.split(byWord$1)
    });
    return cleanUp(final)
  };

  const hasMinMax = /\{([0-9]+)?(, *[0-9]*)?\}/;
  const andSign = /&&/;
  // const hasDash = /\p{Letter}[-–—]\p{Letter}/u
  const captureName = /^<\s*([^\s>]+)\s*>/;
  /* break-down a match expression into this:
  {
    word:'',
    tag:'',
    regex:'',

    start:false,
    end:false,
    negative:false,
    anything:false,
    greedy:false,
    optional:false,

    named:'',
    choices:[],
  }
  */
  const titleCase = str => str.charAt(0).toUpperCase() + str.substring(1);
  const end = (str) => str.charAt(str.length - 1);
  const start = (str) => str.charAt(0);
  const stripStart = (str) => str.substring(1);
  const stripEnd = (str) => str.substring(0, str.length - 1);

  const stripBoth = function (str) {
    str = stripStart(str);
    str = stripEnd(str);
    return str
  };
  // is the token wrapped in these chars, like (foo)
  const wrapped = (str, a, b = a) => start(str) === a && end(str) === b;
  //
  const parseToken = function (w, opts, aliases) {
    const obj = {};
    //collect any flags (do it twice)
    for (let i = 0; i < 2; i += 1) {
      //end-flag
      if (end(w) === '$') {
        obj.end = true;
        w = stripEnd(w);
      }
      //front-flag
      if (start(w) === '^') {
        obj.start = true;
        w = stripStart(w);
      }
      if (end(w) === '?') {
        obj.optional = true;
        w = stripEnd(w);
      }
      //capture group (this one can span multiple-terms)
      if (start(w) === '[' || end(w) === ']') {
        obj.group = null;
        if (start(w) === '[') {
          obj.groupStart = true;
        }
        if (end(w) === ']') {
          obj.groupEnd = true;
        }
        w = w.replace(/^\[/, '');
        w = w.replace(/\]$/, '');
        // Use capture group name
        if (start(w) === '<') {
          const res = captureName.exec(w);
          if (!res) {
            throw new SyntaxError('Invalid named capture: expected [<name> ...]')
          }
          if (res.length >= 2) {
            obj.group = res[1];
            w = w.replace(res[0], '');
          }
        }
      }
      //back-flags
      if (end(w) === '+' && !w.endsWith('\\+')) {
        obj.greedy = true;
        w = stripEnd(w);
      }
      // 'foo*' is zero or more
      if (w !== '*' && end(w) === '*' && !w.endsWith('\\*')) {
        obj.greedy = true;
        obj.optional = true;
        w = stripEnd(w);
      }
      if (start(w) === '!') {
        obj.negative = true;
        // obj.optional = true
        w = stripStart(w);
      }
      //soft-match
      if (wrapped(w, '~') && w.length > 2) {
        w = stripBoth(w);
        obj.fuzzy = true;
        obj.min = opts.fuzzy ?? 0.85;
        if (!/\(/.test(w)) {
          obj.word = w;
          return obj
        }
      }

      //regex - {noRegex} leaves it as a plain word, to avoid redos from user-input
      if (wrapped(w, '/') && w.length > 2 && !opts.noRegex) {
        w = stripBoth(w);
        if (opts.caseSensitive) {
          obj.use = 'text';
        }
        obj.regex = new RegExp(w); //potential vuln - security/detect-non-literal-regexp
        return obj
      }

      // support foo{1,9}
      if (hasMinMax.test(w)) {
        w = w.replace(hasMinMax, (_a, b, c) => {
          if (c === undefined) {
            // '{3}'	Exactly three times
            obj.min = Number(b);
            obj.max = Number(b);
          } else {
            c = c.replace(/, */, '');
            if (b === undefined) {
              // '{,9}' implied zero min
              obj.min = 0;
              obj.max = Number(c);
            } else {
              // '{2,4}' Two to four times
              obj.min = Number(b);
              // '{3,}' Three or more times
              obj.max = Number(c || 999);
            }
          }
          // use same method as '+'
          obj.greedy = true;
          // 0 as min means the same as '?'
          if (!obj.min) {
            obj.optional = true;
          }
          return ''
        });
      }

      //wrapped-flags
      if (wrapped(w, '(', ')')) {
        // support (one && two)
        if (andSign.test(w)) {
          obj.choices = w.split(andSign);
          obj.operator = 'and';
        } else {
          obj.choices = w.split('|');
          obj.operator = 'or';
        }
        //remove '(' and ')'
        obj.choices[0] = stripStart(obj.choices[0]);
        const last = obj.choices.length - 1;
        obj.choices[last] = stripEnd(obj.choices[last]);
        // clean up the results
        obj.choices = obj.choices.map(s => s.trim());
        obj.choices = obj.choices.filter(s => s);
        //recursion alert!
        obj.choices = obj.choices.map(str => {
          return str.split(/\s+/).map(s => parseToken(s, opts, aliases))
        });
        w = '';
      }

      //root/sense overloaded
      if (wrapped(w, '{', '}')) {
        w = stripBoth(w);
        // obj.sense = w
        obj.root = w;
        if (/\//.test(w)) {
          const split = obj.root.split(/\//);
          obj.root = split[0];
          obj.pos = split[1];
          if (obj.pos === 'adj') {
            obj.pos = 'Adjective';
          }
          // titlecase
          obj.pos = obj.pos.charAt(0).toUpperCase() + obj.pos.substr(1).toLowerCase();
          // add sense-number too
          if (split[2] !== undefined) {
            obj.sense = split[2];
          }
        }
        return obj
      }
      //chunks
      if (wrapped(w, '<', '>')) {
        w = stripBoth(w);
        obj.chunk = titleCase(w);
        obj.greedy = true;
        return obj
      }
      if (wrapped(w, '%')) {
        w = stripBoth(w);
        obj.switch = w;
        return obj
      }
    }
    //do the actual token content
    if (start(w) === '#') {
      const name = stripStart(w);
      obj.tag = aliases?.[name];
      if (!obj.tag) {
        obj.tag = titleCase(name);
        obj.tag = aliases?.[obj.tag] || obj.tag;
      }
      return obj
    }
    //dynamic function on a term object
    if (start(w) === '@') {
      obj.method = stripStart(w);
      return obj
    }
    if (w === '.') {
      obj.anything = true;
      return obj
    }
    //support alone-astrix
    if (w === '*') {
      obj.anything = true;
      obj.greedy = true;
      obj.optional = true;
      return obj
    }
    if (w) {
      //somehow handle encoded-chars?
      w = w.replace('\\*', '*');
      w = w.replace('\\.', '.');
      w = w.replace('\\+', '+');
      w = w.replace('\\/', '/');
      if (opts.caseSensitive) {
        obj.use = 'text';
      } else {
        w = w.toLowerCase();
      }
      obj.word = w;
    }
    return obj
  };

  // Text recognition, rather than full email/URL validation. Share these rules with
  // the tagger so hyphens in recognized addresses survive tokenization.
  const email = /^[\w.!#$%&'*+/=?^`{|}~-]+@(?:[\w-]+\.)+[a-z]{2,}$/i;
  const explicitUrl = /^(?:https?:(?:\/\/)?|www\.)(?:[a-z0-9-]+\.)+[a-z]{2,}(?::[0-9]+)?(?:[/?#]\S*)?$/i;
  const bareUrl = /^(?:[a-z0-9-]+\.)+(?:com|net|gov|org|ly|edu|info|biz|dev|ru|jp|de|in|uk|br|io|ai)(?::[0-9]+)?(?:[/?#]\S*)?$/i;

  const isWebToken = function (str) {
    if (!str.includes('.')) {
      return false
    }
    let start = 0;
    let end = str.length;
    while (start < end && /[\s("'“‘<]/.test(str[start])) start++;
    while (end > start && /[\s).,!?:;"'”’>]/.test(str[end - 1])) end--;
    const text = str.slice(start, end);
    return email.test(text) || explicitUrl.test(text) || bareUrl.test(text)
  };

  const hasHyphen$1 = function (str, model) {
    const parts = str.split(/[-–—]/);
    if (parts.length <= 1) {
      return false
    }
    if (isWebToken(str)) {
      return false
    }
    const { prefixes, suffixes } = model.one;

    // l-theanine, x-ray
    if (parts[0].length === 1 && /[a-z]/i.test(parts[0])) {
      return false
    }
    //dont split 're-do'
    if (Object.hasOwn(prefixes, parts[0])) {
      return false
    }
    //dont split 'flower-like'
    parts[1] = parts[1].trim().replace(/[.?!]$/, '');
    if (Object.hasOwn(suffixes, parts[1])) {
      return false
    }
    //letter-number 'aug-20'
    const reg = /^([a-z\u00C0-\u00FF`"'/]+)[-–—]([a-z0-9\u00C0-\u00FF].*)/i;
    if (reg.test(str)) {
      return true
    }
    //number-letter '20-aug'
    const reg2 = /^[('"]?([0-9]{1,4})[-–—]([a-z\u00C0-\u00FF`"'/-]+[)'"]?$)/i;
    if (reg2.test(str)) {
      return true
    }
    return false
  };

  const splitHyphens$1 = function (word) {
    const arr = [];
    //support multiple-hyphenated-terms
    const hyphens = word.split(/[-–—]/);
    let whichDash = '-';
    const found = word.match(/[-–—]/);
    if (found && found[0]) {
      whichDash = found;
    }
    for (let o = 0; o < hyphens.length; o++) {
      if (o === hyphens.length - 1) {
        arr.push(hyphens[o]);
      } else {
        arr.push(hyphens[o] + whichDash);
      }
    }
    return arr
  };

  // match 're-do' -> ['re','do']
  // split them the same way the tokenizer does - 'x-ray' stays one word
  const splitHyphens = function (regs, world) {
    for (let i = regs.length - 1; i >= 0; i -= 1) {
      const reg = regs[i];
      if (reg.word && hasHyphen$1(reg.word, world.model)) {
        let words = reg.word.split(/[-–—]/g);
        words = words.filter(w => w).reverse();
        regs.splice(i, 1);
        words.forEach(w => {
          const obj = { ...reg };
          obj.word = w;
          regs.splice(i, 0, obj);
        });
      }
    }
    return regs
  };

  // add all inflections of this verb/noun/adjective
  const inflect$1 = function (token, world, kind, fallback) {
    const { all } = world.methods.two.transform[kind] || {};
    if (!all) {
      return fallback
    }
    return all(token.root, world.model)
  };

  // explicitly-set POS - '{sweet/adjective}'
  const byPos = { Verb: 'verb', Noun: 'noun', Adjective: 'adjective' };

  // turn '{walk}' into 'walking', 'walked', etc
  const inflectRoot = function (regs, world) {
    // do we have compromise/two?
    regs = regs.map(token => {
      // a reg to convert '{foo}'
      if (token.root) {
        // check if compromise/two is loaded
        if (world.methods.two && world.methods.two.transform) {
          let choices = [];
          if (token.pos) {
            if (Object.hasOwn(byPos, token.pos)) {
              const kind = byPos[token.pos];
              choices = inflect$1(token, world, kind, kind === 'verb' ? [] : [token.root]);
            }
          } else {
            // do verb/noun/adj by default
            choices = [
              ...inflect$1(token, world, 'verb', []),
              ...inflect$1(token, world, 'noun', [token.root]),
              ...inflect$1(token, world, 'adjective', [token.root]),
            ];
          }
          choices = choices.filter(str => str);
          if (choices.length > 0) {
            token.operator = 'or';
            token.fastOr = new Set(choices);
          }
        } else {
          // if no compromise/two, drop down into 'machine' lookup
          token.machine = token.root;
          delete token.id;
          delete token.root;
        }
      }
      return token
    });

    return regs
  };

  // name any [unnamed] capture-groups with a number
  const nameGroups = function (regs) {
    let index = 0;
    let inGroup = null;
    //'fill in' capture groups between start-end
    for (let i = 0; i < regs.length; i++) {
      const token = regs[i];
      if (token.groupStart === true) {
        inGroup = token.group;
        if (inGroup === null) {
          inGroup = String(index);
          index += 1;
        }
      }
      if (inGroup !== null) {
        token.group = inGroup;
      }
      if (token.groupEnd === true) {
        inGroup = null;
      }
    }
    return regs
  };

  // optimize an 'or' lookup, when the (a|b|c) list is simple or multi-word
  const doFastOrMode = function (tokens) {
    return tokens.map(token => {
      if (token.choices !== undefined) {
        // make sure it's an OR
        if (token.operator !== 'or') {
          return token
        }
        if (token.fuzzy === true) {
          return token
        }
        // are they all straight-up words? then optimize them.
        const shouldPack = token.choices.every(block => {
          if (block.length !== 1) {
            return false
          }
          const reg = block[0];
          // ~fuzzy~ words need more care
          if (reg.fuzzy === true) {
            return false
          }
          // ^ and $ get lost in fastOr
          if (reg.start || reg.end) {
            return false
          }
          if (reg.word !== undefined && reg.negative !== true && reg.optional !== true && reg.method !== true) {
            return true //reg is simple-enough
          }
          return false
        });
        if (shouldPack === true) {
          token.fastOr = new Set();
          token.choices.forEach(block => {
            token.fastOr.add(block[0].word);
          });
          delete token.choices;
        }
      }
      return token
    })
  };

  // support ~(a|b|c)~
  const fuzzyOr = function (regs) {
    return regs.map(reg => {
      if (reg.fuzzy && reg.choices) {
        // pass fuzzy-data to each OR choice
        reg.choices.forEach(r => {
          if (r.length === 1 && r[0].word) {
            r[0].fuzzy = true;
            r[0].min = reg.min;
          }
        });
      }
      return reg
    })
  };

  const postProcess = function (regs) {
    // ensure all capture groups names are filled between start and end
    regs = nameGroups(regs);
    // convert 'choices' format to 'fastOr' format
    regs = doFastOrMode(regs);
    // support ~(foo|bar)~
    regs = fuzzyOr(regs);
    return regs
  };

  /** parse a match-syntax string into json */
  const syntax = function (input, opts, world) {
    // fail-fast
    if (input === null || input === undefined || input === '') {
      return []
    }
    opts ||= {};
    if (typeof input === 'number') {
      input = String(input); //go for it?
    }
    let tokens = parseBlocks(input, opts);
    //turn them into objects
    tokens = tokens.map(str => parseToken(str, opts, world.model.one.tagAliases));
    // '~re-do~'
    tokens = splitHyphens(tokens, world);
    // '{walk}'
    tokens = inflectRoot(tokens, world);
    //clean up anything weird
    tokens = postProcess(tokens);
    // console.log(tokens)
    return tokens
  };

  const anyIntersection = function (setA, setB) {
    for (const elem of setB) {
      if (setA.has(elem)) {
        return true
      }
    }
    return false
  };
  // check words/tags against our cache
  const failFast = function (regs, cache) {
    for (let i = 0; i < regs.length; i += 1) {
      const reg = regs[i];
      if (reg.optional === true || reg.negative === true || reg.fuzzy === true) {
        continue
      }
      // is the word missing from the cache?
      if (reg.word !== undefined && !cache.has(reg.word)) {
        return true
      }
      // is the tag missing?
      if (reg.tag !== undefined && !cache.has('#' + reg.tag)) {
        return true
      }
      // are all of the fast-or words missing?
      if (reg.fastOr !== undefined && !anyIntersection(reg.fastOr, cache)) {
        return true
      }
    }
    return false
  };

  // fuzzy-match (damerau-levenshtein)
  // Based on  tad-lispy /node-damerau-levenshtein
  // https://github.com/tad-lispy/node-damerau-levenshtein/blob/master/index.js
  // count steps (insertions, deletions, substitutions, or transpositions)
  const editDistance = function (strA, strB) {
    const aLength = strA.length,
      bLength = strB.length;
    // fail-fast
    if (aLength === 0) {
      return bLength
    }
    if (bLength === 0) {
      return aLength
    }
    // If the limit is not defined it will be calculate from this and that args.
    const limit = (bLength > aLength ? bLength : aLength) + 1;
    if (Math.abs(aLength - bLength) > (limit || 100)) {
      return limit || 100
    }
    // init the array
    const matrix = [];
    for (let i = 0; i < limit; i++) {
      matrix[i] = [i];
      matrix[i].length = limit;
    }
    for (let i = 0; i < limit; i++) {
      matrix[0][i] = i;
    }
    // Calculate matrix.
    let j, a_index, b_index, cost, min, t;
    for (let i = 1; i <= aLength; ++i) {
      a_index = strA[i - 1];
      for (j = 1; j <= bLength; ++j) {
        // Check the jagged distance total so far
        if (i === j && matrix[i][j] > 4) {
          return aLength
        }
        b_index = strB[j - 1];
        cost = a_index === b_index ? 0 : 1; // Step 5
        // Calculate the minimum (much faster than Math.min(...)).
        min = matrix[i - 1][j] + 1; // Deletion.
        if ((t = matrix[i][j - 1] + 1) < min) min = t; // Insertion.
        if ((t = matrix[i - 1][j - 1] + cost) < min) min = t; // Substitution.
        // Update matrix.
        const shouldUpdate =
          i > 1 && j > 1 && a_index === strB[j - 2] && strA[i - 2] === b_index && (t = matrix[i - 2][j - 2] + cost) < min;
        if (shouldUpdate) {
          matrix[i][j] = t;
        } else {
          matrix[i][j] = min;
        }
      }
    }
    // return number of steps
    return matrix[aLength][bLength]
  };
  // score similarity by from 0-1 (steps/length)
  const fuzzyMatch = function (strA, strB, minLength = 3) {
    if (strA === strB) {
      return 1
    }
    //don't even bother on tiny strings
    if (strA.length < minLength || strB.length < minLength) {
      return 0
    }
    const steps = editDistance(strA, strB);
    const length = Math.max(strA.length, strB.length);
    const relative = length === 0 ? 0 : steps / length;
    const similarity = 1 - relative;
    return similarity
  };

  // these methods are called with '@hasComma' in the match syntax
  // various unicode quotation-mark formats
  const startQuote =
    /([\u0022\uFF02\u0027\u201C\u2018\u201F\u201B\u201E\u2E42\u201A\u00AB\u2039\u2035\u2036\u2037\u301D\u0060\u301F])/;

  const endQuote = /([\u0022\uFF02\u0027\u201D\u2019\u00BB\u203A\u2032\u2033\u2034\u301E\u00B4])/;

  const hasHyphen = /^[-–—]$/;
  const hasDash$1 = / [-–—]{1,3} /;

  /** search the term's 'post' punctuation  */
  const hasPost = (term, punct) => term.post.indexOf(punct) !== -1;
  /** search the term's 'pre' punctuation  */
  // const hasPre = (term, punct) => term.pre.indexOf(punct) !== -1

  const methods$d = {
    /** does it have a quotation symbol?  */
    hasQuote: term => startQuote.test(term.pre) || endQuote.test(term.post),
    /** does it have a comma?  */
    hasComma: term => hasPost(term, ','),
    /** does it end in a period? */
    hasPeriod: term => hasPost(term, '.') === true && hasPost(term, '...') === false,
    /** does it end in an exclamation */
    hasExclamation: term => hasPost(term, '!'),
    /** does it end with a question mark? */
    hasQuestionMark: term => hasPost(term, '?') || hasPost(term, '¿'),
    /** is there a ... at the end? */
    hasEllipses: term => hasPost(term, '..') || hasPost(term, '…'),
    /** is there a semicolon after term word? */
    hasSemicolon: term => hasPost(term, ';'),
    /** is there a colon after term word? */
    hasColon: term => hasPost(term, ':'),
    /** is there a slash '/' in term word? */
    hasSlash: term => /\//.test(term.text),
    /** a hyphen connects two words like-term */
    hasHyphen: term => hasHyphen.test(term.post) || hasHyphen.test(term.pre),
    /** a dash separates words - like that */
    hasDash: term => hasDash$1.test(term.post) || hasDash$1.test(term.pre),
    /** is it multiple words combinded */
    hasContraction: term => Boolean(term.implicit),
    /** is it an acronym */
    isAcronym: term => term.tags.has('Acronym'),
    /** does it have any tags */
    isKnown: term => term.tags.size > 0,
    /** uppercase first letter, then a lowercase - also 'Tis */
    isTitleCase: term => /^['\u2019]?\p{Lu}[a-z'\u00C0-\u00FF]/u.test(term.text),
    /** uppercase all letters */
    isUpperCase: term => /^\p{Lu}+$/u.test(term.text),
  };
  // aliases
  methods$d.hasQuotation = methods$d.hasQuote;

  //declare it up here
  let wrapMatch = function () { };
  /** ignore optional/greedy logic, straight-up term match*/
  const doesMatch$1 = function (term, reg, index, length) {
    // support '.'
    if (reg.anything === true) {
      return true
    }
    // support '^' (in parentheses)
    if (reg.start === true && index !== 0) {
      return false
    }
    // support '$' (in parentheses)
    if (reg.end === true && index !== length - 1) {
      return false
    }
    // match an id
    if (reg.id !== undefined && reg.id === term.id) {
      return true
    }
    //support a text match
    if (reg.word !== undefined) {
      // check case-sensitivity, etc
      if (reg.use) {
        return reg.word === term[reg.use]
      }
      //match contractions, machine-form
      if (term.machine !== null && term.machine === reg.word) {
        return true
      }
      // support ~ fuzzy match
      if (reg.fuzzy === true) {
        if (reg.word === term.root) {
          return true
        }
        const score = fuzzyMatch(reg.word, term.normal);
        if (score >= reg.min) {
          return true
        }
      }
      // match slashes and things
      if (term.alias && term.alias.some(str => str === reg.word)) {
        return true
      }
      //match either .normal or .text
      return reg.word === term.text || reg.word === term.normal
    }
    //support #Tag
    if (reg.tag !== undefined) {
      return term.tags.has(reg.tag)
    }
    //support @method
    if (reg.method !== undefined) {
      if (typeof methods$d[reg.method] === 'function' && methods$d[reg.method](term) === true) {
        return true
      }
      return false
    }
    //support whitespace/punctuation
    if (reg.pre !== undefined) {
      return term.pre && term.pre.includes(reg.pre)
    }
    if (reg.post !== undefined) {
      return term.post && term.post.includes(reg.post)
    }
    //support /reg/
    if (reg.regex !== undefined) {
      let str = term.normal;
      if (reg.use) {
        str = term[reg.use];
      }
      if (reg.regex.global || reg.regex.sticky) {
        const lastIndex = reg.regex.lastIndex;
        try {
          reg.regex.lastIndex = 0;
          return reg.regex.test(str)
        } finally {
          reg.regex.lastIndex = lastIndex;
        }
      }
      return reg.regex.test(str)
    }
    //support <chunk>
    if (reg.chunk !== undefined) {
      return term.chunk === reg.chunk
    }
    //support %Noun|Verb%
    if (reg.switch !== undefined) {
      return term.switch === reg.switch
    }
    //support {machine}
    if (reg.machine !== undefined) {
      return term.normal === reg.machine || term.machine === reg.machine || term.root === reg.machine
    }
    //support {word/sense}
    if (reg.sense !== undefined) {
      return term.sense === reg.sense
    }
    // support optimized (one|two)
    if (reg.fastOr !== undefined) {
      // {work/verb} must be a verb
      if (reg.pos && !term.tags.has(reg.pos)) {
        return null
      }
      const str = term.root || term.implicit || term.machine || term.normal;
      return reg.fastOr.has(str) || reg.fastOr.has(term.text)
    }
    //support slower (one|two)
    // each choice is a list of tokens - this term can only test the first one
    if (reg.choices !== undefined) {
      // try to support && operator
      if (reg.operator === 'and') {
        // must match them all
        return reg.choices.every(r => wrapMatch(term, r[0], index, length))
      }
      // or must match one
      return reg.choices.some(r => wrapMatch(term, r[0], index, length))
    }
    return false
  };
  // wrap result for !negative match logic
  wrapMatch = function (t, reg, index, length) {
    const result = doesMatch$1(t, reg, index, length);
    if (reg.negative === true) {
      return !result
    }
    return result
  };

  const getGroup$1 = function (state, term_index) {
    // Most attempts fail without capturing anything.
    if (!state.groups) {
      state.groups = {};
    }
    if (state.groups[state.inGroup]) {
      return state.groups[state.inGroup]
    }
    state.groups[state.inGroup] = {
      start: term_index,
      length: 0,
    };
    return state.groups[state.inGroup]
  };

  // add any terms used since startAt, to the current capture
  const logGroup = function (state, startAt) {
    if (state.hasGroup === true && state.t > startAt) {
      getGroup$1(state, startAt).length += state.t - startAt;
    }
  };

  // test the reg against the term at array-index t
  const matchAt = (state, reg, t) => wrapMatch(state.terms[t], reg, state.start_i + t, state.phrase_length);

  // anchors should not apply to repeated terms
  const noAnchors = reg => ({ ...reg, start: false, end: false });

  // how many terms a match must have - optional and negative regs don't count
  const getMinLength = regs => regs.filter(reg => reg.optional !== true && reg.negative !== true).length;

  // for greedy checking, we no longer care about the reg.start
  // value, and leaving it can cause failures for anchored greedy
  // matches.  ditto for end-greedy matches: we need an earlier non-
  // ending match to succceed until we get to the actual end.
  const getGreedy = function (state, endReg) {
    const reg = noAnchors(state.regs[state.r]);
    const start = state.t;
    for (; state.t < state.terms.length; state.t += 1) {
      // the number of terms we've matched, if we stop here
      const count = state.t - start + 1;
      //stop for next-reg match - unless we're still under our min
      if (endReg && matchAt(state, endReg, state.t)) {
        if (reg.min === undefined || count >= reg.min) {
          return state.t
        }
      }
      // is it max-length now?
      if (reg.max !== undefined && count === reg.max) {
        return state.t
      }
      //stop here
      if (matchAt(state, reg, state.t) === false) {
        // is it too short?
        if (reg.min !== undefined && count < reg.min) {
          return null
        }
        return state.t
      }
    }
    // we ran out of terms - did we reach our min?
    if (reg.min !== undefined && state.t - start + 1 < reg.min) {
      return null
    }
    return state.t
  };

  const greedyTo = function (state, nextReg) {
    let t = state.t;
    //if there's no next one, just go off the end!
    if (!nextReg) {
      return state.terms.length
    }
    //otherwise, we're looking for the next one
    for (; t < state.terms.length; t += 1) {
      if (matchAt(state, nextReg, t) === true) {
        // console.log(`greedyTo ${state.terms[t].normal}`)
        return t
      }
    }
    //guess it doesn't exist, then.
    return null
  };

  const isEndGreedy = function (reg, state) {
    if (reg.end === true && reg.greedy === true) {
      if (state.start_i + state.t < state.phrase_length - 1) {
        const tmpReg = { ...reg, end: false };
        if (matchAt(state, tmpReg, state.t) === true) {
          // console.log(`endGreedy ${state.terms[state.t].normal}`)
          return true
        }
      }
    }
    return false
  };

  //support 'unspecific greedy' .* properly
  // its logic is 'greedy until', where it's looking for the next token
  // '.+ foo' means we check for 'foo', indefinetly
  const doAstrix = function (state) {
    const { regs } = state;
    const reg = regs[state.r];

    const skipto = greedyTo(state, regs[state.r + 1]);
    //maybe we couldn't find it
    if (skipto === null || skipto === state.offset) {
      return null
    }
    // ensure it's long enough
    if (reg.min !== undefined && skipto - state.t < reg.min) {
      return null
    }
    // reduce it back, if it's too long
    if (reg.max !== undefined && skipto - state.t > reg.max) {
      state.t = state.t + reg.max;
      return true
    }
    // set the group result
    if (state.hasGroup === true) {
      const g = getGroup$1(state, state.t);
      // accumulate onto any tokens already captured before the wildcard,
      // so '[one .* after]' keeps its leading (and trailing) tokens
      g.length += skipto - state.t;
    }
    state.t = skipto;
    // log(`✓ |greedy|`)
    return true
  };

  // try to match a list of tokens, starting at state.t + skipN
  // returns the number of terms it consumed, or 0 for no-match
  const tryChoice = function (state, regs, skipN) {
    let len = 0;
    for (let w = 0; w < regs.length; w += 1) {
      const cr = regs[w];
      const t = state.t + skipN + len;
      if (state.terms[t] === undefined) {
        return 0
      }
      if (matchAt(state, cr, t) !== true) {
        return 0
      }
      len += 1;
      // this can be greedy - '(foo+ bar)'
      if (cr.greedy === true) {
        // like getGreedy, anchors should not apply to the repeated terms
        const gr = noAnchors(cr);
        for (let i = t + 1; i < state.terms.length; i += 1) {
          if (matchAt(state, gr, i) !== true) {
            break
          }
          len += 1;
        }
      }
    }
    return len
  };

  // match the first choice that works - '(a b|c)'
  const tryChoices = function (state, skipN) {
    const block = state.regs[state.r];
    for (let c = 0; c < block.choices.length; c += 1) {
      const regs = block.choices[c];
      if (!Array.isArray(regs)) {
        return 0
      }
      const len = tryChoice(state, regs, skipN);
      if (len > 0) {
        return len
      }
    }
    return 0
  };

  const tryAndBlock = function (state, skipN) {
    let longest = 0;
    // all blocks must match, and we return the greediest match
    const reg = state.regs[state.r];
    const allDidMatch = reg.choices.every(block => {
      //  for multi-word blocks, all must match
      const allWords = block.every((cr, w_index) => {
        const tryTerm = state.t + skipN + w_index;
        if (state.terms[tryTerm] === undefined) {
          return false
        }
        return matchAt(state, cr, tryTerm)
      });
      if (allWords === true && block.length > longest) {
        longest = block.length;
      }
      return allWords
    });
    if (allDidMatch === true) {
      return longest
    }
    return 0
  };

  // match a block, and keep going if it's greedy - '(a b|c)+', '(a && b){2,3}'
  const repeatBlock = function (state, tryBlock) {
    const reg = state.regs[state.r];
    let skipN = tryBlock(state, 0);
    if (skipN === 0 || reg.greedy !== true) {
      return skipN
    }
    const next = state.regs[state.r + 1];
    let count = 1;
    while (count !== reg.max) {
      const t = state.t + skipN;
      const term = state.terms[t];
      const hasMin = reg.min === undefined || count >= reg.min;
      // stop for the next token, like 'foo+ bar'
      if (!term || (next && hasMin && matchAt(state, next, t))) {
        break
      }
      const more = tryBlock(state, skipN);
      if (more === 0) {
        break
      }
      skipN += more;
      count += 1;
    }
    // 'foo{2,3}' was too short
    if (reg.min !== undefined && count < reg.min) {
      return 0
    }
    return skipN
  };

  const doOrBlock$1 = state => repeatBlock(state, tryChoices);
  const doAndBlock$1 = state => repeatBlock(state, tryAndBlock);

  // 'foo? foo' matches are tricky.
  // should this optional token leave its term for the next one?
  const leaveForNext = function (state) {
    const next = state.regs[state.r + 1];
    if (!next || !matchAt(state, next, state.t)) {
      return false
    }
    // but does the next reg match the next term??
    // only skip if it doesn't
    const nextTerm = state.terms[state.t + 1];
    return !nextTerm || !matchAt(state, next, state.t + 1)
  };

  const negGreedy = function (state, reg, nextReg) {
    let skip = 0;
    for (let t = state.t; t < state.terms.length; t += 1) {
      let found = matchAt(state, reg, t);
      // we don't want a match, here
      if (found) {
        break//stop going
      }
      // are we doing 'greedy-to'?
      // - "!foo+ after"  should stop at 'after'
      if (nextReg) {
        found = matchAt(state, nextReg, t);
        if (found) {
          break
        }
      }
      skip += 1;
      // is it max-length now?
      if (reg.max !== undefined && skip === reg.max) {
        break
      }
    }
    // '!foo* after' can match nothing, and leave this term for the next token
    if (skip === 0) {
      return reg.optional === true //dead, otherwise
    }
    // did we satisfy min for !foo{min,max}
    if (reg.min && reg.min > skip) {
      return false//dead
    }
    state.t += skip;
    // state.r += 1
    return true
  };

  // a negative block didn't find its terms - that's good news
  const negativeBlock = function (state) {
    const reg = state.regs[state.r];
    const startAt = state.t;
    let alive = true;
    if (reg.greedy === true) {
      // '!(a|b)+' keeps going - anchors should not apply to the repeated terms
      alive = negGreedy(state, noAnchors({ ...reg, negative: false }), state.regs[state.r + 1]);
    } else if (!reg.optional) {
      // but a '!(a b)?' can pass-through without consuming anything
      state.t += 1;
    }
    logGroup(state, startAt);
    return alive
  };

  // shared logic for '(a|b)' or-blocks and '(a && b)' and-blocks
  const makeBlock = tryBlock => function (state) {
    const { regs } = state;
    const reg = regs[state.r];
    const skipNum = tryBlock(state);
    // did we find a match?
    if (skipNum) {
      // handle 'not' logic - but '!(a|b)*' can match nothing
      if (reg.negative === true) {
        return reg.optional === true && reg.greedy === true
      }
      // '(a|b)? a' - go on to the next token, without using this term
      if (reg.optional === true && leaveForNext(state)) {
        return true
      }
      // tuck in as named-group
      if (state.hasGroup === true) {
        const g = getGroup$1(state, state.t);
        g.length += skipNum;
      }
      // ensure we're at the end
      if (reg.end === true) {
        const end = state.phrase_length;
        if (state.t + state.start_i + skipNum !== end) {
          return null
        }
      }
      state.t += skipNum;
      return true
    }
    // we didn't find it - for a negative-block, that's good news
    if (reg.negative === true) {
      return negativeBlock(state)
    }
    if (!reg.optional) {
      return null //die
    }
    return true
  };

  // '(a|b)' - match any choice on the term
  var doOrBlock = makeBlock(doOrBlock$1);

  // '(foo && #Noun)' - require all matches on the term
  var doAndBlock = makeBlock(doAndBlock$1);

  // '!foo' should match anything that isn't 'foo'
  // if it matches, return false
  const doNegative = function (state) {
    const { regs } = state;
    const reg = regs[state.r];
    const startAt = state.t;

    // match *anything* but this term
    const tmpReg = { ...reg };
    tmpReg.negative = false; // try removing it

    // found it? if so, we die here
    const found = matchAt(state, tmpReg, state.t);
    if (found) {
      // but '!foo*' can match nothing - '!foo?' stays a lookahead
      return reg.optional === true && reg.greedy === true
    }
    // negative greedy - !foo+  - super hard!
    if (reg.greedy) {
      // like getGreedy, anchors should not apply to the repeated terms
      const alive = negGreedy(state, noAnchors(tmpReg), regs[state.r + 1]);
      logGroup(state, startAt);
      return alive
    }
    // should we skip the term too?
    if (reg.optional) {
      // "before after" - "before !foo? after"
      // does the next reg match the this term?
      const nextReg = regs[state.r + 1];
      if (nextReg) {
        const fNext = matchAt(state, nextReg, state.t);
        if (fNext) {
          return true // leave the term, and any capture, to the next reg
        }
        if (nextReg.optional && regs[state.r + 2]) {
          // ugh. ok,
          // support "!foo? extra? need"
          // but don't scan ahead more than that.
          const fNext2 = matchAt(state, regs[state.r + 2], state.t);
          if (fNext2) {
            return true
          }
        }
      }
    }
    state.t += 1;
    logGroup(state, startAt);
    return true
  };

  // keep 'foo+' or 'foo*' going..
  const greedyMatch = function (state) {
    const { regs, phrase_length } = state;
    const reg = regs[state.r];
    // foo{2,4} min-lengths are enforced inside getGreedy
    state.t = getGreedy(state, regs[state.r + 1]);
    if (state.t === null) {
      return null //greedy was too short
    }
    // 'foo+$' - if also an end-anchor, ensure we really reached the end
    if (reg.end === true && state.start_i + state.t !== phrase_length) {
      return null //greedy didn't reach the end
    }
    return true
  };

  // for: ['we', 'have']
  // a match for "we have" should work as normal
  // but matching "we've" should skip over implict terms
  const contractionSkip = function (state) {
    const term = state.terms[state.t];
    const reg = state.regs[state.r];
    // did we match the first part of a contraction?
    if (!term.implicit || !state.terms[state.t + 1]?.implicit) {
      return
    }
    // we matched "we've", or @hasContraction - skip over all of its hidden words, [we, have]
    if (reg.word === term.normal || reg.method === 'hasContraction') {
      let next = state.terms[state.t + 1];
      // a hidden word has no text of its own - the next contraction starts at a word that does
      while (next && next.implicit && next.text === '') {
        state.t += 1;
        next = state.terms[state.t + 1];
      }
    }
  };

  // '[foo]' should also be logged as a group
  const setGroup = function (state, startAt) {
    const reg = state.regs[state.r];
    // Get or create capture group
    const g = getGroup$1(state, startAt);
    // Update group - add greedy or increment length
    if (state.t - state.offset > 1 && reg.greedy) {
      g.length += state.t - startAt;
    } else {
      g.length++;
    }
  };

  // when a reg matches a term
  const simpleMatch = function (state) {
    const { regs } = state;
    const reg = regs[state.r];
    const term = state.terms[state.t];
    const startAt = state.t;
    // if it's a negative optional match... :0
    if (reg.optional && regs[state.r + 1] && reg.negative) {
      return true
    }
    // okay, it was a match, but if it's optional too,
    // go on to the next token, without using this term
    if (reg.optional && leaveForNext(state)) {
      return true
    }
    // Contraction skip:
    // did we match the first part of a contraction?
    if (term.implicit && state.terms[state.t + 1]) {
      contractionSkip(state);
    }
    //advance to the next term!
    state.t += 1;
    //check any ending '$' flags
    //if this isn't the last term, refuse the match
    if (reg.end === true && state.t !== state.terms.length && reg.greedy !== true) {
      return null //die
    }
    // keep 'foo+' going...
    if (reg.greedy === true) {
      const alive = greedyMatch(state);
      if (!alive) {
        return null
      }
    }
    // log '[foo]' as a group
    if (state.hasGroup === true) {
      setGroup(state, startAt);
    }
    return true
  };

  // i formally apologize for how complicated this is.

  // choose how to consume this reg: a step function, null to die, or undefined to skip it
  const pickStep = function (reg, state) {
    // support 'unspecific greedy' .* properly
    if (reg.anything === true && reg.greedy === true) {
      return doAstrix
    }
    // slow-OR - multi-word OR (a|b|foo bar)
    if (reg.choices !== undefined && reg.operator === 'or') {
      return doOrBlock
    }
    // slow-AND - multi-word AND (#Noun && foo) blocks
    if (reg.choices !== undefined && reg.operator === 'and') {
      return doAndBlock
    }
    // support '.' as any-single
    if (reg.anything === true) {
      // '!.' negative anything should insta-fail
      if (reg.negative) {
        return null
      }
      return simpleMatch
    }
    // support 'foo*$' until the end
    if (isEndGreedy(reg, state) === true) {
      return simpleMatch
    }
    // ok, it doesn't match - but maybe it wasn't *supposed* to?
    if (reg.negative) {
      // we want *anything* but this term
      return doNegative
    }
    // ok, finally test the term-reg
    if (matchAt(state, reg, state.t) === true) {
      return simpleMatch
    }
    //ok who cares, keep going
    if (reg.optional === true) {
      return undefined
    }
    // finally, we die
    return null
  };

  /**
   * try a sequence of match tokens ('regs')
   * on a sequence of terms,
   * starting at this certain term.
   */
  const tryHere = function (terms, regs, start_i, phrase_length, offset = 0) {
    // console.log(`\n\n:start: '${terms[0].text}':`)
    if (offset >= terms.length || regs.length === 0) {
      return null
    }
    // Use the original terms with a cursor instead of copying the remaining
    // sentence at every starting position. origin maps array indices to match
    // pointers; offset marks the beginning of this attempt within the array.
    const origin = start_i - offset;
    const state = {
      t: offset,
      offset: offset,
      terms: terms,
      r: 0,
      regs: regs,
      groups: null,
      start_i: origin,
      phrase_length: phrase_length,
      inGroup: null,
    };

    // we must satisfy every token in 'regs'
    // if we get to the end, we have a match.
    for (; state.r < regs.length; state.r += 1) {
      const reg = regs[state.r];
      // Check if this reg has a named capture group
      state.hasGroup = Boolean(reg.group);
      // Reuse previous capture group if same
      state.inGroup = state.hasGroup ? reg.group : null;
      //have we run-out of terms?
      if (!state.terms[state.t]) {
        //are all remaining regs optional or negative?
        const alive = regs.slice(state.r).some(remain => !remain.optional);
        if (alive === false) {
          break //done!
        }
        return null // die
      }
      const step = pickStep(reg, state);
      if (step === null) {
        return null
      }
      if (step && !step(state)) {
        return null
      }
    }
    //return our results, as pointers
    const pntr = [null, start_i, state.t + origin];
    if (pntr[1] === pntr[2]) {
      return null //found 0 terms
    }
    const groups = {};
    if (state.groups) {
      Object.keys(state.groups).forEach(k => {
        const o = state.groups[k];
        const start = origin + o.start;
        groups[k] = [null, start, start + o.length];
      });
    }
    return { pointer: pntr, groups: groups }
  };

  // support returning a subset of a match
  // like 'foo [bar] baz' -> bar
  const getGroup = function (res, group) {
    const ptrs = [];
    const byGroup = {};
    if (typeof group === 'number') {
      group = String(group);
    }
    if (group) {
      res.forEach(r => {
        if (r.groups[group]) {
          ptrs.push(r.groups[group]);
        }
      });
    } else {
      res.forEach(r => {
        ptrs.push(r.pointer);
        Object.entries(r.groups).forEach(([k, ptr]) => {
          byGroup[k] ||= [];
          byGroup[k].push(ptr);
        });
      });
    }
    return { ptrs, byGroup }
  };

  // drop any results that contain this match
  const notIf = function (results, not, docs) {
    return results.filter(res => {
      const [n, start, end] = res.pointer;
      const terms = docs[n].slice(start, end);
      return !terms.some((_t, i) => tryHere(terms, not, i, terms.length, i) !== null)
    })
  };

  // Compiled sweeps cache this check; editable public patterns are rechecked.
  const isFixed = regs => regs.every(reg => !reg.optional && !reg.greedy &&
    !reg.negative && !reg.choices && !reg.anything &&
    (reg.word !== undefined || reg.tag !== undefined || reg.switch !== undefined || reg.fastOr !== undefined));

  const fromFixed = (terms, regs, start, length, offset = 0) => {
    if (offset + regs.length > terms.length) {
      return null
    }
    for (let r = 0; r < regs.length; r += 1) {
      const term = terms[offset + r];
      // A literal contraction can consume more than one term.
      if (term.implicit) {
        return tryHere(terms, regs, start, length, offset)
      }
      if (wrapMatch(term, regs[r], start + r, length) !== true) {
        return null
      }
    }
    // Failed attempts never need capture state.
    const groups = {};
    for (let r = 0; r < regs.length; r += 1) {
      const name = regs[r].group;
      if (name) {
        if (!groups[name]) {
          groups[name] = [null, start + r, start + r];
        }
        groups[name][2] += 1;
      }
    }
    return { pointer: [null, start, start + regs.length], groups }
  };

  // make proper pointers
  const addSentence = function (res, n) {
    res.pointer[0] = n;
    Object.keys(res.groups).forEach(k => {
      res.groups[k][0] = n;
    });
    return res
  };

  const handleStart = function (terms, regs, n, attempt) {
    let res = attempt(terms, regs, 0, terms.length);
    if (res) {
      res = addSentence(res, n);
      return res //getGroup([res], group)
    }
    return null
  };

  // ok, here we go.
  const runMatch$1 = function (docs, todo, cache) {
    cache ||= [];
    const { regs, group, justOne, checkFirst } = todo;
    let results = [];
    if (!regs || regs.length === 0) {
      return { ptrs: [], byGroup: {} }
    }
    const attempt = (todo.fixed ?? isFixed(regs)) ? fromFixed : tryHere;

    // Compiled rules carry this value; public parsed patterns can still be edited
    // by callers, so calculate their minimum without caching on the token array.
    let minLength = todo.minLength;
    if (minLength === undefined) {
      minLength = getMinLength(regs);
    }
    docs: for (let n = 0; n < docs.length; n += 1) {
      const terms = docs[n];
      // let index = terms[0].index || []
      // can we skip this sentence?
      if (cache[n] && failFast(regs, cache[n])) {
        continue
      }
      // ^start regs only run once, per phrase
      if (regs[0].start === true) {
        const foundStart = handleStart(terms, regs, n, attempt);
        if (foundStart) {
          results.push(foundStart);
        }
        continue
      }
      //ok, try starting the match now from every term
      for (let i = 0; i < terms.length; i += 1) {
        // ensure it's long-enough
        if (terms.length - i < minLength) {
          break
        }
        // Compiled sweep rules can reject a start before allocating match state.
        if (checkFirst && !wrapMatch(terms[i], regs[0], i, terms.length)) {
          continue
        }
        let res = attempt(terms, regs, i, terms.length, i);
        // did we find a result?
        if (res) {
          // res = addSentence(res, index[0])
          res = addSentence(res, n);
          results.push(res);
          // should we stop here?
          if (justOne === true) {
            break docs
          }
          // skip ahead, over these results
          const end = res.pointer[2];
          if (Math.abs(end - 1) > i) {
            i = Math.abs(end - 1);
          }
        }
      }
    }
    // ensure any end-results ($) match until the last term
    if (regs[regs.length - 1].end === true) {
      results = results.filter(res => {
        const n = res.pointer[0];
        return docs[n].length === res.pointer[2]
      });
    }
    if (todo.notIf) {
      results = notIf(results, todo.notIf, docs);
    }
    // grab the requested group
    results = getGroup(results, group);
    // add ids to pointers
    results.ptrs.forEach(ptr => {
      const [n, start, end] = ptr;
      ptr[3] = docs[n][start].id;//start-id
      ptr[4] = docs[n][end - 1].id;//end-id
    });
    return results
  };

  const methods$c = {
    one: {
      termMethods: methods$d,
      parseMatch: syntax,
      match: runMatch$1,
    },
  };

  var lib$3 = {
    /** pre-parse any match statements */
    parseMatch: function (str, opts) {
      const world = this.world();
      const killUnicode = world.methods.one.killUnicode;
      if (killUnicode) {
        str = killUnicode(str, world);
      }
      return world.methods.one.parseMatch(str, opts, world)
    }
  };

  var match = {
    api: matchAPI,
    methods: methods$c,
    lib: lib$3,
  };

  const isClass = /^\../;
  const isId = /^#./;

  const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
  const escapeXml = str => str.replace(/[&<>"']/g, c => escapes[c]);

  // interpret .class, #id, tagName
  const toTag = function (k) {
    let start = '';
    let end = '</span>';
    k = escapeXml(k);
    if (isClass.test(k)) {
      start = `<span class="${k.replace(/^\./, '')}"`;
    } else if (isId.test(k)) {
      start = `<span id="${k.replace(/^#/, '')}"`;
    } else {
      start = `<${k}`;
      end = `</${k}>`;
    }
    start += '>';
    return { start, end }
  };

  const getIndex = function (doc, obj) {
    const starts = {};
    const ends = {};
    Object.keys(obj).forEach(k => {
      let res = obj[k];
      const tag = toTag(k);
      if (typeof res === 'string') {
        res = doc.match(res);
      }
      res.docs.forEach(terms => {
        // don't highlight implicit terms
        if (terms.every(t => t.implicit)) {
          return
        }
        const a = terms[0].id;
        starts[a] ||= [];
        starts[a].push(tag.start);
        const b = terms.at(-1).id;
        ends[b] ||= [];
        ends[b].push(tag.end);
      });
    });
    return { starts, ends }
  };

  const html = function (obj) {
    // index ids to highlight
    const { starts, ends } = getIndex(this, obj);
    // create the text output
    let out = '';
    eachTerm(this.docs, t => {
      // do a span tag
      if (Object.hasOwn(starts, t.id)) {
        out += starts[t.id].join('');
      }
      out += t.pre || '';
      out += t.text || '';
      if (Object.hasOwn(ends, t.id)) {
        out += ends[t.id].join('');
      }
      out += t.post || '';
    });
    return out
  };
  var html$1 = { html };

  // Walk the trailing punctuation run once, rather than retrying at every offset.
  const endPunctuation = /[,:;)\]*.?~!\u0022\uFF02\u201D\u2019\u00BB\u203A\u2032\u2033\u2034\u301E\u00B4—-]/;
  const trimEnd$1 = str => {
    let end = str.length;
    while (end > 0 && endPunctuation.test(str[end - 1])) end--;
    return str.slice(0, end)
  };
  const trimStart$1 =
    /^[(['"*~\uFF02\u201C\u2018\u201F\u201B\u201E\u2E42\u201A\u00AB\u2039\u2035\u2036\u2037\u301D\u0060\u301F]+/;

  const punctToKill = /[,:;)('"\uFF02\u201D\u2019\u00BB\u203A\u2032\u2033\u2034\u301E\u00B4\]]/;
  const isHyphen = /^[-–—]$/;
  const hasSpace = / /;

  // the original text of these terms, with any outer whitespace removed
  const rawText = terms => terms.reduce((str, t) => str + t.pre + t.text + t.post, '').trim();

  const textFromTerms = function (terms, opts, keepSpace = true) {
    let txt = '';
    terms.forEach((t, i) => {
      let pre = t.pre || '';
      let post = t.post || '';
      if (opts.punctuation === 'some') {
        pre = pre.replace(/[,،]/g, '');
        pre = pre.replace(trimStart$1, '');
        // replace a hyphen with a space
        if (isHyphen.test(post)) {
          post = ' ';
        }
        post = post.replace(punctToKill, '');
        // cleanup exclamations
        post = post.replace(/\?!+/, '?');
        post = post.replace(/!+/, '!');
        post = post.replace(/\?+/, '?');
        // kill elipses
        post = post.replace(/[,،…]|\.{2,}/g, '');
        // kill abbreviation periods
        if (t.tags.has('Abbreviation')) {
          post = post.replace(/\./, '');
        }
      }
      if (opts.whitespace === 'some') {
        pre = pre.replace(/\s/, ''); //remove pre-whitespace
        post = post.replace(/\s+/, ' '); //replace post-whitespace with a space
      }
      if (!opts.keepPunct) {
        pre = pre.replace(trimStart$1, '');
        if (post === '-') {
          post = ' ';
        } else {
          post = trimEnd$1(post);
        }
      }
      // grab the correct word format
      let word = t[opts.form || 'text'] || t.normal || '';
      if (opts.form === 'implicit') {
        word = t.implicit || t.text;
      }
      if (opts.form === 'root' && t.implicit) {
        word = t.root || t.implicit || t.normal;
      }
      // add an implicit space, for contractions - but not after the last word
      if ((opts.form === 'machine' || opts.form === 'implicit' || opts.form === 'root') && t.implicit && i < terms.length - 1) {
        if (!post || !hasSpace.test(post)) {
          post += ' ';
        }
      }
      txt += pre + word + post;
    });
    if (keepSpace === false) {
      txt = txt.trim();
    }
    if (opts.lowerCase === true) {
      txt = txt.toLowerCase();
    }
    return txt
  };

  const textFromDoc = function (docs, opts) {
    let text = '';
    if (!docs || !docs[0] || !docs[0][0]) {
      return text
    }
    for (let i = 0; i < docs.length; i += 1) {
      // middle
      text += textFromTerms(docs[i], opts, true);
    }
    if (!opts.keepSpace) {
      text = text.trim();
    }
    if (opts.keepEndPunct === false) {
      // don't remove ':)' etc
      if (!docs[0][0].tags.has('Emoticon')) {
        text = text.replace(trimStart$1, '');
      }
      // remove ending periods
      const last = docs.at(-1);
      if (!last.at(-1).tags.has('Emoticon')) {
        text = trimEnd$1(text);
        // removing a spaced dash leaves its space behind
        if (!opts.keepSpace) {
          text = text.trimEnd();
        }
      }
      // kill end quotations
      if (text.endsWith(`'`) && !text.endsWith(`s'`)) {
        text = text.replace(/'/, '');
      }
    }
    if (opts.cleanWhitespace === true) {
      text = text.trim();
    }
    return text
  };

  const some = {
    whitespace: 'some',
    punctuation: 'some',
    unicode: 'some',
  };
  const fmts = {
    text: {
      form: 'text',
    },
    normal: {
      ...some,
      case: 'some',
      form: 'normal',
    },
    machine: {
      ...some,
      keepSpace: false,
      case: 'none',
      form: 'machine',
    },
    root: {
      ...some,
      keepSpace: false,
      case: 'some',
      form: 'root',
    },
    implicit: {
      form: 'implicit',
    }
  };
  fmts.clean = fmts.normal;
  fmts.reduced = fmts.root;

  /* eslint-disable no-bitwise, no-multi-assign */

  // https://github.com/jbt/tiny-hashes/
  const k = [];
  let i = 0;
  for (; i < 64; i++) {
    k[i] = 0 | (Math.sin((i + 1) % Math.PI) * 4294967296);
  }

  const md5 = function (s) {
    let b,
      c,
      d,
      j = decodeURI(encodeURI(s)) + '\x80',
      a = j.length;

    const h = [(b = 0x67452301), (c = 0xefcdab89), ~b, ~c],
      words = [];

    s = (--a / 4 + 2) | 15;

    words[--s] = a * 8;

    for (; ~a; ) {
      words[a >> 2] |= j.charCodeAt(a) << (8 * a--);
    }

    for (i = j = 0; i < s; i += 16) {
      a = h;

      for (
        ;
        j < 64;
        a = [
          (d = a[3]),
          b +
            (((d =
              a[0] +
              [(b & c) | (~b & d), (d & b) | (~d & c), b ^ c ^ d, c ^ (b | ~d)][(a = j >> 4)] +
              k[j] +
              ~~words[i | ([j, 5 * j + 1, 3 * j + 5, 7 * j][a] & 15)]) <<
              (a = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21][4 * a + (j++ % 4)])) |
              (d >>> -a)),
          b,
          c,
        ]
      ) {
        b = a[1] | 0;
        c = a[2];
      }
      for (j = 4; j; ) h[--j] += a[j];
    }

    for (s = ''; j < 32; ) {
      s += ((h[j >> 3] >> ((1 ^ j++) * 4)) & 15).toString(16);
    }

    return s
  };
  // console.log(md5('food-safety'))

  const defaults$1 = {
    text: true,
    terms: true,
  };

  const opts = { case: 'none', unicode: 'some', form: 'machine', punctuation: 'some' };

  // text in this format, keeping punctuation
  const punct = (terms, fmt) => textFromTerms(terms, { ...fmt, keepPunct: true }, false);

  const fns$1 = {
    text: terms => punct(terms),
    normal: terms => punct(terms, fmts.normal),
    implicit: terms => punct(terms, fmts.implicit),

    machine: terms => textFromTerms(terms, opts, false),
    root: terms => textFromTerms(terms, { ...opts, form: 'root' }, false),

    hash: terms => md5(punct(terms)),

    offset: terms => {
      const len = fns$1.text(terms).length;
      // the text keeps leading punctuation but trims whitespace, so start where the text starts
      const raw = terms[0].pre + terms[0].text;
      const lead = terms[0].pre.length - (raw.length - raw.trimStart().length);
      return {
        index: terms[0].offset.index,
        start: terms[0].offset.start - lead,
        length: len,
      }
    },
    terms: terms => {
      return terms.map(t => ({ ...t, tags: [...t.tags] }))
    },
    confidence: (_terms, view, i) => view.eq(i).confidence(),
    syllables: (_terms, view, i) => view.eq(i).syllables(),
    sentence: (_terms, view, i) => view.eq(i).fullSentence().text(),
    dirty: terms => terms.some(t => t.dirty === true),
  };
  fns$1.sentences = fns$1.sentence;
  fns$1.clean = fns$1.normal;
  fns$1.reduced = fns$1.root;

  const toJSON = function (view, option) {
    option ||= {};
    if (typeof option === 'string') {
      option = {};
    }
    option = { ...defaults$1, ...option };
    // run any necessary upfront steps
    if (option.offset) {
      view.compute('offset');
    }
    return view.docs.map((terms, i) => {
      const res = {};
      Object.keys(option).forEach(k => {
        if (option[k] && fns$1[k]) {
          res[k] = fns$1[k](terms, view, i);
        }
      });
      return res
    })
  };

  const methods$b = {
    /** return data */
    json: function (n) {
      const res = toJSON(this, n);
      if (typeof n === 'number') {
        return res[n]
      }
      return res
    },
  };
  methods$b.data = methods$b.json;

  // Output the requested format, or the default tags view
  const debug$2 = function (fmt) {
    const debugMethods = this.methods.one.debug || {};
    if (!fmt || !Object.hasOwn(debugMethods, fmt)) {
      fmt = 'tags';
    }
    debugMethods[fmt](this);
    return this
  };

  const toText = function (term) {
    const pre = term.pre || '';
    const post = term.post || '';
    return pre + term.text + post
  };

  const findStarts = function (doc, obj) {
    const starts = {};
    Object.keys(obj).forEach(reg => {
      const m = doc.match(reg);
      m.fullPointer.forEach(a => {
        starts[a[3]] = { fn: obj[reg], end: a[2] };
      });
    });
    return starts
  };

  const wrap$1 = function (doc, obj) {
    // index ids to highlight
    const starts = findStarts(doc, obj);
    let text = '';
    doc.docs.forEach((terms, n) => {
      for (let i = 0; i < terms.length; i += 1) {
        const t = terms[i];
        // do a span tag
        if (Object.hasOwn(starts, t.id)) {
          const { fn, end } = starts[t.id];
          const m = doc.update([[n, i, end]]);
          text += terms[i].pre || '';
          text += fn(m);
          i = end - 1;
          text += terms[i].post || '';
        } else {
          text += toText(t);
        }
      }
    });
    return text
  };

  // the 'spec' output format - a clean sentence + an ordered list of top-level tags
  // designed to round-trip between compromise and LLMs (see docs/spec-format.md)

  // roots that describe a token's shape, not its part-of-speech - never picked over a real POS
  const attributeTags = new Set(['Hyphenated', 'Prefix', 'SlashedTerm']);

  // walk a tag up to its top-level (root) ancestor
  const rootOf = function (tag, tagSet) {
    const entry = tagSet[tag];
    if (!entry || !entry.parents || entry.parents.length === 0) {
      return tag
    }
    for (let i = 0; i < entry.parents.length; i += 1) {
      const p = entry.parents[i];
      if (tagSet[p] && (!tagSet[p].parents || tagSet[p].parents.length === 0)) {
        return p
      }
    }
    return entry.parents.at(-1)
  };

  // reduce a term's tag-set to a single top-level tag (or '-' when untagged)
  const slotForTerm = function (term, tagSet) {
    const tags = Array.from(term.tags || []);
    if (tags.length === 0) {
      return '-'
    }
    const primary = tags.find(t => !attributeTags.has(rootOf(t, tagSet))) || tags[0];
    return rootOf(primary, tagSet)
  };

  const makeAliases = function (tagSet, registered) {
    const aliases = Object.create(null);
    for (const tag in tagSet) {
      const entry = tagSet[tag];
      // A leading null explicitly keeps the canonical name.
      const preferred = entry.aliases === undefined ? entry.alias : entry.aliases[0];
      if (preferred && registered[preferred] === tag) {
        aliases[tag] = preferred;
      }
    }
    return aliases
  };

  // one line per sentence: '<text> {Tag,Tag,…}'
  const toSpec = function (doc, world) {
    const tagSet = world.model.one.tagSet;
    const aliases = makeAliases(tagSet, world.model.one.tagAliases);
    return doc.docs.map(terms => {
      const text = rawText(terms);
      const tags = terms.map(t => {
        const tag = slotForTerm(t, tagSet);
        return aliases[tag] || tag
      }).join(',');
      return `${text} {${tags}}`
    }).join('\n')
  };

  // sort by frequency
  const topk = function (arr) {
    const counts = new Map();
    arr.forEach(word => {
      counts.set(word, (counts.get(word) ?? 0) + 1);
    });
    const res = Array.from(counts, ([normal, count]) => ({ normal, count }));
    return res.sort((a, b) => b.count - a.count)
  };

  // named output formats
  const outputs = {
    // text formats
    text: view => view.text(),
    normal: view => view.text('normal'),
    root: view => view.text('root'),
    machine: view => view.text('machine'),
    hash: view => md5(view.text()),
    // tagged-sentence format for LLMs (see docs/spec-format.md)
    spec: view => toSpec(view, view.world),
    // json data formats
    json: view => view.json(),
    offset: view => {
      view.compute('offset');
      return view.json({ offset: true })
    },
    array: view => view.docs.map(rawText).filter(str => str),
    // return terms sorted by frequency
    freq: view => topk(view.json({ normal: true }).map(o => o.normal)),
    // some handy ad-hoc outputs
    terms: view => view.docs.flatMap(terms => terms.map(t => t.text).filter(Boolean)),
    tags: view => {
      return view.docs.map(terms => {
        return terms.reduce((h, t) => {
          h[t.implicit || t.normal] = Array.from(t.tags);
          return h
        }, {})
      })
    },
    'best-tag': view => {
      view.compute('tagRank');
      return view.docs
        .map(ts => {
          return ts.map(t => (t.tagRank?.[0] ? `#${t.tagRank[0]}` : '')).join(' ')
        })
        .join('\n')
    },
    debug: view => view.debug(), //allow
  };
  // aliases
  outputs.reduced = outputs.machine;
  outputs.md5 = outputs.hash;
  outputs.offsets = outputs.offset;
  outputs.frequency = outputs.freq;
  outputs.topk = outputs.freq;

  /** some named output formats */
  const out = function (method) {
    // support custom outputs
    if (isObject(method)) {
      return wrap$1(this, method)
    }
    if (Object.hasOwn(outputs, method)) {
      return outputs[method](this)
    }
    return this.text()
  };

  const methods$a = {
    /** */
    debug: debug$2,
    /** */
    out,
    /** */
    wrap: function (obj) {
      return wrap$1(this, obj)
    },
  };

  // a dash between two words, like '2025-05-11 - they'
  const spacedDash = /^\s+[-—]\s+$/;

  var text = {
    /** */
    text: function (fmt) {
      let opts = {};
      if (fmt && typeof fmt === 'string' && Object.hasOwn(fmts, fmt)) {
        opts = { ...fmts[fmt] };
      } else if (fmt && isObject(fmt)) {
        opts = { ...fmt }; //todo: fixme
      }
      // is it a full document?
      if (opts.keepSpace === undefined && !this.isFull()) {
        //
        opts.keepSpace = false;
      }
      if (opts.keepEndPunct === undefined && this.pointer) {
        const ptr = this.pointer[0];
        const lastTerm = this.docs.at(-1)?.at(-1);
        if (ptr?.[1] || spacedDash.test(lastTerm?.post)) {
          opts.keepEndPunct = false;
        } else {
          opts.keepEndPunct = true;
        }
      }
      // set defaults
      if (opts.keepPunct === undefined) {
        opts.keepPunct = true;
      }
      if (opts.keepSpace === undefined) {
        opts.keepSpace = true;
      }
      return textFromDoc(this.docs, opts)
    },
  };

  const methods$9 = { ...methods$a, ...text, ...methods$b, ...html$1 };

  const addAPI$1 = function (View) {
    Object.assign(View.prototype, methods$9);
  };

  /* eslint-disable no-console */

  const tagString$1 = function (tags, model) {
    if (model.one.tagSet) {
      tags = tags.map(tag => {
        if (!Object.hasOwn(model.one.tagSet, tag)) {
          return tag
        }
        // an unknown color should not break the output
        const paint = cli$1[model.one.tagSet[tag].color] || blue;
        return paint(tag)
      });
    }
    return tags.join(', ')
  };

  // browser consoles get a collapsible table per sentence
  const showClient = function (view) {
    console.log('%c -=-=- ', 'background-color:#6699cc;');
    view.forEach(m => {
      console.groupCollapsed(m.text());
      const out = m.docs[0].map(t => {
        const text = t.implicit ? '[' + t.implicit + ']' : t.text || '-';
        return { text, tags: '[' + Array.from(t.tags).join(', ') + ']' }
      });
      console.table(out, ['text', 'tags']);
      console.groupEnd();
    });
  };

  const showTags$1 = function (view) {
    if (typeof window !== 'undefined' && window.document) {
      showClient(view);
      return
    }
    const { docs, model } = view;
    if (docs.length === 0) {
      console.log(blue('\n     ──────'));
    }
    docs.forEach(terms => {
      console.log(blue('\n  ╭─────────'));
      terms.forEach(t => {
        const tags = [...(t.tags || [])];
        let text = t.text || '-';
        if (t.sense) {
          text = `{${t.normal}/${t.sense}}`;
        }
        if (t.implicit) {
          text = '[' + t.implicit + ']';
        }
        text = yellow(text);
        let word = "'" + text + "'";
        if (t.frozen === true) {
          word += ' ❄️';
        }
        if (t.reference) {
          const str = view.update([t.reference]).text('normal');
          word += ` - ${dim(i$1('[' + str + ']'))}`;
        }
        word = word.padEnd(18);
        const str = blue('  │ ') + i$1(word) + '  - ' + tagString$1(tags, model);
        console.log(str);
      });
    });
    console.log('\n');
  };

  /* eslint-disable no-console */

  const colors$1 = { Noun: blue, Verb: green, Adjective: yellow, Pivot: red };

  const showChunks = view => {
    console.log('');
    view.docs.forEach(terms => {
      const out = terms.map(term => {
        const text = term.implicit || term.normal;
        if (Object.hasOwn(colors$1, term.chunk)) {
          return colors$1[term.chunk](text)
        }
        return text
      });
      console.log(out.join(' '), '\n');
    });
    console.log('\n');
  };

  /* eslint-disable no-console */

  // each match on its own line: green, inside its grey sentence, aligned at the middle column
  const width = 55;
  const half = 27;
  const dots = '…';

  // drop words from the outer edge until the side fits, leaving room for an ellipsis
  const fit$1 = (arr, max, fromStart) => {
    let cut = false;
    const size = () => (fromStart ? arr.join('').trimStart() : arr.join('').trimEnd()).length + (cut ? 2 : 0);
    while (arr.length > 0 && size() > max) {
      if (fromStart) {
        arr.shift();
      } else {
        arr.pop();
      }
      cut = true;
    }
    return cut
  };

  // the padded context before the match, the match, and the context after it
  const parts = (terms, start, end) => {
    const arrs = [[], [], []]; // before, match, after
    terms.forEach((t, i) => {
      const str = (t.pre + t.text + t.post).replace(/\s+/g, ' ');
      const arr = arrs[(i >= start ? 1 : 0) + (i >= end ? 1 : 0)];
      // blank terms fold into the word before them
      if (str.trim() === '' && arr.length > 0) {
        arr[arr.length - 1] = (arr.at(-1) + str).replace(/\s+/g, ' ');
      } else {
        arr.push(str);
      }
    });
    const [before, match, after] = arrs;
    const left = (fit$1(before, half, true) ? dots + ' ' : '') + before.join('').trimStart();
    let mid = match.join('');
    const cutR = fit$1(after, width - half - mid.length, false);
    const right = after.join('').trimEnd() + (cutR ? ' ' + dots : '');
    if (right === '') {
      mid = mid.trimEnd();
    }
    return [' '.repeat(Math.max(0, half - left.length)) + left, mid, right]
  };

  const showHighlight = function (view) {
    const client = typeof window !== 'undefined' && window.document;
    view.fullPointer.forEach(([n, s, e]) => {
      const [left, mid, right] = parts(view.document[n], s, e);
      if (client) {
        console.log('%c' + left + '%c' + mid + '%c' + right, 'color:grey', 'color:green', 'color:grey');
      } else {
        console.log(grey(left) + green(mid) + (right ? grey(right) : ''));
      }
    });
  };

  const debug$1 = {
    tags: showTags$1,
    chunks: showChunks,
    highlight: showHighlight,
  };

  const lastBrace = /\{(?=[^{]*$)/; // split on the last { only
  const comment = /\}[ \t]*#(.*)$/s; // an optional '# comment' after the last {tags} block


  // parse the spec output
  const parseLine = function (line = '') {
    let [text, tags] = line.split(lastBrace); // eslint-disable-line prefer-const
    if (tags === undefined) {
      const note = text.match(/\s#(.*)$/s)?.[1] || '';
      // no {tags} block on this line
      return { text: text.replace(/\s#.*$/s, '').trim(), tags: null, comment: note.trim() }
    }
    const note = (tags.match(comment)?.[1] || '').trim();
    tags = tags.replace(comment, '}'); // drop the comment - only ever one, always last
    tags = tags.split(',').map(tag => tag.trim());
    const lastTag = tags[tags.length - 1];
    tags[tags.length - 1] = lastTag.replace(/\}$/, '');
    tags = tags.map(tag => tag.split('|').map(t => t.trim()));
    if (tags.length === 1 && tags[0].length === 1 && tags[0][0] === '') {
      tags = []; // empty '{}'; retain empty slots in nonempty lists
    }
    return { text: text.trim(), tags, comment: note }
  };

  // parse a whole spec into [{ line, text, tags, comment }], skipping blank and comment lines
  const parseSpec = function (spec = '') {
    const list = [];
    spec.split('\n').forEach((str, i) => {
      if (str.trim() && !/^\s*#/.test(str)) {
        list.push({ line: i + 1, ...parseLine(str) });
      }
    });
    return list
  };

  // make a match syntax looping through the arrays of tags
  const toMatchString = function (tags, aliases) {
    // Slots accept tags and '.', never match-syntax quantifiers or groups.
    if (tags.some(slot => slot.some(tag => tag !== '.' && !/^!?#?[a-z][a-z0-9]*$/i.test(tag)))) {
      return null
    }
    return tags.map(arr => {
      arr = arr.map(str => {
        if (str === '.') {
          return '.'
        }
        const negative = str.startsWith('!');
        const tag = str.replace(/^!?#?/, '');
        const prefix = negative ? '!#' : '#';
        return prefix + (aliases[tag] || tag)
      });
      if (arr.length > 1) {
        return `(${arr.join(' && ')})`
      }
      return arr[0]
    }).join(' ')
  };

  // Apply only positive constraints; negatives remain assertions.
  const applyTags = (doc, slots, aliases) => {
    const terms = doc.terms();
    // Tokenization can supply structural tags; literal slots replace them.
    doc.docs.flat().forEach(term => term.tags.clear());
    slots?.forEach((slot, i) => {
      const tags = slot.filter(tag => tag !== '.' && !tag.startsWith('!')).map(tag => {
        tag = tag.replace(/^#/, '');
        return aliases[tag] || tag
      });
      terms.eq(i).tag(tags, 'fromSpec');
    });
  };

  // Diagnostics describe the original parse, before the returned View is mutated.
  const specFailures = (doc, slots, aliases) => {
    const terms = doc.docs.flat();
    const patterns = slots.map(slot => toMatchString([slot], aliases));
    const pattern = toMatchString(slots, aliases);
    if (terms.length === slots.length && pattern !== null && doc.has(pattern)) {
      return [] // valid
    }
    const failures = [];
    if (terms.length !== slots.length) {
      failures.push({
        code: 'length', expected: slots.length, actual: terms.length,
        message: `expected ${slots.length} terms, got ${terms.length}`,
      });
    }
    doc.compute('tagRank');
    slots.forEach((slot, i) => {
      const term = terms[i];
      const actual = term ? Array.from(term.tags) : [];
      const detail = { term: i + 1, word: term?.implicit || term?.text || '', expected: slot, actual };
      if (patterns[i] === null) {
        failures.push({ ...detail, code: 'syntax', message: `term ${i + 1}: invalid slot ${slot.join('|')}` });
        return
      }
      if (!term) {
        return // covered by the length error
      }
      const problems = [];
      slot.forEach(value => {
        if (value === '.') {
          return
        }
        const negative = value.startsWith('!');
        const tag = value.replace(/^!?#?/, '');
        const present = term.tags.has(aliases[tag] || tag);
        if (negative && present) {
          problems.push(`unexpected #${tag}`);
        } else if (!negative && !present) {
          problems.push(`missing #${tag}`);
        }
      });
      if (problems.length > 0) {
        const best = term.tagRank?.[0] || actual.at(-1) || 'Untagged';
        failures.push({
          ...detail, code: 'tags',
          message: `term ${i + 1} '${detail.word}': #${best}, ${problems.join(', ')}`,
        });
      }
    });
    if (failures.length === 0) {
      failures.push({ code: 'match', message: 'tags align, but the sentence pattern did not match' });
    }
    return failures
  };

  const logSpec = (doc, slots, failures, aliases) => {
    const terms = doc.docs.flat();
    const wrong = new Set(failures.filter(failure => failure.term).map(failure => failure.term - 1));
    const invalid = new Set(failures.filter(failure => failure.code === 'syntax').map(failure => failure.term - 1));
    const unmatched = failures.some(failure => failure.code === 'match');
    let visible = 0;
    terms.forEach((term, i) => {
      if (term.text) {
        visible = i;
      }
      // Implicit terms share their visible contraction or number-range token.
      if (wrong.has(i) || i >= slots.length || unmatched) {
        wrong.add(visible);
      }
    });
    const text = terms.map((term, i) => {
      const word = wrong.has(i) && term.text ? red(term.text) : term.text;
      return term.pre + word + term.post
    }).join('').trim();
    const tags = slots.map((slot, i) => {
      const term = terms[i];
      if (!term || invalid.has(i) || unmatched) {
        return red(slot.join('|'))
      }
      return slot.map(value => {
        if (value === '.') {
          return value
        }
        const negative = value.startsWith('!');
        const tag = value.replace(/^!?#?/, '');
        const present = term.tags.has(aliases[tag] || tag);
        return present === negative ? red(value) : value
      }).join('|')
    }).join(',');
    const block = slots.length === 0 ? red('{}') : `{${tags}}`;
    return `${text} ${block}`
  };

  // one ✓ or ✗ line per spec line, for verbose mode
  const logLine = (text, tags, detail) => {
    const block = tags === null ? '' : ` {${tags.map(slot => slot.join('|')).join(',')}}`;
    if (detail) {
      return `${red('✗')} ${text}${dim(block)} - ${red(detail)}`
    }
    return `${green('✓')} ${green(dim(text))}${dim(block)}`
  };

  const fromSpec = function (spec, { tags: tagMode = 'ignore', failures: failureMode = 'ignore', verbose = false } = {}) {
    if (!['ignore', 'use'].includes(tagMode) || !['ignore', 'throw', 'retain', 'log'].includes(failureMode)) {
      throw new Error('Invalid fromSpec options')
    }
    const aliases = this.world().model.one.tagAliases;
    const result = this('');
    result.failures = [];
    parseSpec(spec).forEach(({ line, text, tags }) => {
      const doc = tagMode === 'use' ? this.tokenize(text) : this(text);
      let failures = [];
      if (tags !== null && (tagMode === 'use' || failureMode !== 'ignore')) {
        const count = doc.docs.reduce((sum, terms) => sum + terms.length, 0);
        const pattern = toMatchString(tags, aliases);
        // Assigning slots is unsafe when the shape or syntax is invalid.
        const canApply = count === tags.length && pattern !== null;
        if (tagMode === 'use' && !canApply && failureMode !== 'log') {
          const invalid = specFailures(doc, tags, aliases);
          throw new Error(`${text} - ${invalid.map(failure => failure.message).join('; ')}`)
        }
        if (tagMode === 'use') {
          applyTags(doc, canApply ? tags : null, aliases);
        }
        if (failureMode !== 'ignore') {
          failures = specFailures(doc, tags, aliases)
            .map(failure => ({ line, text, ...failure }));
          result.failures.push(...failures);
        }
      } else if (tagMode === 'use') {
        applyTags(doc, null, aliases);
      }
      const detail = failures.map(failure => failure.message).join('; ');
      if (failureMode === 'log' && failures.length > 0) {
        console.error(logSpec(doc, tags, failures, aliases)); //eslint-disable-line no-console
      } else if (verbose || debug$3.spec) {
        console.log(logLine(text, tags, detail)); //eslint-disable-line no-console
      }
      if (failures.length > 0 && failureMode === 'throw') {
        throw new Error(`${text} - ${detail}`)
      }
      if (failureMode === 'retain' && tags !== null && failures.length === 0) {
        return
      }
      // Preserve the parsed terms and assigned tags, without running hooks twice.
      if (doc.found) {
        const previous = result.document.at(-1)?.at(-1);
        if (previous) {
          previous.post += '\n';
        }
        result.document.push(...doc.docs);
      }
    });
    return result
  };

  // Keep the legacy logging and throwing arguments on the compatibility wrapper.
  const testSpec = function (spec, verbose = true, throwError = false) {
    const result = this.fromSpec(spec, { tags: 'ignore', failures: 'retain', verbose });
    if (throwError && result.failures.length > 0) {
      const failure = result.failures[0];
      throw new Error(`${failure.text} - ${failure.message}`)
    }
    return result
  };

  var output$1 = {
    lib: {
      fromSpec,
      testSpec,
    },
    api: addAPI$1,
    methods: {
      one: {
        hash: md5,
        debug: debug$1,
        parseSpec,
      },
    },
  };

  // split a pointer, by match pointer
  const pivotBy = function (full, m) {
    const [n, start] = full;
    const mStart = m[1];
    const mEnd = m[2];
    const res = {};
    // is there space before the match?
    if (start < mStart) {
      const end = mStart < full[2] ? mStart : full[2]; // find closest end-point
      res.before = [n, start, end]; //before segment
    }
    res.match = m;
    // is there space after the match?
    if (full[2] > mEnd) {
      res.after = [n, mEnd, full[2]]; //after segment
    }
    return res
  };

  const doesMatch = function (full, m) {
    return full[1] <= m[1] && m[2] <= full[2]
  };

  const splitAll = function (full, m) {
    const byN = indexN(m);
    const res = [];
    full.forEach(ptr => {
      const [n] = ptr;
      let matches = byN[n] || [];
      matches = matches.filter(p => doesMatch(ptr, p));
      if (matches.length === 0) {
        res.push({ passthrough: ptr });
        return
      }
      // ensure matches are in-order
      matches = matches.sort((a, b) => a[1] - b[1]);
      // start splitting our left-to-right
      let carry = ptr;
      matches.forEach((p, i) => {
        const found = pivotBy(carry, p);
        // last one
        if (!matches[i + 1]) {
          res.push(found);
        } else {
          res.push({ before: found.before, match: found.match });
          if (found.after) {
            carry = found.after;
          }
        }
      });
    });
    return res
  };

  const max = 20;

  // sweep-around looking for our start term uuid
  const blindSweep = function (id, doc, n) {
    for (let i = 0; i < max; i += 1) {
      // look up a sentence, then down one
      for (const k of [n - i, n + i]) {
        if (doc[k]) {
          const index = doc[k].findIndex(term => term.id === id);
          if (index !== -1) {
            return [k, index]
          }
        }
      }
    }
    return null
  };

  const repairEnding = function (ptr, document) {
    const [n, start, , , endId] = ptr;
    const terms = document[n];
    // look for end-id
    const newEnd = terms.findIndex(t => t.id === endId);
    if (newEnd === -1) {
      // if end-term wasn't found, so go all the way to the end
      ptr[2] = document[n].length;
      ptr[4] = terms.length > 0 ? terms[terms.length - 1].id : null;
    } else {
      ptr[2] = newEnd + 1; // repair ending pointer, which is exclusive
    }
    return document[n].slice(start, ptr[2])
  };

  /** return a subset of the document, from a pointer */
  const getDoc = function (ptrs, document) {
    let doc = [];
    ptrs.forEach((ptr, i) => {
      if (!ptr) {
        return
      }
      // eslint-disable-next-line prefer-const
      let [n, start, end, id, endId] = ptr;
      let terms = document[n] || [];
      if (start === undefined) {
        start = 0;
      }
      if (end === undefined) {
        end = terms.length;
      }
      if (id && (!terms[start] || terms[start].id !== id)) {
        // console.log('  repairing pointer...')
        const wild = blindSweep(id, document, n);
        if (wild !== null) {
          const len = end - start;
          terms = document[wild[0]].slice(wild[1], wild[1] + len);
          // actually change the pointer
          const startId = terms[0] ? terms[0].id : null;
          // the ending may have moved too, if its term still exists
          endId = document[wild[0]].some(term => term.id === endId) ? endId : undefined;
          ptr = [wild[0], wild[1], wild[1] + len, startId, endId];
          ptrs[i] = ptr;
        } else {
          // our start-term was deleted (replaced?) - trust the index, and adopt the term now there
          terms = terms.slice(start, end);
          ptr[3] = terms[0] ? terms[0].id : null;
        }
      } else {
        terms = terms.slice(start, end);
      }
      if (terms.length === 0) {
        return
      }
      if (start === end) {
        return
      }
      // test end-id, if it exists
      if (endId && terms[terms.length - 1].id !== endId) {
        terms = repairEnding(ptr, document);
      }
      // otherwise, looks good!
      doc.push(terms);
    });
    doc = doc.filter(a => a.length > 0);
    return doc
  };

  // flat list of terms from nested document
  const termList = docs => docs.flat();

  var methods$8 = {
    one: {
      termList,
      getDoc,
      pointer: {
        indexN,
        splitAll,
      }
    },
  };

  // a union is a + b, minus duplicates
  const getUnion = function (a, b) {
    const both = a.concat(b);
    const byN = indexN(both);
    let res = [];
    both.forEach(ptr => {
      const [n] = ptr;
      if (byN[n].length === 1) {
        // we're alone on this sentence, so we're good
        res.push(ptr);
        return
      }
      // there may be overlaps
      const hmm = byN[n].filter(m => doesOverlap(ptr, m));
      hmm.push(ptr);
      const range = getExtent(hmm);
      res.push(range);
    });
    res = uniquePtrs(res);
    return res
  };

  // two disjoint
  // console.log(getUnion([[1, 3, 4]], [[0, 1, 2]]))
  // two disjoint
  // console.log(getUnion([[0, 3, 4]], [[0, 1, 2]]))
  // overlap-plus
  // console.log(getUnion([[0, 1, 4]], [[0, 2, 6]]))
  // overlap
  // console.log(getUnion([[0, 1, 4]], [[0, 2, 3]]))
  // neighbours
  // console.log(getUnion([[0, 1, 3]], [[0, 3, 5]]))

  const subtract = function (refs, not) {
    const res = [];
    const found = splitAll(refs, not);
    found.forEach(o => {
      if (o.passthrough) {
        res.push(o.passthrough);
      }
      if (o.before) {
        res.push(o.before);
      }
      if (o.after) {
        res.push(o.after);
      }
    });
    return res
  };

  // console.log(subtract([[0, 0, 2]], [[0, 0, 1]]))
  // console.log(subtract([[0, 0, 2]], [[0, 1, 2]]))

  // [a,a,a,a,-,-,]
  // [-,-,b,b,b,-,]
  // [-,-,x,x,-,-,]
  const intersection = function (a, b) {
    // find the latest-start
    const start = a[1] < b[1] ? b[1] : a[1];
    // find the earliest-end
    const end = a[2] > b[2] ? b[2] : a[2];
    // does it form a valid pointer?
    if (start < end) {
      return [a[0], start, end]
    }
    return null
  };

  const getIntersection = function (a, b) {
    const byN = indexN(b);
    const res = [];
    a.forEach(ptr => {
      let hmm = byN[ptr[0]] || [];
      hmm = hmm.filter(p => doesOverlap(ptr, p));
      // no sentence-pairs, so no intersection
      if (hmm.length === 0) {
        return
      }
      hmm.forEach(h => {
        const overlap = intersection(ptr, h);
        if (overlap) {
          res.push(overlap);
        }
      });
    });
    return res
  };

  // console.log(getIntersection([[0, 1, 3]], [[0, 2, 4]]))

  // 'harden' our json pointers, again
  const addIds = function (ptrs, docs) {
    return ptrs.map(ptr => {
      const [n, start] = ptr;
      if (docs[n] && docs[n][start]) {
        ptr[3] = docs[n][start].id;
      }
      return ptr
    })
  };

  // a new view from the pointers
  const toView = (view, ptrs) => view.toView(addIds(ptrs, view.document));

  // combine our pointers with another view's
  const setOp = fn => function (m) {
    m = getDoc$1(m, this);
    return toView(this, fn(this.fullPointer, m.fullPointer))
  };

  const methods$7 = {};

  // all parts, minus duplicates
  methods$7.union = setOp(getUnion);
  methods$7.and = methods$7.union;

  // only parts they both have
  methods$7.intersection = setOp(getIntersection);

  // only parts of a that b does not have
  methods$7.not = setOp(subtract);
  methods$7.difference = methods$7.not;

  // get opposite of a match
  methods$7.complement = function () {
    return toView(this, subtract(this.all().fullPointer, this.fullPointer))
  };

  // remove overlaps
  methods$7.settle = function () {
    let ptrs = this.fullPointer;
    ptrs.forEach(ptr => {
      ptrs = getUnion(ptrs, [ptr]);
    });
    ptrs = addIds(ptrs, this.document);
    return this.update(ptrs)
  };

  const addAPI = function (View) {
    // add set/intersection/union
    Object.assign(View.prototype, methods$7);
  };

  var pointers = {
    methods: methods$8,
    api: addAPI,
  };

  var lib$2 = {
    // compile a list of matches into a match-net
    buildNet: function (matches) {
      const methods = this.methods();
      const net = methods.one.buildNet(matches, this.world());
      net.isNet = true;
      return net
    }
  };

  const api$7 = function (View) {

    /** speedy match a sequence of matches */
    View.prototype.sweep = function (net, opts = {}) {
      const { world, docs } = this;
      const { methods } = world;
      let found = methods.one.bulkMatch(docs, net, this.methods, opts);

      // apply any changes
      if (opts.tagger !== false) {
        methods.one.bulkTagger(found, docs, this.world);
      }
      // fix the pointers
      // collect all found results into a View
      found = found.map(o => {
        const ptr = o.pointer;
        const term = docs[ptr[0]][ptr[1]];
        const len = ptr[2] - ptr[1];
        if (term.index) {
          o.pointer = [
            term.index[0],
            term.index[1],
            term.index[1] + len
          ];
        }
        return o
      });
      const ptrs = found.map(o => o.pointer);
      // cleanup results a bit
      found = found.map(obj => {
        obj.view = this.update([obj.pointer]);
        delete obj.regs;
        delete obj.needs;
        delete obj.pointer;
        delete obj._expanded;
        return obj
      });
      return {
        view: this.update(ptrs),
        found
      }
    };

  };

  const sets = new WeakMap();
  const empty = new Set();

  // Normalization replaces these arrays when plugins rebuild the tag graph.
  const getTagSet = (tags) => {
    if (!tags || tags.length === 0) {
      return empty
    }
    let set = sets.get(tags);
    if (!set) {
      set = new Set(tags);
      sets.set(tags, set);
    }
    return set
  };

  // strip the '#', then follow any alias
  const resolveTag = (tag, aliases) => {
    tag = tag.replace(/^#/, '');
    return aliases?.[tag] || tag
  };

  // Resolve actions and index hints once, alongside the match expression.
  const resolveAliases = (rule, aliases) => {
    const tag = value => {
      if (Array.isArray(value)) {
        return value.map(tag)
      }
      if (typeof value !== 'string') {
        return value
      }
      return value.trim().split(/ +/).map(name => resolveTag(name, aliases)).join(' ')
    };
    const hook = value => {
      if (typeof value === 'string' && value.startsWith('#')) {
        return '#' + tag(value)
      }
      return value
    };
    if (rule.tag !== undefined) {
      rule.tag = tag(rule.tag);
    }
    if (rule.unTag !== undefined) {
      rule.unTag = tag(rule.unTag);
    }
    if (rule.hook !== undefined) {
      rule.hook = hook(rule.hook);
    }
    if (rule.ifNo !== undefined) {
      rule.ifNo = [rule.ifNo].flat().map(hook);
    }
  };

  // Only precheck required, single-term tokens without special matching steps.
  const canCheck = reg => Boolean(reg && !reg.optional && !reg.negative && !reg.greedy &&
    !reg.choices && !reg.anything && !reg.regex && !reg.method);

  const getBoundary = (reg, boundary) => {
    if (!canCheck(reg) || !reg[boundary]) {
      return null
    }
    return reg
  };

  // extract the clear needs for an individual match token
  const getTokenNeeds = function (reg) {
    // negatives can't be cached
    if (reg.optional === true || reg.negative === true) {
      return null
    }
    if (reg.tag) {
      return '#' + reg.tag
    }
    if (reg.word) {
      return reg.word
    }
    if (reg.switch) {
      return `%${reg.switch}%`
    }
    return null
  };

  // Only allow hooks that every successful match must contain. In particular,
  // a word inside an optional or negative AND block is not a required hook.
  const hasRequiredHook = function (regs, hook) {
    return regs.some(reg => {
      if (reg.optional || reg.negative) {
        return false
      }
      if (getTokenNeeds(reg) === hook) {
        return true
      }
      return reg.operator === 'and' && reg.choices &&
        reg.choices.some(side => hasRequiredHook(side, hook))
    })
  };

  const getNeeds = function (regs) {
    const needs = [];
    regs.forEach(reg => {
      needs.push(getTokenNeeds(reg));
      // support AND (foo && tag) - but an optional or negative block requires nothing
      if (reg.operator === 'and' && reg.choices && !reg.optional && !reg.negative) {
        reg.choices.forEach(oneSide => {
          oneSide.forEach(r => {
            needs.push(getTokenNeeds(r));
          });
        });
      }
    });
    return needs.filter(str => str)
  };

  const getWants = function (regs) {
    const wants = [];
    let count = 0;
    regs.forEach(reg => {
      if (reg.operator === 'or' && !reg.optional && !reg.negative) {
        // add fast-or terms
        if (reg.fastOr) {
          Array.from(reg.fastOr).forEach(w => {
            wants.push(w);
          });
        }
        // add slow-or
        if (reg.choices) {
          reg.choices.forEach(rs => {
            rs.forEach(r => {
              const n = getTokenNeeds(r);
              if (n) {
                wants.push(n);
              }
            });
          });
        }
        count += 1;
      }
    });
    return { wants, count }
  };

  const parse$5 = function (matches, world) {
    const parseMatch = world.methods.one.parseMatch;
    matches.forEach(obj => {
      resolveAliases(obj, world.model.one.tagAliases);
      obj.regs = parseMatch(obj.match, {}, world);
      obj.fixed = isFixed(obj.regs);
      obj.checkFirst = canCheck(obj.regs[0]);
      obj.startTerm = getBoundary(obj.regs[0], 'start');
      obj.endTerm = getBoundary(obj.regs[obj.regs.length - 1], 'end');
      if (obj.notIf) {
        obj.notIf = parseMatch(obj.notIf, {}, world);
      }
      // cache any requirements up-front 
      obj.needs = getNeeds(obj.regs);
      if (obj.hook !== undefined) {
        if (typeof obj.hook !== 'string' || !obj.needs.includes(obj.hook) || !hasRequiredHook(obj.regs, obj.hook)) {
          throw new Error(`Invalid hook "${obj.hook}" for match "${obj.match}": use a required word, #Tag, or %Switch%.`)
        }
      }
      const { wants, count } = getWants(obj.regs);
      obj.wants = wants;
      obj.minWant = count;
      // get rid of tiny sentences
      obj.minWords = obj.regs.filter(o => !o.optional).length;
      // The matcher excludes negative tokens from its own minimum. Cache that
      // separately rather than changing the sweep's existing length filter.
      obj.minLength = getMinLength(obj.regs);
    });
    return matches
  };

  // Choose one necessary hook per rule. A missing required hook guarantees that
  // the rule cannot match, so broader hooks need not enqueue it as well.
  const buildIndex = function (matches, hooks, hookOrder) {
    const index = Object.create(null);
    const seen = new Set();
    const lastRank = Object.keys(hooks).length;
    matches.forEach((rule, order) => {
      if (seen.has(rule)) {
        return
      }
      seen.add(rule);
      let anchor = null;
      let rank = lastRank;
      for (let i = 0; i < rule.needs.length; i += 1) {
        const key = rule.needs[i];
        // Prefer the hook shared by the fewest rules in this network.
        if (anchor === null || hooks[key].length < hooks[anchor].length) {
          anchor = key;
        }
        rank = Math.min(rank, hookOrder[key]);
      }
      // Explicit hooks have already been checked against required match tokens.
      if (rule.hook !== undefined) {
        anchor = rule.hook;
      }
      // Historically, any earlier matching alternative could determine where
      // this rule ran. Retain that ordering even when using a required anchor.
      const earlier = [...new Set(rule.wants)]
        .filter(key => hookOrder[key] < rank)
        .sort((a, b) => hookOrder[a] - hookOrder[b]);
      const keys = anchor === null ? [...new Set(rule.wants)] : [anchor];
      // The bucket already proves its anchor; check each remaining need once.
      const needs = [...new Set(rule.needs)].filter(key => key !== anchor);
      const entry = { rule, order, rank, earlier, needs, single: keys.length === 1 };
      for (let i = 0; i < keys.length; i += 1) {
        const key = keys[i];
        index[key] ||= [];
        index[key].push(entry);
      }
    });
    return index
  };

  // do some indexing on the list of matches
  const buildNet = function (matches, world) {
    // turn match-syntax into json
    matches = parse$5(matches, world);

    // collect by wants and needs
    const hooks = {};
    matches.forEach(obj => {
      // add needs, then wants
      obj.needs.concat(obj.wants).forEach(str => {
        hooks[str] = Array.isArray(hooks[str]) ? hooks[str] : [];
        hooks[str].push(obj);
      });
    });
    // Record enumeration order, including numeric keys, so input-driven lookup
    // can preserve the order in which tag actions have always been applied.
    const hookOrder = Object.create(null);
    Object.keys(hooks).forEach((k, i) => {
      hookOrder[k] = i;
      // remove duplicates
      const already = new Set();
      hooks[k] = hooks[k].filter(obj => {
        if (already.has(obj)) {
          return false
        }
        already.add(obj);
        return true
      });
    });

    // keep all un-cacheable matches (those with no needs) 
    const always = matches.filter(o => o.needs.length === 0 && o.wants.length === 0);
    return {
      hooks,
      hookOrder,
      index: buildIndex(matches, hooks, hookOrder),
      always
    }
  };

  // Reject impossible candidates before allocating and sorting their entries.
  const canMatch = (obj, haves, terms, needs = obj.needs) => {
    const termCount = terms.length;
    if (!(termCount >= obj.minWords)) {
      return false
    }
    for (let j = 0; j < needs.length; j += 1) {
      if (!haves.has(needs[j])) {
        return false
      }
    }
    if (obj.ifNo !== undefined) {
      for (let j = 0; j < obj.ifNo.length; j += 1) {
        if (haves.has(obj.ifNo[j])) {
          return false
        }
      }
    }
    if (obj.wants.length > 0) {
      let count = 0;
      for (let j = 0; j < obj.wants.length; j += 1) {
        if (haves.has(obj.wants[j])) {
          count += 1;
          if (count >= obj.minWant) {
            break
          }
        }
      }
      if (!(count >= obj.minWant)) {
        return false
      }
    }
    // Required anchors must match the sentence boundary, not just occur in it.
    if (termCount && obj.startTerm && !wrapMatch(terms[0], obj.startTerm, 0, termCount)) {
      return false
    }
    if (termCount && obj.endTerm && !wrapMatch(terms[termCount - 1], obj.endTerm, termCount - 1, termCount)) {
      return false
    }
    return true
  };

  // Required anchors narrow the candidate list. Sort surviving entries by their
  // original first matching hook, then their position within that hook's bucket.
  const getIndexed = function (set, index, hookOrder, terms) {
    const found = [];
    const seen = new Set();
    set.forEach(key => {
      const bucket = index[key];
      if (!Array.isArray(bucket)) {
        return
      }
      for (let i = 0; i < bucket.length; i += 1) {
        const entry = bucket[i];
        // Single-bucket entries cannot be encountered twice. Older nets fall back.
        if (entry.single !== true) {
          if (seen.has(entry)) {
            continue
          }
          seen.add(entry);
        }
        if (!canMatch(entry.rule, set, terms, entry.needs)) {
          continue
        }
        let rank = entry.rank;
        for (let j = 0; j < entry.earlier.length; j += 1) {
          const earlier = entry.earlier[j];
          if (set.has(earlier)) {
            rank = hookOrder[earlier];
            break
          }
        }
        if (rank === entry.rank) {
          found.push(entry);
        } else {
          found.push({ rule: entry.rule, rank, order: entry.order });
        }
      }
    });
    found.sort((a, b) => a.rank - b.rank || a.order - b.order);
    return found.map(entry => entry.rule)
  };

  // for each cached-sentence, find a list of possible matches
  const getHooks = function (docCaches, net, document) {
    const { hooks, index, always } = net;
    let { hookOrder } = net;
    // Older compiled nets may not include the precomputed hook order.
    if (!hookOrder) {
      hookOrder = Object.create(null);
      Object.keys(hooks).forEach((k, i) => { hookOrder[k] = i; });
    }
    const lists = docCaches.map((set, n) => {
      if (index) {
        return getIndexed(set, index, hookOrder, document[n])
      }
      const keys = [];
      set.forEach(k => {
        if (typeof hookOrder[k] === 'number') {
          keys.push(k);
        }
      });
      keys.sort((a, b) => hookOrder[a] - hookOrder[b]);
      // Append each rule once, without concatenating and then filtering buckets.
      const maybe = [];
      const already = new Set();
      for (let i = 0; i < keys.length; i += 1) {
        const bucket = hooks[keys[i]];
        for (let j = 0; j < bucket.length; j += 1) {
          const m = bucket[j];
          if (!already.has(m)) {
            already.add(m);
            if (canMatch(m, set, document[n])) {
              maybe.push(m);
            }
          }
        }
      }
      return maybe
    });
    // Apply the same exclusions to unindexed rules, preserving their final position.
    lists.forEach((list, n) => {
      for (let i = 0; i < always.length; i += 1) {
        if (canMatch(always[i], docCaches[n], document[n])) {
          list.push(always[i]);
        }
      }
    });
    return lists
  };

  // finally,
  // actually run these match-statements on the terms
  const runMatch = function (maybeList, document, methods, opts) {
    const results = [];
    for (let n = 0; n < maybeList.length; n += 1) {
      const sentence = [document[n]];
      for (let i = 0; i < maybeList[n].length; i += 1) {
        const m = maybeList[n][i];
        // ok, actually do the work.
        const res = methods.one.match(sentence, m);
        // found something.
        if (res.ptrs.length > 0) {
          res.ptrs.forEach(ptr => {
            ptr[0] = n; // fix the sentence pointer
            // check ifNo
            // if (m.ifNo !== undefined) {
            //   let terms = document[n].slice(ptr[1], ptr[2])
            //   for (let k = 0; k < m.ifNo.length; k += 1) {
            //     const no = m.ifNo[k]
            //     // quick-check cache
            //     if (docCache[n].has(no)) {
            //       if (no.startsWith('#')) {
            //         let tag = no.replace(/^#/, '')
            //         if (terms.find(t => t.tags.has(tag))) {
            //           console.log('+' + tag)
            //           return
            //         }
            //       } else if (terms.find(t => t.normal === no || t.tags.has(no))) {
            //         console.log('+' + no)
            //         return
            //       }
            //     }
            //   }
            // }
            results.push({ ...m, pointer: ptr });
          });
          //ok cool, can we stop early?
          if (opts.matchOne === true) {
            return [results[0]]
          }
        }
      }
    }
    return results
  };

  const sweep$1 = function (document, net, methods, opts = {}) {
    // find suitable matches to attempt, on each sentence
    const docCache = methods.one.cacheDoc(document);
    // filter candidates before sorting them into execution order
    const maybeList = getHooks(docCache, net, document);

    // now actually run the matches
    const results = runMatch(maybeList, document, methods, opts);
    // console.dir(results, { depth: 5 })
    return results
  };

  // quick check if this tag will require any untagging
  const canBe$1 = function (term, tag, tagSet) {
    if (!Object.hasOwn(tagSet, tag)) {
      return true // everything can be an unknown tag
    }
    const conflicts = getTagSet(tagSet[tag].not);
    if (conflicts.size === 0) {
      return true
    }
    for (const existing of term.tags) {
      if (conflicts.has(existing)) {
        return false
      }
    }
    return true
  };

  // is this tag consistent with the tags they already have?
  const canBe = (terms, tag, model) => terms.every(term => canBe$1(term, tag, model.one.tagSet));

  const tagger$1 = function (list, document, world) {
    const { model, methods } = world;
    const { getDoc, setTag, unTag } = methods.one;
    const looksPlural = methods.two.looksPlural;
    if (list.length === 0) {
      return list
    }
    return list.map(todo => {
      if (!todo.tag && !todo.chunk && !todo.unTag) {
        return
      }
      const reason = todo.reason || todo.match;
      const terms = getDoc([todo.pointer], document)[0];
      let validated;
      // handle 'safe' tag
      if (todo.safe === true) {
        // check for conflicting tags
        if (canBe(terms, todo.tag, model) === false) {
          return
        }
        // dont tag half of a hyphenated word
        if (terms[terms.length - 1].post === '-') {
          return
        }
        // Only an exact single tag was checked by canBe; arrays and shorthand
        // still need their individual checks in setTag.
        if (typeof todo.tag === 'string' && Object.hasOwn(model.one.tagSet, todo.tag)) {
          validated = model.one.tagSet[todo.tag];
        }
      }
      if (todo.tag !== undefined) {
        setTag(terms, todo.tag, world, todo.safe, `[post] '${reason}'`, validated);
        // quick and dirty plural tagger 😕
        if (todo.tag === 'Noun' && looksPlural) {
          const term = terms[terms.length - 1];
          if (looksPlural(term.text)) {
            setTag([term], 'Plural', world, todo.safe, 'quick-plural');
          } else {
            setTag([term], 'Singular', world, todo.safe, 'quick-singular');
          }
        }
        // allow freezing this match, too
        if (todo.freeze === true) {
          terms.forEach(term => (term.frozen = true));
        }
      }
      if (todo.unTag !== undefined) {
        unTag(terms, todo.unTag, model.one.tagSet, reason);
      }
      // allow setting chunks, too
      if (todo.chunk) {
        terms.forEach(t => (t.chunk = todo.chunk));
      }
    })
  };

  var methods$6 = {
    buildNet,
    bulkMatch: sweep$1,
    bulkTagger: tagger$1
  };

  var sweep = {
    lib: lib$2,
    api: api$7,
    methods: {
      one: methods$6,
    }
  };

  const isMulti = / /;

  const addChunk = function (term, tag) {
    if (tag === 'Noun' || tag === 'Verb') {
      term.chunk = tag;
    }
  };

  // eslint-disable-next-line max-params
  const tagTerm = function (term, tag, tagSet, isSafe, validated, reason) {
    // does it already have this tag?
    if (term.tags.has(tag)) {
      return null
    }
    // allow this shorthand in multiple-tag strings
    if (tag === '.') {
      return null
    }
    // don't overwrite any tags, if term is frozen
    if (term.frozen === true) {
      isSafe = true;
    }
    const previous = debug$3.tags ? debug$3.before(term) : null;
    // for known tags, do logical dependencies first
    const known = tagSet[tag];
    if (known) {
      // first, we remove any conflicting tags
      if (known !== validated && known.not && known.not.length > 0) {
        const conflicts = getTagSet(known.not);
        for (const existing of term.tags) {
          if (conflicts.has(existing)) {
            // Safe and frozen terms cannot lose conflicting tags.
            if (isSafe === true) {
              return null
            }
            term.tags.delete(existing);
          }
        }
      }
      // add parent tags
      if (known.parents && known.parents.length > 0) {
        for (let o = 0; o < known.parents.length; o += 1) {
          term.tags.add(known.parents[o]);
          addChunk(term, known.parents[o]);
        }
      }
    }
    // finally, add our tag
    term.tags.add(tag);
    // now it's dirty?
    term.dirty = true;
    // add a chunk too, if it's easy
    addChunk(term, tag);
    if (previous) {
      debug$3.log(term, previous, reason);
    }
    return true
  };

  // support '#Noun . #Adjective' syntax
  // eslint-disable-next-line max-params
  const multiTag = function (terms, tagString, tagSet, aliases, isSafe, reason) {
    const tags = tagString.split(isMulti);
    terms.forEach((term, i) => {
      const tag = tags[i];
      if (tag) {
        tagTerm(term, resolveTag(tag, aliases), tagSet, isSafe, undefined, reason);
      }
    });
  };

  // add a tag to all these terms
  // Whole-match validation is separate from per-term safety.
  // eslint-disable-next-line max-params
  const setTag$1 = function (terms, tag, world = {}, isSafe, reason, validated) {
    const tagSet = world.model.one.tagSet || {};
    if (!tag) {
      return
    }
    if (Array.isArray(tag)) {
      tag.forEach(tg => setTag$1(terms, tg, world, isSafe, reason));
      return
    }
    if (typeof tag !== 'string') {
      console.warn(`compromise: Invalid tag '${tag}'`); // eslint-disable-line
      return
    }
    tag = tag.trim();
    // support '#Noun . #Adjective' syntax
    if (isMulti.test(tag)) {
      multiTag(terms, tag, tagSet, world.model.one.tagAliases, isSafe, reason);
      return
    }
    tag = resolveTag(tag, world.model.one.tagAliases);
    for (let i = 0; i < terms.length; i += 1) {
      tagTerm(terms[i], tag, tagSet, isSafe, validated, reason);
    }
  };

  // remove this tag, and its children, from these terms
  const unTag = function (terms, tag, tagSet, reason = 'untag') {
    tag = tag.trim().replace(/^#/, '');
    const children = getTagSet(tagSet[tag]?.children);
    for (let i = 0; i < terms.length; i += 1) {
      const term = terms[i];
      // don't untag anything if term is frozen
      if (term.frozen === true) {
        continue
      }
      const previous = debug$3.tags ? debug$3.before(term) : null;
      // support clearing all tags, with '*'
      if (tag === '*') {
        term.tags.clear();
        if (previous) {
          debug$3.log(term, previous, reason);
        }
        continue
      }
      // removing #Verb should also remove #PastTense
      if (children.size > 0) {
        for (const existing of term.tags) {
          if (children.has(existing)) {
            term.tags.delete(existing);
          }
        }
      }
      term.tags.delete(tag);
      if (previous) {
        debug$3.log(term, previous, reason);
      }
    }
  };

  const validate$1 = function (node) {
    node.children = node.children || [];
    node._cache = node._cache || {};
    node.props = node.props || {};
    node._cache.parents = node._cache.parents || [];
    return node
  };

  // Iterative DFS keeps deep inputs safe and distinguishes shared nodes from cycles.
  const checkCycles = roots => {
    const states = new Map();
    const stack = roots.map(node => [node, false]);
    for (; stack.length > 0;) {
      const [node, done] = stack.pop();
      if (done) {
        states.set(node, 2);
      } else if (states.get(node) === 1) {
        throw new Error('[Grad] - cyclic input')
      } else if (!states.has(node)) {
        states.set(node, 1);
        stack.push([node, true]);
        for (const child of node.children || []) {
          stack.push([child, false]);
        }
      }
    }
    return states.keys()
  };

  // turn parent-index rows into nested json
  const fromArray = function (rows) {
    const index = new Map();
    // addTags allocates these rows for this graph, so initialize them in place.
    rows.forEach(node => {
      validate$1(node);
      index.set(node.id, node);
    });
    const root = validate$1({});
    rows.forEach(node => {
      if (node.parent) {
        if (index.has(node.parent)) {
          const parent = index.get(node.parent);
          delete node.parent; //no-longer needed
          parent.children.push(node);
        } else {
          console.warn(`[Graph] - missing node '${node.parent}'`); // eslint-disable-line no-console
        }
        return
      }
      // no parent, add it to root
      root.children.push(node);
    });
    checkCycles(rows);
    return root
  };

  // [a, a1, b, b1]
  // Visitor-only callers can skip collecting nodes.
  const byDepth = (root, fn, collect = true) => {
    const list = collect ? [] : null;
    const queue = [root];
    for (; queue.length > 0;) {
      // get first
      const node = queue.pop();
      if (collect) {
        list.push(node);
      }
      // add kids to queue
      if (node.children) {
        for (let i = node.children.length - 1; i >= 0; i -= 1) {
          const child = node.children[i];
          if (fn) {
            fn(node, child);
          }
          queue.push(child);
        }
      }
    }
    return list
  };

  // Fresh graph nodes already have empty caches; fill ancestors in root-to-parent order.
  const cacheParents = root => {
    byDepth(root, (parent, child) => {
      if (parent.id) {
        child._cache.parents = parent._cache.parents.concat([parent.id]);
      }
    }, false);
  };

  // addTags supplies only exclusions, additional parents, and these scalar flags.
  const inherit = (props, parent) => {
    if (parent.not) {
      props.not = new Set([...props.not, ...parent.not]);
    }
    if (Array.isArray(parent.also) && (props.also === undefined || Array.isArray(props.also))) {
      props.also = parent.also.concat(props.also || []);
    } else if (props.also === undefined) {
      props.also = parent.also;
    }
    if (props.is === undefined) {
      props.is = parent.is;
    }
    if (props.novel === undefined) {
      props.novel = parent.novel;
    }
    return props
  };

  const fillDown = root => {
    byDepth(root, (parent, child) => {
      child.props = inherit(child.props, parent.props);
    }, false);
  };

  const toArray$1 = function (json) {
    // The tag formatter only reads these graph-owned nodes.
    const nodes = byDepth(json);
    // should we show the root?
    const root = nodes[0];
    if (root && !root.id && Object.keys(root.props).length === 0) {
      nodes.shift();
    }
    return nodes
  };

  // The tag-inheritance subset of grad-school;
  // https://github.com/spencermountain/grad-school

  class Graph {
    constructor(json) {
      Object.defineProperty(this, 'json', {
        enumerable: false,
        value: json,
        writable: true,
      });
    }
    cache() {
      cacheParents(this.json);
      return this
    }
    fillDown() {
      fillDown(this.json);
      return this
    }
    // the graph's nodes, parents first
    toArray() {
      // fillDown changes properties, so the cached graph relationships still hold.
      return toArray$1(this.json)
    }
  }

  const graph = rows => new Graph(fromArray(rows));

  // i just made these up
  const colors = {
    Noun: 'blue',
    Verb: 'green',
    Negative: 'green',
    Date: 'red',
    Value: 'red',
    Adjective: 'magenta',
    Connector: 'cyan',
    Determiner: 'cyan',
    Hyphenated: 'cyan',
    Adverb: 'cyan',
  };

  const getColor = function (node) {
    if (Object.hasOwn(colors, node.id)) {
      return colors[node.id]
    }
    if (Object.hasOwn(colors, node.is)) {
      return colors[node.is]
    }
    const found = node._cache.parents.find(c => colors[c]);
    return colors[found]
  };

  // convert tags to our final format
  const fmt = function (nodes) {
    const res = {};
    const each = fn => Object.keys(res).forEach(fn);
    nodes.forEach(node => {
      const { not, also, is, novel } = node.props;
      let parents = node._cache.parents;
      if (also) {
        parents = parents.concat(also);
      }
      res[node.id] = {
        is,
        not,
        novel,
        also,
        parents,
        children: [],
        color: getColor(node),
        // Retain the preferred output name for legacy model consumers.
        alias: node.aliases === undefined ? node.alias : node.aliases[0],
        aliases: node.aliases,
      };
    });
    // `also` is another inheritance edge. Resolve its ancestors before building
    // reverse edges, so removing any parent also removes all dependent tags.
    const resolved = new Set();
    const resolving = new Set();
    const resolveParents = function (tag) {
      if (resolved.has(tag)) {
        return res[tag].parents
      }
      if (resolving.has(tag)) {
        throw new Error(`compromise: cyclic tag inheritance at '${tag}'`)
      }
      resolving.add(tag);
      const parents = new Set();
      res[tag].parents.forEach(parent => {
        if (res[parent]) {
          resolveParents(parent).forEach(ancestor => parents.add(ancestor));
        }
        parents.add(parent);
      });
      res[tag].parents = Array.from(parents);
      resolving.delete(tag);
      resolved.add(tag);
      return res[tag].parents
    };
    each(resolveParents);
    each(tag => {
      res[tag].parents.forEach(parent => {
        if (res[parent]) {
          res[parent].children.push(tag);
        }
      });
    });

    // Inherit exclusions through every parent, then exclude all descendants of
    // each conflicting tag. Read a snapshot to keep this independent of order.
    const exclusions = {};
    each(tag => { exclusions[tag] = res[tag].not; });
    each(k => {
      const nots = new Set(exclusions[k]);
      res[k].parents.forEach(parent => {
        for (const not of exclusions[parent] || []) {
          nots.add(not);
        }
      });
      Array.from(nots).forEach(not => {
        if (res[not]) {
          res[not].children.forEach(tag => nots.add(tag));
        }
      });
      res[k].not = Array.from(nots);
      getTagSet(res[k].not);
      getTagSet(res[k].children);
      // Keep accepting custom definitions, but flag impossible combinations once
      // per tag, after both inheritance and reciprocal exclusions are resolved.
      const conflicts = [k, ...res[k].parents].filter(tag => nots.has(tag));
      if (conflicts.length > 0) {
        const names = conflicts.map(tag => `#${tag}`).join(', ');
        console.warn(`compromise: contradictory tag '#${k}' requires and excludes: ${names}`); // eslint-disable-line no-console
      }
    });
    return res
  };

  // Compile once per registration. Real tag names always take precedence.
  const compileAliases = (tags, normalize) => {
    const aliases = Object.create(null);
    Object.keys(tags).forEach(tag => { aliases[tag] = tag; });
    Object.keys(tags).forEach(tag => {
      const entry = tags[tag];
      const names = entry.aliases === undefined ? [entry.alias] : [entry.aliases].flat();
      names.forEach(name => {
        if (name === null || name === undefined) {
          return
        }
        if (typeof name !== 'string' || !/^[\p{L}_][\p{L}\p{M}\p{N}_-]*$/u.test(name)) {
          throw new Error(`compromise: invalid alias for '#${tag}'`)
        }
        // Match strings undergo Unicode normalization before parsing.
        const spellings = normalize ? [name, normalize(name)] : [name];
        spellings.forEach(spelling => {
          if (Object.hasOwn(tags, spelling)) {
            if (spelling !== name && spelling !== tag) {
              throw new Error(`compromise: tag alias '${name}' normalizes to '#${spelling}'`)
            }
            return
          }
          if (aliases[spelling] && aliases[spelling] !== tag) {
            throw new Error(`compromise: duplicate tag alias '${spelling}'`)
          }
          aliases[spelling] = tag;
        });
      });
    });
    return aliases
  };

  const toArr = function (input) {
    if (!input) {
      return []
    }
    if (typeof input === 'string') {
      return [input]
    }
    return input.slice()
  };

  const addImplied = function (tags) {
    const aliases = compileAliases(tags);
    const resolve = tag => aliases[tag] || tag;
    // add an implicit entry for any tag we reference
    const ensure = tag => {
      if (!Object.hasOwn(tags, tag)) {
        tags[tag] = {};
      }
    };
    Object.keys(tags).forEach(k => {
      const o = tags[k];
      // support deprecated fmts
      if (o.isA) {
        o.is = o.isA;
      }
      if (o.notA) {
        o.not = o.notA;
      }
      if (typeof o.is === 'string') {
        o.is = resolve(o.is);
      }
      if (o.also) {
        o.also = toArr(o.also).map(resolve);
      }
      if (o.not) {
        o.not = toArr(o.not).map(resolve);
      }
      // add any implicit 'is' tags
      if (o.is && typeof o.is === 'string') {
        ensure(o.is);
      }
      // Additional parents need entries too, including parents introduced by plugins.
      toArr(o.also).forEach(ensure);
      // add any implicit 'not' tags
      toArr(o.not).forEach(ensure);
    });
    return tags
  };


  const validate = function (tags, already) {
    // Reciprocal links must reach previously registered tags too. Copy entries
    // before normalization so the existing compiled model remains untouched.
    tags = Object.fromEntries(Object.keys({ ...already, ...tags }).map(tag => [tag, { ...already[tag], ...tags[tag] }]));
    tags = addImplied(tags);

    // property validation
    Object.keys(tags).forEach(k => {
      const o = tags[k];
      if (o.aliases !== undefined) {
        o.aliases = toArr(o.aliases);
      }
      o.children = toArr(o.children);
      o.not = toArr(o.not);
      if (o.also) {
        o.also = toArr(o.also);
      }
    });
    // not links are bi-directional
    // add any incoming not tags
    Object.keys(tags).forEach(k => {
      const nots = tags[k].not || [];
      nots.forEach(no => {
        if (tags[no] && tags[no].not && !tags[no].not.includes(k)) {
          tags[no].not.push(k);
        }
      });
    });
    return tags
  };

  // 'fill-down' parent logic inference
  const compute$2 = function (allTags) {
    // setup graph-lib format
    const flatList = Object.keys(allTags).map(k => {
      const o = allTags[k];
      const props = { not: new Set(o.not), also: o.also, is: o.is, novel: o.novel };
      return { id: k, parent: o.is, props, children: [], alias: o.alias, aliases: o.aliases?.slice() }
    });
    const graph$1 = graph(flatList).cache().fillDown();
    return graph$1.toArray()
  };

  const fromUser = function (tags) {
    Object.entries(tags).forEach(([k, v]) => {
      tags[k] = { ...v, novel: true };
    });
    return tags
  };

  const addTags$1 = function (tags, already) {
    // Normalization owns its definitions, including when callers reuse a tagset.
    tags = Object.fromEntries(Object.entries(tags).map(([tag, definition]) => [tag, { ...definition }]));
    // are these tags internal ones, or user-generated?
    if (Object.keys(already).length > 0) {
      tags = fromUser(tags);
    }
    tags = validate(tags, already);

    // do some basic setting-up
    // 'fill-down' parent logic
    const nodes = compute$2(tags);
    // convert it to our final format
    const res = fmt(nodes);
    return res
  };

  var methods$5 = {
    one: {
      setTag: setTag$1,
      unTag,
      addTags: addTags$1,
      canBe: canBe$1,
    },
  };

  // shared guards - returns the terms to change, or null
  const prep = function (view, input) {
    if (!view.found || !input) {
      return null
    }
    const terms = view.termList();
    if (terms.length === 0) {
      return null
    }
    return terms
  };

  const fns = {
    /** add a given tag, to all these terms */
    tag: function (input, reason = '', isSafe) {
      const terms = prep(this, input);
      if (terms) {
        this.methods.one.setTag(terms, input, this.world, isSafe, reason);
        this.uncache();
      }
      return this
    },

    /** add a given tag, only if it is consistent */
    tagSafe: function (input, reason = '') {
      return this.tag(input, reason, true)
    },

    /** remove a given tag from all these terms */
    unTag: function (input, reason) {
      const terms = prep(this, input);
      if (terms) {
        const { methods, model } = this;
        const { tagSet, tagAliases } = model.one;
        const list = Array.isArray(input) ? input : [input];
        list.forEach(tag => methods.one.unTag(terms, resolveTag(tag.trim(), tagAliases), tagSet, reason));
        this.uncache();
      }
      return this
    },

    /** return only the terms that can be this tag  */
    canBe: function (tag) {
      const { tagSet, tagAliases } = this.model.one;
      tag = resolveTag(tag, tagAliases);
      const canBe = this.methods.one.canBe;
      const nope = [];
      eachTerm(this.document, (term, terms, i, n) => {
        if (!canBe(term, tag, tagSet)) {
          nope.push([n, i, i + 1]);
        }
      });
      const noDoc = this.update(nope);
      return this.difference(noDoc)
    },
  };

  const tagAPI = function (View) {
    Object.assign(View.prototype, fns);
  };

  // wire-up more pos-tags to our model
  const addTags = function (tags) {
    const world = this.world();
    const { model, methods } = world;
    const tagSet = model.one.tagSet;
    const fn = methods.one.addTags;
    const res = fn(tags, tagSet);
    const aliases = compileAliases(res, name => methods.one.killUnicode(name, world));
    model.one.tagSet = res;
    model.one.tagAliases = aliases;
    return this
  };

  var lib$1 = { addTags };

  const boringTags = new Set(['Auxiliary', 'Possessive']);

  const sortByKids = function (tags, tagSet) {
    tags = tags.sort((a, b) => {
      // (unknown tags are interesting)
      if (boringTags.has(a) || !Object.hasOwn(tagSet, b)) {
        return 1
      }
      if (boringTags.has(b) || !Object.hasOwn(tagSet, a)) {
        return -1
      }
      let kids = tagSet[a].children || [];
      const aKids = kids.length;
      kids = tagSet[b].children || [];
      const bKids = kids.length;
      return aKids - bKids
    });
    return tags
  };

  const tagRank = function (view) {
    const { document, world } = view;
    const tagSet = world.model.one.tagSet;
    eachTerm(document, term => {
      const tags = Array.from(term.tags);
      term.tagRank = sortByKids(tags, tagSet);
    });
  };

  var tag = {
    model: {
      one: { tagSet: {}, tagAliases: Object.create(null) }
    },
    compute: {
      tagRank
    },
    methods: methods$5,
    api: tagAPI,
    lib: lib$1
  };

  // Scan punctuation runs once. Searching for an unanchored run followed by
  // whitespace repeatedly rescans long runs that have no following whitespace.
  const stops = new Set('.!?\u203D\u2E18\u203C\u2047\u2048\u2049\u0964\u0965\u061F\u06D4\u0589\u1362\u1367\u104B\u17D4\u3002');
  const cjkStops = new Set('。！？｡');
  const openers$1 = new Set('「『（【〔《〈“');
  const closers = new Set('」』）】〕》〉”');
  const whitespace$1 = /\s/;
  const splitsOnly = /^[.!?‽⸘‼\u2047-\u2049।॥؟۔։።፧။។。]+\s$/;
  const splitsOnlyCjk = /^(?:[.!?‽⸘‼\u2047-\u2049।॥؟۔։።፧။។。！？｡]+\s|[。！？｡]+[」』）】〕》〉”]*)$/;
  const newLine = /((?:\r?\n|\r)+)/;

  const basicSplit = function (text) {
    const all = [];
    const isCjk = /[。！？｡]/.test(text);
    const activeStops = isCjk ? new Set([...stops, ...cjkStops]) : stops;
    for (const line of text.split(newLine)) {
      let start = 0;
      const arr = [];
      const emit = (from, end) => {
        arr.push(line.slice(start, from), line.slice(from, end));
        start = end;
      };
      let i = 0;
      while (i < line.length) {
        if (!activeStops.has(line[i])) {
          i++;
          continue
        }
        const runStart = i;
        while (i < line.length && activeStops.has(line[i])) i++;
        if (i < line.length && whitespace$1.test(line[i])) {
          emit(runStart, i + 1);
          i++;
          continue
        }
        if (!isCjk) continue
        // A CJK stop ends a sentence without whitespace. Following closing quotes
        // only end it when followed by whitespace, another opener, or end of text.
        let j = runStart;
        while (j < i) {
          if (!cjkStops.has(line[j])) {
            j++;
            continue
          }
          const from = j;
          while (j < i && cjkStops.has(line[j])) j++;
          let end = j;
          while (end < line.length && closers.has(line[end])) end++;
          if (end === j || end === line.length || whitespace$1.test(line[end]) || openers$1.has(line[end])) {
            emit(from, end);
            if (end > i) i = end;
          }
        }
      }
      arr.push(line.slice(start));
      // Preserve the existing merge behavior, including punctuation-only pieces.
      for (let k = 0; k < arr.length; k++) {
        const next = arr[k + 1];
        if (next && (isCjk ? splitsOnlyCjk : splitsOnly).test(next)) {
          arr[k] += next;
          arr[k + 1] = '';
        }
        if (arr[k]) all.push(arr[k]);
      }
    }
    return all
  };

  // a letter, number, or symbol/emoji in any script - otherwise it's only punctuation
  const hasLetter$3 = /[\p{L}\p{N}\p{So}]/u;
  const hasSomething$1 = /\S/;

  const notEmpty = function (splits) {
    const chunks = [];
    let lead = ''; // whitespace+punctuation, before the first chunk
    for (let i = 0; i < splits.length; i++) {
      const s = splits[i];
      if (s === undefined || s === '') {
        continue
      }
      //this is meaningful whitespace
      if (!hasSomething$1.test(s) || !hasLetter$3.test(s)) {
        //add it to the last one
        if (chunks[chunks.length - 1]) {
          chunks[chunks.length - 1] += s;
          continue
        } else if (splits[i + 1]) {
          //add it to the next one
          lead += s;
          continue
        }
      }
      //else, only whitespace, no terms, no sentence
      chunks.push(lead + s);
      lead = '';
    }
    return chunks
  };

  const hasLetter$2 = /\p{L}/u;

  const hasNewline = function (c) {
    return Boolean(/\n$/.test(c))
  };

  //loop through these chunks, and join the non-sentence chunks back together..
  // (only check the end of the joined text - re-reading it for every chunk is quadratic)
  const smartMerge = function (chunks, world) {
    const isSentence = world.methods.one.tokenize.isSentence;
    const abbrevs = world.model.one.abbreviations || new Set();

    const sentences = [];
    let sentence = '';
    let tail = '';
    let foundLetter = false;
    for (let i = 0; i < chunks.length; i++) {
      const c = chunks[i];
      sentence += c;
      tail = (tail + c).slice(-64);
      foundLetter ||= hasLetter$2.test(c);
      //should this chunk be combined with the next one?
      if (chunks[i + 1] && !isSentence(tail, abbrevs, foundLetter) && !hasNewline(c)) {
        continue
      }
      //this chunk is a proper sentence..
      if (sentence.length > 0) {
        sentences.push(sentence);
      }
      sentence = '';
      tail = '';
      foundLetter = false;
    }
    return sentences
  };

  // merge embedded quotes into 1 sentence
  // like - 'he said "no!" and left.'
  const MAX_QUOTE$1 = 280; // ¯\_(ツ)_/¯
  const MAX_AHEAD = 5;

  // each opening quote, and the marks that may close it
  // (some marks open a quote in one language, and close it in another)
  // a third mark means 'not an opener, when that one is around'
  // don't support single-quotes for multi-sentences
  const pairs = [
    ['\u0022', '\u0022'], // straight
    ['\uFF02', '\uFF02'], // wide
    ['\u201C', '\u201D', '\u201E'], // english (but it closes a german one)
    ['\u201F', '\u201D'], // reversed
    ['\u201E', '\u201D\u201C'], // polish, german
    ['\u2E42', '\u201D'], // low-reversed
    ['\u201A', '\u2019\u2018'], // low-single, german
    ['\u00AB', '\u00BB'], // french
    ['\u00BB', '\u00AB'], // german
    ['\u2039', '\u203A'], // single
    ['\u203A', '\u2039'], // single, reversed
    ['\u2035', '\u2032'], // prime
    ['\u2036', '\u2033'], // double-prime
    ['\u2037', '\u2034'], // triple-prime
    ['\u301D', '\u301E'], // prime
    ['\u301F', '\u301E'], // low-prime
    ['\u300C', '\u300D'], // corner
    ['\u300E', '\u300F'], // white-corner
  ];

  // any opening mark - most sentences have none
  const hasQuote = new RegExp('[' + pairs.map(a => a[0]).join('') + ']');

  const count$1 = function (str, chars) {
    let n = 0;
    for (const c of str) {
      if (chars.includes(c)) {
        n += 1;
      }
    }
    return n
  };

  // is there a quotation here, that hasn't closed yet?
  const isOpen$1 = function (str) {
    if (!hasQuote.test(str)) {
      return false
    }
    return pairs.some(([open, close, unless]) => {
      const n = count$1(str, open);
      if (n === 0 || (unless && str.includes(unless))) {
        return false
      }
      // the same mark opens and closes
      if (open === close) {
        return n % 2 === 1
      }
      return n > count$1(str, close)
    })
  };

  // allow micro-sentences when inside a quotation, like:
  // the doc said "no sir. i will not beg" and walked away.
  const quoteMerge$1 = function (splits) {
    const arr = [];
    for (let i = 0; i < splits.length; i += 1) {
      let str = splits[i];
      if (isOpen$1(str)) {
        // look ahead for the sentence that closes it
        let toAdd = '';
        for (let n = i + 1; n < splits.length && n - i <= MAX_AHEAD; n += 1) {
          toAdd += splits[n];
          //make sure it's not too-long
          if (toAdd.length >= MAX_QUOTE$1) {
            break
          }
          if (!isOpen$1(str + toAdd)) {
            // merge them all
            str += toAdd;
            i = n;
            break
          }
        }
      }
      arr.push(str);
    }
    return arr
  };

  const MAX_LEN = 250;// ¯\_(ツ)_/¯

  // support unicode variants?
  // https://stackoverflow.com/questions/13535172/list-of-all-unicodes-open-close-brackets
  const hasOpen = /[(\uFF08]/g;
  const hasClosed = /[)\uFF09]/g;
  const mergeParens = function (splits) {
    const arr = [];
    for (let i = 0; i < splits.length; i += 1) {
      const split = splits[i];
      const m = split.match(hasOpen);
      if (m !== null && m.length === 1) {
        // look at next sentence, for closing parenthesis
        if (splits[i + 1] && splits[i + 1].length < MAX_LEN) {
          const m2 = splits[i + 1].match(hasClosed);
          if (m2 !== null && m.length === 1 && !hasOpen.test(splits[i + 1])) {
            // merge in 2nd sentence
            splits[i] += splits[i + 1];
            arr.push(splits[i]);
            splits[i + 1] = '';
            i += 1;
            continue
          }
        }
      }
      arr.push(splits[i]);
    }
    return arr
  };

  //(Rule-based sentence boundary segmentation) - chop given text into its proper sentences.
  // Ignore periods/questions/exclamations used in acronyms/abbreviations/numbers, etc.
  //regs-
  const hasSomething = /\S/;
  const startWhitespace = /^\s+/;

  const splitSentences = function (text, world) {
    text ||= '';
    text = String(text);
    // Ensure it 'smells like' a sentence
    if (!text || typeof text !== 'string' || !hasSomething.test(text)) {
      return []
    }
    // First do a greedy-split..
    const splits = basicSplit(text);
    // Filter-out the crap ones
    let sentences = notEmpty(splits);
    //detection of non-sentence chunks:
    sentences = smartMerge(sentences, world);
    // allow 'he said "no sir." and left.'
    sentences = quoteMerge$1(sentences);
    // allow 'i thought (no way!) and left.'
    sentences = mergeParens(sentences);
    //if we never got a sentence, return the given text
    if (sentences.length === 0) {
      return [text]
    }
    //move whitespace to the ends of sentences, when possible
    //['hello',' world'] -> ['hello ','world']
    for (let i = 1; i < sentences.length; i += 1) {
      const ws = sentences[i].match(startWhitespace);
      if (ws !== null) {
        sentences[i - 1] += ws[0];
        sentences[i] = sentences[i].replace(startWhitespace, '');
      }
    }
    return sentences
  };

  // combine '2 - 5' like '2-5' is
  // 2-4: 2, 4
  const combineRanges = function (arr) {
    const startRange = /^[0-9]{1,4}(:[0-9][0-9])?([a-z]{1,2})? ?[-–—] ?$/;
    const endRange = /^[0-9]{1,4}([a-z]{1,2})? ?$/;
    for (let i = 0; i < arr.length - 1; i += 1) {
      if (arr[i + 1] && startRange.test(arr[i]) && endRange.test(arr[i + 1])) {
        arr[i] = arr[i] + arr[i + 1];
        arr[i + 1] = null;
      }
    }
    return arr
  };

  const isSlash = /\p{L} ?\/ ?\p{L}+$/u;

  // 'he / she' should be one word
  const combineSlashes = function (arr) {
    for (let i = 1; i < arr.length - 1; i++) {
      if (isSlash.test(arr[i])) {
        arr[i - 1] += arr[i] + arr[i + 1];
        arr[i] = null;
        arr[i + 1] = null;
      }
    }
    return arr
  };

  const wordlike = /\S/;
  const isBoundary = /^[!?.]+$/;
  const naiiveSplit = /(\S+)/;

  const notWord$1 = new Set(toList(`
.
?
!
:
;
-
–
—
--
...
(
)
[
]
"
'
\`
«
»
*
•
`));

  //turn a string into an array of strings (naiive for now, lumped later)
  const splitWords = function (str, model) {
    let result = [];
    let arr = [];
    //start with a naiive split
    str ||= '';
    if (typeof str === 'number') {
      str = String(str);
    }
    if (Array.isArray(str)) {
      return str
    }
    const words = str.split(naiiveSplit);
    for (let i = 0; i < words.length; i++) {
      //split 'one-two'
      if (hasHyphen$1(words[i], model)) {
        arr = arr.concat(splitHyphens$1(words[i]));
        continue
      }
      arr.push(words[i]);
    }
    //greedy merge whitespace+arr to the right
    let carry = '';
    for (let i = 0; i < arr.length; i++) {
      const word = arr[i];
      //if it's more than a whitespace
      if (wordlike.test(word) && !notWord$1.has(word) && !isBoundary.test(word)) {
        //put whitespace on end of previous term, if possible
        if (result.length > 0) {
          result[result.length - 1] += carry;
          result.push(word);
        } else {
          //otherwise, but whitespace before
          result.push(carry + word);
        }
        carry = '';
      } else {
        carry += word;
      }
    }
    //handle last one
    if (carry) {
      if (result.length === 0) {
        result[0] = '';
      }
      result[result.length - 1] += carry; //put it on the end
    }
    // combine 'one / two'
    result = combineSlashes(result);
    result = combineRanges(result);
    // remove empty results
    result = result.filter(s => s);
    return result
  };

  //all punctuation marks, from https://en.wikipedia.org/wiki/Punctuation

  //we have slightly different rules for start/end - like #hashtags.
  const isLetter = /\p{Letter}/u;
  const isMark = /\p{Mark}/u;
  const isNumber$3 = /[\p{Number}\p{Currency_Symbol}]/u;
  const hasAcronym = /^[a-z]\.([a-z]\.)+/i;
  const chillin = /[sn]['’]$/;
  // a leading apostrophe that stands for letters - 'tis, 'em, 'cause
  const elision = /^['’](tis|twas|em|cause|til|bout|round)\b/i;
  const isFullNumber = /^[(+\-]?\d+(th|st|nd|rd)?[)+\-]?$/;
  const openers = { ')': '(', ']': '[', '}': '{' };

  // does this closing bracket close one inside the word, like 'foo(bar)'
  const closesInside = function (chars, start, end) {
    const close = chars[end - 1];
    let depth = 0;
    for (let i = start; i < end - 1; i += 1) {
      if (chars[i] === openers[close]) {
        depth += 1;
      } else if (chars[i] === close) {
        depth -= 1;
      }
    }
    return depth > 0
  };

  const normalizePunctuation = function (str, model) {
    // quick lookup for allowed pre/post punctuation
    const { prePunctuation, postPunctuation, emoticons } = model.one;
    const original = str;
    const trimmed = str.trim();
    let pre = '';
    let post = '';
    const chars = Array.from(str);
    let start = 0;
    let end = chars.length;

    // punctuation-only words, like '<3'
    if (Object.hasOwn(emoticons, trimmed)) {
      return { str: trimmed, pre, post: ' ' } //not great
    }

    // Locate the first retained code point without shifting the array.
    while (start < end) {
      const c = chars[start];
      // keep any declared chars
      if (prePunctuation[c] === true) {
        break//keep it
      }
      // keep '+' or '-' only before a number
      if ((c === '+' || c === '-' || c === '(') && isFullNumber.test(trimmed)) {
        break//done
      }
      // start of word
      if (isLetter.test(c) || isNumber$3.test(c)) {
        break //done
      }
      // keep an elided apostrophe - 'tis
      if ((c === "'" || c === '’') && elision.test(chars.slice(start).join(''))) {
        break//keep it
      }
      // punctuation
      start++;
    }

    // Locate the last retained code point.
    while (end > start) {
      const c = chars[end - 1];
      // keep any declared chars
      if (postPunctuation[c] === true) {
        break//keep it
      }
      // start of word
      if (isLetter.test(c) || isNumber$3.test(c)) {
        break //done
      }
      // Keep marks attached to letters, but not variation selectors after symbols.
      if (isMark.test(c)) {
        let base = end - 2;
        while (base >= start && isMark.test(chars[base])) {
          base--;
        }
        if (base >= start && isLetter.test(chars[base])) {
          break
        }
        end = base + 1;
        continue
      }
      // F.B.I.
      if (c === '.' && hasAcronym.test(original)) {
        break//keep it
      }
      //  keep s-apostrophe - "flanders'" or "chillin'"
      if (c === "'" && chillin.test(original)) {
        break//keep it
      }
      // keep '+' or ')' only for a number like (800) or 500+
      if ((c === '+' || c === ')') && isFullNumber.test(trimmed)) {
        break//done
      }
      if (Object.hasOwn(openers, c) && closesInside(chars, start, end)) {
        break//keep it
      }
      // punctuation
      end--;
    }
    pre = chars.slice(0, start).join('');
    post = chars.slice(end).join('');
    str = chars.slice(start, end).join('');
    //we went too far..
    if (str === '') {
      // do a very mild parse, and hope for the best.
      let last = original.length;
      while (last > 0 && original[last - 1] === ' ') last--;
      post = original.slice(last);
      str = original.slice(0, last);
      pre = '';
    }
    return { str, pre, post }
  };

  const parseTerm = (txt, model) => {
    // cleanup any punctuation as whitespace
    const { str, pre, post } = normalizePunctuation(txt, model);
    const parsed = {
      text: str,
      pre: pre,
      post: post,
      tags: new Set(),
    };
    return parsed
  };

  // 'Björk' to 'Bjork'.
  const killUnicode = function (str, world) {
    const unicode = world.model.one.unicode || {};
    str ||= '';
    const chars = str.split('');
    chars.forEach((s, i) => {
      if (unicode[s]) {
        chars[i] = unicode[s];
      }
    });
    return chars.join('')
  };

  // Inspect the trailing run once, including when punctuation occurs internally.
  const trimPunctuation = (str, punctuation) => {
    let end = str.length;
    while (end > 0 && punctuation.test(str[end - 1])) end--;
    return str.slice(0, end)
  };

  /** some basic operations on a string to reduce noise */
  const clean = function (str) {
    str ||= '';
    str = str.toLowerCase();
    str = str.trim();
    const original = str;
    //punctuation
    str = trimPunctuation(str, /[,;.!?]/);
    //coerce Unicode ellipses
    str = str.replaceAll('…', '...');
    //en-dash
    str = str.replaceAll('–', '-');
    //strip leading & trailing grammatical punctuation
    if (!/^[:;]/.test(str)) {
      str = trimPunctuation(str, /[",.!:;?)]/);
      str = str.replace(/^['’"(]+/g, '');
    }
    // remove zero-width characters
    str = str.replace(/[\u200B-\u200D\uFEFF]/g, '');
    //do this again..
    str = str.trim();
    //oh shucks,
    if (str === '') {
      str = original;
    }
    //no-commas in numbers
    str = str.replace(/([0-9]),([0-9])/g, '$1$2');
    return str
  };

  // do acronyms need to be ASCII?  ... kind of?
  const acronyms = [
    /^([A-Z]\.)+[A-Z]?,?$/, //like N.D.A
    /^([a-z]\.)+[a-z]\.?$/, //like c.e.o
    /^[A-Z]\.,?$/, //like 'F.'
    /^[A-Z]{2,}('s|,)?$/, //like NDA
  ];

  const isAcronym$1 = str => acronyms.some(re => re.test(str));

  const doAcronym = function (str) {
    if (isAcronym$1(str)) {
      str = str.replace(/\./g, '');
    }
    return str
  };

  const normalize$1 = function (term, world) {
    const killUnicode = world.methods.one.killUnicode;
    // console.log(world.methods.one)
    let str = term.text || '';
    str = clean(str);
    //(very) rough ASCII transliteration -  bjŏrk -> bjork
    str = killUnicode(str, world);
    str = doAcronym(str);
    term.normal = str;
  };

  // turn a string input into a 'document' json format
  const parse$4 = function (input, world) {
    const { methods, model } = world;
    const { splitSentences, splitTerms, splitWhitespace } = methods.one.tokenize;
    input ||= '';
    // split into sentences
    const sentences = splitSentences(input, world);
    // split into word objects
    input = sentences.map((txt) => {
      let terms = splitTerms(txt, model);
      // split into [pre-text-post]
      terms = terms.map(t => splitWhitespace(t, model));
      // add normalized term format, always
      terms.forEach((t) => {
        normalize$1(t, world);
      });
      return terms
    });
    return input
  };

  const isAcronym = /[ .][A-Z]\.? *$/i; //asci - 'n.s.a.'
  const hasEllipse = /(?:\u2026|\.{2}) *$/; // '...'
  const hasLetter$1 = /\p{L}/u;
  const hasPeriod = /\. *$/;
  const leadInit = /^\p{Lu}\. $/u; // "W. Kensington"
  // an initial in any alphabet - 'А. С. Пушкин'
  const isInitial = /[ .]\p{Lu}\. *$/u;

  /** does this look like a sentence? - str can be the end of it, if foundLetter is given */
  const isSentence = function (str, abbrevs, foundLetter = hasLetter$1.test(str)) {
    // must have a letter
    if (foundLetter === false) {
      return false
    }
    // check for 'F.B.I.'
    if (isAcronym.test(str) || isInitial.test(str)) {
      return false
    }
    // check for leading initial - "W. Kensington"
    if (str.length === 3 && leadInit.test(str)) {
      return false
    }
    //check for '...'
    if (hasEllipse.test(str)) {
      return false
    }
    const txt = str.replace(/[.!?\u203D\u2E18\u203C\u2047-\u2049] *$/, '');
    const words = txt.split(' ');
    const lastWord = words[words.length - 1].toLowerCase();
    // check for 'Mr.' (and not mr?)
    if (Object.hasOwn(abbrevs, lastWord) && hasPeriod.test(str)) {
      return false
    }
    // //check for jeopardy!
    // if (blacklist.hasOwnProperty(lastWord)) {
    //   return false
    // }
    return true
  };

  var methods$4 = {
    one: {
      killUnicode,
      tokenize: {
        splitSentences,
        isSentence,
        splitTerms: splitWords,
        splitWhitespace: parseTerm,
        fromString: parse$4,
      },
    },
  };

  const aliases = {
    '&': 'and',
    '@': 'at',
    '%': 'percent',
    'plz': 'please',
    'bein': 'being',
  };

  // prob=probably, pron=pronunciation, gal=gallon, fig=figure, lat/lng=latitude/longitude,
  // vol=volume, fm (not am), def=definition, plz=please, ea=each, sec=second, pref=preface,
  // pl=plural, pp=pages, qt=quarter, fr=french, nee=given name at birth, ss=ship or sections,
  // ver=version, fem/masc, eng=engineering/english, adj/vb/rb/inf=grammar, situ/vivo/vitro=in situ..
  // wr=world record
  var misc$2 = toList(`
approx
apt
bc
cyn
eg
esp
est
etc
ex
exp
prob
pron
gal
min
pseud
fig
jd
lat
lng
vol
fm
def
misc
plz
ea
ps
sec
pt
pref
pl
pp
qt
fr
sq
nee
ss
tel
temp
vet
ver
fem
masc
eng
adj
vb
rb
inf
situ
vivo
vitro
wr
`);

  // (not miss, misses)
  var honorifics = toList(`
adj
adm
adv
asst
atty
bldg
brig
capt
cmdr
comdr
cpl
det
dr
esq
gen
gov
hon
jr
llb
lt
maj
messrs
mlle
mme
mr
mrs
ms
mstr
phd
prof
pvt
rep
reps
res
rev
sen
sens
sfc
sgt
sir
sr
supt
surg
`);

  var months = toList(`
jan
feb
mar
apr
jun
jul
aug
sep
sept
oct
nov
dec
`);

  var nouns$3 = toList(`
ad
al
arc
ba
bl
ca
cca
col
corp
ft
fy
ie
lit
ma
md
pd
tce
`);

  var organizations = toList(`
dept
univ
assn
bros
inc
ltd
co
`);

  // streets, then states/provinces (not ct)
  var places = toList(`
rd
st
dist
mt
ave
blvd
cl
cres
hwy
ariz
cal
calif
colo
conn
fla
fl
ga
ida
ia
kan
kans
minn
neb
nebr
okla
penna
penn
pa
dak
tenn
tex
ut
vt
va
wis
wisc
wy
wyo
usafa
alta
ont
que
sask
`);

  // units that are abbreviations too (not ft, gb, pa - ambiguous)
  // dm=decimeter, hr/hrs=hour, dg/cg/mg/µg=grams, lb=pound, oz=ounce, hz=hertz,
  // mps=meters per second, kmph=kilometers per hour, kb/mb/tb/yb=bytes, lx=lux, lm=lumen
  var units = toList(`
dl
ml
gal
qt
pt
tbl
tsp
tbsp
km
dm
cm
mm
mi
td
hr
hrs
kg
hg
dg
cg
mg
µg
lb
oz
sq ft
hz
mps
mph
kmph
kb
mb
tb
lx
lm
fl oz
yb
`);

  // add our abbreviation list to our lexicon
  const list = [
    [misc$2],
    [units, 'Unit'],
    [nouns$3, 'Noun'],
    [honorifics, 'Honorific'],
    [months, 'Month'],
    [organizations, 'Organization'],
    [places, 'Place'],
  ];
  // create key-val for sentence-tokenizer
  const abbreviations = {};
  // add them to a future lexicon
  const lexicon$2 = {};

  list.forEach(a => {
    a[0].forEach(w => {
      // sentence abbrevs
      abbreviations[w] = true;
      // future-lexicon
      lexicon$2[w] = 'Abbreviation';
      if (a[1] !== undefined) {
        lexicon$2[w] = [lexicon$2[w], a[1]];
      }
    });
  });

  // dashed prefixes that are not independent words
  //  'mid-century', 'pre-history', 'out-lived', 'ex-wife'
  // (not counter, mid, non, over, post, semi, super, ultra, under, whole)
  var prefixes$1 = toHash(toList(`
anti
bi
co
contra
de
extra
infra
inter
intra
macro
micro
mis
mono
multi
peri
pre
pro
proto
pseudo
re
sub
supra
trans
tri
un
out
ex
`));

  // dashed suffixes that are not independent words
  //  'flower-like', 'president-elect'  (not fold)
  var suffixes$2 = toHash(toList(`
like
ish
less
able
elect
type
designate
`));

  //a hugely-ignorant, and widely subjective transliteration of latin, cryllic, greek unicode characters to english ascii.
  //approximate visual (not semantic or phonetic) relationship between unicode and ascii characters
  //http://en.wikipedia.org/wiki/List_of_Unicode_characters
  //https://docs.google.com/spreadsheet/ccc?key=0Ah46z755j7cVdFRDM1A2YVpwa1ZYWlpJM2pQZ003M0E
  const compact = {
    '!': '¡',
    '?': '¿Ɂ',
    '"': '“”"❝❞',
    "'": '‘‛❛❜’',
    '-': '—–',
    a: 'ªÀÁÂÃÄÅàáâãäåĀāĂăĄąǍǎǞǟǠǡǺǻȀȁȂȃȦȧȺΆΑΔΛάαλАаѦѧӐӑӒӓƛæ',
    b: 'ßþƀƁƂƃƄƅɃΒβϐϦБВЪЬвъьѢѣҌҍ',
    c: '¢©ÇçĆćĈĉĊċČčƆƇƈȻȼͻͼϲϹϽϾСсєҀҁҪҫ',
    d: 'ÐĎďĐđƉƊȡƋƌ',
    e: 'ÈÉÊËèéêëĒēĔĕĖėĘęĚěƐȄȅȆȇȨȩɆɇΈΕΞΣέεξϵЀЁЕеѐёҼҽҾҿӖӗễ',
    f: 'ƑƒϜϝӺӻҒғſ',
    g: 'ĜĝĞğĠġĢģƓǤǥǦǧǴǵ',
    h: 'ĤĥĦħƕǶȞȟΉΗЂЊЋНнђћҢңҤҥҺһӉӊ',
    I: 'ÌÍÎÏ',
    i: 'ìíîïĨĩĪīĬĭĮįİıƖƗȈȉȊȋΊΐΪίιϊІЇіїi̇',
    j: 'ĴĵǰȷɈɉϳЈј',
    k: 'ĶķĸƘƙǨǩΚκЌЖКжкќҚқҜҝҞҟҠҡ',
    l: 'ĹĺĻļĽľĿŀŁłƚƪǀǏǐȴȽΙӀӏ',
    m: 'ΜϺϻМмӍӎ',
    n: 'ÑñŃńŅņŇňŉŊŋƝƞǸǹȠȵΝΠήηϞЍИЙЛПийлпѝҊҋӅӆӢӣӤӥπ',
    o: 'ÒÓÔÕÖØðòóôõöøŌōŎŏŐőƟƠơǑǒǪǫǬǭǾǿȌȍȎȏȪȫȬȭȮȯȰȱΌΘΟθοσόϕϘϙϬϴОФоѲѳӦӧӨөӪӫ',
    p: 'ƤΡρϷϸϼРрҎҏÞ',
    q: 'Ɋɋ',
    r: 'ŔŕŖŗŘřƦȐȑȒȓɌɍЃГЯгяѓҐґ',
    s: 'ŚśŜŝŞşŠšƧƨȘșȿЅѕ',
    t: 'ŢţŤťŦŧƫƬƭƮȚțȶȾΓΤτϮТт',
    u: 'ÙÚÛÜùúûüŨũŪūŬŭŮůŰűŲųƯưƱƲǓǔǕǖǗǘǙǚǛǜȔȕȖȗɄΰυϋύ',
    v: 'νѴѵѶѷ',
    w: 'ŴŵƜωώϖϢϣШЩшщѡѿ',
    x: '×ΧχϗϰХхҲҳӼӽӾӿ',
    y: 'ÝýÿŶŷŸƳƴȲȳɎɏΎΥΫγψϒϓϔЎУучўѰѱҮүҰұӮӯӰӱӲӳ',
    z: 'ŹźŻżŽžƵƶȤȥɀΖ',
  };
  //decompress data into two hashes
  const unicode = {};
  Object.keys(compact).forEach(function (k) {
    compact[k].split('').forEach(function (s) {
      unicode[s] = k;
    });
  });
  // fullwidth ascii - 'Ｈｅｌｌｏ ２０２４' to 'Hello 2024'
  for (let i = 0x21; i <= 0x7E; i += 1) {
    unicode[String.fromCharCode(i + 0xFEE0)] = String.fromCharCode(i);
  }

  // https://util.unicode.org/UnicodeJsps/list-unicodeset.jsp?a=%5Cp%7Bpunctuation%7D

  // zero-width chars
  const zeroWidth = '\u200B\u200C\u200D\uFEFF';

  // punctuation to keep at start of word - #hastag, @atmention, underscore
  // (not +4, -4, .4)
  const prePunctuation = toHash(('#@_°' + zeroWidth).split(''));

  // punctuation to keep at end of word - 88%, underscore, degrees/italian ordinal
  const postPunctuation = toHash(('%_°' + zeroWidth).split(''));

  const emoticons = toHash('<3 </3 <\\3 :^P :^p :^O :^3'.split(' '));

  var model$1 = {
    one: {
      aliases,
      abbreviations,
      prefixes: prefixes$1,
      suffixes: suffixes$2,
      prePunctuation,
      postPunctuation,
      lexicon: lexicon$2, //give this one forward
      unicode,
      emoticons
    },
  };

  const hasSlash = /\//;
  const hasDomain = /[a-z]\.[a-z]/i;
  const isMath = /[0-9]/;
  // const hasSlash = /[a-z\u00C0-\u00FF] ?\/ ?[a-z\u00C0-\u00FF]/
  // const hasApostrophe = /['’]s$/

  const addAliases = function (term, world) {
    const str = term.normal || term.text || term.machine;
    const aliases = world.model.one.aliases;
    // lookup known aliases like '&'
    if (Object.hasOwn(aliases, str)) {
      term.alias ||= [];
      term.alias.push(aliases[str]);
    }
    // support slashes as aliases
    if (hasSlash.test(str) && !hasDomain.test(str) && !isMath.test(str)) {
      const arr = str.split(hasSlash);
      // don't split urls and things
      if (arr.length <= 3) {
        arr.forEach(word => {
          word = word.trim();
          if (word !== '') {
            term.alias ||= [];
            term.alias.push(word);
          }
        });
      }
    }
    // aliases for apostrophe-s
    // if (hasApostrophe.test(str)) {
    //   let main = str.replace(hasApostrophe, '').trim()
    //   term.alias = term.alias || []
    //   term.alias.push(main)
    // }
    return term
  };

  const hasDash = /^\p{Letter}+-\p{Letter}+$/u;
  // 'machine' is a normalized form that looses human-readability
  const doMachine = function (term) {
    let str = term.implicit || term.normal || term.text;
    // remove apostrophes
    str = str.replace(/['’]s$/, '');
    str = str.replace(/s['’]$/, 's');
    //lookin'->looking (make it easier for conjugation)
    str = str.replace(/([aeiou][ktrp])in'$/, '$1ing');
    //turn re-enactment to reenactment
    if (hasDash.test(str)) {
      str = str.replace(/-/g, '');
    }
    //#tags, @mentions
    str = str.replace(/^[#@]/, '');
    if (str !== term.normal) {
      term.machine = str;
    }
  };

  // sort words by frequency
  const freq = function (view) {
    const docs = view.docs;
    const counts = Object.create(null);
    eachTerm(docs, term => {
      const word = term.machine || term.normal;
      counts[word] ??= 0;
      counts[word] += 1;
    });
    // add counts on each term
    eachTerm(docs, term => {
      term.freq = counts[term.machine || term.normal];
    });
  };

  // get all character startings in doc
  const offset = function (view) {
    let elapsed = 0;
    let index = 0;
    //start from the actual-top
    eachTerm(view.document, term => {
      term.offset = {
        index: index,
        start: elapsed + term.pre.length,
        length: term.text.length,
      };
      elapsed += term.pre.length + term.text.length + term.post.length;
      index += 1;
    });
  };

  // cheat- add the document's pointer to the terms
  const index = function (view) {
    eachTerm(view.document, (term, terms, t, n) => {
      term.index = [n, t];
    });
  };

  const wordCount = function (view) {
    let n = 0;
    eachTerm(view.docs, term => {
      //skip implicit words
      if (term.normal !== '') {
        n += 1;
        term.wordCount = n;
      }
    });
  };

  // cheat-method for a quick loop
  const termLoop = (view, fn) => eachTerm(view.docs, term => fn(term, view.world));

  const methods$3 = {
    alias: (view) => termLoop(view, addAliases),
    machine: (view) => termLoop(view, doMachine),
    normal: (view) => termLoop(view, normalize$1),
    freq,
    offset,
    index,
    wordCount,
  };

  var tokenize$2 = {
    compute: methods$3,
    methods: methods$4,
    model: model$1,
    hooks: ['alias', 'machine', 'index', 'id'],
  };

  // const plugin = function (world) {
  //   let { methods, model, parsers } = world
  //   Object.assign({}, methods, _methods)
  //   Object.assign(model, _model)
  //   methods.one.tokenize.fromString = tokenize
  //   parsers.push('normal')
  //   parsers.push('alias')
  //   parsers.push('machine')
  //   // extend View class
  //   // addMethods(View)
  // }
  // export default plugin

  // lookup last word in the type-ahead prefixes
  const typeahead$1 = function (view) {
    const prefixes = view.model.one.typeahead;
    const docs = view.docs;
    if (docs.length === 0 || Object.keys(prefixes).length === 0) {
      return
    }
    const lastTerm = docs.at(-1)?.at(-1);
    // if we've already put whitespace, end.
    if (!lastTerm || lastTerm.post) {
      return
    }
    // if we found something
    if (Object.hasOwn(prefixes, lastTerm.normal)) {
      const found = prefixes[lastTerm.normal];
      // add full-word as an implicit result
      lastTerm.implicit = found;
      lastTerm.machine = found;
      lastTerm.typeahead = true;
      // tag it, as our assumed term
      if (view.compute.preTagger) {
        view.last().unTag('*').compute(['lexicon', 'preTagger']);
      }
    }
  };

  var compute$1 = { typeahead: typeahead$1 };

  // assume any discovered prefixes
  const autoFill = function () {
    const docs = this.docs;
    if (docs.length === 0) {
      return this
    }
    const term = docs.at(-1)?.at(-1);
    if (term?.typeahead === true && term.machine) {
      term.text = term.machine;
      term.normal = term.machine;
    }
    return this
  };

  const api$6 = function (View) {
    View.prototype.autoFill = autoFill;
  };

  // generate all the possible prefixes up-front
  const getPrefixes = function (arr, opts, world) {
    let index = {};
    const collisions = [];
    const existing = world.prefixes || {};
    arr.forEach((str) => {
      str = str.toLowerCase().trim();
      let max = str.length;
      if (opts.max && max > opts.max) {
        max = opts.max;
      }
      for (let size = opts.min; size < max; size += 1) {
        const prefix = str.substring(0, size);
        // ensure prefix is not a word
        if (opts.safe && Object.hasOwn(world.model.one.lexicon, prefix)) {
          continue
        }
        // does it already exist?
        if (Object.hasOwn(existing, prefix)) {
          collisions.push(prefix);
          continue
        }
        if (Object.hasOwn(index, prefix)) {
          collisions.push(prefix);
          continue
        }
        index[prefix] = str;
      }
    });
    // merge with existing prefixes
    index = { ...existing, ...index };
    // remove ambiguous-prefixes
    collisions.forEach((str) => {
      delete index[str];
    });
    return index
  };

  const defaults = {
    safe: true,
    min: 3,
  };

  const prepare = function (words = [], opts = {}) {
    const model = this.model();
    opts = { ...defaults, ...opts };
    if (isObject(words)) {
      Object.assign(model.one.lexicon, words);
      words = Object.keys(words);
    }
    const prefixes = getPrefixes(words, opts, this.world());
    // manually combine these with any existing prefixes
    Object.keys(prefixes).forEach(str => {
      // explode any overlaps
      if (Object.hasOwn(model.one.typeahead, str)) {
        delete model.one.typeahead[str];
        return
      }
      model.one.typeahead[str] = prefixes[str];
    });
    return this
  };

  var lib = {
    typeahead: prepare
  };

  const model = {
    one: {
      typeahead: {} //set a blank key-val
    }
  };
  var typeahead = {
    model,
    api: api$6,
    lib,
    compute: compute$1,
    hooks: ['typeahead']
  };

  // order here matters
  nlp.extend(change); //0kb
  nlp.extend(output$1); //0kb
  nlp.extend(match); //10kb
  nlp.extend(pointers); //2kb
  nlp.extend(tag); //2kb
  nlp.plugin(plugin); //~6kb
  nlp.extend(tokenize$2); //7kb
  nlp.extend(freeze); //
  nlp.plugin(cache$1); //~1kb
  nlp.extend(lookup); //7kb
  nlp.extend(typeahead); //1kb
  nlp.extend(lexicon$3); //1kb
  nlp.extend(sweep); //1kb

  // generated in ./lib/lexicon
  var lexData = {
    "LastName": "true¦:上H下G中田,井F保久,倍安,内E原D口C地菊,塚大,子金,尾松,山B島A崎9嵐十五,川8月望,木7本6村5松小,林小,橋4水清,池菊,浦三,田3藤2西大,辺渡,部1野0;上,中,佐,大,小,平,水,高;服,渡,阿;伊,佐,加,安,工,後,斉,斎,近,遠;上,保久,内,前,原,吉,和,増,太,安,山,岡,岩,島,平,本,村,松,柴,森,武,池,浜,石,福,藤,西,高;大,高;中,北,吉,木,田,西,野;坂,宮,山,岡,杉,松,橋,藤;々佐,荒,鈴,青,高;中,古,吉,小,市,石,谷長;宮,山,岩;中,小,福;中,丸,小,杉,横;山,川,樋,田,谷,野;菅,藤;山,竹;今,新,松,桜,永,石,藤,酒;山,木;井,村",
    "City": "true¦:!1:#$%&()*+-./<=>?@[]^_`~:士富,くつ,勢伊,和大,幡八,京東,台仙,宿新,古名,幌札,縄沖,葉千,阪大,ほか,わあ,みす,古宮,央中,濃美,珂那,芸安,豆伊;),区37*,+,屋-,岡福,島広,崎36市0.,戸神,浜横,玉埼,/,良奈,<,谷渋,部区別特),都京,=;いらみば$,かなちたひ,き33く>,しよみ,じ?南,つむ,の32はきう,ば$,べない,>に,ま31@い,ら30りどみ,るがつ,わがか東,スプルア南,上2Z中2Y丹2X久2W亀丸,予2V井2U京2T仙2S代2R伯佐,佐2Q作美,保世佐,俣水,倉2P像宗,光2O児可,内2N出2M分大,別2L利足,前2K加草,%,北仙,十万四,南2J原2F取2E口2D[,*,吉2C名2B向日,吹笛,呂下,呉,咋羽,&2A唄美,喜久,国29土宇,坂須,坊御,垣28城27埼神,場殿御,堺,塚26#,多知,]25女八,好三,妻下,子24安浦,室根,宮23宿指,寄名,富弥,寺22尻塩,尾21屋1Z山1V岐1U岡1T島1Q崎1O嶋鹿,川1M州1K巣1J巻1I市1G布1F.,(1E平1D広帯,庄1C府1B座新,庭1A張19形山,後18御東,志17慈久,戸16所御,手15摩14敷13斐甲,斗北,方12於曽,日11早諫,旭10明豊,曲千,月大,木0Z本0Y村0X杜北,条0W来0V東0U杵臼,松0T板矢,林0S枝藤,柄足南,柏,栖0R根0Q梁高,梅青,條五,梨山,森青,槻高,樽小,橋0P次三,武山,歳千,毛宿,水0O江0N池菊,沢0M河0L治0K沼0J泉0I波0H津0F洲0E浜0D浦0C浪瑞,海0B添浦,渡0A温東,港境,湾野宜,満糸,滑常,潟新,潮八,^,瀬09燕,父08牧小07狩石,玉美小,_,理天,瑳匝,生06田01町00留都,畷條四,県山,真門,知高,石Z砂高,砺南,磐赤,社総,祢美,穂Y竈塩,立X童天,竹大,笠三,築杵,米W粟宍,総V/,置日,美U羽鳥,能飯,脇西,良T芝香,`,若宮,茂加S草天R荘本利由,萌留,萩Q<,蕨,蘇阿,蘭室,街八,表之西,西P覇那,見O角鹿,訪諏,諸小,護名,谷N~,豊三,賀M走網,越L路K辺田J進日,道I達伊,那H郡G部F郷三,都E里D野A金東,門9間8関7阜岐,阪6陀宇,附見,陽5雄武,雲出,霞朝,面箕,須4館3馬2駒生,騨飛,高1鶴舞,鷲尾,鷹三,鹿0麻嘉;山,男,鈴;妙,日;対,相2E美;函,大;加,清;南,城;大23松;!一,下;中,串,入,座,笠;長,鳴;みじふ,るきあ,下,中,交,佐05大1嬉,小,志習,日,曇安,曳羽,木串きちい,熊,玉,秦,紫筑,良富,茅,蔵武,裾,賀阿,遠,長0;!内河;!後豊;万伊,富,白網大;京,西;宇,日春,矢小,綾,黒;小,蒲;伊,恵;尾,街四;!京;姫,淡,釧;上,川;伊,佐,加,古,敦,甲,須横;ヶ鎌,刈,千小,守,富,岡,深,熊,越;久津,北,#,新,氷,治多;加,印,川,愛,湖,筑;!高;!上;!^;奈,姶;奄,能,香;常,房南;留久1D登;国,日,知;瑞,赤;明,白,釜,高,黒;大,日十;三,上,下,半,吉#,吹,和3大,太2島,成,戸,日,有,池,沼,浜,牟大,町,発新,益,磐,秋0Y竹,蓮,行,角,豊,酒,野1鉾,飯,高0;前陸,&,後豊,`;!小陽山;!陸常;十,岸;桐,相,福,羽;!苫;秩,養;清,綾;佐,船大;東,熱,西;ヶ袖,三,勝,土,松;小,居新,(,横,長,高;大,珠,野;!中,君,唐,大0宮,富,摂,更木,江,沼,海,焼,福,草,魚;!泉;丹,砺,阿;五,和;仙気,岩,魚0X鹿;今,宇;古,白;三,所,湯,滝,稲,米,花尾,藤,見岩,金;松,河寒,狛,近東,鯖;出,垂,射,清佐土;前,船,行,豊;ヶ駒,久阿,彦,東;神,鳥;小,田富,館;下,小,本二,浜,若津会,高;伊,加,国,坂,大,栗;安,朝,潮;三,西;大,田,羽;北,松,橋,洲,熊;三,厚,志,栃,茨;!張尾;向,春;多喜,枚,直,行;倉,稲;多,志;久長,取,幸,横;二,八,坂,室,平,松,水,瀬,神;合,布志;丹京,筑;名,夕;恵,真;別,大,宰太,甲,防;新,本;小,(,赤;!江近;由,調;々野,日0;四,廿;石,花;本,鴻;九0奥,甲;北,南;の紀,古加,吉,大,屋寝,市,平,掛,旭,柳,桜,桶,津0深,渋,滑,滝,_,田,砂,立,菊,豊,賀須,野吉,魚糸,鴨;中,木;ヶ0前御,%,大,宮,尼,岡,川,枕,柏,長,韮,須,高;茅,龍;ヶ鶴,三,五,児鹿,[,和宇,広1徳,昭,松0津,田江,福,糸,羽,輪,霧,高,鹿;小,東;!北,東;亀,富,延,白,盛,真,石,福,笠,藤,豊,長,静,高,鶴;土,壱;上,亀,勝,守,富,小,岡,村2松E歌和,津,流,烏M犬,狭1白,知福,福,篠波丹,郡0飯,館,高;!&;!=;!東,蔵武;-0芦,鹿;!北;七,上,八,荒,西;井藤,分国,通善,音観;一,#,大陸常,新,本,西,都宇;孫我,王八,米,逗,銚;!国四;宝,平,貝,飯;南,宇,安,小,新,稲,結,茨北,葛,見豊,賀多,都,野大;大,石;の~,南,岩;!東;桑,玉,老海;人,倉;守,山,川,浅;名,香,鳥;三,之牧,井,務各,%,塩2島1川所五,市,庄,松,柏,栗,模相,橿,田0竹,米,茂,野上;!大,小;!南;須那;周,日,江,泉,海,湖,碧,阪,阿,雲,香;備,弘,豊,越;士,江,登,紋,芦;坂,岩;川摩薩,志歌,戸瀬,稚,胎;!和,日;佐,岩,朝,鎌;伊,土,宇;八,千八,能;大,雲;岡長,東西;坂,日春,柳,桜,白,福,袋,金小,長;伊,西;佐,多,牛;伊,南;安,府,豊;北,村,潟,郡;うが@か,くさ,?;あ,たいさ,つさ南,やみ,るう;つた,びえ;ぬさ,わい;$;川,長;並杉,京文,北,],+,島豊,川3東2橋板,港,田1立足,谷0野中,飾葛,馬練,黒目;渋,田世;代千,墨,大;台,江;品,戸江,荒",
    "Country": "true¦:!1:#$%&()*+-./<=>?@[]^_`~:ルブ,トス,アニ,ガン,シー,ャシ,ンセ,フア,ェウ,ルア,バル,アグ,ーュ,ウサ,オラ,ジン,ァフ,ルベ,リマ,ラカ,ィデ,シン;ア0Kイ0I>ビ%ギ,エ0H?パ,カ0F&ト,ク0Dコ0Cゴ0B(ルラベ,@#,ス09ズーリベ,ソ[ナキ#,タルマ,ダ05チ04ツ03デ]ボーカ,ト02ドWナVネオレラエシ,ノ^UバSフバ_・ノルゴナ,ブ`Tペ~リプ・メトUボソコ,マRムナQ)リギ,ュシデラグンバ,ラPリOルJロIン9ー8国3島諸1本日,湾台,邦連0鮮朝北;アシネロクミ,国長首ブラア;クック,ルャ(マ,ン0;モロソ,ー`ナレグびよおト*ンビ0X;カニ3中,和共0米,英,韓;アビラスゴーユ旧%ドケマ,カ1ゴ0主民ゴ0;ンコ;ニ0リ+央中;ミド;-ルノ,ギ],ジRマンャミ,リ&ハ,ルペ;イ7カチバ,タ3ダ1チンゼ.,デー-ス,ナベ,ノバレ,ピリQボガ,メエイ,ャジイ/ゼア,ライ,ー0;マオ,ルメカ,レーバ;ルヨ,ース0;!南;ス0ーブ;キ1ニ0フザカ;ガ+,メクルト;ジタ,パ,ベズウ;タュ~テヒリ,ペス;グネテ3モコ;ウナ,ェ(セ,エラスイ,カスガダマ,ガ3ゴ2ジラブ,$エニド沿,ド1バツ,ー0;ェジニ,タカ,パネ,ポ&シ,モィテ東,ワボジトーコ;アクエ,/サルエ;ンモ;トルポ,ネセ;チ,マ;エズネベ,ゴGドGハサ西,マテ<;トベ,リス;ナパ,ハバ;ド0=キ;ルモ;ンサ;アイガ,イラクウ,チスレパ,ビゴェツルヘ・%スボ,ワツボ,ーガ;ャチ,ン0;イ,ラ0;ジワス,ス2^ソ,ル2ン1ー0;ジ=ニ,ポ;ィフ;イア;ソレ,プジエ,ー-ク;アヌバ,イド;イハ,ブジ;ナ2ン1ーブーバ・<ィテ0;ンア;ガウ,ラオ,ワル;カ,レグ;イス,?,ギルキ,ド/バ,バリキ,ビイネ・ー[$リクQ)Lラュ@ホ,リギイ,ロプキ0ンラフ;!北;バト・ドーダニリト,ート;ェチ,シキメ,ッロモ,ナモ,ルト;ライ,#*クル,ー0;ビンザモ,マンデ;イマャジ,リ0ンラリス;タスコ,+南,メア;ウニ,ブバンジ;<0ウラマ,タ,ネ5;ラパ,ルウ;キバGグ_ニ,シEジDチCニ8ビ5ピオチエ,モサ,リ0;ェジ3ガ2シ,タイ,ト0ベリ,マソ,ラ$1;ス0リエ;ーオ;#;イナ,.;トラ,ミナ,ラアジ>,リ1ルセ,ン0;ガ,ザ,ロコ;!ボ;アトリ,ギ2ケ,ザンタ,タ1$エ,バ0ベ7マール,メ0;.;リーモ;!=ニアプパ,道赤;アロク,セオ南;ニュチ,ハブア,ボンカ,ーョジ;ネドンイ,ル0ロ,ーレマ;ト*;ロス",
    "Noun": "true¦:!1:#$%&()*+-./<=>?:とお,いえ,さあ,ょし,動自,究研,うょ,うこ,いま,いら,じお,ばお,かお,だく,んお;0:42;々人,い4Dう45え43かな0が$,き41ぎ40く3Yけ向,こ3Xご3Wさ3Uし3Tすあ,ずみ,せ3Rたしあ,だ3Qち3Pつ3Nてっ%,と3Lな3Kぬい,ね3Jのも3Iふいさ,ぷっき,べ夕,ま3Hみ3Fめあ,もどこ,ゃ3Cやへ,&3Bらぷ天,り3Aれ切,ろ39わに,ん31ジーペ,チン30トンセーパ,ドンポ,プッコ,ム2Yリミ,ル2Wロ2Vン2Uヶ,上2T下2S中2R丼牛,乳牛,争戦,事2Q人2P今,代2O件2N任責,会2M位,低最,体2L例,供子,価物,個,倍,候気,値価,側2K傘,備設,優俳,元,兄,先,光,入収,具道,内2J円,冊,冬,出い思,分2I初最,判裁,利権,刺名,則規,前2H割,劇演,力2G(,務義,化文,北東,匹,午正,卵,去過,口2F台2E史歴,右,号2D司寿,合2C名2A向29呂風0味28和27咳,品26員24喩比,嘘,噂,噌味,回,因原,囲範,図地,国23園公,土,在現,地基,型新,域地,堂食,報情,場22塩,境環,壁,士21声,夏,外20夜1Z夢,夫,奥,女1Y妹1X妻,姉,娘,婦1W子1U字1T学1S宅住,官警,宙宇,定予,実1R客1Q室1P害1O家1N容内,密秘,察警,寺お,対,射注,尾,局便郵,屋1M山,島,川,州1L工人,左,市1K布財,師護看,席,帯携,常通,年1H床,店1G府政,度1F庫蔵冷,庭,式1E弟1D当1C形,律法,後1B徒生,心1A性18情感,想感,態状,慣習,成平,我怪,戚親,戸,所17扉,手16才,拠証,指,授教,故事,数15料14方12族家11日10旬0Z易貿,星,春,昼0時,晩0Y暖温,暦西,書0X月0W服,朝0V期時,木,末週,本0U机,村,束,来0T杯,東関,枚,果0S染感,校0Q根屋,格0P案草,械機,棟,森,業0O楽音,標目,模規,権政参,横,橋,機0N次,歌,正大,歯,歳,段0M母0L毛の髪,氏彼,民0K気0J水0氷,池0I決判,油0H治0G況状,泊,法0F波0E海,涙,済経,温気,港空,湖,湯お,源資,火,点0D為0C然自,煙,熱,爪,父0L物09玉,球地,琲珈,瓶,生07産土お,由06男,町,画05界世,畑,番04療医,発,的目,皆,皿0益利,目03相首,県,真写,着,督監,石,砂,碗茶,礼お,社会02秋,科学,秒,空,窓,章01端,符切,筆00等平,筒封,策政,箇,算予,箱,箸,節季,籍国,米,粒,糖砂,紀世,紙Z組Y絵,緒一,線幹新,績成,織組,罪X置W義V羽,者U耳,聞新,肉T肩,育教,肺,胃,背,能S脳,腕,腹0膚皮,臓心,臣大,舎田,船,色,花,茶お,草,菜野,葉R薬,虫,融金,血,行銀,術Q街,表代,袋,西関,見P親O角N計時,設施,許免,試入,詩,話,誌雑,語L説小,課,論結,識知,議決,象印,賃運,資投,質品,足,路道K身刺,車J軒,輪指,近最,通I週H道G達友,邪風,部F都首,酒0重体,量,金E鉄下地,銭,鍵,鏡眼,長D間C関玄,院B険保,陽太,階,際国,隣,隻,離距,雨,雪,雲,雷,震地,面A靴,鞄,音,頁,領統大,頭,題9顔,類8風7食6飯4館3首,馬,駅,験試,骨,高最,髪,魚,鳥2麦蕎,鼻,齢1;年,高;!き焼;書図,物博,画映,術美;ご1御;!昼,晩,朝;夕,昼,朝;!台;人,書,種;主,問,宿,話;!地,画,表;学大,病;!人,仲,分,年,日,時,期,瞬,秒,週;会,市,社,身,部;!お,年,料,税;!一,学;!海北;!今,先,来11毎;!交;!(,転自,電;!速高;単,国1本日,英,言;中,韓;!方;!両0D;会,意;手,技,美,芸;!言;才,知;!牛,筋,豚,鶏;医,学,若,記,齢高;意,講;位,装;有,無;!番;!手;!鉛;!文;!式株;!人,個,回,番,科;!順;映,計;理,自;先,学1校高;!中,大,小,留;!しと落,べ食,み2り1れ忘,動,建,果,植,生,着,荷;乗,贈;読,飲;!所;!差交;!津;憲,文,方;政,明;石,醤;!電;!天,景,病,空,電;住,国,市;!祖;値,手,階;濯洗,行飛,除掃;企,商,工,授,産,農;価,性;学1高;!中,小,等高;効,結;将,未;!見;!今,毎;!か,カ,ヵ,ヶ,今,先,来M正0毎,箇;文,科教,葉,辞;今,毎;下,中,初;!今,前,平,当,後明,明,昨J本,毎,翌;!ご;!い1え考,き生,りや,両,地,夕,見;使,言;原,材,燃,給,資,食;!回,点;!切,歌,相,転運,選;!住,務事,台,場,);女,男,能可,要1;必,重;!中,関;!以,午,最;弁0本;!兄;学入,株,業卒;!態,温,湿,程;!お,茶喫;!今,去,少,昨2来1毎,翌;!再;!一;!都;九,本;本,百八,部;!作,画,門専;災,被;!教,);!乗;事,真;大,数,文,科;文,漢,苗;の1少,帽,息,椅,菓お;女,男;主,夫;!姉;!少;!今,昨,深;!海;博,護弁;工,市,車駐;!四,外;店,社1職,議;!会;!商,製,食;令,平,昭;意,興,趣;傾,方;!仮1;平,片;場,連;!信,番,記;!舞;!人;能,電;!以,元紀,午,名;!半,気,部;!以,国;!内,外;!全,団;み飲,事理,員委,国,機,社,議,都;!事,条;年,時,現;!一,主ご,二,他,個,国外,大,恋,本,老;!火,理,知,記;!ん真,夜真,背,途;!以,地,廊;!以,売;ォウ,ト,パ,ペ;キ,ーユ;ト1ド;ッリ,ーメ2;ゴし消,ラグ1;!ロキ;イ,セ;い*び,え+,か&と,けし,さ4しゃし,ね3はご2ば1ぶんし,ゃち赤;-,か,んこ;!%,るひ,んば;.,ょき;あ3い2う#,えねお,/,なみ,<,り巡お,兄お,奥,姉お,娘,嬢お,子1客お,母お,父お,皆,者医お,那旦;お,息;/,にお;=,<;しう,後;たふ,つお,なと,ぶし久,周,祭お,辺,通,釣お;じ,っい,ば;し1ちお;いか,ん1;てじ,で;う,がて,休,痛,込1;し申,見;たあ,ま,や,るく;>,てた,べた,みの;=,がめ;かさ,#,は,?;あ,う1そ,ひ,びとひ;#,もい;!げ1し*き,ぴんえ;.,んL;だもと,に6持気;いあ,らか;み,ら知お,わ合1;い問0ち打;うぼ,っざ,とこ,なは;あ1き大,け,速,重,長,高;-;$,また,んほに;#,ね;かち,が1ぞか,多,近,遠;いだ,?;つ,ね玉;+ひ,え,さ,ゆ,んて,向;!お;う,くつ,ま1答,考;!な;こ7とん6のき,ゅ2ょ1;き,ぎゅじ;し1にうゅぎ;い2ん1;こ,せ;ま,ら;べ,ほ;っが,んぎ;かせ,けと,さや,せ2>ゅし,と1合り知,扱り取,洗手お,舞見お,違;#;くが,んせ",
    "Date": "true¦:!1:#$%:いま,いら,ょき;いととお,うFさDしとこ,すあ,たしあ,ちにEつげCてっさあ,べ夕,ん9夜8年5日4旬3晩2月1朝2末週,週0;今,先,来5毎;今,先,来4正,毎;今,毎;下,中,初;今,前,平,当,後明,明,昨2本,毎,翌;今,去,昨1来0毎,翌;!再;!一;今,昨;ね1ば0;#,んこ;$,%;$,ん4;あ0け;#;のき,ゅし0%;い1ん0;こ,せ;ま,ら",
    "Time": "true¦:中夜真,午正,夜0方夕,昼,朝;!深",
    "AmPm": "true¦午0;前,後",
    "Season": "true¦冬,夏,春,秋",
    "SuruVerb": "true¦:い0Iう0Eく0Dじ0Cとごし,のもいか,びんゅじ,ぽんさ,りうょり,わんで,ん0Aクッ09グンギョジ,ト08ブイラド,ル07ーピコ,下低,了終,争競,事06亡死,介紹,令命,供提,価評,係関,信05備準,像想,光観,入04内案,出03判批,別区,制規,刻遅,力02功成,加01動00勝優,勤出,化Z北敗,及普,可Y告報,問X善改,営W国帰,在存,売V大拡,奏演,奮興,始開,婚U存保,学T宅帰,定S対反,導指,小縮,少減,展発,席R帰復,張Q強勉,当担,待P得納,復回,心安,応対,意O慢我,慮N憶記,成M択選,拶挨,持L挙選,捕逮,援応,摘指,撃攻,敗失,文注,断判,施実,昇上,明K更変,望希,期延,束約,析分,査調,格合J案提,業I権棄,止H歩G求要,決解,活生,渉交,演出,濯洗,物F現実,理E生D産生,用C発B着到,知通,社退,票投,究研,策対,管保,約A索検,絡連,続継,練訓,置設,習9考参,職就,脱逸,致一,行8表発,見発,解理,言発,討検,設建,訳7証保,話6認確,談相,請要,論議,謝感,議会,護保,躍活,転運,較比,退引,送5造製,連関,道報,達4配心,録3長成,限制,院2除掃,障1雇解,革改,響影,頼依,験0;受,経;保,故;入,退;登,記;発,配;放,発;会,電;翻,通;実,旅,流;予,復,練;予,契;出,開;使,利,採;発,誕;修,処,整,料,管;い買,見;散,進;中,禁,防;作,卒,営,残;!不;発,説;支,維;作,完,賛,達;考,遠;注,用;招,期;主,出,緊;出,欠;決,設;入,留,見;結,離;発,販;経,運;訪,質;許,認;変,悪;感,活,移,運;参,増;入,出,努,協;外,提,輸;購,輸;受,返,送;仕,返,食;センャキ,ーメ;イバルア,ステ,ーデ;ェチ,ノ;こっけ,だうそ,て5も0;うゅち,つし;うそ,く6;そくや,たんせ,やよ,ら1;こ2ど1ゅし0ょきんべ;んれ;んう;ょり;かう0なんあ,ぱんし,めつせ,願お;ょし",
    "Pronoun": "true¦!1:#$%&(:やつ,しゃ,くし,まえ,いつ;あJおHかFきDこCしょうせい,じぶん,そCてBへいIぼく,#,わ7俺6僕,儂,其奴,吾,小生,弊社,彼5御4我2手前,此奴,私1自分,貴0;下,女,官,方,様,男,社;!たち;!々,が0等;!社;宅,社;!女,奴,等;!様;が2し,た1て,れ0;!ら,われ;%,し;!$;&,めえ;(,#;か0さま,$,み;!ん;のじょ,れ0;!ら;いら,たく,&,ら,れ,ん0前,宅;$;(,た0なた,#,んた;い,%,し",
    "Adverb": "true¦:!1:#$%&()*+-.<=>?@[]^_`~:うど,っい,とご,まあ,ちい,くい,きっ,ょじ,っけ,かい,こそ,すま,たか,だま,るま,ばし,通普,まい,んあ,いだ,ょし; 0P々時,あ&ま,い0Gう0Dか0Bが.,き0Aく08ぐ06けだるきで,<<,し04==,ず03せ#,そよお,たが>,?,(んま,つ),てWで@,とUどTにM[[,ひぜ,びKぶJめじからあ,もDやはも,ゅし$,らCり7るすく,ろ6ん4一万,体3分2変大,外1夫丈大,定の案,対絶,局結,層一,度丁,当相,応一,接直,旦一,構結,段普,然0番一,種一,約,],部全;全,突;以,意;十,大;一,大;さくた,せ^て～Dぜんぜ,た$,だんだ,どCば(,ぶ0;いず,うゅじ,た;いろい,しむ,そろそ;かっす,*3くっ2とひ,な1はや,ぱっや,びんの,ま0;あ,_;か,きい;び,ゆ;は,@;かれこ,),たしかしも,や#,わP;し4つい,て1でまくあ,に0;.,^,り&,今;し#,と,～0;にな0らK;んど;?;`,う+`;た0再;たふ,びた;々別,い5う3えま,か2き$,ぐす,たYです,どSま1~$,り0上以,主,今,実,常非,度一,当本,急,気一,特;かば,ぶし久;い,た;い,した;とんほ,ゅき,+0;い,ひ;たみ,つ;うょち,んとほ;っ0ふ,りわ,割;き,ず,も,や,ょち;え3し1つか,め0;じは,初,極;いた,#,た0決;は,果;あ,敢;);>;ま,ら8必;こす0% / く% / き%,も,少;!少;す0直っ真;!っま;%とこ,べるな,や0ょ*け,よ,らそお,早;うよ,は;っさ,どきと;なかな,に0何か;なか;お1こ0そAつふ,とうと,ど,も,ゅちっ~,+の_;!-;(;がい,た7ていた,な～0ぱ7;く5てし4に2もに1り0;&;#;た0つべ,別;っめ;-,決;たっま,全;$;々色,]",
    "Conjunction": "true¦:!1:#$%&()*+-./<=>?@[]:れそ,うそ,もと,のそ,かし,すで,いな,たま,だた,ろこ,方一,たし,んほ,けだ,いと,らな,とた,のな;いかさやそ,うぽっい,え0Pおな,か0Mが0Jく0Gし0Fずらわかかもに,そこ0E+0D-,ち0Cつか,て06で04と00どYなほ,にTはOばHびGめた,もDゃAや8ら1り0れあ%,.とる0んめんは,上&,亦,但,又,否,尚,後&,/,至乃,面反;まつ;か5がな2<1な0乍し然;ぜな,ほ,#,=;!$,そ;し1れ0;そお,恐;(,然;),だ,#;い0たか,てしま;!$,ーそ;じ0りそ;!ん0;!ふ,ほ;(,そもそ,て1でXと0どれ>,のう?,#,尤;っも,#;けわ,しにV;よお,及;え5へ4@,れ0;けな2す0;と0%;!だ;で,もさ;[,例,譬;いE[,例,譬;い3く0し*,ずま,+,ていつ,でY又,実,当本,或;し1らむし0;お,惜;も,若;るあ,或;え3くゃぎ,け2]Tび1み0%,らさ,#,故,時同と,逆;なち,因;@,並;だEまお;うSゆP;>,れ0;け),さ;*で,る0#;す1な0;$;!$,とだ;い0えうLこそ,],#,ろF=,/;つ,次;いで4さ,し2せ1っ0とりさ;?6が<,だ,よ,従,追;わあ,併;う0くか,そ;こ,そ;#;わなす,即;!も;らかだ;*,(,-,但,然;じ1ず0づ0;んかな;なお,同;)1だ,ゃじ,ろ0;こと;!$;て1.ど0ーゆて;!#;!っ;い,う0;&",
    "Adjective": "true¦:!1:#$%:もお,かし,たあ;い0;い07お06か03が02き01くZごす,さYしPすMずま,そLたKつJとふ,どひ,なFねいて,ばや,ぱっEまDむCめうゆ,#,やは,よBら9る7ろ5わ4丸,低,偉,円,凄,厚,古,味不,固,多,太,安,寒3広,弱,強,怖,悪,惨,愛可,手上,早,暑2暗,汚,浅,深,温,濃,熱,狭,甘,痛,白1眠,短,硬,細,緩,良,色黄,若,苦,荒,薄,角四,賢,赤,軽,辛0近,速,遅,遠,酷,醜,重,鈍,鋭,長,青,高,黒;!塩;!面;!し蒸;!肌;こ,よ;いき,く,し0ひ;!#;か0ず,だ,ぬ,ふ,ま,わ,明;!あ;あ,え,か0つ;!おし;!つ;さ,ざだは,ね;あ,う,せ;す,酸;いたっも,くす,た2の1ぶあ,らま0危,少;つ,詰;くょりみ,力魅;$,き;あ,き;い,か,めつ,冷;お,ほ;う,や0;!みし0;たし,親;いお,か6が5くつう,さや,ず4だた3な2のた,ほ,ま1も頼,ら0れう,ろ恐,わ疑,人大,優,厳,味美,喧,嬉,寂,忙,応相,悔,悲,惜,新,易,楽,欲,正,涼,激,珍,眩,美,苦,詳,貧,難;ずめ,%,ばす,晴素,汚;好,望;か,とお;!慌;す,ま;そい,騒;ず0懐;む,恥;いち,だ,るう,小;$,に0ひ;!み;おお,大;な,に;あ,じみ,た1ち,ら0わ,暖,温,細;わや,柔;!%;あ,お,と;!わか",
    "AdverbialParticle": "true¦:いら2か1けだ,つず,ど0らや,りかば;な,ほ;と,んな;く,ぐ",
    "NaAdjective": "true¦:々色,いNうLかIきGくどこ,こんが,ずFせ幸,たへ,ちEつCぶFまひ,めじま,りんべ,んB事A価高,便不,全9切8別特,利便,剣真,単簡,名有,固頑,変,夫丈,安不,寧丁,常7康健,当適,心熱,念残,意得,手6敵素,料無,暇,楽,気元,派立,独孤,理無,的5目4直3確正,能可2要1険危,雑複,鮮新,麗0;奇,綺;必,重;!不;正,素;面真,駄;交社,力魅,均平;上,下,苦;正,異;大,親,適;安,完;大,見;けき,せ1ぜんあ,たんか,ねんざ,へ,盛;ざくふ,せ0;んし;もねかお,持金お;うょじ;す,て0んげ,好7;うこゃし,くょりみ,す,んきいへ;うこ,ずし,や1ら0確,豊,静;めな,明,滑;ぎに,ざあ,賑,鮮;ょじい0ようゅじ;!せ;らき,れき,わいさ,嫌0幸;!大",
    "Expression": "true¦!1:#$%&()*+-./<=>?@[:まあ,ーい,ただ,ゃー,もし,ハッ,モシ,馳走,ーン,しょ,うん,いた,なら,りゃ,いえ,きま,かん;あ0Vい0Tう0Qえ0Mお0Fきゃ0Eぎ0Bぐふ0Aげっ,こ05ご02さ00ざ#みろ,じゃ0UすYそX%いまWどRなNねぇ,はMひ&,ふLへIほHまG((,やFよAわ9ア7ウ6オヤスミ,ガ5キャ4コンニチワ,ゴメン,サヨナラ,デヘヘ,トホホ,))ハ,バカヤロー,ヒヒヒ,フ3メリークリスマス,**,ヤ2ヨロシク,ワ1南無,嗚呼,御0有難う;意,+0H;ァー,ーッ;ダー,ッター,レヤレ;ェ1ムフム;ッ,ー;-;ヒャー,-,～ン;ッ0ハハ,リガトウ;カンベー,プップ～;ぁYあ,っ,んわん,$;い3う2お,くも#,し1っ0ーし;こら2しゃ;っ,ゃ;こそ,し;.;ぁ,あ,れやれ;ぁ,あR;う,んと;え1ー0;え,っ;え,ッ,ー;/,ふふ,むふむ,ん,ーん;い,じめ8っ,てな,$;あ2む,るほど,ん0;てこった,と0;!#,もはや;に,んだ;う2っこい1れどれ,ー0;ぞ,も;!.;<し0ぞ,も;まして;!ッ;う,らそら,れ;い0まん,み0ん0;ません;ぁ,あ7てと,よ0らば;う=,=;きげんEくろうさん,ちそうFっつぁん,めん1苦労さ0+F;ま,ん;!くだGなG;ら3>2れこれ,ん0;にち0ばん0;は,わ;!ー;!ぁ;!っ;ゃ1ょ0;!い,ぎょ;あ,ふん;あ,ー;!い,ぉ,お,かえり4ぎ3そまつ2っ,つかれ様,は1めでとう,や0$,早う,疲れ2粗末2;!すみ3っ;よう;さま,様;&;!な0;さい;え2っ1ー0;っ0と,ッ;!と;!い;/,ふ1わ,ん,ー0;む,ん;!っ,ふ;?,え?,%@す,や0ーえ;ぁ,あ,ー;ぁ,あ,<,[6@へん,っ5のー,ら4り1れ0ーあ;!よあれよ,れ,ー;がと1ゃ0;!>;!う;!ッ,ー;![べー;!べ",
    "Value": "true¦〇,いつつ,ここのつ,とお,ななつ,ひとつ,ふたつ,み1む1や1よ1一0七0万,三0九0二0五0京,仟,伍,何,佰,億,兆,八0六0十,千,参,四0壱,弐,拾,捌,漆,玖,百,肆,萬,陸,零;!つ;っつ",
    "WeekDay": "true¦土0日0月0木0水0火0金0;曜日",
    "Godan": "true¦:!1:#$%&():えか,ゃし,っ引,なつ,い言,り取;う0Qく0Lぐ0Iす03つ01ぬ00ぶXむRる0;あ,いPう,#,おと,かOがNぎMくLぐな,けKこJさIざHしGじFせあ,たわ,ち,つ,とEどDなCねひ,のBは,ばAふ,ぶか,へ,べ$,ほ,ぼの,ま9むね,め温,も8$っ7や,よ,わ5ク4ググ,ス3ズバ,ドョキ,パンテ,ビビ,ブ2ベス,ボサ,マハ,モ1乗,仰,作,侍,偽,光,入,切,削,劣,去,参,取,叱,喋,回,困,在,塗,売,太,守,実,寄,帰,座,張0怒,戻,振,捻,掘,探,握,撮,散,断,曇,有,残,殴,治,消魂,減,渡,湿,滑,焦,登,直,眠,知,祈,祭,練,縋,縛,罵,耽,腐,至,茂,蘇,行流,被,要,覆,触,誇,語,誤,談冗,謝,譲,走,踊,蹴,返,送0R通,遣,遮,配,釣,降,限,陥,頼,飾,鳴,黙,齧;!%,威,見,頑;ハ,メ;ダ,ラト;ィデ,ミ;ニパ,パ;お,か0さ,す,つい,ま,変,終,関;!か;お,らい;く,ま;き,こ,じは,だ,つあ,と,固,始,広,強,暖,止,決,泊,閉,集,静,高;し,んが;!い,み;!く無,異,重;お,も;!お,ふ;か,ま,混;!は;か,ご;く,だく,な,下,為;お,の,起;かい追,ふ;お,つ;か,脂;し欲,&,ま,上,下,嫌,広,怖,愛可,曲,群,転;か,し,つ見,ひ,わ,儲,分,助,掛;は,ま;う,か4こ,し3す2ぢち,つ,の1やな,よ,企,休,住,刻,励,包,含,噛,囲,好,富,恨,悩,憎,挟,掴,望,染馴,止,沈,涼,済,生,産,畳,痛,盗,眩,睨,積,組,縮,読,踏,込0進,霞,頼,飲;!し申;!こ,た;!す,や;悲,惜,楽,苦;!つ;か浮,けさ,こ1すむ,そあ,と,なま,よ,ら0ろこ,並,及,叫,呼,喜,学,忍,結,転,遊,運,選,飛;え,な;は,ろよ;し,死;う,た,だそ,ま,も,保,勝,建,待,打,持,立0経,育;!役,目;#,おDかCがさ,くBけ,こ起,ご過,たAだ,つう,と落,なは,ば9ぼ滅,ま励,めし,や8ら7ろ6倒,做見,写,出3刺,増,壊,外,崩,干,志,戻,押,探,残,殺,污,治,消,渡,熟,現,直,示,移,蒸,表2試,話,貸,越1足,返0逃見,通,隠,離,騙;!り繰;!%;!(;!い1び0);呼,飛;思,言;お,下,降;ふ(,凝,暮,枯,減,漏,鳴;ふ,冷,増,生;喜,飛蹴;わ,満;な,失,無;!め仄,や冷,乾,沸,溶,負;!な;せ1そ0&,ぬ,よお,わさ,仰,剥,嗅,急,担,次,注,泳,稼,継,脱,防,騒;い,そ;か,ふ;あ,い,お,か,がみ,き,ごう,さ,だ,つ3づ2な,は,ひ,ふ,ま,や,ら1るあ,乾,付気,傾,働,効,動,吹,咲,好,導,就,届,履,巻,引,弾,往,抜,抱,招,描,敷,書,歩,沸,泣,焼,着0砕,磨,空,突,続,置,聞,行,解,説口,輝,逝,開,響,頂,驚,鳴;!ち落;たは,ひ;つ,基;!い思;あ,い,か7がち,す,そさ,たう,だつて,な行,まし,もお,よ6ら5わ味,乞,争,会4伝手,伴,使,匂,合3吸,商,問,庇,従,思,憩,払,扱2拾,揃,救,構,歌,沿,洗,添,潤,狂,疑,祝,笑,縫,習1舞,補,襲,言,誘,請,貰,買,賄,迷,追,這,通,違0遣気,適,遭,酔,願,飼;!い食,間;!見;!);!き付,し話,に間,り知;!出;あ,な,も,わ;か,ま;!つ,向",
    "IrregularVerb": "true¦:る0;く,す0来,為;!反,察,対,属,愛,接,発,称,要,達,適,関",
    "Ichidan": "true¦:denifednu,る0;い0Aえ03き02ぎ01けVげUじSせPぜOちNてMで,に,ねLびKべHみ,めFりEれ3ケ2テモ,レ1似0出,寝,居,得,来出,煮,着,経,見;!真;キ,ズ,バ,ブ;イ,ウ,コ,ボ;い,う,お9か8が7き,く6ぐす,ごよ,し,すわ,ず5そお,つ,な4ぬ,は,ふ3ほ,ま2も,わ1倒,優,入0切,別,取,呉,壊,売,外,崩,忘,恐,惚,慣,折,揺,晴,暮,枯,汚,流,溢,漏,濡,現,疲,知,触,訪,逃,連,遅,隠,離;!け受;こ,らあ;う,生;!あ;!は;く,とお;!か;な,の;!つ,わ,分;!た;お,か,た,借,足,降;う,かた,がな,き,さ,し,じは,すす,せ,ださ,つあ,と0な,ほ,や,よつ,らきあ,わよ,冷,努,勤,占,固,埋,始,定,広,弱,強,慰,戒,攻,止,求,決,眺,締,舐,虐,褒,覚,認,諦,責,辞,進,閉,集,高;!つ,み,も;か1た,の,ら0並,比,調,述,食;く,し,な;う,浮;あ,伸,帯,延,浴,滅,綻,詫,錆;!さか,ずた,兼,委,尋,束,訪,跳,重;あ,す,た,だそ,企,建,当,慌,捨,果,立,育;お,落;ま,交,混;かま,の,ま1み,や,よ,ら0わ合い問,乗,任,伏,寄,痩,臥,見,載;し,知;し苦,済;ん0信,命,存,応,恥,感,案,演,生,禁,論,講,転,通;か,し;あ,さ,つ,と,な,に,ま,ろひ,上,下,告,妨,広,投,挙,掲,曲,焦,逃,遂;あ,う,か4さ,つ3づたか,と,どと,ま,わ,付2儲,分,助,受1届,怠,抜,掛0明,溶,点,焼,生,続,老,解,負,避,長,開;!腰;!き引;!片;!い言,傷,見;!で,出;す,過;!お,で,尽,生,起,飽;!か5がんか,き,こ4ささ,しお,ぞか,た3は,ふ,ぼお,も,るふ,わく,与,伝,使,備,冷,加,増,変,抑,抱,拵,揃,換1支,教,数,替0構,消,燃,甘,生,答,考,蓄,見,覚,訴,越,迎,違間,鍛,震;!着;!い言,り0着;乗,取;あ,こ,つ;!き,聞;か,つ,む;!報,強,悔,用,老",
    "Determiner": "true¦:の0;あ,こ,そ",
    "CaseParticle": "true¦:が,で0と,に,へ,や,らか,りよ,を;!ま",
    "ConjunctiveParticle": "true¦け2し,た1つつ,て3ながら,の0ば;で,に;ら,り;ど,れど0;!も",
    "TopicParticle": "true¦:えさ,かし,そこ,は,も0らな;!で",
    "SentenceParticle": "true¦か2さ,ぜ,ぞ,な1ね0のか,ものか,よ,わ;!え;!あ;!しら,な",
    "Era": "true¦:前元紀,和0成平,暦西,正大,治明;令,昭",
    "AdnominalParticle": "true¦の"
  };

  /* eslint-disable no-empty */
  const BASE = 36;
  const seq = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  const cache = seq.split('').reduce(function (h, c, i) {
    h[c] = i;
    return h
  }, {});

  // 0, 1, 2, ..., A, B, C, ..., 00, 01, ... AA, AB, AC, ..., AAA, AAB, ...
  const toAlphaCode = function (n) {
    if (seq[n] !== undefined) {
      return seq[n]
    }
    let places = 1;
    let range = BASE;
    let s = '';
    for (; n >= range; n -= range, places++, range *= BASE) {}
    for (; places > 0; places--) {
      const d = n % BASE;
      s = String.fromCharCode((d < 10 ? 48 : 55) + d) + s;
      n = (n - d) / BASE;
    }
    return s
  };

  const fromAlphaCode = function (s) {
    if (cache[s] !== undefined) {
      return cache[s]
    }
    let n = 0;
    let places = 1;
    let range = BASE;
    let pow = 1;
    for (; places < s.length; n += range, places++, range *= BASE) {}
    for (let i = s.length - 1; i >= 0; i--, pow *= BASE) {
      let d = s.charCodeAt(i) - 48;
      if (d > 10) {
        d -= 7;
      }
      n += d * pow;
    }
    return n
  };

  var encoding = {
    toAlphaCode,
    fromAlphaCode
  };

  const symbols = function (t) {
    const reSymbol = /^([0-9A-Z]+):([0-9A-Z]+)$/;
    for (let i = 0; i < t.nodes.length; i++) {
      if (!t.nodes[i].includes(':')) {
        break
      }
      const m = reSymbol.exec(t.nodes[i]);
      if (!m || m[0].length !== t.nodes[i].length || encoding.fromAlphaCode(m[1]) !== i) {
        throw new SyntaxError('Invalid efrt packed data: symbol definition')
      }
      t.syms.push(encoding.fromAlphaCode(m[2]));
    }
    t.symCount = t.syms.length;
    t.nodes = t.nodes.slice(t.symCount);
    if (t.nodes.length === 0 || t.syms.some((index) => !Number.isSafeInteger(index) || index >= t.nodes.length)) {
      throw new SyntaxError('Invalid efrt packed data: symbol target')
    }
  };

  const unescapeLabel = function (text) {
    return text.replace(/\\([\s\S]|$)/g, (match, char) => {
      if (char === '\\') {
        return '\\'
      }
      if (char >= 'a' && char <= 'j') {
        return String(char.charCodeAt(0) - 97)
      }
      throw new SyntaxError('Invalid efrt packed data: label escape')
    })
  };

  const dictionary = function (trie) {
    if (!trie.nodes[0].startsWith('!1:')) {
      return
    }
    const header = trie.nodes.shift().split(':');
    const tokens = Array.from(header[1]);
    const fragments = (header[2] || '').split(',');
    if (header.length !== 3 || tokens.length === 0 || tokens.length !== fragments.length ||
      new Set(tokens).size !== tokens.length || trie.nodes.length === 0 ||
      tokens.some((token) => token.length !== 1 || token.charCodeAt(0) < 33 ||
        token.charCodeAt(0) > 126 || /[A-Z0-9,;!:|]/i.test(token) ||
        (trie.versioned && token === '\\')) ||
      fragments.some((text) => !text || /[A-Z0-9,;!:|¦]/.test(text))) {
      throw new SyntaxError('Invalid efrt packed data: fragment dictionary')
    }
    trie.dictionary = Object.create(null);
    for (let i = 0; i < tokens.length; i++) {
      trie.dictionary[tokens[i]] = trie.versioned ? unescapeLabel(fragments[i]) : fragments[i];
    }
  };

  // References are either absolute (symbol) or relative (1 - based)
  const indexFromRef = function (trie, ref, index) {
    const dnode = encoding.fromAlphaCode(ref);
    const target = dnode < trie.symCount ? trie.syms[dnode] : index + dnode + 1 - trie.symCount;
    // The encoder emits nodes in topological order. Every edge must point
    // forward, which also rules out cycles before expansion starts.
    if (!Number.isSafeInteger(target) || target <= index || target >= trie.nodes.length) {
      throw new SyntaxError('Invalid efrt packed data: node reference')
    }
    return target
  };

  const parseNodes = function (trie) {
    return trie.nodes.map((node, index) => {
      if (node === '' && trie.nodes.length !== 1) {
        throw new SyntaxError('Invalid efrt packed data: empty node')
      }
      const terminal = node[0] === '!';
      const body = terminal ? node.slice(1) : node;
      const edges = [];
      // Match only at the current offset. Searching later positions would
      // repeatedly rescan a long malformed fragment before rejecting it.
      const token = /([^A-Z0-9,;!:|¦]+)([A-Z0-9]+|,|$)/y;
      for (let offset = 0; offset < body.length; offset = token.lastIndex) {
        const match = token.exec(body);
        if (!match || match.index !== offset || (match[2] === ',' && token.lastIndex === body.length)) {
          throw new SyntaxError('Invalid efrt packed data: node syntax')
        }
        const ref = match[2];
        const label = trie.versioned ? unescapeLabel(match[1]) : match[1];
        const text = trie.dictionary ? Array.from(label,
          (char) => trie.dictionary[char] || char).join('') : label;
        edges.push({
          text,
          target: ref === '' || ref === ',' ? -1 : indexFromRef(trie, ref, index)
        });
      }
      return { terminal, edges }
    })
  };

  const toArray = function (trie) {
    const nodes = parseNodes(trie);
    const all = [];
    const stack = [{ index: 0, pref: '', edge: -1 }];
    for (; stack.length > 0;) {
      const frame = stack[stack.length - 1];
      const node = nodes[frame.index];
      if (frame.edge === -1) {
        if (node.terminal) {
          all.push(frame.pref);
        }
        frame.edge = 0;
      }
      if (frame.edge === node.edges.length) {
        stack.pop();
        continue
      }
      const edge = node.edges[frame.edge++];
      const word = frame.pref + edge.text;
      if (edge.target === -1) {
        all.push(word);
      } else {
        stack.push({ index: edge.target, pref: word, edge: -1 });
      }
    }
    return all
  };

  //PackedTrie - Trie traversal of the Trie packed-string representation.
  const unpack$1 = function (str, versioned = false) {
    const trie = {
      nodes: str.split(';'),
      syms: [],
      symCount: 0,
      versioned
    };
    dictionary(trie);
    //process symbols, if they have them
    if (str.match(':')) {
      symbols(trie);
    }
    return toArray(trie)
  };

  const unpack = function (str) {
    if (str === '' || str === null || str === undefined) {
      return {}
    }
    if (typeof str !== 'string') {
      throw new TypeError('efrt unpack expects a string')
    }
    //turn the weird string into a key-value object again
    const obj = str.split('|').reduce((h, s) => {
      const arr = s.split('¦');
      if (arr.length !== 2 || Object.prototype.hasOwnProperty.call(h, arr[0])) {
        throw new SyntaxError('Invalid efrt packed data: category separator or duplicate category')
      }
      h[arr[0]] = arr[1];
      return h
    }, Object.create(null));
    const all = {};
    Object.keys(obj).forEach(function (cat) {
      let data = obj[cat];
      const versioned = data.startsWith('!2;');
      if (versioned) {
        data = data.slice(3);
        if (!data || data === ':') {
          throw new SyntaxError('Invalid efrt packed data: missing versioned trie')
        }
      }
      const reversed = data[0] === ':';
      const arr = unpack$1(reversed ? data.slice(1) : data, versioned);
      //special case, for botched-boolean
      if (cat === 'true') {
        cat = true;
      }
      for (let i = 0; i < arr.length; i++) {
        const k = reversed ? Array.from(arr[i]).reverse().join('') : arr[i];
        if (Object.prototype.hasOwnProperty.call(all, k)) {
          if (Array.isArray(all[k]) === false) {
            if (all[k] !== cat) {
              all[k] = [all[k], cat];
            }
          } else if (!all[k].includes(cat)) {
            all[k].push(cat);
          }
        } else {
          Object.defineProperty(all, k, {
            value: cat,
            writable: true,
            enumerable: true,
            configurable: true
          });
        }
      }
    });
    return all
  };

  // vowel-row transforms for godan (五段) verbs
  // the dictionary-form's final kana tells us the row, and each
  // grammatical 'base' (活用形) shifts it to a different vowel

  // 未然形 - the 'a' row (takes ない, れる, せる)
  const aRow = {
    'う': 'わ', 'く': 'か', 'ぐ': 'が', 'す': 'さ', 'つ': 'た',
    'ぬ': 'な', 'ぶ': 'ば', 'む': 'ま', 'る': 'ら',
  };
  // 連用形 - the 'i' row (takes ます, たい, ながら) - also the 'masu-stem'
  const iRow = {
    'う': 'い', 'く': 'き', 'ぐ': 'ぎ', 'す': 'し', 'つ': 'ち',
    'ぬ': 'に', 'ぶ': 'び', 'む': 'み', 'る': 'り',
  };
  // 仮定形/命令形 - the 'e' row (takes ば, る for potential)
  const eRow = {
    'う': 'え', 'く': 'け', 'ぐ': 'げ', 'す': 'せ', 'つ': 'て',
    'ぬ': 'ね', 'ぶ': 'べ', 'む': 'め', 'る': 'れ',
  };
  // 意向形 - the 'o' row (takes う for volitional)
  const oRow = {
    'う': 'お', 'く': 'こ', 'ぐ': 'ご', 'す': 'そ', 'つ': 'と',
    'ぬ': 'の', 'ぶ': 'ぼ', 'む': 'も', 'る': 'ろ',
  };
  // 音便 - the sound-change used by the て/た forms
  const teRow = {
    'う': 'って', 'つ': 'って', 'る': 'って',
    'ぬ': 'んで', 'ぶ': 'んで', 'む': 'んで',
    'く': 'いて', 'ぐ': 'いで', 'す': 'して',
  };

  // kana that can precede る in an ichidan verb (the i-row and e-row)
  const iRowKana = new Set('いきしちにひみりぎじぢびぴ'.split(''));
  const eRowKana = new Set('えけせてねへめれげぜでべぺ'.split(''));

  const godanEnding = new Set('うくぐすつぬぶむる'.split(''));

  // -る verbs are genuinely ambiguous: 帰る is godan, but 変える is ichidan.
  // when the stem is spelled in kanji the vowel is hidden, so we need word-lists.

  // 一段 verbs the vowel-heuristic can't see (kanji sits right before the る)
  const ichidan = `見る 着る 似る 煮る 干る 射る 鋳る 居る 出る 得る 経る 寝る
  生きる 起きる 過ぎる 落ちる 尽きる 飽きる 降りる 借りる 足りる 浴びる 滅びる 錆びる
  感じる 信じる 禁じる 命じる 応じる 通じる 生じる 存じる 論じる 演じる 転じる 案じる 講じる 恥じる
  老いる 用いる 報いる 強いる 悔いる 延びる 伸びる 帯びる 詫びる 綻びる 懲びる 出来る
  みる きる にる でる える ねる いる いきる おきる すぎる おちる おりる かりる たりる あびる`.split(/\s+/);

  // 五段 verbs that *look* ichidan (an i/e-row kana sits before the る) but aren't.
  // mostly matters for the kana spellings - kanji spellings already default to godan.
  const godanRu = `帰る 返る 入る 要る 走る 知る 切る 限る 減る 練る 照る 滑る 握る 焦る
  脂ぎる 覆る 遮る 罵る 湿る 茂る 参る 交じる 混じる 陥る 侮る 嘲る 憚る 滾る 捻る 抓る 契る 齧る
  喋る 縋る 蘇る 甦る 詰る 罷る 迸る 阿る 熱る 散る 蹴る 耽る ふける
  かえる はいる はしる しる きる かぎる へる ねる てる すべる にぎる あせる ちる
  まじる しゃべる かじる ひねる くつがえる さえぎる ののしる しめる しげる まいる おちいる
  あなどる あざける はばかる なじる まかる ほとばしる ほてる ちぎる よみがえる すがる つねる
  たぎる おもねる いじる ける よぎる まざる ねじる
  打ち切る 思い切る 張り切る 立ち返る 生き返る 寝返る 立ち入る 押し入る 気に入る 見入る 恐れ入る`
    .split(/\s+/).filter(w => /る$/.test(w));

  const isIchidan = new Set(ichidan.filter(w => /る$/.test(w)));
  const isGodanRu = new Set(godanRu);

  // verbs with a paradigm of their own
  const irregular$1 = {
    'する': 'suru',
    '為る': 'suru',
    'くる': 'kuru',
    '来る': 'kuru',
    'ある': 'aru',
    '有る': 'aru',
    '在る': 'aru',
    '行く': 'iku',
    'いく': 'iku',
    '逝く': 'iku',
    '往く': 'iku',
    '問う': 'ou',
    '請う': 'ou',
    '乞う': 'ou',
    '下さる': 'aru5',
    'くださる': 'aru5',
    'なさる': 'aru5',
    '為さる': 'aru5',
    'おっしゃる': 'aru5',
    '仰る': 'aru5',
    'いらっしゃる': 'aru5',
    'ござる': 'aru5',
    '御座る': 'aru5',
  };

  /** which conjugation-family does this dictionary-form belong to? */
  const verbClass = function (dict, hint) {
    // an irregular is irregular even when the word-list calls it godan - 行く
    // is listed as a godan verb but its て-form is 行って, not 行いて
    if (irregular$1[dict]) {
      return irregular$1[dict]
    }
    if (hint === 'Ichidan' || hint === 'Godan') {
      return hint.toLowerCase()
    }
    // an explicit listing beats any compound-guess - 出来る ends in 来る but is
    // an ordinary ichidan verb, not a compound of 来る
    if (isIchidan.has(dict)) {
      return 'ichidan'
    }
    // -する compounds, like 勉強する
    if (dict.length > 2 && dict.endsWith('する')) {
      return 'suru'
    }
    // -来る compounds are always て-form + 来る: 持って来る, やって来る
    if (dict.length > 3 && /[てで](来る|くる)$/.test(dict)) {
      return 'kuru'
    }
    const last = dict[dict.length - 1];
    if (!godanEnding.has(last)) {
      return null // not a shape we can conjugate
    }
    if (last !== 'る') {
      return 'godan' // う/く/ぐ/す/つ/ぬ/ぶ/む are unambiguous
    }
    if (isIchidan.has(dict)) {
      return 'ichidan'
    }
    if (isGodanRu.has(dict)) {
      return 'godan'
    }
    // derived stems keep their ichidan shape - 食べさせる, 読まれる, 書ける
    if (/(せる|させる|れる|られる)$/.test(dict) && dict.length > 2) {
      return 'ichidan'
    }
    const before = dict[dict.length - 2];
    // an i-row or e-row kana before る is a good ichidan signal
    if (iRowKana.has(before) || eRowKana.has(before)) {
      return 'ichidan'
    }
    // ..otherwise assume godan, the larger class
    return 'godan'
  };

  // the five 'bases' every japanese verb form is built out of.
  // get these right and every suffix falls out of them.
  const toBases = function (dict, cls) {
    const stem = dict.slice(0, -1);
    const last = dict[dict.length - 1];
    switch (cls) {
      case 'godan':
        return {
          negStem: stem + aRow[last],   // 未然形 - 書か
          stem: stem + iRow[last],      // 連用形 - 書き
          cond: stem + eRow[last],      // 仮定形 - 書け
          imper: stem + eRow[last],     // 命令形 - 書け
          volit: stem + oRow[last] + 'う', // 意向形 - 書こう
          te: stem + teRow[last],       // て形   - 書いて
          potential: stem + eRow[last] + 'る',
          passive: stem + aRow[last] + 'れる',
          causative: stem + aRow[last] + 'せる',
        }
      case 'ichidan': {
        const s = dict.slice(0, -1); // 食べ
        // くれる is the one ichidan verb with a bare imperative - くれ, not くれろ
        const imper = /(呉れる|くれる)$/.test(dict) ? s : s + 'ろ';
        return {
          negStem: s, stem: s, cond: s + 'れ', imper: imper,
          volit: s + 'よう', te: s + 'て',
          potential: s + 'られる', passive: s + 'られる', causative: s + 'させる',
        }
      }
      case 'suru': {
        const pre = dict.slice(0, -2); // 勉強
        return {
          negStem: pre + 'し', stem: pre + 'し', cond: pre + 'すれ', imper: pre + 'しろ',
          volit: pre + 'しよう', te: pre + 'して',
          potential: pre === '' ? 'できる' : pre + 'できる',
          passive: pre + 'される', causative: pre + 'させる',
        }
      }
      case 'kuru': {
        const pre = dict.slice(0, -2);
        const kana = dict.endsWith('くる');
        const ko = kana ? 'こ' : '来';
        const ki = kana ? 'き' : '来';
        const ku = kana ? 'く' : '来';
        return {
          negStem: pre + ko, stem: pre + ki, cond: pre + ku + 'れ', imper: pre + ko + 'い',
          volit: pre + ko + 'よう', te: pre + ki + 'て',
          potential: pre + ko + 'られる', passive: pre + ko + 'られる', causative: pre + ko + 'させる',
        }
      }
      case 'aru': {
        const s = dict.slice(0, -1); // あ / 有 / 在
        return {
          negStem: null, // ある has no 未然形 - its negative is just ない
          stem: s + 'り', cond: s + 'れ', imper: s + 'れ', volit: s + 'ろう', te: s + 'って',
          potential: s + 'れる', passive: s + 'られる', causative: s + 'らせる',
        }
      }
      case 'iku': { // 行く takes って, not the regular いて
        const s = dict.slice(0, -1);
        return {
          negStem: s + 'か', stem: s + 'き', cond: s + 'け', imper: s + 'け', volit: s + 'こう',
          te: s + 'って',
          potential: s + 'ける', passive: s + 'かれる', causative: s + 'かせる',
        }
      }
      case 'ou': { // 問う/請う keep うて rather than って
        const s = dict.slice(0, -1);
        return {
          negStem: s + 'わ', stem: s + 'い', cond: s + 'え', imper: s + 'え', volit: s + 'おう',
          te: s + 'うて',
          potential: s + 'える', passive: s + 'われる', causative: s + 'わせる',
        }
      }
      case 'aru5': { // くださる/なさる - godan, but the masu-stem drops the り
        const s = dict.slice(0, -1);
        return {
          negStem: s + 'ら', stem: s + 'い', cond: s + 'れ', imper: s + 'い', volit: s + 'ろう',
          te: s + 'って',
          potential: s + 'れる', passive: s + 'られる', causative: s + 'らせる',
        }
      }
      default:
        return null
    }
  };

  // て → た,  で → だ
  const teToTa = (te) => te.replace(/て$/, 'た').replace(/で$/, 'だ');

  /** produce the full paradigm of a dictionary-form verb */
  const conjugate$1 = function (dict, hint) {
    const cls = verbClass(dict, hint);
    if (!cls) {
      return null
    }
    const b = toBases(dict, cls);
    if (!b) {
      return null
    }
    // ある is the one verb whose plain negative isn't built on a 未然形
    const negative = b.negStem === null ? 'ない' : b.negStem + 'ない';
    const pastNegative = b.negStem === null ? 'なかった' : b.negStem + 'なかった';
    const te = b.te;
    const past = teToTa(te);

    return {
      class: cls,
      Infinitive: dict,               // 辞書形 - 書く
      Stem: b.stem,                   // 連用形 - 書き
      PresentTense: dict,
      PastTense: past,                // 書いた
      Negative: negative,             // 書かない
      PastNegative: pastNegative,     // 書かなかった
      Gerund: te,                     // 書いて  (て形)
      NegativeGerund: b.negStem === null ? 'なくて' : b.negStem + 'なくて',
      Polite: b.stem + 'ます',         // 書きます
      PolitePast: b.stem + 'ました',    // 書きました
      PoliteNegative: b.stem + 'ません', // 書きません
      PolitePastNegative: b.stem + 'ませんでした',
      PoliteVolitional: b.stem + 'ましょう',
      Imperative: b.imper,            // 書け
      NegativeImperative: dict + 'な', // 書くな
      PoliteImperative: te + 'ください',
      Volitional: b.volit,            // 書こう
      Potential: b.potential,         // 書ける
      Passive: b.passive,             // 書かれる
      Causative: b.causative,         // 書かせる
      CausativePassive: b.causative.replace(/せる$/, 'せられる'),
      Conditional: past + 'ら',        // 書いたら (たら)
      Provisional: b.cond + 'ば',      // 書けば  (ば)
      Progressive: te + 'いる',        // 書いている
      ProgressivePolite: te + 'います',
      PastProgressive: te + 'いた',
      Desire: b.stem + 'たい',          // 書きたい
      Representative: past + 'り',      // 書いたり
      Presumptive: dict + 'だろう',
      Continuative: b.stem + 'ながら',   // 書きながら
    }
  };

  // い-adjectives inflect for tense and polarity - they are not 'just adjectives'.
  // 高い → 高くない → 高かった → 高くなかった.  the copula does not carry that tense.

  // いい/良い is the one truly irregular い-adjective - it inflects as よい
  const irregularStem = { 'いい': 'よ', '良い': '良', 'よい': 'よ' };

  const conjugateAdjective = function (word) {
    if (!word || !word.endsWith('い') || word.length < 2) {
      return null
    }
    const stem = irregularStem[word] !== undefined ? irregularStem[word] : word.slice(0, -1);
    return {
      Infinitive: word,               // 高い
      PresentTense: word,
      Negative: stem + 'くない',       // 高くない
      PastTense: stem + 'かった',      // 高かった
      PastNegative: stem + 'くなかった', // 高くなかった
      Gerund: stem + 'くて',           // 高くて
      Adverb: stem + 'く',             // 高く
      Provisional: stem + 'ければ',     // 高ければ
      Presumptive: stem + 'かろう',
      Polite: word + 'です',
      PolitePast: stem + 'かったです',
      PoliteNegative: stem + 'くないです',
      Superlative: stem + 'すぎる',     // 高すぎる
      Impression: stem + 'そう',        // 高そう
      Nominal: stem + 'さ',             // 高さ
    }
  };

  // な-adjectives (形容動詞) are stored bare - 静か - and inflect with the copula
  const conjugateNaAdjective = function (word) {
    if (!word) {
      return null
    }
    return {
      Infinitive: word,
      Adnominal: word + 'な',           // 静かな
      PresentTense: word + 'だ',        // 静かだ
      Negative: word + 'じゃない',       // 静かじゃない
      PastTense: word + 'だった',        // 静かだった
      PastNegative: word + 'じゃなかった',
      Gerund: word + 'で',              // 静かで
      Adverb: word + 'に',              // 静かに
      Polite: word + 'です',
      PolitePast: word + 'でした',
      PoliteNegative: word + 'じゃありません',
      Provisional: word + 'なら',
    }
  };

  // the copula - だ, です, である - is an irregular paradigm of its own.
  // its forms look like verb-endings (だった could be a godan 〜った, ではない a
  // negative 〜ない) but they never decompose that way, so they're listed whole.
  // https://www.japaneseprofessor.com/reference/grammar/conjugations-of-the-japanese-copula/
  //
  // each of these is a single token, and a single term - 「ではない」 is one
  // word, not で + は + ない - and its root is the copula's own dictionary-form:
  //  - plain forms go back to だ
  //  - polite forms go back to です
  //  - the written/formal forms go back to である
  const paradigms$1 = {
    'だ': {
      'だ': ['PresentTense'],
      'だった': ['PastTense'],
      'だったら': ['ConditionalVerb'],
      'だろう': ['Presumptive'],
      'なら': ['ConditionalVerb'],
      'ならば': ['ConditionalVerb'],
      // the negative is で(は) + ない, and じゃ is a spoken では
      'でない': ['PresentTense', 'Negative'],
      'ではない': ['PresentTense', 'Negative'],
      'じゃない': ['PresentTense', 'Negative'],
      'でなかった': ['PastTense', 'Negative'],
      'ではなかった': ['PastTense', 'Negative'],
      'じゃなかった': ['PastTense', 'Negative'],
    },
    'です': {
      'です': ['PresentTense', 'Polite'],
      'でした': ['PastTense', 'Polite'],
      'でしたら': ['ConditionalVerb', 'Polite'],
      'でしょう': ['Presumptive', 'Polite'],
      'ではありません': ['PresentTense', 'Polite', 'Negative'],
      'じゃありません': ['PresentTense', 'Polite', 'Negative'],
      'ではありませんでした': ['PastTense', 'Polite', 'Negative'],
      'じゃありませんでした': ['PastTense', 'Polite', 'Negative'],
    },
    'である': {
      'である': ['PresentTense'],
      'であった': ['PastTense'],
      'であろう': ['Presumptive'],
      'であれば': ['ConditionalVerb'],
      'であって': ['Gerund'],
      'であります': ['PresentTense', 'Polite'],
      'でありました': ['PastTense', 'Polite'],
      'でありまして': ['Gerund', 'Polite'],
    },
    // the humble copula only turns up in this form
    'でございます': {
      'でございます': ['PresentTense', 'Polite'],
    },
  };

  // surface-form → { root, tags }
  const copula$1 = {};
  Object.keys(paradigms$1).forEach(root => {
    Object.keys(paradigms$1[root]).forEach(str => {
      copula$1[str] = { root, tags: ['Copula'].concat(paradigms$1[root][str]) };
    });
  });

  // reverse the vowel-row tables, so we can walk a conjugated form back to its dictionary-form
  const invert = (obj) => Object.keys(obj).reduce((h, k) => { h[obj[k]] = k; return h }, {});
  const fromA = invert(aRow);
  const fromI = invert(iRow);
  const fromE = invert(eRow);
  const fromO = invert(oRow);

  // which 音便 endings can come from which dictionary-endings
  // ordered by how common the dictionary-ending is, since 走って could in
  // principle come from 走う/走つ/走る - only one of which is a real word
  const fromTe = {
    'って': ['る', 'う', 'つ'],
    'んで': ['む', 'ぶ', 'ぬ']};

  const defaultDict = function (stem, base) {
    const last = stem[stem.length - 1];
    const head = stem.slice(0, -1);
    const out = [];
    if (base === 'neg') {
      if (fromA[last]) out.push(head + fromA[last]); // 書か → 書く
      out.push(stem + 'る'); // 食べ → 食べる
    } else if (base === 'masu') {
      if (fromI[last]) out.push(head + fromI[last]); // 書き → 書く
      out.push(stem + 'る'); // 食べ → 食べる
    } else if (base === 'cond') {
      if (fromE[last]) out.push(head + fromE[last]); // 書け → 書く
      out.push(head + fromE[last] + 'る'); // 食べれ → 食べる (via れ)
    } else if (base === 'volit') {
      if (fromO[last]) out.push(head + fromO[last]); // 書こ → 書く
    } else if (base === 'te' || base === 'ta') {
      if (stem === 'し' || stem === 'き' || stem === '来') {
        return [stem === 'し' ? 'する' : '来る']
      }
      // the ending was already consumed, so `stem` still carries the 音便 kana
      const two = stem.slice(-1); // っ or ん or い
      if (two === 'っ') {
        fromTe['って'].forEach((c) => out.push(stem.slice(0, -1) + c));
        // 行く is the one く-verb that takes って - 行った, not 行いた
        out.push(stem.slice(0, -1) + 'く');
      } else if (two === 'ん') {
        fromTe['んで'].forEach((c) => out.push(stem.slice(0, -1) + c));
      } else if (two === 'い') {
        out.push(stem.slice(0, -1) + 'く', stem.slice(0, -1) + 'ぐ');
      } else if (two === 'し') {
        out.push(stem.slice(0, -1) + 'す');
      }
      out.push(stem + 'る'); // ichidan: 食べ + た
    }
    return out.filter((s) => s && s.length > 1)
  };


  // the suffixes we know how to strip, longest-first.
  // `base` says which of the five 活用形 the remaining stem is.
  const suffixes$1 = [
    ['ませんでした', ['Verb', 'PastTense', 'Polite', 'Negative'], 'masu'],
    // 食べたい inflects again, like an adjective
    ['たくなかった', ['Verb', 'Desire', 'PastTense', 'Negative'], 'masu'],
    ['たくない', ['Verb', 'Desire', 'PresentTense', 'Negative'], 'masu'],
    ['たかった', ['Verb', 'Desire', 'PastTense'], 'masu'],
    ['たくて', ['Verb', 'Desire', 'Gerund'], 'masu'],
    ['たければ', ['Verb', 'Desire', 'ConditionalVerb'], 'masu'],
    // spoken contractions - なければ → なきゃ,  てしまった → ちゃった,  ていた → てた
    ['なくちゃ', ['Verb', 'ConditionalVerb', 'Negative'], 'neg'],
    ['なきゃ', ['Verb', 'ConditionalVerb', 'Negative'], 'neg'],
    ['ちゃった', ['Verb', 'PastTense'], 'ta'],
    ['じゃった', ['Verb', 'PastTense'], 'ta'],
    ['ちゃって', ['Verb', 'Gerund'], 'ta'],
    ['じゃって', ['Verb', 'Gerund'], 'ta'],
    ['ちゃう', ['Verb', 'PresentTense'], 'ta'],
    ['じゃう', ['Verb', 'PresentTense'], 'ta'],
    ['てます', ['Verb', 'Progressive', 'PresentTense', 'Polite'], 'te'],
    ['でます', ['Verb', 'Progressive', 'PresentTense', 'Polite'], 'te'],
    ['てない', ['Verb', 'Progressive', 'PresentTense', 'Negative'], 'te'],
    ['でない', ['Verb', 'Progressive', 'PresentTense', 'Negative'], 'te'],
    ['てた', ['Verb', 'Progressive', 'PastTense'], 'te'],
    ['でた', ['Verb', 'Progressive', 'PastTense'], 'te'],
    ['なかったら', ['Verb', 'ConditionalVerb', 'Negative'], 'neg'],
    ['なければ', ['Verb', 'ConditionalVerb', 'Negative'], 'neg'],
    ['ましょう', ['Verb', 'Volitional', 'Polite'], 'masu'],
    ['なかった', ['Verb', 'PastTense', 'Negative'], 'neg'],
    ['ないで', ['Verb', 'Gerund', 'Negative'], 'neg'],
    ['なくて', ['Verb', 'Gerund', 'Negative'], 'neg'],
    ['ません', ['Verb', 'PresentTense', 'Polite', 'Negative'], 'masu'],
    ['ました', ['Verb', 'PastTense', 'Polite'], 'masu'],
    ['ながら', ['Verb', 'Continuative'], 'masu'],
    ['させる', ['Verb', 'Causative', 'PresentTense'], 'neg'],
    ['させられる', ['Verb', 'Causative', 'Passive', 'PresentTense'], 'neg'],
    ['られる', ['Verb', 'Passive', 'PresentTense'], 'neg'],
    ['たがる', ['Verb', 'Desire', 'PresentTense'], 'masu'],
    ['ます', ['Verb', 'PresentTense', 'Polite'], 'masu'],
    ['ない', ['Verb', 'PresentTense', 'Negative'], 'neg'],
    ['れる', ['Verb', 'Passive', 'PresentTense'], 'neg'],
    ['せる', ['Verb', 'Causative', 'PresentTense'], 'neg'],
    ['たい', ['Verb', 'Desire'], 'masu'],
    ['そう', ['Verb', 'Presumptive'], 'masu'],
    ['すぎる', ['Verb', 'PresentTense'], 'masu'],
    ['たら', ['Verb', 'ConditionalVerb'], 'ta'],
    ['だら', ['Verb', 'ConditionalVerb'], 'ta'],
    ['たり', ['Verb', 'Representative'], 'ta'],
    ['だり', ['Verb', 'Representative'], 'ta'],
    ['ている', ['Verb', 'Progressive', 'PresentTense'], 'te'],
    ['でいる', ['Verb', 'Progressive', 'PresentTense'], 'te'],
    ['ています', ['Verb', 'Progressive', 'PresentTense', 'Polite'], 'te'],
    ['でいます', ['Verb', 'Progressive', 'PresentTense', 'Polite'], 'te'],
    ['ていた', ['Verb', 'Progressive', 'PastTense'], 'te'],
    ['でいた', ['Verb', 'Progressive', 'PastTense'], 'te'],
    ['てる', ['Verb', 'Progressive', 'PresentTense'], 'te'],
    ['でる', ['Verb', 'Progressive', 'PresentTense'], 'te'],
    ['た', ['Verb', 'PastTense'], 'ta'],
    ['だ', ['Verb', 'PastTense'], 'ta'],
    // 知らん, わからん - a spoken ない
    ['ん', ['Verb', 'PresentTense', 'Negative'], 'neg', 'strict'],
    ['て', ['Verb', 'Gerund'], 'te'],
    ['で', ['Verb', 'Gerund'], 'te'],
    ['ば', ['Verb', 'ConditionalVerb'], 'cond'],
    ['よう', ['Verb', 'Volitional'], 'neg', 'strict'],
    ['う', ['Verb', 'Volitional'], 'volit', 'strict'],
  ];
  // always try the longest ending first - ています must win over ます
  suffixes$1.sort((a, b) => b[0].length - a[0].length);

  // walk a stem in a given 活用形 back to candidate dictionary-forms
  // する and 来る don't decompose like anything else - their stem changes shape
  const suruStem = new Set(['し', 'さ', 'せ', 'す']);
  const kuruStem = new Set(['き', 'こ', 'く', '来']);

  const toDict = function (stem, base) {
    if (!stem) {
      return []
    }
    const last = stem[stem.length - 1];
    const pre = stem.slice(0, -1);
    // a bare し/き is する/来る
    if (stem.length === 1) {
      if (suruStem.has(last)) return ['する']
      if (kuruStem.has(last)) return ['来る']
    }
    // 勉強し could be 勉強する or a godan 勉強す - a two-character head is
    // almost always a する-noun (勉強する), a one-character head almost always
    // a godan verb (話す, 出す, 貸す).
    if (suruStem.has(last)) {
      const rest = defaultDict(stem, base);
      return pre.length >= 2 ? [pre + 'する'].concat(rest) : rest.concat([pre + 'する'])
    }
    return defaultDict(stem, base)
  };

  /**
   * take a conjugated verb and work backwards to its dictionary-form.
   * `isKnown` lets the caller disambiguate 書いた (書く) from a hypothetical 書いる.
   */
  const deconjugate = function (str, isKnown) {
    // the copula is irregular - だった is だ, not a godan だく.
    // only a whole-word match counts, so 抱いた and 読んだ are untouched
    if (str && copula$1.hasOwnProperty(str)) {
      const { root, tags } = copula$1[str];
      return { root, tags: ['Verb'].concat(tags), candidates: [root] }
    }
    if (!str || str.length < 2) {
      return null
    }
    for (let i = 0; i < suffixes$1.length; i += 1) {
      const [suffix, tags, base, strict] = suffixes$1[i];
      if (!str.endsWith(suffix) || str.length <= suffix.length) {
        continue
      }
      const stem = str.slice(0, -suffix.length);
      // plenty of nouns end in ん - みかん, やかん - so the stem has to be written in kanji
      if (suffix === 'ん' && !/[一-龯]/.test(stem)) {
        continue
      }
      // 'た'/'だ'/'て'/'で' hang off the 音便 kana, which belongs to the stem
      let candidates = toDict(stem, base);
      if (base === 'te' || base === 'ta') {
        // …and that kana decides the voicing - 読んで and 泳いで, but 書いて and
        // 待って.  「うんて」 is not a form of 産む
        const voiced = /^[でだじ]/.test(suffix);
        const onbin = stem[stem.length - 1];
        if ((onbin === 'ん' && !voiced) || ((onbin === 'っ' || onbin === 'し') && voiced)) {
          continue
        }
        if (onbin === 'い') {
          const want = voiced ? 'ぐ' : 'く';
          const godan = candidates.filter(c => c.endsWith(want));
          // an ichidan stem can end in い too - 用いて
          candidates = voiced ? godan : godan.concat(candidates.filter(c => c.endsWith('る')));
        } else if (voiced && onbin !== 'ん') {
          // an ichidan verb never voices - 食べて
          continue
        }
      }
      if (candidates.length === 0) {
        continue
      }
      const hit = isKnown ? candidates.find(isKnown) : null;
      // a 'strict' suffix is too common a word-ending to trust on its own -
      // 「たろう」 is a name, not the volitional of 「たる」
      if (strict && !hit) {
        continue
      }
      const root = hit || candidates[0];
      // sanity-check: does re-conjugating the root actually produce this string?
      if (hit) {
        return { root, tags, candidates }
      }
      const verified = candidates.find(c => {
        const forms = conjugate$1(c);
        return forms && Object.keys(forms).some(k => forms[k] === str)
      });
      if (verified) {
        return { root: verified, tags, candidates }
      }
      return { root, tags, candidates, guess: true }
    }
    return null
  };

  var conjugate = {
    verb: conjugate$1,
    adjective: conjugateAdjective,
    naAdjective: conjugateNaAdjective,
    verbClass,
    deconjugate,
  };

  // which tags each generated verb-form should carry.
  // a form is 'PastTense' *and* 'Polite' *and* 'Negative' all at once - japanese
  // stacks these on one word, so the tag-list has to as well.
  const verbForms = {
    Infinitive: ['Verb', 'Infinitive', 'PresentTense'],
    PresentTense: ['Verb', 'PresentTense'],
    PastTense: ['Verb', 'PastTense'],
    Negative: ['Verb', 'PresentTense', 'Negative'],
    PastNegative: ['Verb', 'PastTense', 'Negative'],
    Gerund: ['Verb', 'Gerund'],
    NegativeGerund: ['Verb', 'Gerund', 'Negative'],
    Polite: ['Verb', 'PresentTense', 'Polite'],
    PolitePast: ['Verb', 'PastTense', 'Polite'],
    PoliteNegative: ['Verb', 'PresentTense', 'Polite', 'Negative'],
    PolitePastNegative: ['Verb', 'PastTense', 'Polite', 'Negative'],
    PoliteVolitional: ['Verb', 'Volitional', 'Polite'],
    Imperative: ['Verb', 'Imperative'],
    NegativeImperative: ['Verb', 'Imperative', 'Negative'],
    Volitional: ['Verb', 'Volitional'],
    Potential: ['Verb', 'Potential', 'PresentTense'],
    Passive: ['Verb', 'Passive', 'PresentTense'],
    Causative: ['Verb', 'Causative', 'PresentTense'],
    CausativePassive: ['Verb', 'Causative', 'Passive', 'PresentTense'],
    Conditional: ['Verb', 'ConditionalVerb'],
    Provisional: ['Verb', 'ConditionalVerb'],
    Progressive: ['Verb', 'Progressive', 'PresentTense'],
    ProgressivePolite: ['Verb', 'Progressive', 'PresentTense', 'Polite'],
    PastProgressive: ['Verb', 'Progressive', 'PastTense'],
    Desire: ['Verb', 'Desire'],
    Representative: ['Verb', 'Representative'],
    Presumptive: ['Verb', 'Presumptive'],
    Continuative: ['Verb', 'Continuative'],
    Stem: ['Verb', 'VerbStem'],
  };

  const adjForms = {
    Infinitive: ['Adjective', 'IAdjective', 'PresentTense'],
    PresentTense: ['Adjective', 'IAdjective', 'PresentTense'],
    Negative: ['Adjective', 'IAdjective', 'PresentTense', 'Negative'],
    PastTense: ['Adjective', 'IAdjective', 'PastTense'],
    PastNegative: ['Adjective', 'IAdjective', 'PastTense', 'Negative'],
    Gerund: ['Adjective', 'IAdjective', 'Gerund'],
    Adverb: ['Adverb'],
    Provisional: ['Adjective', 'IAdjective', 'ConditionalVerb'],
    Presumptive: ['Adjective', 'IAdjective', 'Presumptive'],
    Superlative: ['Verb', 'PresentTense'],
    Impression: ['Adjective', 'Presumptive'],
    Nominal: ['Noun'],
  };

  // 食べたい inflects like an い-adjective - 食べたくない, 食べたかった
  const desireForms = {
    Infinitive: ['Verb', 'Desire', 'PresentTense'],
    PresentTense: ['Verb', 'Desire', 'PresentTense'],
    Negative: ['Verb', 'Desire', 'PresentTense', 'Negative'],
    PastTense: ['Verb', 'Desire', 'PastTense'],
    PastNegative: ['Verb', 'Desire', 'PastTense', 'Negative'],
    Gerund: ['Verb', 'Desire', 'Gerund'],
    Provisional: ['Verb', 'Desire', 'ConditionalVerb'],
  };

  // the passive/potential/causative stems are themselves ichidan verbs, so
  // 褒められる has a past (褒められた) and a polite past (褒められました) of its own
  const derivedForms = {
    PastTense: ['PastTense'],
    Negative: ['PresentTense', 'Negative'],
    PastNegative: ['PastTense', 'Negative'],
    Gerund: ['Gerund'],
    Polite: ['PresentTense', 'Polite'],
    PolitePast: ['PastTense', 'Polite'],
    PoliteNegative: ['PresentTense', 'Polite', 'Negative'],
    PolitePastNegative: ['PastTense', 'Polite', 'Negative'],
    Progressive: ['Progressive', 'PresentTense'],
    Conditional: ['ConditionalVerb'],
    Provisional: ['ConditionalVerb'],
  };

  // な-adjectives inflect *with the copula* - 静か + でした - and the copula is
  // its own token.  only 静かに is a word in its own right.
  const naAdjForms = {
    Infinitive: ['Adjective', 'NaAdjective'],
    Adverb: ['Adverb'],
  };

  // hand-written entries. these win over every generated form.
  const lex = {
    // the copula (だ/です/である) has a paradigm of its own - ../conjugate/copula.js

    // ---- negation & other bound auxiliaries that stand as their own token ----
    'ない': ['Auxiliary', 'PresentTense', 'Negative'],
    'なかった': ['Auxiliary', 'PastTense', 'Negative'],
    'ません': ['Auxiliary', 'PresentTense', 'Polite', 'Negative'],
    'ませんでした': ['Auxiliary', 'PastTense', 'Polite', 'Negative'],
    'ます': ['Auxiliary', 'PresentTense', 'Polite'],
    'ました': ['Auxiliary', 'PastTense', 'Polite'],
    'ましょう': ['Auxiliary', 'Volitional', 'Polite'],
    'ぬ': ['Auxiliary', 'PresentTense', 'Negative'],
    'ん': ['Auxiliary', 'PresentTense', 'Negative'],

    // ---- existence verbs, easy to get wrong ----
    'ある': ['Verb', 'Infinitive', 'PresentTense'],
    'あります': ['Verb', 'PresentTense', 'Polite'],
    'あった': ['Verb', 'PastTense'],
    'ありました': ['Verb', 'PastTense', 'Polite'],
    'ありません': ['Verb', 'PresentTense', 'Polite', 'Negative'],
    'いる': ['Verb', 'Infinitive', 'PresentTense'],
    'います': ['Verb', 'PresentTense', 'Polite'],
    'いた': ['Verb', 'PastTense'],
    'いました': ['Verb', 'PastTense', 'Polite'],
    'いません': ['Verb', 'PresentTense', 'Polite', 'Negative'],

    // ---- suffixes ----
    'たち': 'PluralSuffix',
    'ら': 'PluralSuffix',
    'さん': 'Honorific',
    'ちゃん': 'Honorific',
    'くん': 'Honorific',
    '君': ['Noun', 'Honorific'],
    '様': 'Honorific',
    'さま': 'Honorific',
    '先生': ['Noun', 'Honorific'],
    '氏': 'Honorific',

    // ---- formal nouns (形式名詞) - grammatical, but nouns ----
    'こと': ['Noun', 'FormalNoun'],
    '事': ['Noun', 'FormalNoun'],
    'もの': ['Noun', 'FormalNoun'],
    '物': ['Noun', 'FormalNoun'],
    'ため': ['Noun', 'FormalNoun'],
    '為': ['Noun', 'FormalNoun'],
    'とき': ['Noun', 'FormalNoun'],
    'ところ': ['Noun', 'FormalNoun'],
    'はず': ['Noun', 'FormalNoun'],
    'つもり': ['Noun', 'FormalNoun'],
    'わけ': ['Noun', 'FormalNoun'],
    // 夏の[ほう]が - 'the side that …', and not the interjection
    'ほう': ['Noun', 'FormalNoun'],

    // ---- demonstratives (こそあど) ----
    'これ': ['Pronoun', 'Demonstrative'],
    'それ': ['Pronoun', 'Demonstrative'],
    'あれ': ['Pronoun', 'Demonstrative'],
    'どれ': ['Pronoun', 'Demonstrative', 'QuestionWord'],
    'ここ': ['Pronoun', 'Demonstrative'],
    'そこ': ['Pronoun', 'Demonstrative'],
    'あそこ': ['Pronoun', 'Demonstrative'],
    'どこ': ['Pronoun', 'Demonstrative', 'QuestionWord'],
    'この': ['Determiner', 'Demonstrative'],
    'その': ['Determiner', 'Demonstrative'],
    'あの': ['Determiner', 'Demonstrative'],
    'どの': ['Determiner', 'Demonstrative', 'QuestionWord'],
    'こんな': ['Determiner', 'Demonstrative'],
    'そんな': ['Determiner', 'Demonstrative'],
    'あんな': ['Determiner', 'Demonstrative'],
    'どんな': ['Determiner', 'Demonstrative', 'QuestionWord'],
    'こう': ['Adverb', 'Demonstrative'],
    'そう': ['Adverb', 'Demonstrative'],
    'ああ': ['Adverb', 'Demonstrative'],
    'どう': ['Adverb', 'Demonstrative', 'QuestionWord'],

    // ---- question words ----
    '何': ['Noun', 'QuestionWord'],
    'なに': ['Noun', 'QuestionWord'],
    'なん': ['Noun', 'QuestionWord'],
    '誰': ['Noun', 'QuestionWord'],
    'だれ': ['Noun', 'QuestionWord'],
    'いつ': ['Noun', 'QuestionWord'],
    'なぜ': ['Adverb', 'QuestionWord'],
    'どうして': ['Adverb', 'QuestionWord'],
    'いくら': ['Noun', 'QuestionWord'],
    'いくつ': ['Noun', 'QuestionWord'],
    'どちら': ['Pronoun', 'Demonstrative', 'QuestionWord'],
    'どっち': ['Pronoun', 'Demonstrative', 'QuestionWord'],
    'どなた': ['Noun', 'QuestionWord'],

    // ---- 'everyone' is a noun - みんな|に, 家族|みんな - though it's listed with the adverbs ----
    'みんな': ['Noun', 'Pronoun'],

    // ---- irregular adnominals (連体詞) that look like adjectives but aren't ----
    '大きな': ['Adjective', 'Adnominal'],
    '小さな': ['Adjective', 'Adnominal'],
    'おおきな': ['Adjective', 'Adnominal'],
    'ちいさな': ['Adjective', 'Adnominal'],
    'おかしな': ['Adjective', 'Adnominal'],
    'いろんな': ['Adjective', 'Adnominal'],
  };

  const getWords = function (net) {
    return Object.keys(net.hooks).filter(w => !w.startsWith('#') && !w.startsWith('%'))
  };

  const maybeMatch = function (doc, net) {
    // must have *atleast* one of these words
    const words = getWords(net);
    if (words.length === 0) {
      return doc
    }
    if (!doc._cache) {
      doc.cache();
    }
    const cache = doc._cache;
    // return sentences that have one of our needed words
    return doc.filter((_m, i) => {
      return words.some(str => cache[i].has(str))
    })
  };

  // tokenize first, then only tag sentences required
  const lazy = function (input, reg) {
    let net = reg;
    if (typeof reg === 'string') {
      net = this.buildNet([{ match: reg }]);
    }
    const doc = this.tokenize(input);
    const m = maybeMatch(doc, net);
    if (m.found) {
      m.compute(['index', 'tagger']);
      return m.match(reg)
    }
    return doc.none()
  };

  var lazy$1 = {
    lib: {
      lazy,
    },
  };

  // Preferred alias identifiers holding canonical tag names.
  // NN is the umbrella noun tag; Sing is specifically singular.
  const NN = 'Noun';
  const Sing = 'Singular';
  const Plur = 'Plural';
  const Prop = 'ProperNoun';
  const Pron = 'Pronoun';

  const Adj = 'Adjective';
  const Comp = 'Comparative';
  const Adv = 'Adverb';
  const Det = 'Determiner';

  const Vb = 'Verb';
  const Inf = 'Infinitive';
  const Past = 'PastTense';
  const Ger = 'Gerund';
  const Pres = 'PresentTense';
  const Fut = 'FutureTense';

  const Cop = 'Copula';
  const Phrasal = 'PhrasalVerb';
  const Conj = 'Conjunction';
  const Prep = 'Preposition';
  const Expr = 'Expression';
  const QW = 'QuestionWord';

  const Pers = 'Person';
  const Place = 'Place';
  const Org = 'Organization';
  const First = 'FirstName';
  const Last = 'LastName';
  const MaleName = 'MaleName';
  const FemaleName = 'FemaleName';
  const Uncountable = 'Uncountable';
  const Country = 'Country';
  const City = 'City';

  const Val = 'Value';
  const Card = 'Cardinal';
  const Ord = 'Ordinal';
  const TxtNum = 'TextValue';
  const Numeric = 'NumericValue';
  const RomanNumeral = 'RomanNumeral';
  const Frac = 'Fraction';

  const Date = 'Date';
  const WeekDay = 'WeekDay';
  const Year = 'Year';
  const FinancialQuarter = 'FinancialQuarter';
  const Season = 'Season';
  const Time = 'Time';
  const Timezone = 'Timezone';

  const Connector = 'Connector';
  const Abbr = 'Abbreviation';
  const Acronym = 'Acronym';
  const HashTag = 'HashTag';
  const AtMention = 'AtMention';

  const Emoji = 'Emoji';
  const Emoticon = 'Emoticon';
  const SlashedTerm = 'SlashedTerm';
  const Email = 'Email';
  const PhoneNumber = 'PhoneNumber';
  const Url = 'Url';

  const entity = [Pers, Place, Org];

  var nouns$2 = {
    Noun: {
      aliases: [null, 'NN'],
      not: [Vb, Adj, Adv, Val, Det],
    },
    Singular: {
      aliases: [null, 'Sing', 'SG', 'NN1'],
      is: NN,
      not: [Plur, Uncountable],
    },
    // 'Canada'
    ProperNoun: {
      aliases: ['Prop', 'NNP', 'PROPN', 'NP0'],
      is: NN,
    },
    Person: {
      aliases: [null, 'Pers'],
      is: Sing,
      also: [Prop],
      not: [Place, Org, Date],
    },
    FirstName: {
      aliases: [null, 'First'],
      is: Pers,
    },
    MaleName: {
      is: First,
      not: [FemaleName, Last],
    },
    FemaleName: {
      is: First,
      not: [MaleName, Last],
    },
    LastName: {
      aliases: [null, 'Last'],
      is: Pers,
      not: [First],
    },
    // 'dr.'
    Honorific: {
      aliases: ['Hon'],
      is: Pers,
      not: [First, Last, Val],
    },
    Place: {
      is: Sing,
      not: [Pers, Org],
    },
    Country: {
      is: Place,
      also: [Prop],
      not: [City],
    },
    City: {
      is: Place,
      also: [Prop],
      not: [Country],
    },
    // 'california'
    Region: {
      is: Place,
      also: [Prop],
    },
    Address: {
      aliases: ['Addr'],
      // is: 'Place',
    },
    Organization: {
      aliases: ['Org'],
      is: Prop,
      not: [Pers, Place],
    },
    SportsTeam: {
      aliases: [null, 'Team'],
      is: Org,
    },
    School: {
      is: Org,
    },
    Company: {
      is: Org,
    },
    Plural: {
      aliases: [null, 'Plur', 'NNS', 'PL', 'NN2'],
      is: NN,
      not: [Sing, Uncountable],
    },
    // 'gravity'
    Uncountable: {
      is: NN,
    },
    // 'it'
    Pronoun: {
      aliases: [null, 'Pron', 'PRP', 'PRON'],
      is: NN,
      not: entity,
    },
    // 'swimmer'
    Actor: {
      is: NN,
      not: [Place, Org],
    },
    // walking
    Activity: {
      is: NN,
      not: [Pers, Place],
    },
    // kilometres
    Unit: {
      is: NN,
      not: entity,
    },
    // canadian
    Demonym: {
      aliases: [null, 'Dem'],
      is: NN,
      also: [Prop],
      not: entity,
    },
    // [spencer's] hat
    Possessive: {
      aliases: ['Poss'],
      is: NN,
    },
    // 'yourself'
    Reflexive: {
      aliases: [null, 'Refl'],
      is: Pron,
    },
  };

  var verbs$3 = {
    Verb: {
      aliases: ['Vb', 'V', 'VB'],
      not: [NN, Adj, Adv, Val, Expr],
    },
    // 'he [walks]'
    PresentTense: {
      aliases: ['Pres', 'PRS'],
      is: Vb,
      not: [Past, Fut],
    },
    // 'will [walk]'
    Infinitive: {
      aliases: ['Inf', 'VVI'],
      is: Pres,
      not: [Ger],
    },
    // '[walk] now!'
    Imperative: {
      aliases: ['Imp'],
      is: Vb,
      not: [Past, Ger, Cop],
    },
    // walking
    Gerund: {
      aliases: ['Ger', 'VBG'],
      is: Pres,
      not: [Cop],
    },
    // walked
    PastTense: {
      aliases: ['Past', 'VBD', 'PST'],
      is: Vb,
      not: [Pres, Ger, Fut],
    },
    // will walk
    FutureTense: {
      aliases: ['Fut'],
      is: Vb,
      not: [Pres, Past],
    },
    // is/was
    Copula: {
      aliases: [null, 'Cop'],
      is: Vb,
    },
    // '[could] walk'
    Modal: {
      aliases: [null, 'Mod', 'MD'],
      is: Vb,
      not: [Inf],
    },
    // 'awaken'
    Participle: {
      aliases: [null, 'VBN'],
      is: Past,
    },
    // '[will have had] walked'
    Auxiliary: {
      aliases: ['Aux'],
      is: Vb,
      not: [Past, Pres, Ger, Conj],
    },
    // 'walk out'
    PhrasalVerb: {
      aliases: ['Phrasal', 'PhrV'],
      is: Vb,
    },
    // 'walk [out]'
    Particle: {
      aliases: [null, 'RP'],
      is: Phrasal,
      not: [Past, Pres, Cop, Ger],
    },
    // 'walked by'
    Passive: {
      aliases: [null, 'Pass'],
      is: Vb,
    },
  };

  // Written format is independent of quantity types such as Fraction or Money.
  var values$1 = {
    Value: {
      aliases: ['Val', 'Num'],
      not: [Vb, Adj, Adv],
    },
    Ordinal: {
      aliases: [null, 'Ord'],
      is: Val,
      not: [Card],
    },
    Cardinal: {
      aliases: [null, 'Card', 'CD'],
      is: Val,
      not: [Ord],
    },
    Fraction: {
      aliases: [null, 'Frac'],
      is: Val,
      not: [NN],
    },
    Multiple: {
      aliases: [null, 'Mult'],
      is: TxtNum,
    },
    RomanNumeral: {
      aliases: [null, 'RomNum'],
      is: Card,
    },
    TextValue: {
      aliases: [null, 'TxtNum'],
      is: Val,
      not: [Numeric, RomanNumeral],
    },
    NumericValue: {
      aliases: ['Numeric'],
      is: Val,
      not: [RomanNumeral],
    },
    Money: {
      is: Card,
    },
    Percent: {
      aliases: [null, 'Perc', 'Pct'],
      is: Val,
    },
  };

  // Calendar/clock components are distinct. Holiday and Duration describe spans
  // that can overlap components or one another (for example, 'Christmas Day').
  // Each exclusion pair is declared once; the tag compiler supplies reciprocity.
  var dates$1 = {
    Date: {
      not: [Vb, Adv, Adj],
    },
    Month: {
      is: Date,
      also: [NN],
      not: [WeekDay, Year, FinancialQuarter, Season, Time, Timezone],
    },
    WeekDay: {
      is: Date,
      also: [NN],
      not: [Year, FinancialQuarter, Season, Time, Timezone],
    },
    Year: {
      is: Date,
      not: [RomanNumeral, FinancialQuarter, Season, Time, Timezone],
    },
    FinancialQuarter: {
      is: Date,
      aliases: [null, 'Quarter'],
      not: [Frac, Season, Time, Timezone],
    },
    // 'easter'
    Holiday: {
      is: Date,
      also: [NN],
    },
    // 'summer'
    Season: {
      is: Date,
      not: [Time, Timezone],
    },
    Timezone: {
      is: Date,
      aliases: [null, 'Tz'],
      also: [NN],
      not: [Prop],
    },
    Time: {
      is: Date,
      not: [AtMention, Timezone],
    },
    // 'months'
    Duration: {
      aliases: [null, 'Dur'],
      is: Date,
      also: [NN],
    },
  };

  const anything = [NN, Vb, Adj, Adv, Val, QW];

  var misc$1 = {
    Adjective: {
      aliases: ['Adj', 'JJ', 'ADJ', 'AJ0'],
      not: [NN, Vb, Adv, Val],
    },
    Comparable: {
      is: Adj,
    },
    Comparative: {
      aliases: [null, 'Comp', 'JJR', 'AJC'],
      is: Adj,
    },
    Superlative: {
      aliases: [null, 'Sup', 'JJS', 'AJS'],
      is: Adj,
      not: [Comp],
    },
    NumberRange: {
      aliases: [null, 'NumRange'],
    },
    Adverb: {
      aliases: ['Adv', 'RB', 'ADV'],
      not: [NN, Vb, Adj, Val],
    },

    Determiner: {
      aliases: ['Det', 'DT', 'DET'],
      not: [NN, Vb, Adj, Adv, QW, Conj], //allow 'a' to be a Determiner/Value
    },
    Connector: {
      not: [NN, Vb, Adj, Adv, QW, Det],
    },
    Conjunction: {
      aliases: ['Conj', 'CC'],
      is: Connector,
      not: anything.concat([Prep]),
    },
    Preposition: {
      aliases: ['Prep', 'IN', 'ADP'],
      is: Connector,
      not: [NN, Vb, Adj, Adv, QW, Det, Conj],
    },
    QuestionWord: {
      aliases: [null, 'QW'],
      not: [Det],
    },
    Currency: {
      is: NN,
    },
    Expression: {
      aliases: ['Expr'],
      not: [NN, Adj, Vb, Adv],
    },
    Abbreviation: {
      aliases: ['Abbr'],
    },
    Url: {
      aliases: [null, 'URL'],
      not: [HashTag, Vb, Adj, Val, SlashedTerm, Email, PhoneNumber, AtMention, Emoji, Emoticon],
    },
    PhoneNumber: {
      not: [HashTag, Vb, Adj, Val, AtMention, Emoji, Emoticon],
    },
    HashTag: {},
    AtMention: {
      is: NN,
      not: [HashTag, Emoji, Emoticon],
    },
    Emoji: {
      not: [HashTag, Vb, Adj, Val, Emoticon],
    },
    Emoticon: {
      not: [HashTag, Vb, Adj, Val, SlashedTerm],
    },
    SlashedTerm: {
      not: [Emoticon, Url, Val]
    },
    Email: {
      not: [HashTag, Vb, Adj, Val, PhoneNumber, AtMention, Emoji, Emoticon],
    },
    Acronym: {
      not: [RomanNumeral, Pron, Date],
    },
    Negative: {
      aliases: [null, 'Neg'],
      not: [NN, Adj, Val, Expr],
    },
    Condition: {
      is: Connector,
      aliases: [null, 'Cond'],
      not: [Vb, Adj, NN, Val],
    },
    // existential 'there'
    There: {
      aliases: [null, 'EX'],
      not: [Vb, Adj, NN, Val, Conj, Prep],
    },
    // 'co-wrote'
    Prefix: {
      not: [Abbr, Acronym, Prop],
    },
    // hard-nosed, bone-headed
    Hyphenated: {},
  };

  const allTags = { ...nouns$2, ...verbs$3, ...values$1, ...dates$1, ...misc$1 };

  // Generated by scripts/pack/index.js; see data/README.md for source files.
  var properNouns = {
    "ProperNoun": "true¦aIbDc8dalhousHe7f5gosford,h4kirby,landsdowne,m2nis,r1s0wembF;herwood,paldiB;iel,othwe1;cgi0ercedes,issy;ll;intBudsB;airview,lorence,ra0;mpt9nco;lmo,uro;a1h0;arlt6es5risti;rl0talina;et4i0;ng;arb3e0;et1nt0rke0;ley;on;ie;bid,jax",
    "Organization": "true¦0:4Q;1:3Z;a3Vb3Dc2Md2Fe2Af25g1Yh1Ri1Nj1Lk1Jl1Gm13n0Ro0Op0Equ0Dr04sStIuDvAw4xiaomi,y2;amaha,mca,ou2wca;gov,tube;a5e3iki2orld trade organization;leaRpedia;lls fargo,st2;field,inghouse;l2rner bros;greens,l street journal,m1C;an halPerizon,isa,o2;dafone,l2;kswagNvo;b5kip,n3ps,s2;a today,ps;esco,i2;lever,ted nations;er,s; mobile,aco beTd bQe8gi fridays,he 4im hortons,mz,o2witter;shiba,y2;ota,s r us;b3carpen3Mdaily ma1holli0s2who;mashing pumpkins,uprem0;ea2lack eyed peas,yrds;ch boys,tl0;l3n3Us2xas instruments;co,la m1F;efonica,us;aCcBe8iemens,mirnoff,np,o6p5quare0Dt2ubaru;a2eer02;rbuc2to1;ks;eci2Cice gir5;ny,undgard2;en;a3x pisto2;ls;g1Wrs;hool1Sientology;feway,insburys,lesforce,msung;adiohead,b9e5o2yanair;man empire,yal 2;b2dutch she5;ank;a4d 2max,vlon;bu2c2Bhot chili peppers,lobster;ll;ders digest,l madrid;c,s;antas,iznos;a9bs,e6fizer,hilip5i4r2;emier 2udential;leagTo1;nk floyd,zza hut; morrCs;psi3tro2ugeot;bras,china,nas;!co;lantir,n2ypal; 3asonic,da2Q;ld navy,pec,range juli3xf2;am;us;aAb9e8fl,h7i6o2sa,vid5wa;k4minat3tre dame,vart2;is;ing1F;ia;ke,ntendo,ssan,vV;l,s;c,stle,tflix,wsweek;a,c;ndos,s3t2;o,west;a,car,daq;aDeAi7lb,o4tv,y2;spa2;ce;b1nsanto,ody blu0t2;ley cr2or0T;ue;c3t2;as,subisM;helin,rosoft;dica3rcedes benz,talli2;ca;id,re;cs milk,ttel,zda;a presse,e2g,ittle caesars; oreal,novo,x2;is,mark,us;atv,fc,kk,lm,m2odak;art;iffy lube,oy division,pmorgan2sa;! chase;bm,hop,k4n2tv;g,te2;l,rpol;ea;a7e6i4o2sbc,yundai;me dep2nda;ot;tac2zbollah;hi;althYwlett pack1V;lliburton,sbro;eneral 6hq,ithub,l5mb,o2reen day,ucci;ldman sachs,o2;dye2gle;ar;axo smith kline,encoZ;electric,m2;otors;a5bi,c barcelo4da,edex,i3leetwood mac,o2rito lay;rd,xcon;at,fa,restone;na;cebook,nnie mae;bay,sa,u5x2;ecutiveYxon2; m2m2;ob1;!rosceptics;aimler,e6isney,o5u2;nkin donu3pont,ran dur2;an;ts;j,w jon0;a,f lepp17ll,peche mode,r spiegel,stiny's chi2;ld;aObc,entrMhIiGloudflaFnn,o4r2;aigsli8eedence clearwater reviv2ossra1;al;cAinba9l7m3n2ors,stco;ferenceJgressionI;ca4merce3p2;aq; bo0Y;st;dplVg2;ate;se;a c2o chanT;ola;re;a,sco2tigroup;! systems;ev3i2;ck fil a,na daily;r2y;on;al2; committee;d3pital o2rls jr;ne;bury,ill2;ac;aFbc,eCfAl6mw,ni,o2p,rexiteeV;ei4mbardiJston 2;glo2pizza;be;ng;o3ue c2;roW;ckbuster video,omingda2;le; g2g2;oodriM;cht3e ge0rkshire hathaw2;ay;el;cardi,idu,nana republ4s2xt6y6;f,kin robbi2;ns;ic;bYcUdidTerosmith,iSlLmFnheuser busEol,ppleBr7s5u4v3y2;er;is,on;di,todesk;hland o1sociated F;il;b4g3m2;co;os;ys; compu2be0;te2;rs;ch;c,d,erican4t2;!r2;ak; ex2;pre2;ss; 6catel3ta2;ir;! lu2;ce2;nt;jazeera,qae2;da;g,rbnb;as;/dc,ademy of scienc0er,tivision2;! blizz2;ard;es;ba",
    "City": "true¦0:75;1:62;2:6H;3:6K;4:5T;5:5M;a6Ab55c4Kd4Ae46f3Yg3Jh3Bi33j2Yk2Gl24m1Nn1Do1Ap0Xq0Vr0Ps06tSuRvMwExiCyAz6;a8h6ibo,urich;a6e6ongsh0;ng3J;greb,nzibar;ang2e6okohama,unfu;katerin3Jrev0;a6n0R;m5n;arsCeBi7roclCu6;h0xi,zhou;c8n6;d6nipeg,terth4;hoek,sor;hita,klow;l65xford;aw;a9e7i6ladivostok,olgograd;en3lnius;nice,r6;o3sailles;lencia,ncouver,r3ughn;lan bator,rumqi,trecht;aGbilisi,eFheEiCoAr8u6;lsa,nis,r6;in,ku;i6ondh64;este,poli;kyo,msk,ronto,ulo6;n,uT;an6jua3l2Vmisoara,ra3;jin,shui; hague,ssaloniki;gucigalpa,hr0l aviv;briz,i7llinn,mpere,ng6rtu,shk2T;ier,sh0;an,chu1n0pei,yu0;aFeEh9kopje,oweto,t8u6;ra6zhou;baya,t;aten is57ockholm,rasbourg,uttgart;an9e7i6;jiazhua1llo1mla,y0;f52n6;ya1zh5;ghai,tou;attle,oul,v46;cramento,int DlCn6o paulo,pporo,rajevo; 8aa,t6;a 6o domingo;a3fe,m1O;antonio,diego,francisco,j6pedro,salvador;o6u0;se;em,t lake city,z27;louis,peters26;aAe9i7o6;me,stov,t5B;ga,o6yadh;! de janeiro;cife,ims,nnes,ykjavik;bat,ip4leigh,nchi,walpindi;ingdao,u6;ez2ito;aGeFhEiDoAr8u7yong6;ya1;ebla,ya1;a6etoria;gue,to;rt6zn0; 6land,o;au prince,elizabeth,said;ls5raeus,tts28;iladelphia,nom penh,oenix;ki1tah tikva;dua,lerZnaji,ris,t6;na,ras;ak46dessa,msk,r7s6ttawa;aka,lo;an,dos;a8ew6ingbo,ovosibirsk,yc; 6castle;delhi,orleans,taipei;g9irobi,n6ples,shv35tchez,v0;ch7ji1t6;es,o1;a1o1;a7o6p4;ya;no,saki;aFeDiAo7u6;mbai,nich,scat;gadishu,nt7s6;cow,ul;evideo,pellier,real;ami,l7nsk,s6;kolc,sissauga;an,waukee;cca,d6lbourne,mphis,ndoza,ssi3;an,ellin,i3;cau,drBkassar,lAn9r6shhad;aca7ib6rakesh,se2N;or;ibo,y;aus,chGdalay,ila;mo;id;aEeBi9o7u6vUy2;anNcknow,dhia3;n6s angeles;d2g beach;brev2Dege,ma6nz,sb2verpool;!ssol; mans,i6;c6pzig;ester; p7g6hore,n0Es vegas,usanne;os;az,lata;aJharHiDlaipeCoArakow,u8y6;iv,o6;to;ala lump4n6;mi1sh0;hima,lkata,pavog4si6wlo2;ce;da;ev,n7r6;kuk,ov;gst2sha6;sa;k6toum;iv;bIdu3llakurichi,mpala,n7ohsiu1ra6unas,waguchi;chi,j;d6o,p4;ahar,y;a8e7i6ohannesW;lin,n0;ddah,rusalem;ip4k6;arta;bad0mphal,nBrkutVs8taYz6;mir,tapala6;pa;fah0l7tanb6;ul;am30i2I;che2d6;ianap2Nore;aBe8o6yder2X; chi mi6ms,nolulu;nh;f7lsin6rakli2;ki;ei;ifa,lifax,mDn6rbin,va3;g9nover,oi;aGdanFenEhDiQlasgCoAraz,u6;a6jrat;dal7ng6yaquil;zhou;ajara,upe;ld coast,then6;burg;ow;ent;eva,oa;sk;lw8n6za;dhi6gtok;nagar;ay;aisal2Aes,o9r7ukuya6;ma;ankfu6esno;rt;rt6sh0; wor7ale6;za;th;d6indhov5l paso,ss5;in6mont2;bur6;gh;aCe9haka,isp4o8resd5u6;b6esseldorf,nkirk,rb0shanbe;ai,lin;ha,nggu0rtmund;hradTl7nv6troit;er;hi;donghJe7kar,l6mascus,r es salaam,ugavpiZ;i0lV;gu,je2;aKebu,hBleve0Wo6raiova,uritiba;lo8n7penhag5r6;doba,k;akLst0W;gVm6;bo;aCen9i7ongqi1ristchur6;ch;ang m8ca6ttago1;go;g7n6;ai;du,zho1;ng6ttogram;ch9sha,zhou;gliari,iAlga9mayenKn7pe town,r6tanP;acDdiff;berra,c6;un;ry;ro;aXeOhLirmingham,oKrAu6;chareUdapeUenos air8r6s0tu0;g6sa;as;es;aAis7usse6;ls;ba7t6;ol;ne;sil9tisla8zzav6;il6;le;va;ia;gota,st2;op7ubaneshw6;ar;al;iDlAng9r6;g5l6n;in;en;aluru,hazi;fa7grade,o horizon6;te;st;ji1rut;ghdad,kGnAot9r8s7yan n4;ur;el,rah;celo3i,ranquilla;ou;du1g7ja lu6;ka;alo7k6;ok;re;ng;ers6u;field;a06b03ccra,ddis ababa,gartala,hmedYizawl,lTmQnIqaba,rFsCt8uck6;la6;nd;he8l6;an6;ta;ns;h6unci2;dod,gab6;at;li6;ngt2;on;a9c6kaPtwerp;hora7o3;na;ge;h8p6;ol6;is;eim;aravati,m0s6;terd6;am; 8buquerq7eppo,giers,ma6;ty;ue;basrah al qadim6mawsil al jadid6;ah;ab6;ad;la;ba;ra;idj0u dha6;bi;an;lbo7rh6;us;rg",
    "Place": "true¦0:4Y;1:50;2:4A;3:4H;4:3O;5:30;6:4Q;a4Mb3Oc31d2Oe2Ef2Cg22h1Qi1Mjapa2Sk1Il19m0Xn0Po0Lp0Br07sVtPuNvLw9y7;a7ork,yz;kutsk,ngtze;aFeEhitDiBo7upatki,ycombe;king,o7;d7l1I;b3Xs7;i4tock;c0UllowbroEn7;c2Ygh2;by,church;ed0ntw3Os2A;ke8r40t7;erf1f1; is0If43;auxhall,irgin is0Lost7;ok;laanbaatar,pto7xb3M;n,wn;aBeotihuacan,h9ive4Go8ruro,sarskoe selo,u7;lum,zigoot;nto,rquay,tt2S;am3e 7orn3N;bronx,hamptons;hiti,j mahal,u1V;aHcotts bluff,eFfo,hEoCpringBt9u7yd2O;dbury,ez,n7;der05set3K;aff1ock2Vr7;atf1oud;hill,w5;ho,uth7; 1Qam27wold;erbroKopping1G;a7ine;f30t0;int lawrence riv6khalin;ayleigh,ed9i7oc26;chmond,o gran4ver7;bend,fr0Esi4; sea,cliffe,hill;aDeAhx,i7ompeii,utn2;c8ne7tcairn; 2Wc0M;kering,t0;k,lh2mbr8n7rth;n1Pzance;oke;cif3Gpahanaumokuakea,r7;k7then0;si4w5;ak9ld t2Jr8x7;f1ley;ange county,f1inoco;mZw5;eAile,o7;r7tt2V;th7wich; 10am1H;gev,uschwanstein,w7; eng8a7h2markKport;rk;land;aAco,e8i7uc;dt26ll17;adow7kong;lands;chu picchu,gadan,iBlAn9ple8r7;kh2; 1Kw5;hattan,sf2J;ibu,t0vern;dstone,n st7;!re7;et;aBeAgw,hr,i7owlSynd06;n7ttle italy;coln memori7dley;al;asi4w3;kefr9mbeth,n7;ca2Mg7sing;f1ley,t0;ont;azan kremlin,e9itchen6o8rasnoyar7ul;sk;re0Xsrae;ns0Ks1X;ax,lf1n8ps7;wiP;d7glew5verness;ian2Aochina;aFeDi8kg,nd,ov7unti2J;d,enweep;gh8llc7;reN;bury,l7;and7;!s;r7yw5;ef1tf1;libu26mp8r7stings;f1lem,row;stead,t0;aFodavari,r7uelph;avenCe7imsW;at Aen7; 8f1Iwi7;ch;acr3valley;britain,lak3;hur7;st;ng3y village;airhavKinancial7ra; district;aCgliBnf19ppiAu9ver8x7;et6f1;glad3t0;rope,st0;ng;nt0;rls1Ms7;t 7;e7si4;nd;aEeCfw,igBo9ryd8u7xb;mfri3nstable,rh2tt0;en;nca1ArcMv6w7;nt0C;by;nh2r7vonport;ry;nuAr7;l8t7;f1moor;ingt0;be;aNdg,eLgk,hElDo7royd0;l8m7rnwall;pt0;c9lingw5osse7;um;ood;he0U;earwat6t;aBel9i7uuk;chen itza,mney rock,n7ricahua;atT;m0Zt7;enh2;mor7rlottetQth2;ro;dar 7ntervilB;grove;ldBmAr7versh2;lis8rizo pla7;in;le;bNpbellf1;weT;a01eQingley,kk,lackOoNr7uckX;aIiCo7;ckt0ok7wns cany0;lyn,s7;i4to7;ne;de;dge8gh7;am,t0;n8t7;own;or7;th;ceb8m7;lPpt0;rid7;ge;ardwalk,lt0;bu7pool,waA;rn;aconsfFdf1lCrAverly9x7;hi7;ll; hills;wi7;ck; air,l7;ingh2;am;ie7;ld;ltimore,rnsl8tters7;ea;ey;bMct0driadic,frica,ginKlHmericas,nBrcAs9tl8ylePzor3;es;!antA;hcroft,ia; de triomphe,t8;adyr,caAdov6tarct7;ic7; oce7;an;st6;er;be8dersh7hambra,list0;ot;rt0;cou7;rt;bot9i7;ngd0;on;sf1;ord",
    "Region": "true¦0:2J;1:2G;2:2P;3:2A;a2Nb2Ac1Wd1Res1Qf1Og1Jh1Fi1Aj16k11l0Ym0Nn07o05pYqUrRsJtEuBverAw6y4zacatecas;akut0ork3u4;cat1kon;a5est 4isconsin,yoming;bengal,virgin0;rwick3shington4;! dc;acruz,mont;dmurt0t4;ah,tar4; 2Ka0X;a6e5laxcala,ripura,u4;scaDva;langa2nnessee,xas;basco,m4smOtar24;aulipas,il nadu;a8elangor,i6o5taf11u4ylhet;ffXrrey,s19;me1Bnora,uth V;ber0c4kkim,naloa;hu1ily;n5rawak,skatchew1xo4;ny; luis potosi,ta catari2;a4hode i9;j4ngpur;asth1shahi;inghai,u4;e4intana roo;bec,en4retaro;sl0E;a8e4unjab;i,n5r4;ak,nambuco;ang,nsylv4;an0;hang,ra4;!na;axaca,disha,h4klahoma,ntar4reg7ss0Ax0F;io;aIeBo6u4;evo le4navut;on;r4tt15va scot0;f6mandy,th4; 4ampton3;caroli2dakota;olk;braska,vada,w4; 6foundland4;! and labrad4;or;brunswick,hamp3jers5mexiTyork4;! state;ey;galPyarit;aAeghalaya,i6o4;nta2r4;dov0elos;ch6dlanDn5ss4zoram;issippi,ouri;as geraPnesota;ig1oac1;dhy12harashtra,ine,lacca,ni5r4ssachusetts;anhao,i el,ylG;p4toba;ur;anca3e4incoln3ouisI;e4iR;ds;a6e5h4omi;aka06ul2;dah,lant1ntucky,rala;bardino,lmyk0nsas,r4;achay,el0nataka;alis6har4iangxi;kh4;and;co;daho,llino7n4owa;d5gush4;et0;ia2;is;a6ert5i4un1;dalFm0D;ford3;mp3rya2waii;ansu,eorg0lou7oa,u4;an4izhou,jarat;ajuato,gdo4;ng;cester3;lori4uji1;da;sex;ageUe7o5uran4;go;rs4;et;lawaMrby3;aFeaEh9o4rimea,umbr0;ahui7l6nnectic5rsi4ventry;ca;ut;ima,orado;la;e5hattisgarh,i4uvash0;apRhuahua;chn5rke4;ss0;ya;ra;lGm4;bridge3peche;a9ihar,r8u4;ck4ryat0;ingham3;shi4;re;emen,itish columb0;h0ja cal8lk7s4v7;hkorto4que;st1;an;ar0;iforn0;ia;dygHguascalientes,lBndhr9r5ss4;am;izo2kans5un4;achal 7;as;na;a 4;pradesh;a6ber5t4;ai;ta;ba5s4;ka;ma;ea",
    "FemaleName": "true¦0:I4;1:I8;2:HG;3:HY;4:HH;5:HL;6:IL;7:IP;8:G8;9:IH;A:G1;B:GZ;C:HQ;D:IE;E:AF;F:HU;G:H1;aFSbEOcCVdC4eARfA9g9Kh92i8Sj7Pk6Rl5Cm3Sn39o36p2Uqu2Tr22s11t0Bu09vZwSxi30yOzH;aLeIineb,oHsof4;e3Df4la,ra;h2iKlIna,ynH;ab,ep;da,ma;da,h2iHra;nab;aJeIing,olACu0vH;et8onCT;le0sen4;el,gmur,n,s89;aMendD6hiCNiH;lJnH;if3TniHo0;e,f3S;helmi0lHma;a,ow;ka0nB;aNeKiHusa5;ck7JkIl8oleAviH;anEenI4;ky,toriAT;da,lma,rHs0;a,nHonica;a,ice;leHnesG9;nHLrH;i1y;g9rHs7;su5te;aXeThQiMoKrHu5y2;acI4iHudy;c4na,sH;hEta;nHr0F;iEya;aJffany,nHs7;a,gtiH;ng;!nEUra;aIeHomasi0;a,lma,o7Pres1;l4ndolwethu;gan,o7NrIssH;!a,ie;eHi,ri6;sa,za;bOlMmKnIrHs7tia0wa0;a7Gyn;iHya;a,ka,s7;arEe2iHm6Nra;!ka;a,iH;a,t7;at7it7;a0Bcarlett,e07hViSkye,neza0oQri,tNuIyH;bil,lvi1;ha,niAsIzH;an39et8ie,y;anHi6;!a,e,nH;aCe;aIeH;fan3l4Wphan5U;cH6r5;fi9KnHphi1;d2ia,ja,ya;er2lv4mon1nIobhan,tH;a,i;dy;aMeIirHo0y5;a,lCU;ba,e0i5lJrH;iHr60yl;!dan;ia,lD7;imaa,ki2nJrIu0w0yH;la,na;i,le9on,ron,yn;aIda,ia,nHon;a,on;!ya;lJrIvH;da,inj;e0ife;en1i0ma;anvi,bLd57har,iBkKlJmInd2rHs7vannaC;aCi0;ant7i2;lCYma,ome;ineh,u2;in1ri0;a03eYhWiToHuthCW;bRcQl7XnPsJwIxH;anAEie,y;an,e0;aIeHie,lD;ann6ll1marCQtA;!lHnn1;iHyn;e,nH;a,dE;da,i,na;hel5Rio;bin,erAyn;a,cIkHmas,nEta,ya;ki,o;h8Bki;ea,iannon,oH;da,n1F;an0bIemEgi0i0nHta,y0;a7Oee;a,eH;cHkaC;a,ca;chIe,i0mo0nHquel,y0;di,ia;ael,elHiB;!e,le;een3ia0;aOeNhKia,oIrH;iscil3Audence;lHrt4;i0ly;iloIoebe,ylH;is,lis;me0;ggy,nelope,r5t2;ige,m0Nn59o5rvati,tIulH;a,et8in1;ricHt4F;a,e,ia;ctav4deIfCCksa0lHphCCumou;a,ga,iv4;l4t8;aTeRiLoIurHy5;!ay,ul;a,eIor,rHur;aCeFma;ll1mi;aLcJharika,kIlaHna,s7ta;!y;a,iDBki;hoGk9HolH;a,e4G;!mh;hir,lHna,rissa;!a,lBD;dLima,nKomi6rges,tH;aHhal3;lHs7;i1ya;cy,et8;e9iECya;a08ckenz3e00iMoJuriel,yH;a,rH;a,iMna,tG;i2llB2nH;a,iH;ca,ka,que;a,cSdori,kaRlMmi,nKrHtzi;aIiH;am;!nB;dy,eHh,n3;nhGrva;aKdJe0ica,lH;iHy;cent,e;red;!gros;!e5;ae5hH;ae5el3T;agan,gNi,lKrH;edith,iIon,yH;em,l;em,ssa;an3iHlisa;nHsBY;a,da;!an,han;b07cADd05e,g03ha,i02ja,l00nZrLsoumeh,tKuIvis,xB0yHz3;bell,ra,soun;d6rH;a,eF;h82ild1t3;a,cTgPiKjor3l7Gn3s7tJwa,yH;!aHbeth,ja9lou;m,nB0;a,ha,in1;!aJbel,eIja,lDna,sHtza;!a,ol,sa;!l1A;!h,m,nH;!a,e,n1;arJeIie,oHr3Yueri8;!t;!ry;et3Wi36;el4Li6Zy;dy,on,ue5;ak,en,iHlory;a,ka,nB;a,re,s3te;daHg3;!len1;alDd3elHge,ison,on0;ei9in1yn;el,le;a0Me0BiWoQuLyH;d4la,nH;!a,dIe2KnHsey;!a,e2J;a,sey;ann,cJel0Ois1lIna,pHz;e,iA;a,u;iHy;a2Oe,ja,l2JnB;is,l1QrItt1HuH;el5is1;aJeIi6na,rH;a9Vi6;lei,n1tA;!in1;aTbb95dSepa,lNnKsJvIzH;!a,beth,et8z3;!ia;a,et8;!a,dH;a,sHy;ay,ey,i,y;a,iJja,lH;iHy;a9Qe;!aH;!nE;ia,ya;!nH;!a,ne;aPda,e0iNjYla,nMoKsJtHx8Ry5;iHt3;c4t4;edi,lC6;la,nHra;a,ie,o2;a,or1;a,gh,laH;!ni;!h,nH;a,d2e,n5K;cOdon0iNkes7mija,na,rMtJurIvHxmi,y5;ern1in4;a,e4Zie,yn;as7iIoH;nya,ya;fa,s7;a,is9R;a,la;ey,ie,y;a01eWhaViNlea,oMrJyH;lHra;a,ee,ie;istHy67;a,en,iHy1E;!e,n55;nul,ri,urtney;aNerMley,mJrHzzy;a,stH;en,in;!berlH;eHi,y;e,y;a,stF;!na,ra;dij1w5;el7LiKlJnIrH;a,i,ri;d2na,za;ey,i,lB6s3y;ra,s7;cey,diatou,ede,iSlQmPrNss6EtKviAyH;!e,lH;a,eH;e,igh;!a68eIhHi4LlDri0y;ar83er83ie,leFrAVy;!lyn89ri0;a,en,iHl5Poli0yn;!ma,nEssa;a5il1;eigh,i,lH;e,ie;a,tl6F;a0AeZiWoOuH;anMdLlHst7U;es,iH;a88eHssa;!n9tH;!a,te;ith,y;a,iA;!anNcelDdMelGhan7HleLni,sIva0yH;a,ce;eHie;fHlDph7K;a,in1;en,n1;i6y;!a,e,n3X;lHng;!ian,lH;!ian;anNle0nKrJsH;ica,sH;!e,ica;i,ri;!a,elGifer,nH;a,et8iHy;!e,fer;a,eJiInH;a,eIiH;e,n1;!t8;cMda,mi,nIque27sminEvie2y9zH;min6;a6eIiH;ce,e,n1s;!lHssa,t0A;e,le;inIk68lDquelH;in1yn;da,ta;da,lPmOnNo0rMsIvaHwo0;!na;aIiHla,obel;do2;belHdo2;!a,e,l34;ati,en1i0ma;di2es,grid;a9elBoge9;a,e9ia0o0se;aQeNiIoHyacinth;da,ll3rtense;lImaH;ri;aIdHlaI;a,egard;ry;ather,iIlHnrietArmi9ster;en2Rga,mi;di;biba,iley,lNnMrJsnItHwa,yley;ice,t3;aa;iHmony,ri4Z;etH;!te;aCnaC;a,ey,l3;a01eViQlOoNrKunJwH;enHyneth;!dolD;ay,el;acieIetHiselB;a,chF;!la;ld1Aogoosh;adys,enHor4ynis;a,da,na;aKgi,lIna,ov85selHta;a,e,le;da,liH;an;!n0;mLnJorgIrH;ald5Ki,m3Btrud6;et8i4U;a,eHna;sis,vieve;ma;bHle,rnet,yG;iIrielH;a,l1;!ja;aTeQiPlorOoz4rH;anJeIiH;da,eB;da,ja;!cH;esIiHoise;n1sca;!ca;a,enc4;en,o0;lIn0rnH;anB;ec4ic4;nArKtHy6;emIiHma,oumaA;ha,ma,n;eh;ah,iBrah,za0;crin,d0Qevi,ileFk0Ol07mXnid,rUsOtNuMvHwa;aKelIiH;!e,ta;inEyn;!a;!ngel4O;geni1nice;hel,ien9ta;mLperanKtH;eIhHrel5;er;l2Zr6;za;a,eralB;iHma,ne4Eyn;cHka,n;a,ka;aPeOiLmH;aIeHie,y;li9;!li9nuH;elG;lHn1;e6iHy;a,e,ja;ly,rald;!nue5;aWeUiNlMma,no2oKsJvH;a,iH;na,ra;a,ie;iHuiH;se;a,en,ie,y;a0c4da,e,f,nMsJzaH;!betHveA;e,h;aHe,ka;!beH;th;!a,or;anor,nH;!a,i;!in1na;ate1Pta;vi;eIiHna,wi0;e,th;l,n;aYeMiLjeneKoH;lores,minique,n39rHtt3;a,eFis,la,othHthy;ea,y;ba;an09naCon9ya;anQbPde,eOiMlJmetr4nHsiree;a,iH;ce,se;a,iIla,orHphi9;es,is;a,lah;dHrdH;re;!dee,na;!b2EoraCraC;a,d2nH;!a,e;hl4i0lal,mNnLphn1rIvi1VyH;le,na;a,by,cIia,lH;a,en1;ey,ie;a,et8iH;!ca,el19ka;arHia;is;a0Qe0Mh04i02lUoJristIynH;di,th4;al,i0;lPnMrIurH;tn1C;aJd2IiHn2Iri9;!nH;a,e,n1;!l3;cepcion,n3sH;tanHuelo;ce,za;eHleF;en,t8;aJeoIotH;ilde;!pat2;ir6rJudH;et8iH;a,ne;a,e,iH;ce,sY;a2er2ndH;i,y;aQeNloe,rH;isJyH;stH;al;sy,tH;a1Men,iHy;an1e,n1;lseIrH;!i6yl;a,y;nMrH;isKlImH;ai9;a,eHot8;n1t8;!sa;d2elGtH;al,elG;cIlH;es8i41;el4ilH;e,ia,y;itlYlXmilWndVrMsKtHy5;aIeIhHri0;er1DleFrDy;ri0;a32sH;a31ie;a,iOlLmeJolIrH;ie,ol;!e,in1yn;lHn;!a,la;a,eIie,otHy;a,ta;ne,y;na,ssa;ace,ice;a,e,l1;isAl3;in,yn;arb0Je02iZlXoUrH;andi6eRiJoIyH;an0nn;nwDoke;an3BdgMgiLtH;ney,tH;!aInH;ey,i,y;ny;d,t8;etH;!t6;an0e,nH;da,na;bbi6glarInH;iAn3;ka;ancHythe;a,he;anca,lja0nH;iAtH;ou;aVcUlinBniArPssOtJulaCvH;!erlH;ey,y;hJsy,tH;e,iHy6;e,na;!anH;ie,y;!ie;nItHyl;ha,ie;adIiH;ce;et8i9;ca,ky;!triH;ce,z;a2o2ra;a2Sb2Md23g1Zi1Qj5l16m0Xn09oi,r04sVtUuOvNwa,yHz2;aKes7gJlIn,seH;!l;in;un;!nH;a,na;a,i2J;drLguJrIsteH;ja;el4;stH;in1;a,ey,y;aahua,he0;hIiya,ja,miAtrH;id;aLlHton;eIi6yH;!n;e,iHy;gh;!nH;ti;iJleIo7piA;ta;en,n1t8;aHelG;!n1J;a01dje5eZgViTjRnKtoHya;inet8nH;el5ia;te;!aKeIiHmJ;e,ka;!mHtt6;ar3;!belIliHmU;sa;!l1;a,eliH;ca;ka,sHta;a,sa;elHie;a,iH;a,ca,n1qH;ue;!tH;a,te;!bImHstasiMya;ar4;el;aLberKeliJiHy;e,l4naH;!ta;a,ja;!ly;hGiIl4nB;da;a,ra;le;aWba,ePiMlKthJyH;a,c4sH;a,on,sa;ea;iHyson;e,son;a,cIn1sHza;a,e,ha,on,sa;e,ia,ja;c4is7jaKksaKna,sJxH;aHia;!nd2;ia,saH;nd2;ra;ia;i0nIyH;ah,na;a,is,naC;la;c7da,leFmNnLsH;haClH;inHyY;g,n;!h;a,o,slH;ey;ee;en;at7g3nIusH;ti0;es;ie;aWdiTelMrH;eJiH;anMenH;a,e,ne;an0;na;!aLeKiIyH;nn;a,n1;a,e;!ne;!iH;de;e,lDsH;on;yn;!lH;i9yn;ne;aKbIiHrL;!e,gaK;ey,i6y;!e;gaH;il;dKliyJradhIs7;ha;ya;ah;a,ya",
    "FirstName": "true¦aTblair,cQdOfrancoZgabMhinaLilya,jHkClBm6ni4quinn,re3s0;h0umit,yd;ay,e0iloh;a,lby;g9ne;co,ko0;!s;a1el0ina,org6;!okuhF;ds,naia,r1tt0xiB;i,y;ion,lo;ashawn,eif,uca;a3e1ir0rM;an;lsFn0rry;dall,yat5;i,sD;a0essIie,ude;i1m0;ie,mG;me;ta;rie0y;le;arcy,ev0;an,on;as1h0;arl8eyenne;ey,sidy;drien,kira,l4nd1ubr0vi;ey;i,r0;a,e0;a,y;ex2f1o0;is;ie;ei,is",
    "LastName": "true¦0:96;1:8Q;2:90;3:8Y;4:8R;5:8I;6:8G;7:8L;8:6N;9:6D;a8Sb7Oc6Nd62e5Wf5Jg4Xh4Fi4Cj45k3Ml37m2Cn23o1Vp1Hquispe,r0Ys0At02vWwMxLyDzA;hAimmerm4L;aAou,u;ng,o;aEeun71iBoAun;koyama,shida;!lA;diAmaz;rim,z;maAng;da,g3Omoto,sAza9;a9hita;iao,u;aFeDiBoAright,u;jcik,lff,ng;lAmm0nkl0sniews9;ki8Hliams25s3;bAiss,lt0;b,er,st0;age,gn0lBtA;anabe,s3;k0sh,tA;ers,on;aCesel6RiAogt;dal,llalAss0valdi;ba,obos;lBn dArgas;en b4Gijk,yk;enzuela,verde;aGeix18hDi1j7oCrBsui,urA;c1n0;an,emblay,ynis9;lstoy,m5rr2th;atch0ill,oA;mArlacius;ps3s3;kah7Anaka,te,var2;aSchNeMhKiImGoEtBuAvoboda,zabo;bot5lliv1zu9;aBeAoica;ele,in1Pphe8vens1H;l7rm0;sa,to,uA;ng,sa;itAyth;!h;lva,mmo8nArbu;at6clair,gh;aAehu,imizu;la,rma;gu6infeld,oh,pulveda,rrano;evi4iltz,miBneid0roed0uAwarz;bert,lz;dBtA;!t,z;!t;h7ito,ka3AlDnAr5sa9to,unders;dBtAz;ana,e,os;b3Kers;as,o;aPeMiJoDuByA;a4oo,u;bio,iz,sA;so,u;bEcha,drigu2gers,jas,mDosevelt,sCtBux,wA;e,li4;ari,h;enb3Bsi;ano,ero;erts0Ni6Z;beiro,cBes,vAzzo;as,e6;ci,hards0K;ag1es,iBut0yA;es,nolds;s,t0;dBmAv4K;os;ic,u;aLeIhGiDoCrAut7;asad,ifti,ochazA;ka;p23rti58well;cBero,nA;as,to;asso,hl0;aAillips;k,m,n4P;a6PeteWna,rAters04;eAic,ki8;i6ra,tz;h66k,rk0tA;el,te6L;bGconnor,g1RlDneill,rBsborne,we8zA;demir,turk;ellana,tAwell;ega,iz;iAs3;vAynyk;ei6;aIrien;aFeEiDoAun2ym1;rBvAwak;ak,otn4I;odahl,ris;cholsNemi,kol5x3;ils3mec;gy,kaAray1sh,varro;jiAmu6shiA;ma;aXcUePiOoFuByeA;rs;lCnBrAssolini;ati,pTray;oz,te3R;d0l0;h1lHnGore,rBsAzart;er,s;aDeCiBrisAt3;!on;!n0C;au,i6no,tti;!l2;roe,tgomery;ina,l0;crachi,ll0;hmeti,iDjia,lBnd2rci0ssiAyer1J;!er;nAo;yk;er,j0;cartBlA;aughl7e1;hy;drigal,eda,i0jerus,kela,mani,nFrCtByA;er,r;ei,ic,su11th5C;iAqu2roqu7ti8;ani,c,nA;!o;cini,n;aNeIiFoDuByA;!nch;k5nAo;d,gu;mbarAp2vr5we;di;!nAu,yanage;coln,dA;b11holm,strom;feChm0Fitn0kaBn7rAwis;oy;!j;bvAvA;re;ine,mmy,ng,u,voie,ws3;aNeMh1iKlIoFrDuBvar1woA;k,n;ce6marA;!a;aAem0ishna,yeziu;m0sniqi,us2F;bay3Rch,vaAwals9;cAl;!ic,s;e7uiveA;rt;eff0kAl5mu6;uchi;ll0nnedy;hn,llDmins9ne,pBstrati,to,ur,yA;a,s0;l1oA;or;oe;aEenDha4oBuA;ng,r5;hnsAn2u4;on,t3;ki8nings;cAnsse8;ks3obs;glesias,keda,l07noTonBshikAto,vanou;awa;escu;aJeIiHjaltal7oCuA;!aAb0gh2ynh;m1ng;a4dz5fCjgaard,k,lBpIrAwe,xha;ak,vat;m2t;er,fm2WmA;ann;ggi8tchcock;ikkila,mingway,nde3Rrre6ss;dz5gen,qGrFsDuCwByA;ashi,es;ki8;gen,ng;ani,hiA;moto;di4p0ris,t;ue;aNeorgMheorghe,iLjonKoFrDuAw3;errAo,zm1;a,eA;ro;ayli4eene,g5iffithAub0;!s;ldCm2nBodA;e,m1;calv2zal2;bAs02;erg;aj,i;bs3l,ordaH;ieva;gnGlDmaCndhi,o,rAshi,uthi0;cAdn0za;ia;ge;eaBlA;agh0i,o;no;e,on;aLerIiFjeldsted,lEoCrBuA;chs,ent2jita,ll0;eem1iedm1;ntaArt7urni0wl0;na;emi4or2;sBtzgeraA;ld;ch0h0;nand2rA;arAei6;a,i;b0rrell;dDinsCsAva8;cobar,pAtrada;inoza,osiJ;te7;er,is3warA;ds;aQeJiHjurhuGoEriscoll,uBvorA;ak;arte,boBmitru,nn,rAtta;and,ic;is;g1he0DtA;to;us;aAcki1Wssanayake,x3;s,z; CbnaBlAmir,rvishi,vi,w1;gado,ic;th;bo0groot,jo4lBsilAvri2;va;a cruz,e3uA;ca;hl,mcevs9nBtta,viA;ds3es,s;iels,kula;ki;a03eYhLiobKlarkJoCrAunningham;awford,ivAuz;elli;hen,lEntDoCrAsta,x;byn,reA;a,ia;ke,p0;i,reras;em1li8;ns;!e;anu;aGeEiu,oAu4we;i,ng,p6uBwAy;!dB;dAng;huD;!n,onAu4;!g;kDnCpm1ttBudhA;ry;erjee,o0O;!d,g;ma,raboA;rty;bDlZng5rA;eghetBnA;a,y;ti;an,otari;cer2lder3mpbeFrCstAvadiX;iAro;llo;doBr,t0uAvalho;so;so,zo;ll;a00eOhLiKlJoHrEuCyA;rFtyA;qi;chan1rA;ke;iem,oAyant;oks,wA;ne;nFruya,su,uchaAyko,z5;rd;anco,ondal;ancLdMshwas;aZoAuiy1;umAwmA;ik;ckJethovIgu,ktGnnOrA;gCisBnascoA;ni;ha;er,mA;anA;!n;asA;hi;en;er,hA;am;b5ch,hKiley,kk0ldw7nFrBshAt2u0;ir;bCnBtlAua;ett;es,i0;ieSosa;dAik;a6yoA;padhyA;ay;ra;k,ng;ic;bbYcosXdVgSkhtTlPnJrFsl1tDyA;aBd7;in;la;chis3kiA;ns3;aCmstro4sl1;an;ng;ujo,ya;dBsaA;ri;eBrA;ews;rs3;on;meiBv2;es;da;arwBuilA;ar;al;ams,l0;er;ta;as",
    "MaleName": "true¦0:GJ;1:FD;2:DD;3:G3;4:D0;5:G9;6:CJ;7:F5;8:EB;9:BL;A:FZ;B:FR;aEQbDMcC9dB5eACf9Lg8Lh7Wi7Kj6Ik63l5Dm40n3Mo3Dp2Zqu2Xr22s1Bt0Pu0Mv0AwRxavi2yHzC;aCor0;cChid,karia,nAC;!hDkC;!ary;!ar72ery;aIevgenBBoEuC;en,rFBsCval;if,uf;nCsef,ussef;aCg;s,tC;an,h0;nCrosDNss08;is,nC;!ick;aPeNiDoCyatt;jciech,lfgang,odrFutR;lFnC;f8IsC;lCt1;ow;bGey,frEhelm,lC;ard,iCy;am,e,s;ed5iC;d,ed;e9ur;i,ndell,rn2sC;!l8t1;lDyC;l1ne;lDtC;!er;ace,y;aKernCXiFladDoC;jtech,lodymyr;!iC;mir,sCY;cFha0ktor,nceDrgil,vC;a0ek;!nC;t,zo;!e4Mtor;lCnce,sily;!entC;in94;lCm6Qri,sm0;riCysses;ch,k;aVeQhMiKoFrDurki,yC;!l2rone,s1;avis,eCist0oy,um0;ntCFvor,y;bFdAImCny;!asDmC;aso,ie,y;!z;ias,y;mCt6;!my,othy;adEeoDiago,omC;!as;!dor8N;!de6;dFrC;ence,rC;ance,eCy;ll,nce;!dy;dgh,ha,iCnn2req,tsuki;chi,ka;aXcotVeShOiLlobod0oKpenc2tEurDvenA0yCzym1;ed,lvest2;aj,esh;anFeDuC;!a9;fan15phE6vCwa9;e6Xie;!islaCl8;v,w;lom1rBuleymane;dDgmund,lCm1yabonga;as,vio;!dhartha,n8;aEeClomo;lCrm0;d1t1;hid,ne,qu1Hun,wn,yne;aDbastiDUkou,lim,pp,rgCth,ymour;e1Bio;m6n;!tC;!ie,y;eed,lFmEnCqib,toshi,ul;dCjay,tino;eep,ro;!iAHkelo,mBQu4;!vatore;aZeUhett,iRoGuDyC;an,ou;b8WdDf6pe9ssC;!elDX;ol00y;an,bLcco,dJel,geIh0lHmGnEry,sDyC;!ce;ario,coe,s;!aCnBG;ld,n;an,eo;a72f;lio,r;e38g2n8olfo,riC;go;bB9eCZ;cCl8;ardo,c7Th4WkCo;!ey,ie,y;cFece,gDid,ubByCza;ansh,n05;gie,iC;nald,s;ep;chid,fa4hHin2jesh,lGmFndEoHpha4sDul,wiri,yC;an,mond;had,m6;alD9olph;iro,on;f,ph;ul;e90inC;cy,t1;aNeKhilIiErCyoF;akash,eC;m,st1;eDoC;tr;rre,tC;er,ro;!ipClip;!p6I;dro,rcy,tC;ar,e98rC;!o7;blo,draig,olo,scal,tri5RulCv86;!ie,o;ctavio,i2lHmGndrej,rFsDtCumAwB;is,to;ama,cAkAm0vCwald;aldo;i,vR;ar,er;aDeksandr,ivC;er,i2;f,v;atNeLguyBiFoC;aDel,l0rC;be9m0;h,m;cFels,g4ilo,kDlC;es,s;!hil,las,olaC;!i,y;hCkColas;olas;al,d,il,ls1vC;ille;e,hanC;!a4i4;aXeUiLoGuDyC;les,r1;hamDrad,staC;fa,pha;ed,mG;dibo,e,hamEises,ntDritz,sCussa;es,he;e,y;ad,ed,mC;ad,ed;cFgu4hai,kElDnato,tchC;!ell;house,o7t1;aere,eBPhail,olaj;ah,hDkC;!ey,y;aDeC;al,l;el,l;hDlv3rC;le,rill,v4M;di,met;ay0c00gn6hWjd,ksim,lTmadZnSrKsXtDuric7OxC;imilB6well;eHhEias,tCus,yas;!eo,hCia7;ew,ias;eDiC;as,eu,s;us,w;j,o;cHiGkFlEquis,shall,tCv3;iCy;!m,n;in,on;el,o7us;ano,o7us;!elCin,o7us;!l5o;fred,ish,ny,u4;acDcoCik;lm;hy;amDdi,esh,mC;oud;adCmad;ou;aulCiej;ay;aXePiNloyd,oJuDyC;le,nd1;cFdEiDkCth2uk;a7e;gi,s,z;ovic,vig,wig;!as,iC;ano,en;g0nnie,renEuCvro,well;!iC;e,s;!zo;am,n6oC;n4r;a9Kevi,land,nHoFst2thaEvC;eCi;nte;bo;nCpold;!a7Sel,id;!nC;a9y;mEnd1rDszlo,urenCwr6C;ce,t;ry,s;ar,be9ont;aMeHhalGiEla6onrad,rCu5Jyle;istCzysztof;i0oph2;er0ngsl8p,rC;il9Vk;ed,id;en0iFnCrmit,v4R;!dDnCt1;eth,y;rick;r,th;cp2mErDspAuC;ri;im,l;al,il;a03eXiVoFuC;an,lCst3;en,iC;an,en,o,us;aQeOhKnIrGsDzC;ef;eDhCiah,ue;!ua;!f,ph;dCge;i,on;!aCny;h,s,th6E;anDnC;!ath6Cie,n6U;!nC;!es;!l,sCy;ph;o,qu3;an,mC;!i,m6N;d,ffFns,rCs6;ald,emDmaine,oCry;me,nimo;iah,y;!ery,rC;ey,y;cKdBkImHrEsDvi2yC;dBs1;on,p2;ed,oDrCvis;ett,od;d,s5W;al,es5Ris1;a,e,oCub;b,v;ob,ques;aRbLgKke4Xlija,onut,rIsEtCv0;ai,suC;ki;aDha0iah,maCsac;el,il;ac,iaC;h,s;a,vinCw3;!g;nacio,or;ai,rahC;im;aReLoIuC;be9gGmFsC;eyDsC;a3e3;in,n;berto;h,o;m2raDsse3wC;ard,ie;c45tio;ath,ctor,iGnDrC;be9man07;drik,rC;iCy2I;!k,que;n0Ptor;bJlImza,nHo,rEsDyC;ato,dB;an,s0;lDold,r2DuCv8;hito,ki,to;an,ey;k,s;!im;ib;a07eZiUlenToQrMuCyorgy;iHnFsC;!taC;f,vC;!e,o;nAtC;er,h2;do,lC;herDlC;auCerP;me;aEegCov2;!g,orC;!io,y;dy,ham;dfr8nzalo,rDttfC;ried;an,d45;!n;acoFlDno,oCuseppe;rgi5vanni;be6Aes,lC;es;mo;oFrC;aDhard,rCt;it,y;ld,rd5;ffErgC;!e7iCy;!os;!r8;bElBrCv3;eCland,r4Dth,y;th;e,ri4;aXeSiQlOorrest,rCyodor;aHedFiC;edDtC;s,z;rich;!d40eri10riC;ck,k;nCs2;cEkC;ie,lC;in,yn;esLisC;!co,zek;etch2oC;ri0yd;d4lConn;ip;deriFliEng,rC;dinaCg6nando;nd5;pe,x;co;bCdi,hd;iEriC;ce,zC;io;an,en,o;benez2dYfrXit0lSmLnIo3rEsteb0th0ugenDvCzra;an,erett,geny;!e;iDnCrol,v3w3;est5ie,st;cCk;!h,k;och,riCzo;co,qC;ue;aHerGiDmC;aGett;lCrh0;!iC;ano,o,s;s1y;nu4;be9d1iEliDm2t1viCwood;n,s;ot2As;!as,jah,ot,sC;ha;a3en;!dGgAmFoDua2PwC;a2Oin;arC;do;oZuZ;ie;a04eTiOmitrNoFrag0uEwDylC;an,l0;ayne,ight;ane,dl8nc0st3;minFnDri0ugCvydGyle;!lF;!ald,nCov0;ell,ie,y;go,iDykC;as;cCk;!k;i,y;armuFetDll1mitri7neCon,rk;sh;er,mAriC;ch;id;andLepak,j0lbe9metri6nIon,rGsEvDwCxt2;ayne,ey;en,in;hawn,moC;nd;ek,riC;ck;is,nC;is,y;rt;re;an,le,mKnIrEvC;e,iC;!d;en,iEnell,rCyl;eCin,yl;l3Zn;n,o,us;!iCny;el,lo;iCon;an,en,on;a0He0Eh04iar0lSoKrFuDyrC;il,us;rtC;!is;aFistC;iaDobC;al;no;ig;dy,lInErC;ey,neliCy;s,us;nEor,rDstaC;nt3;ad;or;by,e,in,l3t1;aHeEiCyde;fCnt,ve;ford,t1;menDt6;us;s,t;rFuDyC;!t1;dCs;e,io;enC;ce;aHeGrisC;!toC;phCs;!eC;!r;st2t;d,rCs;b4leC;s,y;el;cDdrCsA;ic;il;lHmFrC;ey,lDroCy;ll;!o7t1;er1iC;lo;!eb,v3;a06eWilVjorn,laUoSrEuCyr1;ddy,rtKst2;er;aKeFiEuDyC;an,ce,on;ce,no;an,ce;nDtC;!t;dDtC;!on;an,on;dFnC;dDisC;lav;en,on;!foLl8y;bby,gd0rCyd;is;ine,ke;al,lK;nIrC;at,nEtC;!raC;m,nd;aDhaCie;rd;rd5;!iDjam3nCs1;ie,y;to;kaMlazs,nHrC;n8rDtC;!holomew;eCy;tt;ey;dCeD;ar,iC;le;ar1Hb18d11fonso,gust3hm0Xi0Ul07m05nRrGsaFugustEveDyCziz;a0kh0;ry;o,us;hi;ata,chiKiJjun,mHnEon,tCy0;em,hCie,ur5;ur;aDoC;!ld;ud,v;aCin;an,nd5;!el,ki;baCe;ld;aMdHgel5tCwA;hoFoC;iDnC;!i5y;ne;ny;er7rCy;eDzC;ej;!as,i,j,s,w;!s;s,tolC;iCy;!y;ar,iCmAos;ne,r,t;aVbSdBeJfHiGl00onFphonsEt1vC;aPin;on;e,o;so,zo;!sR;!onYrC;ed;c,jaHksFssaHxC;!andC;er,rC;e,os,u;andCei;ar,er,r;ndC;ro;en;eDrecC;ht;rt5;dd3in,n,sC;taC;ir;dDmA;ar;an,en;ad,eC;d,t;in;so;aGi,olErDvC;ik;ian5;f5ph;!o;mCn;!a;dGeFraDuC;!bakr;hCm;am;!l;allEel,oulaye,ulC;!lDrahm0;an;ah;av,on",
    "Person": "true¦0:1Q;a21b1Tc1Hd1Ae14f11g0Zh0Ni0Mj0Jk0Gl0Dm07n04o03pYrOsItCusain bolt,v9w4xzibit,y1;anni,oko on2uji,v1;an,es;en,o;a3ednesday adams,i2o1;lfram,ode;ll ferrell,z khalifa;lt disney,r1;hol,ren;a2i1oltaire;n diesel,rginia wo12;lentino rossi,n gogh;a4h3i2ripp,u1yra banks;lXpac shakur;mba03pper gore;eresa may,or;kashi,t1ylor;um,yana;a4carlett johanss0h3i2lobodan milosevic,noop dogg,ocrates,pider1uperman,wami; man,man;egfried,nbad;akespeare,erlock holmes,ia labeouf;ddam hussain,nt1;a claus,ig8;a9e5i4o2u1za;mi,paul;bin hood,d stew12nald1thko;inho,o;hanna,ngo starr,valdo;ese witherspo0i1mbrandt;ll2nh1;old;ey,y;chmaninoff,ffi,iIshid,y romano;a4e3i2lato,o1uff daddy;cahontas,e;lar,per;le,rX;lmer,ris hilt0;leg,prah winfrey,ra;a2e1iles crane,ostradamus; yo,l5ttie,wmL;pole0s;a5e4i2o1ubarek;by,liere,net,rrissey;randa ju1tt romney;ly;rlin,ssia9;cklemore,rkov,s0ta hari,ya angelou;ady gaga,e1iberace,u;bron james,ch wale1e;sa;anye west,e2iefer suther1obe bryant;land;ats,sha;a2effers0fk,k rowling,rr tolki1;en;ck the ripper,waharlal nehru,y z;liSnez;a7e6i4u1;lk hog2mphrey1saZ;! bog03;an;l1tler;de;dwig,nry 3;ile selassFlle ber4m3rrison1;! 1;ford;id,mond;ry;ast0iannis,o1;odwNtye;ergus0lorence nightingale,r1;an1ederic chopL;s,z;ff5m2nya,ustaTzeki1;el;eril lagasse,i1;le zatop1nem;ek;ie;a5e3i1rake;ck w1ego maradoB;olf;g1mi lovaLnzel washingt0;as;l1nGrth vadO;ai lKt0;a7h4lint0o1thulhu;n1olio;an,fuci1;us;aucIop2ristian baKy1;na;in;millo,ptain beefhe4r1;dinal wols2s0;on;ey;art;a6e3hatt,ing crosby,oFro1;ck,n1;te;ck,nazir bhut2rtil,yon1;ce;to;nksy,rack ob1;ama;l 6r3shton kutch2vril lavig9yn ra1;nd;er;chimed2istot1;le;es;capo3go2paci1;no;re;ne"
  };

  // tags in _data.js that describe *how a word conjugates*, not what it is
  // const verbHint = {
  //   Godan: 'Godan',
  //   Ichidan: 'Ichidan',
  //   IrregularVerb: null,
  //   SuruVerb: null,
  // }

  const lexicon$1 = {};
  // surface-form → dictionary-form, so 食べました can report 食べる
  const roots = {};
  // weak entries (generated forms) never overwrite a strong one (a listed word)
  const strong = new Set();

  // one term is a word and its bound endings - 読みました, 読まなかった.
  // a て-form and the helper verb after it are two terms - 読んで|いる - whichever
  // helper it is.  (the tagger passes the helper's tense back, and .verbs() puts
  // them together again.)  so these forms are never single words:
  const twoTerms$1 = new Set(['Progressive', 'ProgressivePolite', 'PastProgressive']);

  const add = function (word, tags, isStrong) {
    if (!word) {
      return
    }
    if (strong.has(word) && !isStrong) {
      return
    }
    if (isStrong) {
      // a word can be listed twice - 毎朝 is a #Date and a #Noun.  keep both,
      // and let the tagset sort out any that genuinely conflict
      if (strong.has(word)) {
        const both = new Set([].concat(lexicon$1[word], tags));
        lexicon$1[word] = [...both];
        return
      }
      strong.add(word);
    }
    lexicon$1[word] = tags;
  };

  // the derived stems - 褒められる, 書ける, 食べさせる - inflect like ichidan
  // verbs in their own right, so give each of them a paradigm too
  const derived$1 = ['Potential', 'Passive', 'Causative', 'CausativePassive'];

  const addDerived = function (base, baseTags, dict) {
    const forms = conjugate$1(base, 'Ichidan');
    if (!forms) {
      return
    }
    Object.keys(derivedForms).forEach(form => {
      const str = forms[form];
      if (str && str !== base && !twoTerms$1.has(form)) {
        add(str, ['Verb'].concat(baseTags, derivedForms[form]));
        if (roots[str] === undefined) {
          roots[str] = dict || base;
        }
      }
    });
  };

  // expand a dictionary-form verb into every surface-form it can take
  const addVerb = function (dict, hint) {
    const forms = conjugate$1(dict, hint);
    if (!forms) {
      return
    }
    Object.keys(verbForms).forEach(form => {
      const str = forms[form];
      if (!str || str === dict || twoTerms$1.has(form)) {
        return
      }
      // a bare kana masu-stem is a tokenizer hazard - のり (乗り) would eat
      // the front of 「のりこ」.  keep 泳ぎ and 読み, drop のり and きり.
      if (form === 'Stem' && !/[一-龯]/.test(str)) {
        return
      }
      add(str, verbForms[form]);
      if (roots[str] === undefined) {
        roots[str] = dict;
      }
    });
    // 食べたい inflects like an adjective
    const want = conjugateAdjective(forms.Desire);
    if (want) {
      Object.keys(desireForms).forEach(form => {
        const str = want[form];
        if (str) {
          add(str, desireForms[form]);
          if (roots[str] === undefined) {
            roots[str] = dict;
          }
        }
      });
    }
    derived$1.forEach(form => {
      if (forms[form]) {
        addDerived(forms[form], form === 'CausativePassive' ? ['Causative', 'Passive'] : [form], dict);
      }
    });
    add(dict, verbForms.Infinitive, true);
  };

  const addAdjective = function (word) {
    const forms = conjugateAdjective(word);
    if (forms) {
      Object.keys(adjForms).forEach(form => {
        const str = forms[form];
        if (str && str !== word) {
          add(str, adjForms[form]);
          if (roots[str] === undefined) {
            roots[str] = word;
          }
        }
      });
    }
    add(word, adjForms.Infinitive, true);
  };

  const addNaAdjective = function (word) {
    const forms = conjugateNaAdjective(word);
    Object.keys(naAdjForms).forEach(form => {
      const str = forms[form];
      if (str && str !== word) {
        add(str, naAdjForms[form]);
      }
    });
    add(word, naAdjForms.Infinitive, true);
  };

  // ---- 1. generated forms first, so listed words can override them ----
  const unpacked = {};
  Object.keys(lexData).forEach(tag => {
    unpacked[tag] = Object.keys(unpack(lexData[tag]));
  })

  ;(unpacked.Godan || []).forEach(w => addVerb(w, 'Godan'))
  ;(unpacked.Ichidan || []).forEach(w => addVerb(w, 'Ichidan'))
  ;(unpacked.IrregularVerb || []).forEach(w => addVerb(w))
  // 勉強 is a noun *and* the root of 勉強する
  ;(unpacked.SuruVerb || []).forEach(w => {
    addVerb(w + 'する');
    add(w, ['Noun', 'SuruVerb'], true);
  })
  ;(unpacked.Adjective || []).forEach(w => addAdjective(w))
  ;(unpacked.NaAdjective || []).forEach(w => addNaAdjective(w));

  // ---- 2. everything else is a plain word-list ----
  const skip$1 = new Set(['Godan', 'Ichidan', 'IrregularVerb', 'SuruVerb', 'Adjective', 'NaAdjective']);
  Object.keys(unpacked).forEach(tag => {
    if (skip$1.has(tag)) {
      return
    }
    unpacked[tag].forEach(w => add(w, tag, true));
  });

  // ---- 3. hand-written entries win over everything ----
  // the copula's forms are listed whole, each with its own root - だった → だ.
  // a generated form never gets a say - でない is not 出る, and だった is not a 〜った verb
  Object.keys(copula$1).forEach(w => {
    lexicon$1[w] = copula$1[w].tags;
    roots[w] = copula$1[w].root;
    strong.add(w);
  });
  Object.keys(lex).forEach(w => {
    lexicon$1[w] = lex[w];
    strong.add(w);
  });

  // latin-script names of people and places, shared by every language - our own words win
  Object.keys(properNouns).forEach(tag => {
    Object.keys(unpack(properNouns[tag])).forEach(w => {
      lexicon$1[w] = lexicon$1[w] || tag;
    });
  });

  const isKnown$2 = (w) => lexicon$1.hasOwnProperty(w);

  function api$5 (View) {
    /** every adjective - both い and な */
    View.prototype.adjectives = function () {
      return this.match('#Adjective')
    };
    /** every 助詞 */
    View.prototype.particles = function () {
      return this.match('#Particle')
    };
    /** every date, time and duration */
    View.prototype.dates = function () {
      return this.match('#Date+')
    };
    /** the dictionary-form of each matched word */
    View.prototype.toInfinitive = function () {
      this.compute('root');
      return this.docs.map(terms => terms.map(t => t.root || t.text).join(''))
    };
  }

  // constructor-level helpers, so you can conjugate without a document
  const methods$2 = {
    /** the full paradigm of a dictionary-form verb - nlp.conjugate('書く') */
    conjugate: function (str) {
      return conjugate$1(str)
    },
    /** the paradigm of an い- or な-adjective */
    conjugateAdjective: function (str) {
      return str.endsWith('い') ? conjugateAdjective(str) : conjugateNaAdjective(str)
    },
    /** walk a conjugated verb back to its dictionary-form */
    deconjugate: function (str) {
      const found = deconjugate(str, isKnown$2);
      if (!found) {
        return null
      }
      // 読まれた deconjugates to 読まれる - keep going, back to 読む
      if (roots[str] !== undefined && roots[str] !== str) {
        found.root = roots[str];
      }
      return found
    },
    /** 'godan' | 'ichidan' | 'suru' | 'kuru' | .. */
    verbClass: function (str) {
      return verbClass(str)
    },
  };

  // multi-word names, like 'new york', are only matched when given as words
  const phrases = {};
  Object.keys(lexicon$1).forEach(w => {
    if (w.includes(' ')) {
      phrases[w] = lexicon$1[w];
    }
  });

  var lexicon = {
    words: phrases,
    model: {
      one: {
        lexicon: lexicon$1,
        roots,
      },
    },
    api: api$5,
    methods: {
      two: {
        transform: {
          verb: conjugate,
        },
      },
    },
  };

  function api$4 (View) {

    /**  */
    View.prototype.romanji = function () {
      this.compute('romanji');
      let out = '';
      this.docs.forEach(terms => {
        terms.forEach(term => {
          out += term.pre + (term.romanji || term.text) + (term.post || ' ');
        });
      });
      // convert inter-bang
      out = out.replace(/・/, ' ');
      // the space after the last word isn't between anything
      return out.trimEnd()
    };
  }

  // https://github.com/zkayser/jay_verb/blob/master/lib/japanese/to_romaji.rb
  var hMap = [
    {},
    // single-char
    {
      "あ": "a",
      "い": "i",
      "う": "u",
      "え": "e",
      "お": "o",
      "か": "ka",
      "き": "ki",
      "く": "ku",
      "け": "ke",
      "こ": "ko",
      "さ": "sa",
      "し": "shi",
      "す": "su",
      "せ": "se",
      "そ": "so",
      "た": "ta",
      "ち": "chi",
      "つ": "tsu",
      "て": "te",
      "と": "to",
      "な": "na",
      "に": "ni",
      "ぬ": "nu",
      "ね": "ne",
      "の": "no",
      "は": "ha",
      "ひ": "hi",
      "ふ": "fu",
      "へ": "he",
      "ほ": "ho",
      "ま": "ma",
      "み": "mi",
      "む": "mu",
      "め": "me",
      "も": "mo",
      "や": "ya",
      "ゆ": "yu",
      "よ": "yo",
      "ら": "ra",
      "り": "ri",
      "る": "ru",
      "れ": "re",
      "ろ": "ro",
      "わ": "wa",
      "を": "wo",
      "ん": "n",
      "が": "ga",
      "ぎ": "gi",
      "ぐ": "gu",
      "げ": "ge",
      "ご": "go",
      "ざ": "za",
      "じ": "ji",
      "ず": "zu",
      "ぜ": "ze",
      "ぞ": "zo",
      "だ": "da",
      "ぢ": "dchi",
      "づ": "dzu",
      "で": "de",
      "ど": "do",
      "ば": "ba",
      "び": "bi",
      "ぶ": "bu",
      "べ": "be",
      "ぼ": "bo",
      "ぱ": "pa",
      "ぴ": "pi",
      "ぷ": "pu",
      "ぺ": "pe",
      "ぽ": "po",
      //specials
      "ゃ": "ya",
      "ゅ": "yu",
      "ょ": "yo",
      "っ": "",
      "ぁ": "a",
      "ぃ": "i",
      "ぅ": "u",
      "ぇ": "e",
      "ぉ": "o",
      "。": "."
    },
    // two-char
    {
      "きゃ": "kya",
      "きゅ": "kyu",
      "きょ": "kyo",
      "しゃ": "sha",
      "しゅ": "shu",
      "しょ": "sho",
      "ちゃ": "cha",
      "ちゅ": "chu",
      "ちょ": "cho",
      "にゃ": "nya",
      "にゅ": "nyu",
      "にょ": "nyo",
      "ひゃ": "hya",
      "ひゅ": "hyu",
      "ひょ": "hyo",
      "みゃ": "mya",
      "みゅ": "myu",
      "みょ": "myo",
      "りゃ": "rya",
      "りゅ": "ryu",
      "りょ": "ryo",
      "ぎゃ": "gya",
      "ぎゅ": "gyu",
      "ぎょ": "gyo",
      "じゃ": "ja",
      "じゅ": "ju",
      "じょ": "jo",
      "ぢゃ": "dja",
      "ぢゅ": "dju",
      "ぢょ": "djo",
      "びゃ": "bya",
      "びゅ": "byu",
      "びょ": "byo",
      "ぴゃ": "pya",
      "ぴゅ": "pyu",
      "ぴょ": "pyo",
      "てぃ": "ti",
      "っか": "kka",
      "っき": "kki",
      "っく": "kku",
      "っけ": "kke",
      "っこ": "kko",
      "っさ": "ssa",
      "っし": "sshi",
      "っす": "ssu",
      "っせ": "sse",
      "っそ": "sso",
      "った": "tta",
      "っち": "cchi",
      "っつ": "ttsu",
      "って": "tte",
      "っと": "tto",
      "っば": "bba",
      "っび": "bbi",
      "っぶ": "bbu",
      "っべ": "bbe",
      "っぼ": "bbo",
      "っぱ": "ppa",
      "っぴ": "ppi",
      "っぷ": "ppu",
      "っぺ": "ppe",
      "っぽ": "ppo"
    },
    // three-char
    {
      "っきゃ": "kkya",
      "っきゅ": "kkyu",
      "っきょ": "kkyo",
      "っしゃ": "ssha",
      "っしゅ": "sshu",
      "っしょ": "ssho",
      "っちゃ": "ccha",
      "っちゅ": "cchu",
      "っちょ": "ccho",
      "っじゃ": "jja",
      "っじゅ": "jju",
      "っじょ": "jjo",
      "っびゃ": "bbya",
      "っびゅ": "bbyu",
      "っびょ": "bbyo",
      "っぴゃ": "ppya",
      "っぴゅ": "ppyu",
      "っぴょ": "ppyo"
    }
  ];

  const hasMulti = new Set(['き', 'ぎ', 'し', 'じ', 'ち', 'ぢ', 'っ', 'て', 'に', 'ひ', 'び', 'ぴ', 'み', 'り']);

  // katakana and hiragana are the same 46 sounds, 0x60 apart in unicode.
  // fold katakana down so one map handles both scripts.
  const toHiragana$1 = function (str) {
    let out = '';
    for (let i = 0; i < str.length; i += 1) {
      const c = str[i];
      if (c >= 'ァ' && c <= 'ヶ') {
        out += String.fromCharCode(c.charCodeAt(0) - 0x60);
      } else {
        out += c;
      }
    }
    return out
  };

  // there are 46 of these
  const isHiragana$1 = function (ch) {
    return ch >= "\u3040" && ch <= "\u309f";
  };

  const vowels = 'aiueo';

  // sound-out japanese script in latin alphabet
  const toRomanji = function (str) {
    const chars = toHiragana$1(str).split('');
    let out = '';

    for (let i = 0; i < chars.length; i += 1) {
      const c = chars[i];
      // ー is the 長音符 - it lengthens the vowel of the syllable before it
      if (c === 'ー' || c === 'ｰ') {
        const last = out[out.length - 1];
        if (last && vowels.includes(last)) {
          out += last;
        }
        continue
      }
      // pass non-hiragana right through
      if (!isHiragana$1(c)) {
        out += c;
        continue
      }
      // a lone っ doubles the consonant that follows it, and is silent at the
      // end of a word - it never spells anything by itself
      if (c === 'っ') {
        const next = chars[i + 1] ? hMap[1][chars[i + 1]] : '';
        if (next && !vowels.includes(next[0])) {
          out += next[0];
        }
        continue
      }
      // look ahead at greedy multi-char sequences
      if (hasMulti.has(c)) {
        if (chars[i + 1]) {
          const two = c + chars[i + 1];
          if (hMap[2].hasOwnProperty(two)) {
            out += hMap[2][two];
            i += 1;
            continue
          }
          if (chars[i + 2]) {
            const three = c + chars[i + 1] + chars[i + 2];
            if (hMap[3].hasOwnProperty(three)) {
              out += hMap[3][three];
              i += 1;
              continue
            }
          }
        }
      }
      // single-char map
      out += hMap[1][c] || c;
    }
    return out
  };

  // kun|on readings
  var readings$1 = {
    '一': 'ひと-|イチ',
    '二': 'ふた|ニ',
    '三': 'み|サン',
    '四': 'よ|シ',
    '五': 'いつ|ゴ',
    '六': 'む|ロク',
    '七': 'なな|シチ',
    '八': 'や|ハチ',
    '九': 'ここの|キュウ',
    '十': 'とお|ジュウ',
    '百': 'もも|ヒャク',
    '千': 'ち|セン',
    '上': 'うえ|ジョウ',
    '下': 'した|カ',
    '左': 'ひだり|サ',
    '右': 'みぎ|ウ',
    '中': 'なか|チュウ',
    '大': 'おお-|ダイ',
    '小': 'ちい.さい|ショウ',
    '月': 'つき|ゲツ',
    '日': 'ひ|ニチ',
    '年': 'とし|ネン',
    '早': 'はや.い|ソウ',
    '木': 'き|ボク',
    '林': 'はやし|リン',
    '山': 'やま|サン',
    '川': 'かわ|セン',
    '土': 'つち|ド',
    '空': 'そら|クウ',
    '田': 'た|デン',
    '天': 'あまつ|テン',
    '生': 'い.きる|セイ',
    '花': 'はな|カ',
    '草': 'くさ|ソウ',
    '虫': 'むし|チュウ',
    '犬': 'いぬ|ケン',
    '人': 'ひと|ジン',
    '名': 'な|メイ',
    '女': 'おんな|ジョ',
    '男': 'おとこ|ダン',
    '子': 'こ|シ',
    '目': 'め|モク',
    '耳': 'みみ|ジ',
    '口': 'くち|コウ',
    '手': 'て|シュ',
    '足': 'あし|ソク',
    '見': 'み.る|ケン',
    '音': 'おと|オン',
    '力': 'ちから|リョク',
    '気': 'いき|キ',
    '円': 'まる.い|エン',
    '入': 'い.る|ニュウ',
    '出': 'で.る|シュツ',
    '立': 'た.つ|リツ',
    '休': 'やす.む|キュウ',
    '先': 'さき|セン',
    '夕': 'ゆう|セキ',
    '本': 'もと|ホン',
    '文': 'ふみ|ブン',
    '字': 'あざ|ジ',
    '学': 'まな.ぶ|ガク',
    '村': 'むら|ソン',
    '町': 'まち|チョウ',
    '森': 'もり|シン',
    '正': 'ただ.しい|セイ',
    '水': 'みず|スイ',
    '火': 'ひ|カ',
    '玉': 'たま|ギョク',
    '石': 'いし|セキ',
    '竹': 'たけ|チク',
    '糸': 'いと|シ',
    '貝': 'かい|バイ',
    '車': 'くるま|シャ',
    '金': 'かね|キン',
    '雨': 'あめ|ウ',
    '赤': 'あか|セキ',
    '青': 'あお|セイ',
    '白': 'しろ|ハク',
    '数': 'かず|スウ',
    '多': 'おお.い|タ',
    '少': 'すく.ない|ショウ',
    '万': 'よろず|マン',
    '半': 'なか.ば|ハン',
    '形': 'かた|ケイ',
    '太': 'ふと.い|タイ',
    '細': 'ほそ.い|サイ',
    '広': 'ひろ.い|コウ',
    '長': 'なが.い|チョウ',
    '点': 'つ.ける|テン',
    '丸': 'まる|ガン',
    '交': 'まじ.わる|コウ',
    '光': 'ひか.る|コウ',
    '角': 'かど|カク',
    '計': 'はか.る|ケイ',
    '直': 'ただ.ちに|チョク',
    '線': 'すじ|セン',
    '矢': 'や|シ',
    '弱': 'よわ.い|ジャク',
    '強': 'つよ.い|キョウ',
    '高': 'たか.い|コウ',
    '同': 'おな.じ|ドウ',
    '親': 'おや|シン',
    '母': 'はは|ボ',
    '父': 'ちち|フ',
    '姉': 'あね|シ',
    '兄': 'あに|ケイ',
    '弟': 'おとうと|テイ',
    '妹': 'いもうと|マイ',
    '自': 'みずか.ら|ジ',
    '友': 'とも|ユウ',
    '体': 'からだ|タイ',
    '毛': 'け|モウ',
    '頭': 'あたま|トウ',
    '顔': 'かお|ガン',
    '首': 'くび|シュ',
    '心': 'こころ|シン',
    '時': 'とき|ジ',
    '朝': 'あさ|チョウ',
    '昼': 'ひる|チュウ',
    '夜': 'よ|ヤ',
    '分': 'わ.ける|ブン',
    '春': 'はる|シュン',
    '夏': 'なつ|カ',
    '秋': 'あき|シュウ',
    '冬': 'ふゆ|トウ',
    '今': 'いま|コン',
    '新': 'あたら.しい|シン',
    '古': 'ふる.い|コ',
    '間': 'あいだ|カン',
    '方': 'かた|ホウ',
    '北': 'きた|ホク',
    '南': 'みなみ|ナン',
    '東': 'ひがし|トウ',
    '西': 'にし|セイ',
    '遠': 'とお.い|エン',
    '近': 'ちか.い|キン',
    '前': 'まえ|ゼン',
    '後': 'のち|ゴ',
    '内': 'うち|ナイ',
    '外': 'そと|ガイ',
    '場': 'ば|ジョウ',
    '国': 'くに|コク',
    '園': 'その|エン',
    '谷': 'たに|コク',
    '野': 'の|ヤ',
    '原': 'はら|ゲン',
    '里': 'さと|リ',
    '市': 'いち|シ',
    '京': 'みやこ|キョウ',
    '風': 'かぜ|フウ',
    '雪': 'ゆき|セツ',
    '雲': 'くも|ウン',
    '池': 'いけ|チ',
    '海': 'うみ|カイ',
    '岩': 'いわ|ガン',
    '星': 'ほし|セイ',
    '室': 'むろ|シツ',
    '戸': 'と|コ',
    '家': 'いえ|カ',
    '寺': 'てら|ジ',
    '通': 'とお.る|ツウ',
    '門': 'かど|モン',
    '道': 'みち|ドウ',
    '話': 'はな.す|ワ',
    '言': 'い.う|ゲン',
    '答': 'こた.える|トウ',
    '声': 'こえ|セイ',
    '聞': 'き.く|ブン',
    '語': 'かた.る|ゴ',
    '読': 'よ.む|ドク',
    '書': 'か.く|ショ',
    '記': 'しる.す|キ',
    '紙': 'かみ|シ',
    '画': 'えが.く|ガ',
    '図': 'え|ズ',
    '教': 'おし.える|キョウ',
    '晴': 'は.れる|セイ',
    '思': 'おも.う|シ',
    '考': 'かんが.える|コウ',
    '知': 'し.る|チ',
    '理': 'ことわり|リ',
    '算': 'そろ|サン',
    '作': 'つく.る|サク',
    '元': 'もと|ゲン',
    '食': 'く.う|ショク',
    '肉': 'しし|ニク',
    '馬': 'うま|バ',
    '牛': 'うし|ギュウ',
    '魚': 'うお|ギョ',
    '鳥': 'とり|チョウ',
    '羽': 'は|ウ',
    '鳴': 'な.く|メイ',
    '麦': 'むぎ|バク',
    '米': 'こめ|ベイ',
    '色': 'いろ|ショク',
    '黄': 'き|コウ',
    '黒': 'くろ|コク',
    '来': 'く.る|ライ',
    '行': 'い.く|コウ',
    '帰': 'かえ.る|キ',
    '歩': 'ある.く|ホ',
    '走': 'はし.る|ソウ',
    '止': 'と.まる|シ',
    '活': 'い.きる|カツ',
    '店': 'みせ|テン',
    '買': 'か.う|バイ',
    '売': 'う.る|バイ',
    '午': 'うま|ゴ',
    '弓': 'ゆみ|キュウ',
    '回': 'まわ.る|カイ',
    '会': 'あ.う|カイ',
    '組': 'く.む|ソ',
    '船': 'ふね|セン',
    '明': 'あ.かり|メイ',
    '社': 'やしろ|シャ',
    '切': 'き.る|セツ',
    '毎': 'ごと|マイ',
    '合': 'あ.う|ゴウ',
    '当': 'あ.たる|トウ',
    '台': 'うてな|ダイ',
    '楽': 'たの.しい|ガク',
    '公': 'おおやけ|コウ',
    '引': 'ひ.く|イン',
    '歌': 'うた|カ',
    '刀': 'かたな|トウ',
    '番': 'つが.い|バン',
    '用': 'もち.いる|ヨウ',
    '何': 'なに|カ',
    '丁': 'ひのと|チョウ',
    '世': 'よ|セイ',
    '両': 'てる|リョウ',
    '主': 'ぬし|シュ',
    '乗': 'の.る|ジョウ',
    '予': 'あらかじ.め|ヨ',
    '事': 'こと|ジ',
    '仕': 'つか.える|シ',
    '他': 'ほか|タ',
    '代': 'か.わる|ダイ',
    '住': 'す.む|ジュウ',
    '使': 'つか.う|シ',
    '係': 'かか.る|ケイ',
    '全': 'まった.く|ゼン',
    '具': 'そな.える|グ',
    '写': 'うつ.す|シャ',
    '助': 'たす.ける|ジョ',
    '勉': 'つと.める|ベン',
    '動': 'うご.く|ドウ',
    '勝': 'か.つ|ショウ',
    '化': 'ば.ける|カ',
    '医': 'い.やす|イ',
    '去': 'さ.る|キョ',
    '反': 'そ.る|ハン',
    '取': 'と.る|シュ',
    '受': 'う.ける|ジュ',
    '号': 'さけ.ぶ|ゴウ',
    '向': 'む.く|コウ',
    '君': 'きみ|クン',
    '味': 'あじ|ミ',
    '命': 'いのち|メイ',
    '和': 'やわ.らぐ|ワ',
    '品': 'しな|ヒン',
    '商': 'あきな.う|ショウ',
    '問': 'と.う|モン',
    '坂': 'さか|ハン',
    '始': 'はじ.める|シ',
    '委': 'ゆだ.ねる|イ',
    '守': 'まも.る|シュ',
    '安': 'やす.い|アン',
    '定': 'さだ.める|テイ',
    '実': 'み|ジツ',
    '宮': 'みや|キュウ',
    '宿': 'やど|シュク',
    '寒': 'さむ.い|カン',
    '対': 'あいて|タイ',
    '局': 'つぼね|キョク',
    '屋': 'や|オク',
    '岸': 'きし|ガン',
    '島': 'しま|トウ',
    '州': 'す|シュウ',
    '帳': 'とばり|チョウ',
    '平': 'たい.ら|ヘイ',
    '幸': 'さいわ.い|コウ',
    '度': 'たび|ド',
    '庫': 'くら|コ',
    '庭': 'にわ|テイ',
    '待': 'ま.つ|タイ',
    '急': 'いそ.ぐ|キュウ',
    '息': 'いき|ソク',
    '悪': 'わる.い|アク',
    '悲': 'かな.しい|ヒ',
    '想': 'おも.う|ソウ',
    '所': 'ところ|ショ',
    '打': 'う.つ|ダ',
    '投': 'な.げる|トウ',
    '拾': 'ひろ.う|シュウ',
    '持': 'も.つ|ジ',
    '指': 'ゆび|シ',
    '放': 'はな.す|ホウ',
    '整': 'ととの.える|セイ',
    '旅': 'たび|リョ',
    '昔': 'むかし|セキ',
    '暑': 'あつ.い|ショ',
    '暗': 'くら.い|アン',
    '曲': 'ま.がる|キョク',
    '有': 'あ.る|ユウ',
    '板': 'いた|ハン',
    '柱': 'はしら|チュウ',
    '根': 'ね|コン',
    '植': 'う.える|ショク',
    '業': 'わざ|ギョウ',
    '様': 'さま|ヨウ',
    '横': 'よこ|オウ',
    '橋': 'はし|キョウ',
    '次': 'つ.ぐ|ジ',
    '歯': 'よわい|シ',
    '死': 'し.ぬ|シ',
    '氷': 'こおり|ヒョウ',
    '決': 'き.める|ケツ',
    '油': 'あぶら|ユ',
    '波': 'なみ|ハ',
    '注': 'そそ.ぐ|チュウ',
    '泳': 'およ.ぐ|エイ',
    '流': 'なが.れる|リュウ',
    '消': 'き.える|ショウ',
    '深': 'ふか.い|シン',
    '温': 'あたた.か|オン',
    '港': 'みなと|コウ',
    '湖': 'みずうみ|コ',
    '湯': 'ゆ|トウ',
    '炭': 'すみ|タン',
    '物': 'もの|ブツ',
    '球': 'たま|キュウ',
    '由': 'よし|ユ',
    '申': 'もう.す|シン',
    '病': 'や.む|ビョウ',
    '発': 'た.つ|ハツ',
    '登': 'のぼ.る|トウ',
    '皮': 'かわ|ヒ',
    '皿': 'さら|ベイ',
    '相': 'あい-|ソウ',
    '県': 'か.ける|ケン',
    '真': 'ま|シン',
    '着': 'き.る|チャク',
    '短': 'みじか.い|タン',
    '研': 'と.ぐ|ケン',
    '神': 'かみ|シン',
    '祭': 'まつ.る|サイ',
    '究': 'きわ.める|キュウ',
    '童': 'わらべ|ドウ',
    '笛': 'ふえ|テキ',
    '筆': 'ふで|ヒツ',
    '等': 'ひと.しい|トウ',
    '箱': 'はこ|ソウ',
    '終': 'お.わる|シュウ',
    '緑': 'みどり|リョク',
    '練': 'ね.る|レン',
    '羊': 'ひつじ|ヨウ',
    '美': 'うつく.しい|ビ',
    '習': 'なら.う|シュウ',
    '者': 'もの|シャ',
    '育': 'そだ.つ|イク',
    '苦': 'くる.しい|ク',
    '荷': 'に|カ',
    '落': 'お.ちる|ラク',
    '葉': 'は|ヨウ',
    '薬': 'くすり|ヤク',
    '血': 'ち|ケツ',
    '表': 'おもて|ヒョウ',
    '詩': 'うた|シ',
    '調': 'しら.べる|チョウ',
    '豆': 'まめ|トウ',
    '負': 'ま.ける|フ',
    '起': 'お.きる|キ',
    '路': '-じ|ロ',
    '身': 'み|シン',
    '転': 'ころ.がる|テン',
    '軽': 'かる.い|ケイ',
    '返': 'かえ.す|ヘン',
    '追': 'お.う|ツイ',
    '送': 'おく.る|ソウ',
    '速': 'はや.い|ソク',
    '進': 'すす.む|シン',
    '遊': 'あそ.ぶ|ユウ',
    '運': 'はこ.ぶ|ウン',
    '部': '-べ|ブ',
    '都': 'みやこ|ト',
    '配': 'くば.る|ハイ',
    '酒': 'さけ|シュ',
    '重': 'え|ジュウ',
    '鉄': 'くろがね|テツ',
    '銀': 'しろがね|ギン',
    '開': 'ひら.く|カイ',
    '陽': 'ひ|ヨウ',
    '階': 'きざはし|カイ',
    '集': 'あつ.まる|シュウ',
    '面': 'おも|メン',
    '飲': 'の.む|イン',
    '館': 'やかた|カン',
    '鼻': 'はな|ビ',
    '争': 'あらそ.う|ソウ',
    '付': 'つ.ける|フ',
    '以': 'もっ.て|イ',
    '仲': 'なか|チュウ',
    '伝': 'つた.わる|デン',
    '位': 'くらい|イ',
    '低': 'ひく.い|テイ',
    '例': 'たと.える|レイ',
    '便': 'たよ.り|ベン',
    '倉': 'くら|ソウ',
    '候': 'そうろう|コウ',
    '借': 'か.りる|シャク',
    '停': 'と.める|テイ',
    '健': 'すこ.やか|ケン',
    '側': 'かわ|ソク',
    '働': 'はたら.く|ドウ',
    '兆': 'きざ.す|チョウ',
    '児': 'こ|ジ',
    '共': 'とも|キョウ',
    '兵': 'つわもの|ヘイ',
    '冷': 'つめ.たい|レイ',
    '初': 'はじ.め|ショ',
    '別': 'わか.れる|ベツ',
    '利': 'き.く|リ',
    '刷': 'す.る|サツ',
    '功': 'いさお|コウ',
    '加': 'くわ.える|カ',
    '努': 'つと.める|ド',
    '労': 'ろう.する|ロウ',
    '勇': 'いさ.む|ユウ',
    '包': 'つつ.む|ホウ',
    '卒': 'そっ.する|ソツ',
    '単': 'ひとえ|タン',
    '印': 'しるし|イン',
    '参': 'まい.る|サン',
    '司': 'つかさど.る|シ',
    '各': 'おのおの|カク',
    '告': 'つ.げる|コク',
    '周': 'まわ.り|シュウ',
    '唱': 'とな.える|ショウ',
    '喜': 'よろこ.ぶ|キ',
    '器': 'うつわ|キ',
    '囲': 'かこ.む|イ',
    '固': 'かた.める|コ',
    '型': 'かた|ケイ',
    '塩': 'しお|エン',
    '士': 'さむらい|シ',
    '変': 'か.わる|ヘン',
    '夫': 'おっと|フ',
    '失': 'うしな.う|シツ',
    '好': 'この.む|コウ',
    '孫': 'まご|ソン',
    '巣': 'す|ソウ',
    '差': 'さ.す|サ',
    '希': 'まれ|キ',
    '席': 'むしろ|セキ',
    '帯': 'お.びる|タイ',
    '底': 'そこ|テイ',
    '建': 'た.てる|ケン',
    '径': 'みち|ケイ',
    '徒': 'いたずら|ト',
    '得': 'え.る|トク',
    '必': 'かなら.ず|ヒツ',
    '愛': 'いと.しい|アイ',
    '成': 'な.る|セイ',
    '戦': 'いくさ|セン',
    '折': 'お.る|セツ',
    '挙': 'あ.げる|キョ',
    '改': 'あらた.める|カイ',
    '救': 'すく.う|キュウ',
    '敗': 'やぶ.れる|ハイ',
    '散': 'ち.る|サン',
    '旗': 'はた|キ',
    '最': 'もっと.も|サイ',
    '望': 'のぞ.む|ボウ',
    '未': 'いま.だ|ミ',
    '末': 'すえ|マツ',
    '札': 'ふだ|サツ',
    '束': 'たば|ソク',
    '松': 'まつ|ショウ',
    '果': 'は.たす|カ',
    '栄': 'さか.える|エイ',
    '案': 'つくえ|アン',
    '梅': 'うめ|バイ',
    '械': 'かせ|カイ',
    '極': 'きわ.める|キョク',
    '標': 'しるべ|ヒョウ',
    '機': 'はた|キ',
    '欠': 'か.ける|ケツ',
    '残': 'のこ.る|ザン',
    '殺': 'ころ.す|サツ',
    '氏': 'うじ|シ',
    '民': 'たみ|ミン',
    '求': 'もと.める|キュウ',
    '治': 'おさ.める|ジ',
    '法': 'のり|ホウ',
    '泣': 'な.く|キュウ',
    '浅': 'あさ.い|セン',
    '浴': 'あ.びる|ヨク',
    '清': 'きよ.い|セイ',
    '満': 'み.ちる|マン',
    '漁': 'あさ.る|ギョ',
    '灯': 'ひ|トウ',
    '無': 'な.い|ム',
    '然': 'しか|ゼン',
    '焼': 'や.く|ショウ',
    '照': 'て.る|ショウ',
    '熱': 'あつ.い|ネツ',
    '牧': 'まき|ボク',
    '産': 'う.む|サン',
    '的': 'まと|テキ',
    '省': 'かえり.みる|セイ',
    '祝': 'いわ.う|シュク',
    '種': 'たね|シュ',
    '積': 'つ.む|セキ',
    '競': 'きそ.う|キョウ',
    '笑': 'わら.う|ショウ',
    '管': 'くだ|カン',
    '節': 'ふし|セツ',
    '粉': 'デシメートル|フン',
    '約': 'つづ.まる|ヤク',
    '結': 'むす.ぶ|ケツ',
    '給': 'たま.う|キュウ',
    '続': 'つづ.く|ゾク',
    '置': 'お.く|チ',
    '老': 'お.いる|ロウ',
    '脈': 'すじ|ミャク',
    '腸': 'はらわた|チョウ',
    '良': 'よ.い|リョウ',
    '芸': 'う.える|ゲイ',
    '芽': 'め|ガ',
    '英': 'はなぶさ|エイ',
    '菜': 'な|サイ',
    '街': 'まち|ガイ',
    '衣': 'ころも|イ',
    '要': 'い.る|ヨウ',
    '覚': 'おぼ.える|カク',
    '観': 'み.る|カン',
    '訓': 'おし.える|クン',
    '試': 'こころ.みる|シ',
    '説': 'と.く|セツ',
    '象': 'かたど.る|ショウ',
    '貨': 'たから|カ',
    '貯': 'た.める|チョ',
    '費': 'つい.やす|ヒ',
    '賞': 'ほ.める|ショウ',
    '軍': 'いくさ|グン',
    '輪': 'わ|リン',
    '辞': 'や.める|ジ',
    '辺': 'あた.り|ヘン',
    '連': 'つら.なる|レン',
    '達': '-たち|タツ',
    '選': 'えら.ぶ|セン',
    '郡': 'こおり|グン',
    '量': 'はか.る|リョウ',
    '録': 'しる.す|ロク',
    '鏡': 'かがみ|キョウ',
    '関': 'せき|カン',
    '陸': 'おか|リク',
    '静': 'しず-|セイ',
    '願': 'ねが.う|ガン',
    '類': 'たぐ.い|ルイ',
    '飛': 'と.ぶ|ヒ',
    '飯': 'めし|ハン',
    '養': 'やしな.う|ヨウ',
    '験': 'あかし|ケン',
    '久': 'ひさ.しい|キュウ',
    '仏': 'ほとけ|ブツ',
    '仮': 'かり|カ',
    '件': 'くだん|ケン',
    '任': 'まか.せる|ニン',
    '似': 'に.る|ジ',
    '余': 'あま.る|ヨ',
    '価': 'あたい|カ',
    '保': 'たも.つ|ホ',
    '修': 'おさ.める|シュウ',
    '俵': 'たわら|ヒョウ',
    '備': 'そな.える|ビ',
    '再': 'ふたた.び|サイ',
    '判': 'わか.る|ハン',
    '則': 'のっと.る|ソク',
    '効': 'き.く|コウ',
    '務': 'つと.める|ム',
    '勢': 'いきお.い|セイ',
    '厚': 'あつ.い|コウ',
    '可': '-べ.き|カ',
    '営': 'いとな.む|エイ',
    '因': 'よ.る|イン',
    '団': 'かたまり|ダン',
    '圧': 'お.す|アツ',
    '在': 'あ.る|ザイ',
    '均': 'なら.す|キン',
    '基': 'もと|キ',
    '報': 'むく.いる|ホウ',
    '境': 'さかい|キョウ',
    '墓': 'はか|ボ',
    '増': 'ま.す|ゾウ',
    '夢': 'ゆめ|ム',
    '妻': 'つま|サイ',
    '婦': 'よめ|フ',
    '容': 'い.れる|ヨウ',
    '寄': 'よ.る|キ',
    '富': 'と.む|フ',
    '導': 'みちび.く|ドウ',
    '居': 'い.る|キョ',
    '属': 'さかん|ゾク',
    '布': 'ぬの|フ',
    '師': 'いくさ|シ',
    '常': 'つね|ジョウ',
    '幹': 'みき|カン',
    '序': 'つい.で|ジョ',
    '弁': 'かんむり|ベン',
    '張': 'は.る|チョウ',
    '往': 'い.く|オウ',
    '復': 'また|フク',
    '志': 'シリング|シ',
    '応': 'あた.る|オウ',
    '快': 'こころよ.い|カイ',
    '性': 'さが|セイ',
    '情': 'なさ.け|ジョウ',
    '態': 'わざ.と|タイ',
    '慣': 'な.れる|カン',
    '承': 'うけたまわ.る|ショウ',
    '技': 'わざ|ギ',
    '招': 'まね.く|ショウ',
    '授': 'さず.ける|ジュ',
    '採': 'と.る|サイ',
    '接': 'つ.ぐ|セツ',
    '提': 'さ.げる|テイ',
    '損': 'そこ.なう|ソン',
    '支': 'ささ.える|シ',
    '政': 'まつりごと|セイ',
    '故': 'ゆえ|コ',
    '敵': 'かたき|テキ',
    '断': 'た.つ|ダン',
    '旧': 'ふる.い|キュウ',
    '易': 'やさ.しい|エキ',
    '暴': 'あば.く|ボウ',
    '条': 'えだ|ジョウ',
    '枝': 'えだ|シ',
    '桜': 'さくら|オウ',
    '検': 'しら.べる|ケン',
    '構': 'かま.える|コウ',
    '武': 'たけ|ブ',
    '比': 'くら.べる|ヒ',
    '永': 'なが.い|エイ',
    '河': 'かわ|カ',
    '混': 'ま.じる|コン',
    '減': 'へ.る|ゲン',
    '測': 'はか.る|ソク',
    '準': 'じゅん.じる|ジュン',
    '潔': 'いさぎよ.い|ケツ',
    '災': 'わざわ.い|サイ',
    '燃': 'も.える|ネン',
    '犯': 'おか.す|ハン',
    '独': 'ひと.り|ドク',
    '率': 'ひき.いる|ソツ',
    '現': 'あらわ.れる|ゲン',
    '留': 'と.める|リュウ',
    '略': 'ほぼ|リャク',
    '益': 'ま.す|エキ',
    '眼': 'まなこ|ガン',
    '破': 'やぶ.る|ハ',
    '確': 'たし.か|カク',
    '示': 'しめ.す|ジ',
    '移': 'うつ.る|イ',
    '程': 'ほど|テイ',
    '築': 'きず.く|チク',
    '素': 'もと|ソ',
    '経': 'へ.る|ケイ',
    '統': 'す.べる|トウ',
    '絶': 'た.える|ゼツ',
    '綿': 'わた|メン',
    '総': 'す.べて|ソウ',
    '編': 'あ.む|ヘン',
    '織': 'お.る|ショク',
    '罪': 'つみ|ザイ',
    '群': 'む.れる|グン',
    '耕': 'たがや.す|コウ',
    '肥': 'こ.える|ヒ',
    '能': 'よ.く|ノウ',
    '興': 'おこ.る|コウ',
    '舌': 'した|ゼツ',
    '舎': 'やど.る|シャ',
    '術': 'すべ|ジュツ',
    '解': 'と.く|カイ',
    '設': 'もう.ける|セツ',
    '許': 'ゆる.す|キョ',
    '証': 'あかし|ショウ',
    '謝': 'あやま.る|シャ',
    '識': 'し.る|シキ',
    '護': 'まも.る|ゴ',
    '豊': 'ゆた.か|ホウ',
    '財': 'たから|ザイ',
    '貧': 'まず.しい|ヒン',
    '責': 'せ.める|セキ',
    '貸': 'か.す|タイ',
    '賛': 'たす.ける|サン',
    '質': 'たち|シツ',
    '述': 'の.べる|ジュツ',
    '迷': 'まよ.う|メイ',
    '退': 'しりぞ.く|タイ',
    '逆': 'さか|ギャク',
    '造': 'つく.る|ゾウ',
    '過': 'す.ぎる|カ',
    '適': 'かな.う|テキ',
    '酸': 'す.い|サン',
    '鉱': 'あらがね|コウ',
    '銅': 'あかがね|ドウ',
    '銭': 'ぜに|セン',
    '防': 'ふせ.ぐ|ボウ',
    '限': 'かぎ.る|ゲン',
    '険': 'けわ.しい|ケン',
    '際': 'きわ|サイ',
    '雑': 'まじ.える|ザツ',
    '非': 'あら.ず|ヒ',
    '預': 'あず.ける|ヨ',
    '領': 'えり|リョウ',
    '額': 'ひたい|ガク',
    '飼': 'か.う|シ',
    '並': 'な.み|ヘイ',
    '乱': 'みだ.れる|ラン',
    '乳': 'ちち|ニュウ',
    '亡': 'な.い|ボウ',
    '供': 'そな.える|キョウ',
    '値': 'ね|チ',
    '傷': 'きず|ショウ',
    '優': 'やさ.しい|ユウ',
    '党': 'なかま|トウ',
    '冊': 'ふみ|サツ',
    '処': 'ところ|ショ',
    '刻': 'きざ.む|コク',
    '割': 'わ.る|カツ',
    '創': 'つく.る|ソウ',
    '勤': 'つと.める|キン',
    '危': 'あぶ.ない|キ',
    '卵': 'たまご|ラン',
    '厳': 'おごそ.か|ゲン',
    '収': 'おさ.める|シュウ',
    '后': 'きさき|コウ',
    '否': 'いな|ヒ',
    '吸': 'す.う|キュウ',
    '呼': 'よ.ぶ|コ',
    '善': 'よ.い|ゼン',
    '困': 'こま.る|コン',
    '垂': 'た.れる|スイ',
    '城': 'しろ|ジョウ',
    '奏': 'かな.でる|ソウ',
    '奮': 'ふる.う|フン',
    '姿': 'すがた|シ',
    '存': 'ながら.える|ソン',
    '宗': 'むね|シュウ',
    '宝': 'たから|ホウ',
    '宣': 'のたま.う|セン',
    '密': 'ひそ.か|ミツ',
    '専': 'もっぱ.ら|セン',
    '射': 'い.る|シャ',
    '将': 'まさ.に|ショウ',
    '尊': 'たっと.い|ソン',
    '就': 'つ.く|シュウ',
    '届': 'とど.ける|カイ',
    '己': 'おのれ|コ',
    '巻': 'ま.く|カン',
    '幕': 'とばり|マク',
    '干': 'ほ.す|カン',
    '幼': 'おさな.い|ヨウ',
    '庁': 'やくしょ|チョウ',
    '座': 'すわ.る|ザ',
    '延': 'の.びる|エン',
    '従': 'したが.う|ジュウ',
    '忘': 'わす.れる|ボウ',
    '我': 'われ|ガ',
    '担': 'かつ.ぐ|タン',
    '拝': 'おが.む|ハイ',
    '拡': 'ひろ.がる|カク',
    '捨': 'す.てる|シャ',
    '探': 'さぐ.る|タン',
    '推': 'お.す|スイ',
    '揮': 'ふる.う|キ',
    '操': 'みさお|ソウ',
    '敬': 'うやま.う|ケイ',
    '映': 'うつ.る|エイ',
    '暖': 'あたた.か|ダン',
    '暮': 'く.れる|ボ',
    '朗': 'ほが.らか|ロウ',
    '机': 'つくえ|キ',
    '染': 'そ.める|セン',
    '株': 'かぶ|シュ',
    '権': 'おもり|ケン',
    '樹': 'き|ジュ',
    '欲': 'ほっ.する|ヨク',
    '沿': 'そ.う|エン',
    '泉': 'いずみ|セン',
    '洗': 'あら.う|セン',
    '済': 'す.む|サイ',
    '源': 'みなもと|ゲン',
    '潮': 'しお|チョウ',
    '激': 'はげ.しい|ゲキ',
    '灰': 'はい|カイ',
    '熟': 'う.れる|ジュク',
    '片': 'かた-|ヘン',
    '異': 'こと|イ',
    '疑': 'うたが.う|ギ',
    '痛': 'いた.い|ツウ',
    '盛': 'も.る|セイ',
    '看': 'み.る|カン',
    '砂': 'すな|サ',
    '私': 'わたくし|シ',
    '秘': 'ひ.める|ヒ',
    '穴': 'あな|ケツ',
    '窓': 'まど|ソウ',
    '筋': 'すじ|キン',
    '簡': 'えら.ぶ|カン',
    '紅': 'べに|コウ',
    '納': 'おさ.める|ノウ',
    '絹': 'きぬ|ケン',
    '縦': 'たて|ジュウ',
    '縮': 'ちぢ.む|シュク',
    '聖': 'ひじり|セイ',
    '背': 'せ|ハイ',
    '胸': 'むね|キョウ',
    '脳': 'のうずる|ノウ',
    '腹': 'はら|フク',
    '臓': 'はらわた|ゾウ',
    '臨': 'のぞ.む|リン',
    '至': 'いた.る|シ',
    '若': 'わか.い|ジャク',
    '著': 'あらわ.す|チョ',
    '蒸': 'む.す|ジョウ',
    '蔵': 'くら|ゾウ',
    '蚕': 'かいこ|サン',
    '衆': 'おお.い|シュウ',
    '裁': 'た.つ|サイ',
    '装': 'よそお.う|ソウ',
    '裏': 'うら|リ',
    '補': 'おぎな.う|ホ',
    '視': 'み.る|シ',
    '覧': 'み.る|ラン',
    '討': 'う.つ|トウ',
    '訪': 'おとず.れる|ホウ',
    '訳': 'わけ|ヤク',
    '認': 'みと.める|ニン',
    '誠': 'まこと|セイ',
    '誤': 'あやま.る|ゴ',
    '諸': 'もろ|ショ',
    '警': 'いまし.める|ケイ',
    '貴': 'たっと.い|キ',
    '遺': 'のこ.す|イ',
    '郷': 'さと|キョウ',
    '針': 'はり|シン',
    '鋼': 'はがね|コウ',
    '閉': 'と.じる|ヘイ',
    '降': 'お.りる|コウ',
    '除': 'のぞ.く|ジョ',
    '障': 'さわ.る|ショウ',
    '難': 'かた.い|ナン',
    '革': 'かわ|カク',
    '頂': 'いただ.く|チョウ',
    '骨': 'ほね|コツ'
  };

  // per-character readings can't know that 日本 is にほん and not にちほん.
  // this is a small override-table for the words that get it wrong most often.
  // (a full reading-dictionary is the real fix - see the changelog)
  var words = {
    '私': 'わたし', '僕': 'ぼく', '俺': 'おれ', '君': 'きみ', '彼': 'かれ', '彼女': 'かのじょ',
    '日本': 'にほん', '日本語': 'にほんご', '日本人': 'にほんじん', '東京': 'とうきょう',
    '英語': 'えいご', '中国': 'ちゅうごく', '韓国': 'かんこく', '大阪': 'おおさか', '京都': 'きょうと',
    '今日': 'きょう', '明日': 'あした', '昨日': 'きのう', '毎日': 'まいにち', '今朝': 'けさ',
    '一昨日': 'おととい', '明後日': 'あさって', '今年': 'ことし', '去年': 'きょねん', '来年': 'らいねん',
    '時間': 'じかん', '時計': 'とけい', '手紙': 'てがみ', '写真': 'しゃしん', '電話': 'でんわ',
    '学生': 'がくせい', '先生': 'せんせい', '学校': 'がっこう', '大学': 'だいがく', '会社': 'かいしゃ',
    '友達': 'ともだち', '家族': 'かぞく', '子供': 'こども', '大人': 'おとな', '両親': 'りょうしん',
    '本': 'ほん', '人': 'ひと', '男': 'おとこ', '女': 'おんな', '水': 'みず', '火': 'ひ', '木': 'き',
    '空': 'そら', '海': 'うみ', '山': 'やま', '川': 'かわ', '花': 'はな', '犬': 'いぬ', '猫': 'ねこ',
    '車': 'くるま', '家': 'いえ', '店': 'みせ', '駅': 'えき', '道': 'みち', '町': 'まち', '国': 'くに',
    '目': 'め', '耳': 'みみ', '口': 'くち', '手': 'て', '足': 'あし', '頭': 'あたま', '顔': 'かお',
    '朝': 'あさ', '昼': 'ひる', '夜': 'よる', '雨': 'あめ', '雪': 'ゆき', '風': 'かぜ', '天気': 'てんき',
    '食べ物': 'たべもの', '飲み物': 'のみもの', '御飯': 'ごはん', '料理': 'りょうり', '野菜': 'やさい',
    '映画': 'えいが', '音楽': 'おんがく', '仕事': 'しごと', '勉強': 'べんきょう', '質問': 'しつもん',
    '一': 'いち', '二': 'に', '三': 'さん', '四': 'よん', '五': 'ご', '六': 'ろく', '七': 'なな',
    '八': 'はち', '九': 'きゅう', '十': 'じゅう', '百': 'ひゃく', '千': 'せん', '万': 'まん', '円': 'えん',
    // 熟字訓 - readings that belong to the whole word, not its characters
    '美味しい': 'おいしい', '一人': 'ひとり', '二人': 'ふたり',
    '大丈夫': 'だいじょうぶ', '上手': 'じょうず', '下手': 'へた', '眼鏡': 'めがね', '果物': 'くだもの',
    '八百屋': 'やおや', '土産': 'みやげ', '相撲': 'すもう', '風邪': 'かぜ', '田舎': 'いなか',
    '素敵': 'すてき', '素晴らしい': 'すばらしい', '綺麗': 'きれい', '沢山': 'たくさん',
    // 来る is irregular in speech as well as in grammar - こ / き / く
    '来る': 'くる', '来ます': 'きます', '来ました': 'きました', '来た': 'きた', '来て': 'きて',
    '来ない': 'こない', '来なかった': 'こなかった', '来い': 'こい', '来られる': 'こられる',
    '食べる': 'たべる', '食べます': 'たべます', '食べた': 'たべた', '食べて': 'たべて',
  };

  // the reading-table is written in katakana - fold it to hiragana so the
  // romanizer only has to know one script
  const toHiragana = function (str) {
    let out = '';
    for (let i = 0; i < str.length; i += 1) {
      const c = str[i];
      out += c >= 'ァ' && c <= 'ヶ' ? String.fromCharCode(c.charCodeAt(0) - 0x60) : c;
    }
    return out
  };

  const isKanji$1 = (c) => c >= '一' && c <= '龯';

  // the kun-reading is written 'い.く' - the part before the dot is what the
  // kanji itself spells;  the rest is the okurigana already in the text
  const kunStem = (kun) => kun.split('.')[0];

  const soundOut = function (char, type) {
    const r = readings$1[char];
    if (!r) {
      return char
    }
    const [kun, on] = r.split('|');
    const pick = type === 'kun' ? kun || on : on || kun;
    return toHiragana(kunStem(pick || char))
  };

  /**
   * sound-out a word's kanji.
   * a lone kanji followed by okurigana (行き, 読む) is a native verb, so it
   * takes its kun-reading.  a run of two or more kanji (勉強) is a sino-japanese
   * compound, and takes the on-reading.
   */
  /**
   * 食べました isn't in the override table, but its dictionary-form 食べる is.
   * the root tells us what its kanji spells (食 → た), and the okurigana is
   * already right there in the text.
   */
  const fromRoot = function (word, root) {
    const reading = words[root];
    if (!reading) {
      return null
    }
    // the kanji sit at the front of both the word and its root
    const stem = root.split('').findIndex(c => !isKanji$1(c));
    if (stem <= 0) {
      return null
    }
    const okurigana = root.slice(stem);
    if (!reading.endsWith(okurigana)) {
      return null
    }
    const kanjiSound = reading.slice(0, reading.length - okurigana.length);
    return word.startsWith(root.slice(0, stem)) ? kanjiSound + word.slice(stem) : null
  };

  const spellKanji = function (word, type, root) {
    if (words[word] !== undefined) {
      return words[word]
    }
    if (root && root !== word) {
      const viaRoot = fromRoot(word, root);
      if (viaRoot) {
        return viaRoot
      }
    }
    let out = '';
    let i = 0;
    while (i < word.length) {
      if (!isKanji$1(word[i])) {
        out += word[i];
        i += 1;
        continue
      }
      // how long is this run of kanji?
      let run = '';
      while (i < word.length && isKanji$1(word[i])) {
        run += word[i];
        i += 1;
      }
      const use = (run.length > 1 ? 'on' : 'kun');
      run.split('').forEach(c => {
        out += soundOut(c, use);
      });
    }
    return out
  };

  // は, へ and を are pronounced wa, e and o when they're particles
  const particleSound = { 'は': 'wa', 'へ': 'e', 'を': 'o' };

  const romanji$1 = function (view) {
    view.document.forEach(terms => {
      terms.forEach(term => {
        if (particleSound[term.text] && term.tags.has('Particle')) {
          term.romanji = particleSound[term.text];
          return
        }
        let word = term.normal;
        // any kanji in the word needs sounding-out first
        if (/[一-龯]/.test(word)) {
          word = spellKanji(word, null, term.root || roots[word]);
        }
        term.romanji = toRomanji(word);
      });
    });
    return view
  };

  const readings = function (view) {
    view.document.forEach(terms => {
      terms.forEach(term => {
        if (/[一-龯]/.test(term.text)) {
          term.reading = spellKanji(term.normal, null, term.root || roots[term.normal]);
        }
      });
    });
    return view
  };
  var compute = { romanji: romanji$1, readings };

  var romanji = {
    compute,
    api: api$4
  };

  // japanese sentence-boundaries that the english parser misses.
  // this runs after the english sentence-splitter, on its results
  const MAX_QUOTE = 500;
  const MAX_MERGE = 8;
  const quotes = [['「', '」'], ['『', '』'], ['（', '）']];
  const kana = '\\p{sc=Han}\\p{sc=Hiragana}\\p{sc=Katakana}ー';
  const endsNewline = /\n\s*$/;
  const hasLetter = /\p{L}/u;

  // a sentence can end without any whitespace -
  const boundary = new RegExp(
    [
      // 'うそ!信じられない' - ascii punctuation
      `(?<=[${kana}])[!?]+(?=[${kana}「『])`,
      // 'そうですか．わかりました' - a fullwidth period (but not '３．１４')
      `(?<=[${kana}])[．.](?=[${kana}「『])`,
    ].join('|'),
    'gu'
  );

  const count = (str, char) => str.split(char).length - 1;

  // are we inside a quotation, or some brackets?
  const isOpen = function (str) {
    return quotes.some(([open, close]) => count(str, open) > count(str, close))
  };

  // put a quotation back together, when it has many sentences in it
  const quoteMerge = function (arr) {
    const out = [];
    for (let i = 0; i < arr.length; i += 1) {
      let str = arr[i];
      if (isOpen(str)) {
        let merged = str;
        for (let n = i + 1; n < arr.length && n - i < MAX_MERGE; n += 1) {
          if (endsNewline.test(merged)) {
            break
          }
          merged += arr[n];
          if (merged.length > MAX_QUOTE) {
            break
          }
          if (!isOpen(merged)) {
            // the quotation closes here
            str = merged;
            i = n;
            break
          }
        }
      }
      out.push(str);
    }
    return out
  };

  const resplit = function (str) {
    const out = [];
    let start = 0;
    for (const m of str.matchAll(boundary)) {
      const end = m.index + m[0].length;
      const before = str.slice(start, end);
      // don't split inside a quotation, or leave a piece with no words in it
      if (!hasLetter.test(before) || isOpen(before)) {
        continue
      }
      out.push(before);
      start = end;
    }
    out.push(str.slice(start));
    return out
  };

  // 'Mr.' is not the end of a sentence, even with no space before it - '彼はMr. Smithです'
  const beforeLatin = new RegExp(`^.*[${kana}、。](?=[A-Za-z]+\\. *$)`, 'u');
  const wrapIsSentence = function (isSentence) {
    return function (str, abbrevs, foundLetter) {
      return isSentence(str.replace(beforeLatin, ' '), abbrevs, foundLetter)
    }
  };

  // a closing quote after the stop is not a new sentence - '「行く！」「だめ！」'
  // (but a new line is)
  const endsQuote = /[。！？｡!?．.][」』）】〕》〉”]+[^\S\n]*$/;
  const closeMerge = function (arr) {
    const out = [];
    arr.forEach(str => {
      const last = out[out.length - 1];
      if (last !== undefined && endsQuote.test(last)) {
        out[out.length - 1] += str;
        return
      }
      out.push(str);
    });
    return out
  };

  /** add our own passes to the end of the english sentence-splitter */
  const wrap = function (splitSentences) {
    return function (text, world) {
      let arr = splitSentences(text, world);
      arr = quoteMerge(arr);
      arr = arr.flatMap(resplit);
      arr = closeMerge(arr);
      return arr
    }
  };

  // which script is a character written in?
  // every function here takes one whole character - which may be two utf-16
  // units long (𠮷, 😀).  use charAt() to read one out of a string.

  const astralHan = /^\p{sc=Han}$/u;

  const isHiragana = function (ch) {
    return ch >= '぀' && ch <= 'ゟ'
  };

  const isKatakana = function (ch) {
    // ・ (U+30FB) sits inside the katakana block but is punctuation - it
    // separates the parts of a foreign name, ジョン・スミス
    if (ch === '・' || ch === '゠') {
      return false
    }
    return (ch >= '゠' && ch <= 'ヿ') || (ch >= 'ㇰ' && ch <= 'ㇿ')
  };

  const isKanji = function (ch) {
    if (ch === undefined) {
      return false
    }
    if (ch.length === 2) {
      // the rarer kanji live outside the first 65k characters - 𠮷, 𩸽
      return astralHan.test(ch)
    }
    return (
      (ch >= '一' && ch <= '龯') ||
      (ch >= '㐀' && ch <= '䶿') ||
      ch === '々' || // 々 - the repeat-mark, as in 人々
      ch === '〆' ||
      ch === 'ヶ'
    )
  };

  const isNumber$2 = function (c) {
    return (c >= '0' && c <= '9') || (c >= '０' && c <= '９') // half & full-width
  };

  const isAscii = function (c) {
    return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= 'Ａ' && c <= 'Ｚ') || (c >= 'ａ' && c <= 'ｚ')
  };

  // 😀, and the invisible characters that join emoji together
  const pictograph = /^[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}]$/u;
  const emojiJoiners = new Set(['\u200d', '\ufe0f', '\u20e3']);
  const isEmoji = (c) => c !== undefined && pictograph.test(c) && !isNumber$2(c) && c !== '#' && c !== '*';
  const isEmojiJoiner = (c) => emojiJoiners.has(c);

  // ---- punctuation ----
  // there is one rule, and this is it: anything that isn't a letter, a number,
  // or a mark on a letter is punctuation.  punctuation is never a term, or part
  // of one - it's kept in the `pre` and `post` of the words on either side.
  // (a few things are words made of symbols - 5%, C++ - see ./whitespace.js)
  const notWord = /^[\p{P}\p{S}\p{Z}\p{C}]$/u;
  // …except these, which are read aloud - 5% is 五パーセント
  const symbolWords = new Set(['%', '％', '‰']);
  const isPunctuation = function (c) {
    return c !== undefined && notWord.test(c) && !isEmoji(c) && !symbolWords.has(c)
  };
  // 「『（【 and “ - these belong to the word after them, not the one before.
  // so do the signs that are written in front of things - ¥500, #タグ, @名前, 〒100
  const opener = /^[\p{Ps}\p{Pi}\p{Sc}#@〒]$/u;
  const isOpener = (c) => c !== undefined && opener.test(c);

  const isLowSurrogate = (c) => c >= '\udc00' && c <= '\udfff';
  const isHighSurrogate = (c) => c >= '\ud800' && c <= '\udbff';

  /** the whole character at i - both halves of it, if it has two */
  const charAt = function (txt, i) {
    const c = txt[i];
    if (c !== undefined && isHighSurrogate(c) && i + 1 < txt.length && isLowSurrogate(txt[i + 1])) {
      return c + txt[i + 1]
    }
    return c
  };

  const getType = function (c) {
    // ー is the 長音符 - it continues whatever script it follows
    if (c === 'ー' || c === 'ｰ') {
      return 'katakana'
    }
    if (isHiragana(c)) {
      return 'hiragana'
    }
    if (isKatakana(c)) {
      return 'katakana'
    }
    if (isKanji(c)) {
      return 'kanji'
    }
    if (isNumber$2(c)) {
      return 'number'
    }
    if (isAscii(c)) {
      return 'ascii'
    }
    if (isPunctuation(c)) {
      return 'punctuation'
    }
    return 'other'
  };

  // ---- width ----
  // ｺﾝﾋﾟｭｰﾀ, Ｇｏｏｇｌｅ and １２３ are コンピュータ, Google and 123, typed differently.
  // the text is never changed, but words are looked-up by their plain form.

  // ﾞ and ﾟ follow their kana, as does a combining ゛
  const dakuten = '\u3099';
  const handakuten = '\u309a';
  const isVoicing = (c) => c === 'ﾞ' || c === 'ﾟ' || c === dakuten || c === handakuten;
  // full-width and half-width forms, and the other compatibility blocks
  const wide = /[\uff00-\uffef\u2000-\u2fff\u3200-\u33ff\uf900-\ufaff]/;

  /**
   * the plain-width form of some text, and where each of its characters came from.
   * `map[i]` is the index, in the original, of the i'th character of `norm`,
   * so that `txt.slice(map[a], map[b])` is the original of `norm.slice(a, b)`.
   */
  const normalize = function (txt) {
    // most text has nothing to change
    if (!wide.test(txt) && !txt.includes(dakuten) && !txt.includes(handakuten)) {
      return { norm: txt, map: null }
    }
    let norm = '';
    const map = [];
    let i = 0;
    while (i < txt.length) {
      let unit = charAt(txt, i);
      while (i + unit.length < txt.length && isVoicing(txt[i + unit.length])) {
        unit += txt[i + unit.length];
      }
      let plain = unit.normalize('NFKC');
      // ㈱ is '(株)', and ㍻ is '平成' - but one character can't become three
      // and still be found again.  those are left as they are
      if (plain.length !== 1) {
        plain = unit;
      }
      for (let k = 0; k < plain.length; k += 1) {
        map.push(plain.length === unit.length ? i + k : i);
      }
      norm += plain;
      i += unit.length;
    }
    map.push(txt.length);
    return { norm, map }
  };

  // the lexicon lists the common forms of every verb it knows, but a verb can
  // stack endings well past any list - 食べさせられたくなかった.
  // a known verb, and an ending that it really takes, is one word too.

  const hasWord$2 = Object.prototype.hasOwnProperty;
  const MAX = 14;
  const MIN = 3;
  // nothing ends just before one of these
  const cantFollow$1 = new Set('ぁぃぅぇぉっゃゅょゎー');
  // a て-form and its helper are two terms - 読んで|いる - so the rules may
  // not join them.  (the contractions are one word - 読んでる, 読んでた)
  const twoTerms = /[てで]い(?:る|ます|た)$/;
  // …and a verb we're only guessing at may not swallow its helper either - 鳴って|いました
  // (and so for the other helpers - 勧めて|くれた, 直して|もらいました, 置いて|あります)
  const helperEnd = /[てで](?:い(?:[るたて]|ます|ない|なかった|ました|ません|ませんでした|れば|たら)|(?:くれ|あげ|もら|しま|ほし|おき|おい|おく|おこ|みる|みた|みて|みま|みよ|あり|ある|あった|きた|きま|くる|いく|いき|いった|くだ)[ぁ-ん]*)$/;
  const endsInHelper = (str) => helperEnd.test(str);
  // 水|しか|ない is 'nothing but' - the particle, and not a form of 敷く.
  // the particle comes after a word, and never after を - so 布団を|しかない is still the verb
  const isShika = (txt, i) => txt.startsWith('しかな', i) && i > 0 && txt[i - 1] !== 'を';

  // the longest form of する that begins at i - します, しました, して
  const suruStart = new Set('しすさせ');
  const MAX_SURU = 8;
  const suruForm = function (txt, i, lexicon, roots) {
    if (!suruStart.has(txt[i])) {
      return null
    }
    for (let len = Math.min(MAX_SURU, txt.length - i); len > 1; len -= 1) {
      const str = txt.substr(i, len);
      if (hasWord$2.call(lexicon, str) && (str === 'する' || roots[str] === 'する') && !cantFollow$1.has(txt[i + len])) {
        return str
      }
    }
    return null
  };

  const isVerb = function (lexicon, str) {
    if (!hasWord$2.call(lexicon, str)) {
      return false
    }
    const tags = lexicon[str];
    return tags === 'Verb' || (Array.isArray(tags) && tags.includes('Verb'))
  };

  /**
   * the longest inflected verb that begins at i - or null.
   * it has to be longer than `past`, and not already in the lexicon.
   */
  const verbRule = function (txt, i, lexicon, past = i) {
    // a verb is some kanji (or none), and then kana
    let stop = i;
    while (stop < txt.length && stop - i < MAX && isKanji(txt[stop])) {
      stop += 1;
    }
    const kana = stop;
    while (stop < txt.length && stop - i < MAX && isHiragana(txt[stop])) {
      stop += 1;
    }
    if (isShika(txt, i)) {
      return null
    }
    const isKnown = (w) => isVerb(lexicon, w);
    for (let j = stop; j >= i + MIN && j > kana && j > past; j -= 1) {
      const str = txt.slice(i, j);
      if (hasWord$2.call(lexicon, str) || cantFollow$1.has(txt[j]) || twoTerms.test(str)) {
        continue
      }
      const found = deconjugate(str, isKnown);
      if (found && found.guess !== true && isKnown(found.root)) {
        return str
      }
    }
    return null
  };

  // a particle can't be the first kana of a verb's okurigana - 「木で作った」
  // is 木 + で + 作った, not 木で + 作った
  const particleStart = new Set(['は', 'が', 'を', 'に', 'へ', 'と', 'も', 'の', 'か', 'ね', 'よ', 'や', 'で', 'ば']);
  const MAX_TAIL = 6;
  // …nor can the copula, or まで - 嘘じゃない and 大阪まで are not verbs
  const notOkurigana = /^(?:じゃ|だ|です|まで)/;

  /** could this kana be the start of a verb's ending? */
  const canBeOkurigana = (str) => str !== '' && !particleStart.has(str[0]) && !notOkurigana.test(str);

  const isHiraganaWord = (str) => str.split('').every(isHiragana);

  /**
   * 含まれている is a verb even though 含む isn't in the lexicon.
   * glue an unknown kanji stem onto the inflectional tail that follows it.
   */
  const attachOkurigana = function (arr, lexicon = lexicon$1) {
    const out = [];
    for (let i = 0; i < arr.length; i += 1) {
      const head = arr[i];
      // only an unknown kanji can pick up okurigana.  a verb's stem is one
      // kanji - a longer chunk is a compound noun, and 大学生じゃない or
      // 大阪まで are not verbs
      if (lexicon[head] || head.length !== 1 || !isKanji(head)) {
        out.push(head);
        continue
      }
      // collect the hiragana tokens that follow it
      let tail = '';
      let end = i;
      for (let o = i + 1; o < arr.length; o += 1) {
        if (!isHiraganaWord(arr[o]) || tail.length + arr[o].length > MAX_TAIL) {
          break
        }
        tail += arr[o];
        end = o;
      }
      if (!canBeOkurigana(tail)) {
        out.push(head);
        continue
      }
      // try the longest tail first, shrinking a token at a time
      let joined = head;
      let taken = i;
      for (let o = end; o > i; o -= 1) {
        const candidate = head + arr.slice(i + 1, o + 1).join('');
        // 鳴って|います stays two terms
        if (candidate.length - head.length < 2 || endsInHelper(candidate)) {
          continue
        }
        if (lexicon[candidate] || deconjugate(candidate)) {
          joined = candidate;
          taken = o;
          break
        }
      }
      out.push(joined);
      i = taken;
    }
    return out
  };

  // 漢数字 → a javascript number.
  // japanese numerals are positional-by-power rather than positional-by-digit:
  // 三百二十一 is (3×100) + (2×10) + 1, and 三万 is 3×10,000.

  const digits = {
    '〇': 0, '零': 0, '０': 0, '0': 0,
    '一': 1, '壱': 1, '１': 1, '1': 1,
    '二': 2, '弐': 2, '２': 2, '2': 2,
    '三': 3, '参': 3, '３': 3, '3': 3,
    '四': 4, '肆': 4, '４': 4, '4': 4,
    '五': 5, '伍': 5, '５': 5, '5': 5,
    '六': 6, '陸': 6, '６': 6, '6': 6,
    '七': 7, '漆': 7, '７': 7, '7': 7,
    '八': 8, '捌': 8, '８': 8, '8': 8,
    '九': 9, '玖': 9, '９': 9, '9': 9,
  };
  // powers that stack inside a group
  const small$1 = { '十': 10, '拾': 10, '百': 100, '佰': 100, '千': 1000, '仟': 1000 };
  // powers that close a group off
  const large$1 = { '万': 1e4, '萬': 1e4, '億': 1e8, '兆': 1e12, '京': 1e16 };

  const isNumeral = function (c) {
    return digits[c] !== undefined || small$1[c] !== undefined || large$1[c] !== undefined
  };

  // a whole number - 二十三, 23, ２３
  const toInteger = function (str) {
    if (!str) {
      return null
    }
    let total = 0;    // everything closed off by 万/億/兆
    let section = 0;  // the current group, below 10,000
    let current = 0;  // the digits seen since the last power
    let seen = false;

    for (let i = 0; i < str.length; i += 1) {
      const c = str[i];
      if (digits[c] !== undefined) {
        // 15 and １５ are positional, so keep multiplying up
        current = Number(current * 10) + Number(digits[c]);
        seen = true;
        continue
      }
      if (small$1[c] !== undefined) {
        // 十 on its own is 10, not 0
        section += (current === 0 ? 1 : current) * small$1[c];
        current = 0;
        seen = true;
        continue
      }
      if (large$1[c] !== undefined) {
        // a bare 万 is 10,000 - but 五十万 is 50×10,000, not 51×10,000
        const group = section + current;
        total += (group === 0 ? 1 : group) * large$1[c];
        section = 0;
        current = 0;
        seen = true;
        continue
      }
      return null // not a numeral
    }
    if (!seen) {
      return null
    }
    return total + section + current
  };

  // the marks that can sit between a number and its decimals -
  // 1.5, １．５, 一・五, and 一点五 as it's read aloud
  const isDecimalPoint = (c) => c === '.' || c === '．' || c === '・' || c === '点';

  // the decimals are read out digit-by-digit - 〇・二五, never 〇・二十五
  const isDigits = function (str) {
    for (let i = 0; i < str.length; i += 1) {
      if (digits[str[i]] === undefined) {
        return false
      }
    }
    return str.length > 0
  };

  /** parse a japanese numeral - returns null if the string isn't one */
  const toNumber = function (str) {
    if (!str || typeof str !== 'string') {
      return null
    }
    // 1,000 and １，０００ - the comma is only there to be read
    str = str.replace(/([0-9０-９])[,，](?=[0-9０-９]{3})/g, '$1');
    // 一・五 - a whole number, one decimal point, then plain digits
    for (let i = 0; i < str.length; i += 1) {
      if (!isDecimalPoint(str[i])) {
        continue
      }
      const whole = toInteger(str.slice(0, i));
      let decimals = str.slice(i + 1);
      // 1.5万 is 15,000 - the 万 multiplies all of it
      let end = decimals.length;
      while (end > 0 && large$1[decimals[end - 1]] !== undefined) {
        end -= 1;
      }
      const unit = decimals.slice(end);
      decimals = decimals.slice(0, end);
      if (whole === null || !isDigits(decimals)) {
        return null
      }
      // build it from a string, so 〇・一 is 0.1 and not 0.1000000001
      const num = Number(whole + '.' + decimals.split('').map(c => digits[c]).join(''));
      if (unit === '') {
        return num
      }
      // ... and tidy the float - 1.1万 is 11000, not 11000.000000000002
      return Number((num * toInteger(unit)).toPrecision(15))
    }
    return toInteger(str)
  };

  // 複合動詞 - a verb's stem, and a second verb that finishes it off.
  // 走り出す 'start running', 食べ始める 'begin to eat', 飲みすぎる 'drink too much'.
  // the pair is one verb, and it conjugates on its second half.
  //
  // only a small set of verbs do this freely - these are them:
  const second = new Set([
    '出す', '始める', '始まる', '続ける', '続く', '終わる', '終える', '過ぎる', 'すぎる',
    '込む', '合う', '合わせる', '直す', '切る', '切れる', '掛ける', 'かける', '上げる', '上がる',
    '入れる', '付ける', 'つける', '回る', '回す', '替える', '換える', '返す', '返る', '取る',
    '忘れる', '慣れる', '損なう', '尽くす', '抜く', '通す', '歩く', '飛ばす', '倒す',
    // 言い渡す, 乗り遅れる, 組み立てる, 取り消す, 付け加える, 持ち帰る
    '渡す', '渡る', '遅れる', '立てる', '立つ', '消す', '加える', '帰る', '戻る', '戻す',
    '下げる', '下ろす', '降りる', '落とす', '落ちる', '着く', '着ける', '止める', '止まる',
    '逃す', '逃げる', '残す', '残る', '分ける', '比べる', '並べる', '送る', '届ける', '寄せる',
    '離す', '離れる', '掛かる', 'かかる', '越える', '越す', '捨てる', '当てる', '当たる',
    '付く', 'つく', '去る', '起こす', '交わす', '果たす', '間違える', '壊す', '破る', '進める', '移る',
    // the lexicon reads かける as a form of かく - 呼びかけ, 話しかける
    'かく',
  ]);

  const isSecondVerb = (dict) => second.has(dict);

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

  const hasWord$1 = Object.prototype.hasOwnProperty;
  const isWord = (lexicon, str) => hasWord$1.call(lexicon, str);

  const hasTag$1 = function (lexicon, str, want) {
    const tags = lexicon[str];
    if (typeof tags === 'string') {
      return want.has(tags.replace(/^#/, ''))
    }
    return Array.isArray(tags) && tags.some(t => want.has(t))
  };
  const timeTags = new Set(['Date', 'Time', 'WeekDay', 'Season', 'AmPm', 'Duration']);
  const placeTags = new Set(['City', 'Country']);
  const negators = new Set('不無未非');
  // 東京 + 都, 大阪 + 府, 京都 + 市, 中国 + 人 - what a place-name can end in
  const placeSuffix = new Set('都府県市区町村駅港人語製産内');
  // what a time-word can end in - 来年|度, 今週|末, 午前|中
  const timeSuffix = new Set('度末中間分頃後前内来初旬半号付版代目');
  const pronoun = new Set(['Pronoun']);
  const adverb = new Set(['Adverb']);
  const lastName = new Set(['LastName']);
  // 山田 + 家, 田中 + 屋 - what a family-name can end in, that isn't a given-name
  const nameSuffix = new Set('家屋氏君様邸宅組派側');
  const honorific$1 = new Set(['Honorific']);
  const verbStem = new Set(['VerbStem']);
  // what a word can end in - 温暖|化, 感染|者, 可能|性
  const wordSuffix = new Set('化者数的性用式型力率権界法費料員局省庁所館場党制感観論額量品機器線系層別版客店長賞');
  // ..and begin with - 元|首相, 副|社長, 再|検討
  const wordPrefix = new Set('元前副各全新再総現故両');

  // 京 is 10^16, but it never begins a number - 京都 is a city
  const startsNumber = (c) => isNumeral(c) && c !== '京';

  // where does the run of kanji beginning at i end?
  const runEnd = function (txt, i) {
    let end = i;
    while (end < txt.length) {
      // 𠮷 is two units long
      const c = charAt(txt, end);
      if (!isKanji(c)) {
        break
      }
      end += c.length;
    }
    return end
  };

  // no word begins with one of these, so no word ends just before one -
  // 学生じゃない is not 学 + 生じ (生じる) + ゃない
  const cantStart$1 = new Set('ぁぃぅぇぉっゃゅょゎんー');

  // 東京大学行きます - the last kanji of a run may belong to a word that
  // carries on into the kana.  list them, earliest (so, longest) first.
  const findTails = function (txt, start, end, lexicon, maxLen) {
    const tails = [];
    for (let s = start; s < end; s += 1) {
      const max = Math.min(maxLen, txt.length - s);
      for (let len = max; len > end - s; len -= 1) {
        const str = txt.substr(s, len);
        if (isWord(lexicon, str) && !cantStart$1.has(txt[s + len])) {
          tails.push({ at: s, word: str });
          break
        }
      }
      // 勉強しなければ - a known verb, in a form the lexicon doesn't list
      const last = tails[tails.length - 1];
      const listed = last !== undefined && last.at === s ? s + last.word.length : end;
      const str = verbRule(txt, s, lexicon, listed);
      if (str !== null) {
        if (last !== undefined && last.at === s) {
          tails.pop();
        }
        tails.push({ at: s, word: str });
      }
    }
    return tails
  };

  // split txt[start, end) into known pieces, using as few as possible.
  // returns null if some part of it can't be accounted for.
  const cover = function (txt, start, end, lexicon, opts = {}) {
    const { first = 'start', plain = false } = opts;
    const memo = {};
    const walk = function (p, prev) {
      if (p === end) {
        return []
      }
      const key = p + prev;
      if (memo[key] !== undefined) {
        return memo[key]
      }
      let best = null;
      const consider = function (piece, type) {
        const rest = walk(p + piece.length, type);
        if (rest !== null && (best === null || rest.length + 1 < best.length)) {
          best = [piece].concat(rest);
        }
      };
      // known words, of two or more kanji
      for (let j = end; j >= p + 2; j -= 1) {
        const str = txt.slice(p, j);
        // 三|時|十|分 - after an hour, 十分 is ten minutes, and not 'enough'
        if (prev === 'counter' && txt[p - 1] === '時' && startsNumber(str[0]) && str.endsWith('分')) {
          continue
        }
        if (isWord(lexicon, str)) {
          if (prev === 'number') {
            // 1|時間|半
            consider(str, 'counter');
          } else if (j < end && placeSuffix.has(txt[j]) && hasTag$1(lexicon, str, placeTags)) {
            consider(str + txt[j], 'word');
            consider(str, 'word');
          } else {
            // (an adverb is no part of a compound either - 一番|背)
            const isTime = hasTag$1(lexicon, str, timeTags) || hasTag$1(lexicon, str, adverb);
            consider(str, isTime ? 'time' : 'word');
            // 温暖化, 感染者数 - a suffix or two on the end of it
            if (!plain && !isTime && j < end && wordSuffix.has(txt[j])) {
              consider(str + txt[j], 'word');
              if (j + 1 < end && wordSuffix.has(txt[j + 1])) {
                consider(str + txt[j] + txt[j + 1], 'word');
              }
            }
          }
        }
      }
      // 元首相, 副社長 - a prefix on the front of a word
      if (!plain && wordPrefix.has(txt[p]) && prev !== 'number') {
        for (let j = end; j >= p + 3; j -= 1) {
          const str = txt.slice(p + 1, j);
          if (isWord(lexicon, str) && !hasTag$1(lexicon, str, timeTags)) {
            consider(txt[p] + str, 'word');
          }
        }
      }
      // a whole number - 二十三
      if (prev !== 'number' && startsNumber(txt[p])) {
        let j = p + 1;
        while (j < end && isNumeral(txt[j])) {
          j += 1;
        }
        consider(txt.slice(p, j), 'number');
      }
      // one kanji, on its own
      const c = txt[p];
      if (c === '第' && p + 1 < end && startsNumber(txt[p + 1])) {
        // 第|三|回
        consider(c, 'single');
      } else if (c === '何' && prev !== 'number') {
        // 何|冊 - 'how many' stands in for a number
        consider(c, 'number');
      } else if (c === '半' && prev === 'counter') {
        // 一|時間|半
        consider(c, 'single');
      } else if (isWord(lexicon, c) && !startsNumber(c)) {
        const next = txt[p + 1];
        if (prev === 'number' || prev === 'counter') {
          // 三|人,  五|日|間
          consider(c, prev === 'number' ? 'counter' : 'single');
        } else if (prev === 'time' || hasTag$1(lexicon, c, pronoun)) {
          consider(c, 'single');
        } else if (p + 1 < end && (startsNumber(next) || (next === '何' && c === '今'))) {
          // 第|三|回,  今|何|時
          consider(c, 'single');
        } else if (p === end - 1 && prev === 'word' && hasTag$1(lexicon, c, honorific$1)) {
          consider(c, 'single');
        }
      }
      memo[key] = best;
      return best
    };
    return walk(start, first)
  };

  // the part of a run that isn't an inflected word's stem
  const splitBody = function (txt, start, end, lexicon) {
    // is this the counter of a number written in digits? - 3時間
    const first = isNumeral(txt[start - 1] || '') ? 'number' : 'start';
    if (end - start === 0) {
      return []
    }
    if (end - start === 1) {
      return [txt[start]]
    }
    const found = cover(txt, start, end, lexicon, { first });
    if (found !== null) {
      return found
    }
    // 100|円|玉 - the lexicon knows every counter
    if (first === 'number' && isWord(lexicon, txt[start])) {
      return [txt[start]].concat(splitBody(txt, start + 1, end, lexicon))
    }
    // a number is still a number, whatever comes after it - 三匹目
    if (startsNumber(txt[start])) {
      let j = start + 1;
      while (j < end && isNumeral(txt[j])) {
        j += 1;
      }
      if (j < end) {
        const rest = cover(txt, j, end, lexicon);
        // 三|匹|目 - the lexicon knows every counter
        if (rest === null && isWord(lexicon, txt[j])) {
          return [txt.slice(start, j), txt[j]].concat(splitBody(txt, j + 1, end, lexicon))
        }
        return [txt.slice(start, j)].concat(rest || [txt.slice(j, end)])
      }
    }
    // 毎日|外泊 - a time-word in front of a compound we don't know is its own word
    for (let j = end - 2; j >= start + 2; j -= 1) {
      const str = txt.slice(start, j);
      if (!isWord(lexicon, str) || !hasTag$1(lexicon, str, timeTags)) {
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
      const str = txt.slice(start, j);
      if (!isWord(lexicon, str) || !hasTag$1(lexicon, str, lastName)) {
        continue
      }
      const rest = end - j;
      // 佐藤|健 - a one-kanji name, but only one that isn't a word, or a suffix - 山田|家, 石川|県
      if (rest === 1 && (isWord(lexicon, txt[j]) || placeSuffix.has(txt[j]) || nameSuffix.has(txt[j]))) {
        continue
      }
      if (rest <= 3 && !placeSuffix.has(txt[end - 1])) {
        return [str, txt.slice(j, end)]
      }
      for (let given = 2; given <= 3 && j + given < end; given += 1) {
        const title = cover(txt, j + given, end, lexicon);
        if (title !== null) {
          return [str, txt.slice(j, j + given)].concat(title)
        }
      }
    }
    // 国際|宇宙|基地 - one word of two kanji that we don't know, when plain words that we do know are all the rest.
    // (大学院生 is not 大学|院生 - the kanji on either side of the cut may not make a longer word that we know)
    if (end - start >= 4) {
      for (let g = start; g + 2 <= end; g += 1) {
        const before = g === start ? [] : cover(txt, start, g, lexicon, { first, plain: true });
        const after = g + 2 === end ? [] : cover(txt, g + 2, end, lexicon, { plain: true });
        if (before === null || after === null || before.length + after.length === 0) {
          continue
        }
        const last = before[before.length - 1];
        const joinsBack = last !== undefined && isWord(lexicon, last + txt[g]);
        const joinsOn = after.length > 0 && isWord(lexicon, txt[g + 1] + after[0]);
        if (!joinsBack && !joinsOn) {
          return before.concat(txt.slice(g, g + 2), after)
        }
      }
    }
    // an unknown compound stays whole
    return [txt.slice(start, end)]
  };

  const MAX_OKURI$1 = 6;

  // 手紙届きました - 届く isn't in the lexicon, but its ending gives it away.
  // is the last kanji of this run the stem of a verb we don't know?
  const isUnknownStem = function (txt, end, lexicon) {
    const stem = txt[end - 1];
    if (isLowSurrogate(stem)) {
      return false
    }
    if (isWord(lexicon, stem) || cantStart$1.has(txt[end]) || !canBeOkurigana(txt.slice(end, end + 2))) {
      return false
    }
    let stop = end;
    while (stop < txt.length && stop - end < MAX_OKURI$1 && isHiragana(txt[stop])) {
      stop += 1;
    }
    for (let j = stop; j >= end + 2; j -= 1) {
      if (deconjugate(txt.slice(end - 1, j))) {
        return true
      }
    }
    return false
  };

  /**
   * segment the kanji run that begins at i.
   * returns null when there's no run here (fewer than two kanji), or the
   * pieces and where they end - which may be past the run, in the kana.
   */
  // 十分 is 'enough' - but it's also ten minutes, when something takes that long
  const takesTime = /^(?:も|は)?(?:かか|ほど|ぐらい|くらい|待|遅れ|休)/;
  const isMinutes = function (txt, i, end) {
    return txt[end - 1] === '分' && isNumeral(txt[end - 2]) && (txt[i - 1] === '時' || takesTime.test(txt.slice(end, end + 5)))
  };

  const kanjiRun = function (txt, i, lexicon, maxLen) {
    const end = runEnd(txt, i);
    if (end - i < 2) {
      return null
    }
    // 歩いて|十|分|かかります
    if (startsNumber(txt[i]) && isMinutes(txt, i, end)) {
      let j = i;
      while (j < end - 1 && isNumeral(txt[j])) {
        j += 1;
      }
      if (j === end - 1) {
        return { pieces: [txt.slice(i, j), '分'], end }
      }
    }
    const tails = findTails(txt, i, end, lexicon, maxLen);
    let tail = tails[0];
    // if the run is made of known words, a tail may not cut one in half -
    // 学生|じゃない, not 学|生じ|ゃない
    const whole = cover(txt, i, end, lexicon);
    if (whole !== null) {
      const edges = new Set();
      let at = i;
      whole.forEach(str => {
        edges.add(at);
        at += str.length;
      });
      tail = tails.find(o => edges.has(o.at));
    }
    if (tail === undefined) {
      // 外泊 + します - a compound we don't know, and its する, are one verb
      // (再検討 + する - a word we only know by its prefix or suffix is one too)
      const suru = suruForm(txt, end, lexicon, roots);
      if (suru !== null) {
        const pieces = splitBody(txt, i, end, lexicon);
        const last = pieces[pieces.length - 1];
        if (last.length >= 2 && !isWord(lexicon, last)) {
          pieces[pieces.length - 1] = last + suru;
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
    if (tail.at === i + 1 && hasTag$1(lexicon, txt[i], verbStem) && isSecondVerb(roots[tail.word] || tail.word)) {
      return { pieces: [txt[i] + tail.word], end: tail.at + tail.word.length }
    }
    const pieces = splitBody(txt, i, tail.at, lexicon);
    pieces.push(tail.word);
    return { pieces, end: tail.at + tail.word.length }
  };

  // lowest-cost segmentation.
  //
  // this used to take the longest lexicon-word at each position, and never look
  // back.  that can't recover from a bad first choice -
  //   きょうはいいてんきです → きょう|はい|いて|んき|です
  // - so several passes ran afterwards, to repair what it got wrong.
  //
  // now every way of cutting the text up is given a cost, and the cheapest one
  // wins.  the costs are small and hand-set - there's no corpus behind them:
  //   - a known word costs about 1, so fewer, longer words are preferred
  //   - a stretch of kana we don't know costs more the longer it is - cheaper
  //     than shattering it into particles, dearer than the real words inside it
  //   - a particle somewhere a particle can't go costs extra
  //
  // kanji compounds are not weighed here.  ./kanji-run.js decides those.


  const hasWord = Object.prototype.hasOwnProperty;

  // ---- costs ----
  const WORD = 1; // a known word
  const LOOSE = 1.2; // て, ば, だ, ん - known, but they belong on the end of something
  const STRAY = 1.5; // one unknown character - a letter, a digit, a katakana
  const STRAY_KANA = 3; // one unknown hiragana - nearly always a wrong cut
  // an unknown kana word, by its length - てんき is 3.
  // each kana costs more than its share of a known word would, so it can't
  // swallow the words around it - がくせい|です.  two kana are dear, because
  // they could be two particles - での.  long ones are dearer still, because
  // they're probably two words and a particle - なまえ|は|たなか
  const UNKNOWN = [0, 0, 2.4, 3, 3.7, 4.8, 6, 7.2];
  const VERB = 1.3; // an unknown kanji and a verb-ending - 届きました
  const GERUND = 0.95; // a て-form - 開けて|も, rather than 開け|ても
  const RULE = 1.1; // a known verb, with an ending the lexicon doesn't list - 行かなければ
  const LEAD = 1.2; // an unknown word with a particle on the front - 経験|に|つながる
  const TRAIL = 0.5; // …or on the end - ひらがな|と.  but names end this way too - たなか
  const MISPLACED = 1.5; // a particle that can't follow the one before it
  const OPENER = 1; // a particle beginning the text
  const AFTER_FINAL = 0.5; // something following ね or よ
  const INTERJECTION = 1; // はい or うん in the middle of things - きょう|は|いい, not きょう|はい|い..
  const SURU = 0.9; // する, on the end of a loanword - コピーします is one verb
  const TIE = 0.1; // enough to lose a tie - からだ|が, not から|だ|が
  const POLITE = 1.9; // an unknown kana verb, by its polite ending - を|ひろいます

  const MAX_KANA = UNKNOWN.length - 1; // beyond this, unknown kana really is several words
  const MAX_OKURI = 6;

  // no word begins with one of these
  const cantStart = new Set('ぁぃぅぇぉっゃゅょゎんー');
  // …and nothing ends just before one of these
  const cantFollow = new Set('ぁぃぅぇぉっゃゅょゎー');
  // a case-particle on the end of an unknown word probably isn't part of it
  const edgeParticle = new Set('はがをにへともので');
  // には, にも, での, とか
  const afterParticle = new Set('はものか');
  // のは, のが, のを - の turns what's before it into a noun
  const afterNo = new Set('はがをにでもかとだよねさ');

  const particleTag = /Particle$/;

  const tagsOf = function (lexicon, str) {
    const tags = lexicon[str];
    return typeof tags === 'string' ? [tags] : tags || []
  };

  // what sort of word is this, as far as its neighbour is concerned?
  //  no - の,  final - ね/よ/な,  particle - any other 助詞,  other
  const getKind = function (lexicon, str) {
    if (str === 'の') {
      return 'no'
    }
    const tags = tagsOf(lexicon, str);
    if (str.length === 1 && tags.includes('SentenceParticle')) {
      return 'final'
    }
    // だけ and から can be followed by anything, so only the one-kana particles count
    if (str.length === 1 && tags.some(t => particleTag.test(t))) {
      return 'particle'
    }
    return 'other'
  };

  // is a hiragana run - ー may lengthen it, らーめん
  const isKana = (c, isFirst) => isHiragana(c) || (c === 'ー' && true);
  // …and so may a wave-dash, when there's more of the word to come - すご〜い
  const isWave = (txt, i) => (txt[i] === '〜' || txt[i] === '~') && isHiragana(txt[i - 1] || '') && isHiragana(txt[i + 1] || '');

  // things that are one word, whatever punctuation is inside them.
  // the text here is plain-width, so these are all ascii
  const patterns = [
    /https?:\/\/[\w\-.~:/?#[\]@!$&'()*+,;=%]+/y, // a url
    /www\.[\w-]+(?:\.[\w-]+)+[\w\-.~:/?#[\]@!$&'()*+,;=%]*/y,
    /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/y, // an email
    /\d{1,3}(?:,\d{3})+(?:\.\d+)?(?![\d,])/y, // 1,000,000
    /\d{1,4}[/-]\d{1,2}[/-]\d{1,4}(?![\d/-])/y, // 2024/01/05
    /\d{2,5}-\d{1,4}-\d{3,4}(?![\d-])/y, // 03-1234-5678
    /\d{3}-\d{4}(?![\d-])/y, // 100-0001
    /\d+\/\d+(?![\d/])/y, // 1/2
    /\d{1,2}:\d{2}(?::\d{2})?(?![\d:])/y, // 10:30
    /[a-z](?:\+\+|#)(?![a-z0-9])/iy, // C++, C#
    /[a-z]+(?:[-'’.&][a-z0-9]+)+/iy, // Wi-Fi, COVID-19, U.S.A, don't
  ];
  // a url can't end in a full-stop or a bracket - that's the sentence's
  const urlEnd = /[.,;:!?)\]'"]+$/;
  const startsPattern = /[a-z0-9]/i;

  const findPattern = function (txt, i) {
    if (!startsPattern.test(txt[i]) || startsPattern.test(txt[i - 1] || '')) {
      return null
    }
    for (let k = 0; k < patterns.length; k += 1) {
      patterns[k].lastIndex = i;
      const m = patterns[k].exec(txt);
      if (m !== null) {
        return k < 3 ? m[0].replace(urlEnd, '') : m[0]
      }
    }
    return null
  };

  // だから, だけど and ですが begin a sentence as one word.  after a noun or an
  // adjective, they are the copula and a particle - 学生|だ|から, 静か|な|ので
  const copulaParticle = {
    だから: ['だ', 'から'],
    だが: ['だ', 'が'],
    だけど: ['だ', 'けど'],
    だけれど: ['だ', 'けれど'],
    だけれども: ['だ', 'けれども'],
    ですが: ['です', 'が'],
    ですから: ['です', 'から'],
    ですけど: ['です', 'けど'],
    ですけれど: ['です', 'けれど'],
    ですけれども: ['です', 'けれども'],
    ですので: ['です', 'ので'],
    なので: ['な', 'ので'],
    なのに: ['な', 'のに'],
    // 公園|で|は - but では、始めましょう is one word
    では: ['で', 'は'],
  };
  // 新しい|の|に|替える - 'for a new one'.  の is the thing, and に is where the change goes.
  // (before any other verb, のに is 'even though' - 眠い|のに|働く)
  const changesTo = /^(?:替え|変え|換え|代え|取り替え|買い替え|着替え|乗り換え|交換|決め|し(?:ます|ました|ましょう|よう|たい|てください)|する)/;

  // お and ご are interjections, but in front of a kanji they're a prefix - お|元気 is お元気
  const honorific = new Set(['お', 'ご']);

  // コピー + します - a loanword and its する are one verb.
  // returns the whole verb beginning at i, and what its loanword costs
  const loanVerb = function (txt, i, lexicon) {
    if (!isKatakana(txt[i]) || isKatakana(txt[i - 1] || '') || txt[i - 1] === 'ー') {
      return null
    }
    let end = i + 1;
    while (end < txt.length && (isKatakana(txt[end]) || txt[end] === 'ー')) {
      end += 1;
    }
    if (end - i < 2) {
      return null
    }
    const suru = suruForm(txt, end, lexicon, roots);
    if (suru === null) {
      return null
    }
    const noun = txt.slice(i, end);
    const cost = hasWord.call(lexicon, noun) ? WORD : STRAY * noun.length;
    return { str: noun + suru, cost: cost + SURU }
  };

  // the verb beginning at i, if it's one that finishes off another verb's stem
  const secondVerb = function (txt, i, lexicon, maxLen) {
    const max = Math.min(maxLen, txt.length - i);
    for (let len = max; len > 1; len -= 1) {
      const str = txt.substr(i, len);
      if (hasWord.call(lexicon, str) && !cantFollow.has(txt[i + len]) && isSecondVerb(roots[str] || str)) {
        return str
      }
    }
    return null
  };

  // the form of やすい or にくい that begins at i - やすくて, にくかった
  const easyHard$1 = function (txt, i, lexicon) {
    const start = txt.substr(i, 2);
    if (start !== 'やす' && start !== 'にく') {
      return null
    }
    for (let len = Math.min(8, txt.length - i); len > 2; len -= 1) {
      const str = txt.substr(i, len);
      const root = roots[str] || str;
      if (hasWord.call(lexicon, str) && (root === 'やすい' || root === 'にくい') && !cantFollow.has(txt[i + len])) {
        return str
      }
    }
    return null
  };

  // うんてん + する - a kana word we don't know, and its する, are one verb too.
  // (an adverb isn't a する-noun - おとなしく|して)
  const notSuruNoun = new Set('くにとをはがもでへっ');
  const kanaSuru = function (txt, i, lexicon) {
    if (!isHiragana(txt[i]) || cantStart.has(txt[i]) || isHiragana(txt[i - 1] || '')) {
      return []
    }
    const found = [];
    for (let len = 3; len <= MAX_KANA && i + len < txt.length; len += 1) {
      const last = txt[i + len - 1];
      if (!isHiragana(last) || last === 'を') {
        break
      }
      const noun = txt.substr(i, len);
      if (notSuruNoun.has(last) || hasWord.call(lexicon, noun)) {
        continue
      }
      const suru = suruForm(txt, i + len, lexicon, roots);
      if (suru !== null && !hasWord.call(lexicon, noun + suru)) {
        found.push({ str: noun + suru, cost: UNKNOWN[len] + SURU });
      }
    }
    return found
  };

  // ひろいます - a kana verb we don't know still shows itself by a polite ending.
  // only straight after a case-particle, where a verb's stem is most likely to begin
  const politeEnd = /^(?:ませんでした|ましょう|ません|ました|ます)/;
  const beforeVerb = new Set('をにがではもへ');
  // the kana a verb's stem ends in - 書き, 食べ
  const stemEnd = new Set('いきしちにひみりぎじびえけせてねへめれげぜでべ');
  // …and a stem doesn't begin with something that reads as a particle
  const notStemStart = new Set('はもがをにでのとへ');
  const politeVerb = function (txt, i, lexicon) {
    if (!beforeVerb.has(txt[i - 1]) || !isHiragana(txt[i]) || cantStart.has(txt[i]) || notStemStart.has(txt[i])) {
      return null
    }
    for (let len = 4; len >= 2; len -= 1) {
      const stem = txt.substr(i, len);
      if (stem.length < len || ![...stem].every(c => isHiragana(c) && c !== 'を') || !stemEnd.has(stem[len - 1])) {
        continue
      }
      const m = txt.slice(i + len).match(politeEnd);
      // a verb we know is no guess, and a て-form's helper is its own term - ねて|います
      if (m === null || /[てで]い$/.test(stem) || hasWord.call(lexicon, stem + m[0]) || cantFollow.has(txt[i + len + m[0].length])) {
        continue
      }
      // み|に|いきます - a particle inside it, with a verb we know after it, is no stem
      const whole = stem + m[0];
      let inside = false;
      for (let k = 1; k < len; k += 1) {
        if (beforeVerb.has(whole[k - 1]) && hasWord.call(lexicon, whole.slice(k))) {
          inside = true;
        }
        // して|くれました, まだ|ありません - and nor are two words we know
        if (k > 1 && hasWord.call(lexicon, whole.slice(0, k)) && hasWord.call(lexicon, whole.slice(k))) {
          inside = true;
        }
      }
      if (!inside) {
        return whole
      }
    }
    return null
  };

  /** every word that could begin at i */
  const getEdges = function (txt, i, lexicon, maxLen) {
    // two or more kanji in a row are decided as a unit
    const run = kanjiRun(txt, i, lexicon, maxLen);
    if (run !== null) {
      return [{ end: run.end, pieces: run.pieces, cost: run.pieces.length, kind: 'other' }]
    }
    const edges = [];
    // one whole character - 𠮷 and 😀 are two units long
    const c = charAt(txt, i);
    const found = findPattern(txt, i);
    if (found !== null) {
      return [{ end: i + found.length, pieces: [found], cost: WORD, kind: 'other' }]
    }
    // an emoji, with any skin-tones and joiners it has - 👨‍👩‍👧 is one
    if (isEmoji(c)) {
      let end = i + c.length;
      while (end < txt.length) {
        const next = charAt(txt, end);
        if (!isEmoji(next) && !isEmojiJoiner(next)) {
          break
        }
        end += next.length;
      }
      return [{ end, pieces: [txt.slice(i, end)], cost: WORD, kind: 'other' }]
    }
    // a latin word is one word.  compromise's lexicon has english abbreviations
    // in it - dec, al, ma - which are not to be found inside 'decimal'
    if (isAscii(c)) {
      let end = i + 1;
      while (end < txt.length && isAscii(txt[end])) {
        end += 1;
      }
      // Tシャツ, Jリーグ - one letter, and the katakana it names
      if (end === i + 1) {
        while (end < txt.length && (isKatakana(txt[end]) || (txt[end] === 'ー' && end > i + 1))) {
          end += 1;
        }
      }
      return [{ end, pieces: [txt.slice(i, end)], cost: WORD, kind: 'other' }]
    }
    const max = Math.min(maxLen, txt.length - i);
    const loan = loanVerb(txt, i, lexicon);
    if (loan !== null && !hasWord.call(lexicon, loan.str)) {
      edges.push({ end: i + loan.str.length, pieces: [loan.str], cost: loan.cost, kind: 'other' });
    }
    kanaSuru(txt, i, lexicon).forEach(o => {
      edges.push({ end: i + o.str.length, pieces: [o.str], cost: o.cost, kind: 'other' });
    });
    const polite = politeVerb(txt, i, lexicon);
    if (polite !== null) {
      edges.push({ end: i + polite.length, pieces: [polite], cost: POLITE, kind: 'other' });
    }
    // か|どう|か - 'whether or not' is three words, and the か in it isn't closing anything
    if (txt.startsWith('かどうか', i) && i > 0) {
      edges.push({ end: i + 4, pieces: ['か', 'どう', 'か'], cost: WORD * 3, kind: 'final' });
    }
    // known words
    for (let len = max; len > 1; len -= 1) {
      const str = txt.substr(i, len);
      if (hasWord.call(lexicon, str) && !cantFollow.has(txt[i + len])) {
        const tags = tagsOf(lexicon, str);
        const isExpression = tags.includes('Expression');
        const cost = tags.includes('Gerund') ? GERUND : WORD;
        // 学生|だ|から - mid-clause, these are two words
        const before = txt[i - 1];
        const midClause = before !== undefined && !isPunctuation(before);
        if (midClause && hasWord.call(copulaParticle, str)) {
          // (a little dearer than a plain word, so からだ|が beats から|だ|が)
          edges.push({ end: i + len, pieces: copulaParticle[str], cost: cost + TIE, kind: 'other' });
          continue
        }
        if (str === 'のに' && midClause && changesTo.test(txt.slice(i + 2))) {
          edges.push({ end: i + len, pieces: ['の', 'に'], cost, kind: 'other' });
          continue
        }
        edges.push({ end: i + len, pieces: [str], cost, kind: getKind(lexicon, str), isExpression });
        // 走り + 出した - a verb's stem, and a second verb, are one verb
        if (tags.includes('VerbStem')) {
          // 読み + 方 - 'the way of reading' is one noun
          if (txt[i + len] === '方' && !isKanji(txt[i + len + 1] || '') && !hasWord.call(lexicon, str + '方')) {
            edges.push({ end: i + len + 1, pieces: [str + '方'], cost: WORD, kind: 'other' });
          }
          // 歩き + やすい - 'easy to walk in' is one adjective, and so is 読み + にくい
          const easy = easyHard$1(txt, i + len, lexicon);
          if (easy !== null) {
            edges.push({ end: i + len + easy.length, pieces: [str + easy], cost: WORD, kind: 'other' });
          }
          const second = secondVerb(txt, i + len, lexicon, maxLen);
          if (second !== null) {
            edges.push({ end: i + len + second.length, pieces: [str + second], cost: WORD, kind: 'other' });
          }
        }
      }
    }
    const anyWords = edges.length > 0;
    // a known verb, in a form we haven't listed
    if (isKanji(c) || anyWords) {
      const str = verbRule(txt, i, lexicon);
      if (str !== null) {
        edges.push({ end: i + str.length, pieces: [str], cost: RULE, kind: 'other' });
      }
    }
    // one character
    const known = hasWord.call(lexicon, c);
    let kind = known ? getKind(lexicon, c) : 'other';
    let cost = isHiragana(c) ? STRAY_KANA : STRAY;
    if (known) {
      cost = isHiragana(c) && kind === 'other' ? LOOSE : WORD;
    }
    const single = known && isHiragana(c) && kind !== 'other';
    // な only ends a sentence at the end - anywhere else it joins an adjective
    // to its noun, 静か|な|部屋, and what follows it is no surprise
    if (c === 'な' && i + 1 < txt.length) {
      kind = 'other';
    }
    // お|元気, ご|家族 - the honorific prefix is no interjection
    const isPrefix = honorific.has(c) && isKanji(txt[i + 1] || '');
    // 見 + 直す - a one-kanji stem, and a second verb, are one verb too
    if (known && isKanji(c) && tagsOf(lexicon, c).includes('VerbStem')) {
      const second = secondVerb(txt, i + c.length, lexicon, maxLen);
      if (second !== null && !hasWord.call(lexicon, c + second)) {
        edges.push({ end: i + c.length + second.length, pieces: [c + second], cost: WORD, kind: 'other' });
      }
    }
    edges.push({ end: i + c.length, pieces: [c], cost: isPrefix ? WORD : cost, kind, single, isPrefix });
    // a stretch of kana that isn't in the lexicon - a name, or a word we're missing
    // (バズ|って - a loanword can take a verb-ending, which begins with っ)
    const afterLoan = c === 'っ' && i > 0 && !isHiragana(txt[i - 1]);
    if (isHiragana(c) && (!cantStart.has(c) || afterLoan) && c !== 'を') {
      for (let len = 2; len <= MAX_KANA && i + len <= txt.length; len += 1) {
        const last = txt[i + len - 1];
        // を is only ever a particle, so it's a hard word-boundary
        if ((!isKana(last) && !isWave(txt, i + len - 1)) || last === 'を') {
          break
        }
        const str = txt.substr(i, len);
        // no word ends in a っ
        if (hasWord.call(lexicon, str) || cantFollow.has(txt[i + len]) || last === 'っ') {
          continue
        }
        let n = UNKNOWN[len];
        if (edgeParticle.has(last)) {
          n += TRAIL;
        }
        edges.push({ end: i + len, pieces: [str], cost: n, kind: 'other', unknown: true });
      }
    }
    // an unknown kanji, and the verb-ending after it - 含 + まれている.
    // if we know any word that starts here - 読んで - then it isn't unknown
    if (isKanji(c) && !known && !anyWords) {
      let stop = i + c.length;
      while (stop < txt.length && stop - i <= MAX_OKURI && isHiragana(txt[stop])) {
        stop += 1;
      }
      for (let j = stop; j >= i + c.length + 2; j -= 1) {
        const str = txt.slice(i, j);
        if (hasWord.call(lexicon, str) || cantFollow.has(txt[j]) || endsInHelper(str)) {
          continue
        }
        if (canBeOkurigana(txt.slice(i + c.length, j)) && deconjugate(str)) {
          edges.push({ end: j, pieces: [str], cost: VERB, kind: 'other' });
          break
        }
      }
    }
    return edges
  };

  /** what does it cost to put this word after that sort of word? */
  const fit = function (prev, edge, txt, i) {
    const c = txt[i];
    // a lone particle
    if (edge.single === true) {
      if (prev === 'start') {
        // a particle can't begin a clause - unless it's all there is
        return edge.end === txt.length ? 0 : OPENER
      }
      if (prev === 'particle') {
        return afterParticle.has(c) ? 0 : MISPLACED
      }
      if (prev === 'no') {
        return afterNo.has(c) ? 0 : MISPLACED
      }
      if (prev === 'final') {
        // よ|ね, か|な
        if (edge.kind === 'final') {
          return 0
        }
        return afterParticle.has(c) ? AFTER_FINAL : MISPLACED
      }
      return 0
    }
    // 「経験につながる」 is 経験|に|つながる - but は|がくせい is fine
    if (edge.unknown === true && prev === 'other' && edgeParticle.has(c)) {
      return LEAD
    }
    if (edge.isExpression === true && prev !== 'start') {
      return INTERJECTION
    }
    // (そうだ|ね。 - the punctuation that closes a sentence is no surprise after ね)
    if (prev === 'final' && edge.kind === 'other' && !isPunctuation(c)) {
      return AFTER_FINAL
    }
    return 0
  };

  const kinds = ['start', 'other', 'particle', 'no', 'final'];

  const splitUp = function (txt, lexicon, maxLen) {
    const len = txt.length;
    // best[position][kind-of-the-last-word] = { cost, from, kind, pieces }
    const best = [];
    for (let i = 0; i <= len; i += 1) {
      best.push({});
    }
    best[0].start = { cost: 0 };
    for (let i = 0; i < len; i += 1) {
      const here = kinds.filter(k => best[i][k] !== undefined);
      if (here.length === 0) {
        continue
      }
      const edges = getEdges(txt, i, lexicon, maxLen);
      for (let e = 0; e < edges.length; e += 1) {
        const edge = edges[e];
        for (let k = 0; k < here.length; k += 1) {
          const cost = best[i][here[k]].cost + edge.cost + fit(here[k], edge, txt, i);
          const old = best[edge.end][edge.kind];
          if (old === undefined || cost < old.cost) {
            best[edge.end][edge.kind] = { cost, from: i, kind: here[k], pieces: edge.pieces };
          }
        }
      }
    }
    // walk back along the cheapest path
    let node = null;
    kinds.forEach(k => {
      const found = best[len][k];
      if (found !== undefined && found.pieces && (node === null || found.cost < node.cost)) {
        node = found;
      }
    });
    const out = [];
    while (node && node.pieces) {
      out.push(node.pieces);
      node = best[node.from][node.kind];
    }
    return out.reverse().flat()
  };

  // suffixes that belong to the word in front of them
  const suffixes = new Set(['たち', '達']);
  // honorific prefixes that belong to the word behind them
  const prefixes = new Set(['お', 'ご', '御']);

  // アメリカ + 人, フランス + 語
  const ofCountry = new Set(['人', '語', '製', '産']);
  const isCountry = function (lexicon, str) {
    const tags = lexicon[str];
    return tags === 'Country' || (Array.isArray(tags) && tags.includes('Country'))
  };
  const allKatakana = (str) => str.length > 1 && str.split('').every(c => isKatakana(c) || c === 'ー');

  // two unknown characters may only merge if they're the same script.
  // 'kanji then hiragana' used to merge too, which glued particles onto nouns.
  const mergeTypes = function (a, b) {
    return a === b && a !== 'punctuation' && a !== 'other'
  };

  // an unknown kanji run longer than this is almost certainly two words.
  // katakana has no such limit - ニュージーランド is one word.
  const MAX_RUN = 4;
  const runLimit = (type) => (type === 'kanji' || type === 'hiragana' ? MAX_RUN : Infinity);

  /** glue neighbouring unknown characters into plausible words */
  const joinUp = function (arr, lexicon = lexicon$1) {
    const out = [];
    for (let i = 0; i < arr.length; i += 1) {
      const c = arr[i];
      if (c === null || c === '') {
        continue
      }
      const last = out[out.length - 1];
      // 私 + たち,  田中 + さん
      if (suffixes.has(c) && last && !lexicon[last + c]) {
        out[out.length - 1] = last + c;
        continue
      }
      // アメリカ + 人
      if (ofCountry.has(c) && last && isCountry(lexicon, last)) {
        out[out.length - 1] = last + c;
        continue
      }
      // キャンプ + 用, テレビ + 局 - a lone kanji we don't know, after a loanword, is its suffix
      const after = arr[i + 1];
      if (c.length === 1 && isKanji(c) && !lexicon[c] && last && allKatakana(last) && !(after && isKanji(after[0]))) {
        out[out.length - 1] = last + c;
        continue
      }
      // お + 金,  ご + 飯
      // (お is an interjection too - but not when a kanji comes straight after it)
      if (prefixes.has(c) && arr[i + 1] && isKanji(arr[i + 1][0])) {
        out.push(c + arr[i + 1]);
        i += 1;
        continue
      }
      // 第 is the ordinal prefix - 第|三|回 stays apart, so the number can be read
      if (c.length === 1 && !lexicon[c] && c !== '第') {
        const type = getType(c);
        let run = c;
        // race ahead, joining same-script characters.
        // a *known* single kanji may join an already-started run (日+本+人),
        // but never starts one - so 「読んでいる人」 keeps 人 on its own.
        const limit = runLimit(type);
        while (run.length < limit && arr[i + 1] !== undefined) {
          const next = arr[i + 1];
          if (next.length !== 1 || !mergeTypes(type, getType(next))) {
            break
          }
          if (lexicon[next] && type !== 'kanji') {
            break
          }
          run += next;
          i += 1;
        }
        // マリ + ア - katakana we don't know, right after a loanword, is the rest of that word
        if (type === 'katakana' && last && allKatakana(last)) {
          out[out.length - 1] = last + run;
          continue
        }
        out.push(run);
        continue
      }
      out.push(c);
    }
    return out
  };

  const allNumeral = function (str) {
    for (let i = 0; i < str.length; i += 1) {
      if (!isNumeral(str[i])) {
        return false
      }
    }
    return str.length > 0
  };

  // 2,000 and １，２３４．５ - the tokenizer has already made these one word
  const hasCommas = /^[0-9０-９]{1,3}(?:[,，][0-9０-９]{3})+(?:[.．][0-9０-９]+)?$/;
  // anything that can sit in a run of numerals - 1億|2,000|万
  const isPart = (str) => allNumeral(str) || hasCommas.test(str);

  // the decimals of 1.5万 - plain digits, and then the 万 that multiplies them
  const isDecimals = function (str) {
    let i = 0;
    while (i < str.length && isDigits(str[i])) {
      i += 1;
    }
    if (i === 0) {
      return false
    }
    for (let k = i; k < str.length; k += 1) {
      if (large$1[str[k]] === undefined) {
        return false
      }
    }
    return true
  };

  // 1.5, １．５ and 一・五.  「一点五」 is left alone here, because 点 is far more
  // often a counter - 一点二点 is 'one point, two points'
  const isPoint = (str) => str === '.' || str === '．' || str === '・';

  /**
   * 1.5 arrives as 1|.|5, and the full-stop would otherwise be read as
   * punctuation hanging off the 1.  a number, one point, and a run of plain
   * digits is one decimal number.
   * anything with a second point in it is something else - a version (1.2.3),
   * or a list (一・二・三) - and is left as it was.
   */
  const joinDecimals = function (arr) {
    const out = [];
    for (let i = 0; i < arr.length; i += 1) {
      if (!allNumeral(arr[i])) {
        out.push(arr[i]);
        continue
      }
      // 一点五倍 is 1.5 times - but 点 is a counter far more often than a
      // decimal point, so only when there's no second one - 一点二点 is
      // 'one point, two points'
      if (arr[i + 1] === '点' && isDecimals(arr[i + 2] || '') && arr[i + 3] !== '点' && out[out.length - 1] !== '点') {
        out.push(arr[i] + arr[i + 1] + arr[i + 2]);
        i += 2;
        continue
      }
      // how far does this number|point|digits|point|digits chain go?
      let end = i;
      while (isPoint(arr[end + 1] || '') && isDecimals(arr[end + 2] || '')) {
        end += 2;
      }
      // 二・二六事件 is the incident of february 26th - a date, not 2.26
      const isDateName = arr[i + 1] === '・' && (arr[end + 1] || '').startsWith('事件');
      if (end === i + 2 && !isDateName) {
        out.push(arr[i] + arr[i + 1] + arr[i + 2]);
      } else {
        for (let k = i; k <= end; k += 1) {
          out.push(arr[k]);
        }
      }
      i = end;
    }
    return out
  };

  /**
   * 二十三 arrives as 二|十|三, because each of them is a lexicon entry on its own.
   * a run of numerals is one number.
   */
  const joinNumbers = function (arr) {
    const out = [];
    for (let i = 0; i < arr.length; i += 1) {
      if (!isPart(arr[i])) {
        out.push(arr[i]);
        continue
      }
      let run = arr[i];
      while (arr[i + 1] !== undefined && isPart(arr[i + 1])) {
        run += arr[i + 1];
        i += 1;
      }
      out.push(run);
    }
    return joinDecimals(out)
  };

  const maxLen = Object.keys(lexicon$1).reduce((max, w) => Math.max(max, w.length), 1);
  // a very long 'word' is nearly always two words - cap the lookahead
  const LOOKAHEAD = Math.min(maxLen, 12);

  const allHiragana = /^[぀-ゟ]+$/;

  // is this nothing but punctuation?
  const allPunctuation = function (str) {
    for (let i = 0; i < str.length; i += 1) {
      const c = charAt(str, i);
      if (!isPunctuation(c)) {
        return false
      }
      i += c.length - 1;
    }
    return str.length > 0
  };

  // where do the opening brackets on the end of a punctuation run begin? - 。「
  const openersAt = function (str) {
    let at = str.length;
    while (at > 0 && isOpener(str[at - 1])) {
      at -= 1;
    }
    return at
  };

  // `lexicon` is the live one - ours, plus any words the user has added
  const tokenize$1 = function (txt, isChunk, lexicon = lexicon$1, maxWord = 0) {
    // when the writer used a space, that chunk is one word - beginner japanese
    // is often written 「たろう は のりこ を…」, and 「のりこ」 must not be
    // greedily read as the particle の plus りこ
    if (isChunk === true && txt.length <= 6 && allHiragana.test(txt) && !lexicon[txt]) {
      return [txt]
    }
    // find the cheapest way to cut it into words
    let arr = splitUp(txt, lexicon, Math.max(LOOKAHEAD, maxWord));
    // join-up neighbouring unknown characters
    arr = joinUp(arr, lexicon);
    // 二|十|三 is one number
    arr = joinNumbers(arr);
    // give an unknown kanji stem its inflectional tail - 含 + まれている
    arr = attachOkurigana(arr, lexicon);
    // punctuation is never its own term - it hangs off the word before it,
    // except an opening bracket, which hangs off the word after it - 彼は「はい」と
    const out = [];
    let carry = '';
    arr.forEach(str => {
      if (str === '') {
        return
      }
      if (allPunctuation(str)) {
        const at = openersAt(str);
        const open = str.slice(at);
        str = str.slice(0, at);
        if (str !== '' && out.length > 0) {
          out[out.length - 1] += str;
        } else {
          carry += str;
        }
        carry += open;
        return
      }
      out.push(carry + str);
      carry = '';
    });
    // punctuation with no word after it
    if (carry !== '') {
      if (out.length > 0) {
        out[out.length - 1] += carry;
      } else {
        out.push(carry);
      }
    }
    return out
  };

  // a few words end in a symbol
  const symbolWord = /^[a-z](?:\+\+|#)$/i;

  // peel the punctuation off both ends of a word
  const getPunct = function (str) {
    if (symbolWord.test(str)) {
      return { pre: 0, post: 0 }
    }
    let pre = 0;
    while (pre < str.length) {
      const c = charAt(str, pre);
      if (!isPunctuation(c)) {
        break
      }
      pre += c.length;
    }
    let end = str.length;
    while (end > pre) {
      // step back a whole character
      let c = str[end - 1];
      if (isLowSurrogate(c) && end > 1) {
        c = str.slice(end - 2, end);
      }
      // C++ keeps its symbol
      if (!isPunctuation(c) || symbolWord.test(str.slice(pre, end))) {
        break
      }
      end -= c.length;
    }
    return { pre, post: str.length - end }
  };

  /**
   * split some text into terms - { pre, text, post, normal }
   * the segmenting is done on a plain-width copy of the text, and then every
   * piece is cut from the original - so `text` is always what was written
   */
  const tokenize = function (txt, isChunk, lexicon, maxWord) {
    const { norm, map } = normalize(txt);
    const original = (a, b) => (map === null ? txt.slice(a, b) : txt.slice(map[a], map[b]));
    const terms = [];
    let at = 0;
    tokenize$1(norm, isChunk, lexicon, maxWord).forEach(str => {
      const start = at;
      const end = at + str.length;
      at = end;
      const { pre, post } = getPunct(str);
      if (pre === str.length) {
        // punctuation-only - fold it into the term before it
        if (terms.length > 0) {
          terms[terms.length - 1].post += original(start, end);
        }
        return
      }
      terms.push({
        text: original(start + pre, end - post),
        normal: norm.slice(start + pre, end - post).toLowerCase(),
        pre: original(start, start + pre),
        post: original(end - post, end),
        tags: new Set(),
      });
    });
    return terms
  };

  const whitespace = /(\s+)/;

  /**
   * turn a string into compromise's document format - [[term, term], [term]]
   *
   * this replaces compromise's own `fromString`, so that everything which parses
   * text - nlp(), nlp.tokenize(), .append(), .insertAfter(), .replaceWith() -
   * gets japanese word-segmentation, and not just a split on whitespace.
   *
   * only compromise's sentence-splitter is used.  its word-splitter has
   * english rules for hyphens, slashes and apostrophes, and we have our own.
   */
  const fromString = function (input, world) {
    const { methods, model } = world;
    const { splitSentences } = methods.one.tokenize;
    const lexicon = model.one.lexicon;
    // user-given words can be longer than our own lookahead
    const maxWord = model.one.maxWord || 0;
    input ||= '';
    return splitSentences(input, world).map(txt => {
      // [word, space, word, space, word]
      const parts = txt.split(whitespace);
      // if the sentence has spaces in it, they're real word-boundaries
      const spaced = parts.filter((str, i) => i % 2 === 0 && str !== '').length > 1;
      const out = [];
      // punctuation, or whitespace, with no word before it yet
      let carry = '';
      parts.forEach((str, i) => {
        if (str === '') {
          return
        }
        const last = out[out.length - 1];
        if (i % 2 === 1) {
          // whitespace
          if (last) {
            last.post += str;
          } else {
            carry += str;
          }
          return
        }
        // japanese mostly doesn't use whitespace, so every chunk still needs splitting
        const terms = tokenize(str, spaced, lexicon, maxWord);
        if (terms.length === 0) {
          // nothing but punctuation - ' - '
          if (last) {
            last.post += str;
          } else {
            carry += str;
          }
          return
        }
        terms[0].pre = carry + terms[0].pre;
        carry = '';
        terms.forEach(term => out.push(term));
      });
      // a sentence with no words in it at all
      if (out.length === 0 && carry.trim() !== '') {
        const [, pre, text, post] = carry.match(/^(\s*)([\s\S]*?)(\s*)$/);
        out.push({ text, normal: text, pre, post, tags: new Set() });
      }
      return out
    })
  };

  // compromise puts a space between the words it inserts and their neighbours -
  // 'walks' + 'quickly' → 'walks quickly'.  japanese has no space there, so
  // 東京 + や京都 must come out as 東京や京都, and not 「東京や京都 に」.

  const japanese = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}ー、-〟＀-￯]/u;
  const endSpace = / $/;

  const isJapanese = (c) => c !== undefined && c !== '' && japanese.test(c);

  // did the given words bring their own trailing space with them?
  const ownSpace = function (input) {
    if (typeof input === 'string') {
      return /\s$/.test(input)
    }
    if (input && input.isView) {
      const terms = input.docs[0] || [];
      const last = terms[terms.length - 1];
      return !last || /\s$/.test(last.post)
    }
    return true
  };

  // 「たろう は のりこ を…」 is written with spaces, on purpose
  const isSpaced = function (terms) {
    return terms.slice(0, -1).some(t => /\s/.test(t.post))
  };

  const lastChar = (term) => {
    const str = term.text + term.post.replace(endSpace, '');
    return [...str].pop()
  };
  const firstChar = (term) => [...(term.pre + term.text)][0];

  const wrapInsert = function (fn) {
    return function (input, opts) {
      const document = this.document;
      // remember how things were, in the sentences we're about to change
      const before = new Map();
      const spaced = new Set();
      const touched = [...new Set(this.fullPointer.map(p => p[0]))];
      touched.forEach(n => {
        const terms = document[n] || [];
        terms.forEach(t => before.set(t, t.post));
        if (isSpaced(terms)) {
          spaced.add(n);
        }
      });
      const keepNew = ownSpace(input);
      const res = fn.call(this, input, opts);
      touched.forEach(n => {
        if (spaced.has(n)) {
          return
        }
        const terms = document[n] || [];
        terms.forEach((term, i) => {
          if (!endSpace.test(term.post)) {
            return
          }
          // was this space put here by the insert?
          const isOld = before.has(term);
          if (isOld && endSpace.test(before.get(term))) {
            return
          }
          if (!isOld && keepNew) {
            return
          }
          // latin words still want their space - 'Google Maps'
          const next = terms[i + 1];
          if (isJapanese(lastChar(term)) || (next && isJapanese(firstChar(next)))) {
            term.post = term.post.replace(endSpace, '');
          }
        });
      });
      return res
    }
  };

  const api$3 = function (View) {
    const insertAfter = wrapInsert(View.prototype.insertAfter);
    const insertBefore = wrapInsert(View.prototype.insertBefore);
    View.prototype.insertAfter = insertAfter;
    View.prototype.insertBefore = insertBefore;
    View.prototype.append = insertAfter;
    View.prototype.insert = insertAfter;
    View.prototype.prepend = insertBefore;
  };

  // import unicode from './unicode.js'
  // import contractions from './contractions.js'

  // the longest word in a user-given lexicon, so the segmenter can look that far ahead
  const trackLength = function (nlp) {
    const addWords = nlp.addWords;
    nlp.addWords = function (words, isFrozen) {
      const model = this.world().model;
      Object.keys(words || {}).forEach(w => {
        if (w.length > (model.one.maxWord || 0)) {
          model.one.maxWord = w.length;
        }
      });
      return addWords.call(this, words, isFrozen)
    };
  };

  var tokenizer = {
    mutate: (world, nlp) => {
      //   world.model.one.unicode = unicode
      //   world.model.one.contractions = contractions
      // japanese sentence-boundary rules
      world.methods.one.tokenize.splitSentences = wrap(world.methods.one.tokenize.splitSentences);
      world.methods.one.tokenize.isSentence = wrapIsSentence(world.methods.one.tokenize.isSentence);
      // japanese word-segmentation, for anything that parses a string
      world.methods.one.tokenize.fromString = fromString;
      trackLength(nlp);
    },
    api: api$3
  };

  // https://stackoverflow.com/questions/9781218/how-to-change-node-jss-console-font-color
  const reset = '\x1b[0m';

  //cheaper than requiring chalk
  const cli = {
    green: str => '\x1b[32m' + str + reset,
    red: str => '\x1b[31m' + str + reset,
    blue: str => '\x1b[34m' + str + reset,
    magenta: str => '\x1b[35m' + str + reset,
    cyan: str => '\x1b[36m' + str + reset,
    yellow: str => '\x1b[33m' + str + reset,
    black: str => '\x1b[30m' + str + reset,
    dim: str => '\x1b[2m' + str + reset,
    i: str => '\x1b[3m' + str + reset,
  };

  /* eslint-disable no-console */

  const skip = {
    Kanji: 'dim',
    Hiragana: 'dim',
    Katagana: 'dim',
    Ascii: 'dim'
  };
  const tagString = function (tags, model) {
    if (model.one.tagSet) {
      tags = tags.filter(str => !skip[str]);
      tags = tags.map(tag => {
        if (!model.one.tagSet.hasOwnProperty(tag)) {
          return tag
        }
        const c = model.one.tagSet[tag].color || skip[tag] || 'blue';
        return cli[c](tag)
      });
    }
    return tags.join(', ')
  };

  const showTags = function (view) {
    const { docs, model } = view;
    if (docs.length === 0) {
      console.log(cli.blue('\n     ──────'));
    }
    docs.forEach(terms => {
      console.log(cli.blue('\n  ┌─────────'));
      terms.forEach(t => {
        const tags = [...(t.tags || [])];
        let text = t.text || '-';
        if (t.sense) {
          text = `{${t.normal}/${t.sense}}`;
        }
        if (t.implicit) {
          text = '[' + t.implicit + ']';
        }
        text = cli.yellow(text);
        let word = "'" + text + "'";
        // word = word.padEnd(15)
        if (t.english) {
          word += cli.i(` {${t.english}}`.padEnd(6));
        }
        if (t.reference) {
          const str = view.update([t.reference]).text('normal');
          word += ` - ${cli.dim(cli.i('[' + str + ']'))}`;
        }
        word = word.padEnd(18);
        const str = cli.blue('  │ ') + cli.i(word) + '  - ' + tagString(tags, model);
        console.log(str);
      });
    });
  };

  /* eslint-disable no-console */

  function isClientSide() {
    return typeof window !== 'undefined' && window.document
  }
  //output some helpful stuff to the console
  const debug = function (opts = {}) {
    const view = this;
    if (typeof opts === 'string') {
      const tmp = {};
      tmp[opts] = true; //allow string input
      opts = tmp;
    }
    if (isClientSide()) {
      return view
    }
    if (opts.tags !== false) {
      showTags(view);
      console.log('\n');
    }
    return view
  };

  var dict = {
    は: '-',
    が: '-',
    目: 'eye',
    '私たち': 'we',
    '彼': 'he',
    '彼女': 'she',
    '泳い': 'swim',
    '泳ぎ': 'swimming',
    '歩い': 'walk',
    'する': '(do)',
    '家': 'house'
  };

  const addEnglish = function (view) {
    view.docs.forEach(terms => {
      terms.forEach(term => {
        if (dict[term.normal]) {
          term.english = dict[term.normal];
        }
      });
    });
    return view
  };

  const isKnown$1 = (w) => lexicon$1.hasOwnProperty(w);

  // the dictionary-form of each word - 食べました → 食べる, 高かった → 高い
  const addRoot = function (view) {
    view.docs.forEach(terms => {
      terms.forEach(term => {
        if (term.root) {
          return
        }
        // a dictionary-form is its own root - 入れる is a verb, and not only 'can enter'
        if (term.tags.has('Infinitive')) {
          term.root = term.text;
          return
        }
        if (roots[term.text] !== undefined) {
          term.root = roots[term.text];
          return
        }
        // a word only the tagger knows is the copula - 静か [で] - is still だ
        if (term.tags.has('Copula')) {
          term.root = 'だ';
          return
        }
        // an unknown verb can still be walked back to its dictionary-form
        if (term.tags.has('Verb')) {
          const found = deconjugate(term.text, isKnown$1);
          if (found) {
            // 食べさせられたくなかった → 食べさせられる → 食べる
            term.root = roots[found.root] || found.root;
            return
          }
        }
        term.root = term.text;
      });
    });
    return view
  };

  const reason$6 = 'verbSuffix';
  const isKnown = (w) => lexicon$1.hasOwnProperty(w);
  const scriptOnly$2 = new Set(['Kanji', 'Hiragana', 'Katakana', 'Ascii']);

  // two or more katakana or kanji, and する
  const suruVerb = /^(?:[゠-ヿ]{2,}|[一-龯]{2,})する$/;

  const hasTag = (word, tag) => isKnown(word) && [].concat(lexicon$1[word]).includes(tag);

  // 走り出した is 走り + 出した - a verb's stem, and a second verb.
  // it conjugates on its second half, so that's where its tags come from
  const compoundVerb = function (str) {
    for (let i = str.length - 2; i >= 1; i -= 1) {
      const stem = str.slice(0, i);
      const second = str.slice(i);
      if (hasTag(stem, 'VerbStem') && hasTag(second, 'Verb') && isSecondVerb(roots[second] || second)) {
        return { tags: [].concat(lexicon$1[second]), root: stem + (roots[second] || second) }
      }
    }
    return null
  };

  // 歩きやすい is 歩き + やすい - a verb's stem, and 'easy to' or 'hard to'.
  // it's an adjective, and inflects like one - 読みにくかった
  const easyHard = new Set(['やすい', 'にくい']);
  const compoundAdjective = function (str) {
    for (let i = str.length - 3; i >= 1; i -= 1) {
      const stem = str.slice(0, i);
      const second = str.slice(i);
      if (hasTag(stem, 'VerbStem') && isKnown(second) && easyHard.has(roots[second] || second)) {
        return { tags: [].concat(lexicon$1[second]), root: stem + (roots[second] || second) }
      }
    }
    return null
  };

  // a verb we've never seen can still be read off its ending.
  // 「散歩した」 is a verb even if 散歩する isn't in the lexicon.
  const tagUnknownVerbs = function (terms, setTag, world) {
    terms.forEach(term => {
      // only guess at words the lexicon hasn't already resolved.
      // すみません is an expression, not the negative of a verb 済む.
      const known = [...term.tags].some(t => !scriptOnly$2.has(t));
      if (known) {
        return
      }
      if (term.text.length < 2) {
        return
      }
      const compound = compoundAdjective(term.text) || compoundVerb(term.text);
      if (compound !== null) {
        compound.tags.forEach(tag => setTag([term], tag, world, null, 'compoundVerb'));
        term.root = compound.root;
        return
      }
      // コピーする, 外泊する - a loanword or a compound, and a plain する
      if (suruVerb.test(term.text)) {
  ['Verb', 'Infinitive', 'PresentTense'].forEach(tag => setTag([term], tag, world, null, 'suruVerb'));
        term.root = term.text;
        return
      }
      const found = deconjugate(term.text, isKnown);
      if (!found || found.guess === true) {
        return
      }
      found.tags.forEach(tag => setTag([term], tag, world, null, reason$6));
      term.root = roots[found.root] || found.root;
    });
  };

  // する attaches to the noun before it - 「勉強 します」
  const tagSuruVerbs = function (terms, setTag, world) {
    for (let i = 1; i < terms.length; i += 1) {
      const t = terms[i];
      if (!t.tags.has('Verb')) {
        continue
      }
      if (/^[しすさ]/.test(t.text) === false) {
        continue
      }
      const prev = terms[i - 1];
      if (prev && prev.tags.has('SuruVerb')) {
        setTag([prev], 'Verb', world, null, 'suruVerb');
      }
    }
  };

  // 〜て + いる/ある/おく/しまう - the helper verb carries the aspect,
  // but the meaning belongs to the て-form in front of it
  // 〜ている marks aspect;  〜てしまう, 〜てくれる and friends only add nuance
  const aspectVerbs = ['いる', '居る', 'おる', 'ある'];
  const otherHelpers = ['おく', 'しまう', '来る', 'くる', '行く', 'いく', 'みる', '見る', 'あげる', 'くれる', 'もらう'];

  // every surface-form of every helper, so we can recognise いました / しまった
  const formsOf = function (list) {
    const set = new Set();
    list.forEach(dict => {
      const forms = conjugate$1(dict);
      if (forms) {
        Object.keys(forms).forEach(k => typeof forms[k] === 'string' && set.add(forms[k]));
      }
    });
    return set
  };
  const isAspect = formsOf(aspectVerbs);
  const isHelper = formsOf(otherHelpers);

  const tagCompoundVerbs = function (terms, setTag, world) {
    for (let i = 1; i < terms.length; i += 1) {
      const t = terms[i];
      const prev = terms[i - 1];
      if (!prev || !prev.tags.has('Gerund') || !t.tags.has('Verb')) {
        continue
      }
      if (!isAspect.has(t.text) && !isHelper.has(t.text)) {
        continue
      }
      // 読んで|いる is two terms, but one progressive verb - #Progressive finds both
      if (isAspect.has(t.text)) {
        setTag([prev, t], 'Progressive', world, null, 'compoundVerb');
      }
  ['PastTense', 'Negative', 'Polite'].forEach(tag => {
        if (t.tags.has(tag)) {
          setTag([prev], tag, world, null, 'compoundVerb');
        }
      });
    }
  };

  // an auxiliary hands its tense back to the verb it attaches to
  const tagAuxiliary = function (terms, setTag, world) {
    for (let i = 1; i < terms.length; i += 1) {
      const t = terms[i];
      if (!t.tags.has('Auxiliary')) {
        continue
      }
      const prev = terms[i - 1];
      if (!prev) {
        continue
      }
      // (a particle is no verb - お金|が|ない)
      if (!prev.tags.has('Verb') && !prev.tags.has('Adjective') && !prev.tags.has('Noun') && !prev.tags.has('Particle')) {
        setTag([prev], 'Verb', world, null, 'beforeAuxiliary');
      }
  ['PastTense', 'PresentTense', 'Negative', 'Polite'].forEach(tag => {
        if (t.tags.has(tag) && prev.tags.has('Verb')) {
          setTag([prev], tag, world, null, 'fromAuxiliary');
        }
      });
    }
  };

  var verbs$2 = { tagUnknownVerbs, tagSuruVerbs, tagAuxiliary, tagCompoundVerbs };

  // 食べて + ください is one request, too
  const isRequest = new Set(['ください', '下さい']);
  const kudasaru = conjugate$1('くださる') || {};
  Object.keys(kudasaru).forEach(k => typeof kudasaru[k] === 'string' && isRequest.add(kudasaru[k]));

  // does this verb only finish the て-form in front of it?
  // 読んで + いました is one verb, but 見て + 食べた is two
  const isAuxiliary = function (term, prev) {
    if (!prev || !prev.tags.has('Gerund')) {
      return false
    }
    return isAspect.has(term.text) || isHelper.has(term.text) || isRequest.has(term.text)
  };

  // each verb, along with any helper-verbs that hang off of it
  const find = function (view) {
    const pointers = [];
    view.match('#Verb+').fullPointer.forEach(ptr => {
      const [n, start, end] = ptr;
      const terms = view.document[n];
      let from = start;
      for (let i = start + 1; i < end; i += 1) {
        if (!isAuxiliary(terms[i], terms[i - 1])) {
          pointers.push([n, from, i]);
          from = i;
        }
      }
      pointers.push([n, from, end]);
    });
    return pointers
  };

  const methods$1 = { debug };

  // 走って|いる is two terms, but its dictionary-form is one word - 走る.
  // in .text('root'), a helper-verb has nothing of its own to add
  const rootText = function (text) {
    return function (fmt) {
      if (fmt !== 'root') {
        return text.call(this, fmt)
      }
      this.compute('root');
      const hidden = [];
      this.docs.forEach(terms => {
        terms.forEach((term, i) => {
          if (isAuxiliary(term, terms[i - 1])) {
            hidden.push({ term, was: term.root, normal: term.normal });
            term.root = '';
            term.normal = '';
          }
        });
      });
      const str = text.call(this, fmt);
      hidden.forEach(o => {
        o.term.root = o.was;
        o.term.normal = o.normal;
      });
      return str
    }
  };

  // take the punctuation, and space, off the end of some text
  const trimEnd = function (str) {
    let end = str.length;
    while (end > 0) {
      let c = str[end - 1];
      if (isLowSurrogate(c) && end > 1) {
        c = str.slice(end - 2, end);
      }
      if (!isPunctuation(c) && !/\s/.test(c)) {
        break
      }
      end -= c.length;
    }
    return str.slice(0, end)
  };
  const trimStart = function (str) {
    let start = 0;
    while (start < str.length && (isPunctuation(str[start]) || /\s/.test(str[start]))) {
      start += 1;
    }
    return str.slice(start)
  };

  // compromise drops the full-stop from a match that isn't a whole sentence -
  // 'he [walked].' is 'walked'.  it only knows latin punctuation, so do the
  // same for 。 and friends - 猫が魚を[食べた。] is 食べた
  const partialText = function (text) {
    return function (fmt) {
      const str = text.call(this, fmt);
      const ptr = this.pointer && this.pointer[0];
      if (typeof fmt === 'object' || !ptr || !ptr[1]) {
        return str
      }
      return trimEnd(str)
    }
  };

  // …and in .out('array'), where each match is a string of its own
  const partialArray = function (out) {
    return function (fmt) {
      if (fmt !== 'array') {
        return out.call(this, fmt)
      }
      const document = this.document;
      const res = [];
      this.fullPointer.forEach(ptr => {
        const [n, start, end] = ptr;
        const terms = document[n].slice(start, end);
        let str = terms.reduce((txt, t) => txt + t.pre + t.text + t.post, '').trim();
        // a whole sentence keeps its punctuation
        if (start > 0 || end < document[n].length) {
          str = trimStart(trimEnd(str));
        }
        if (str) {
          res.push(str);
        }
      });
      return res
    }
  };

  const api$2 = function (View) {
    Object.assign(View.prototype, methods$1);
    View.prototype.text = partialText(rootText(View.prototype.text));
    View.prototype.out = partialArray(View.prototype.out);
  };
  var output = {
    compute: { english: addEnglish, root: addRoot },
    api: api$2
  };

  // only our own tags, and what differs from the shared tagset - see ../plugin.js
  var nouns$1 = {
    Noun: {
      aliases: [null, '名詞'],
    },
    Topic: {
      aliases: [null, '主題'],
      is: 'Noun',
    },
    Object: {
      aliases: [null, '目的語'],
      is: 'Noun',
    },
    Singular: {
      aliases: [null, '単数'],
      not: ['Plural'],
    },
    ProperNoun: {
      aliases: [null, '固有名詞'],
    },
    Person: {
      aliases: [null, '人名'],
    },
    FirstName: {
      aliases: [null, '名'],
    },
    MaleName: {
      aliases: [null, '男性名'],
    },
    FemaleName: {
      aliases: [null, '女性名'],
    },
    LastName: {
      aliases: [null, '名字'],
    },
    Honorific: {
      aliases: [null, '敬称'],
      is: 'Noun',
    },
    Place: {
      aliases: [null, '地名'],
    },
    Country: {
      aliases: [null, '国名'],
    },
    City: {
      aliases: [null, '都市名'],
    },
    Region: {
      aliases: [null, '地域名'],
    },
    Address: {
      aliases: [null, '住所'],
    },
    Organization: {
      aliases: [null, '組織名'],
    },
    SportsTeam: {
      aliases: [null, 'スポーツチーム'],
    },
    School: {
      aliases: [null, '学校名'],
    },
    Company: {
      aliases: [null, '会社名'],
    },
    Plural: {
      aliases: [null, '複数'],
      not: ['Singular'],
    },
    Uncountable: {
    },
    Pronoun: {
      aliases: [null, '代名詞'],
    },
    Actor: {
      not: ['Person', 'Place', 'Organization'],
    },
    Activity: {
      aliases: [null, '活動'],
    },
    Unit: {
      aliases: [null, '単位'],
    },
    Demonym: {
    },
    Possessive: {
      aliases: [null, '所有格'],
    },
    Demonstrative: {
      aliases: [null, '指示詞'],
    },
    FormalNoun: {
      aliases: [null, '形式名詞'],
      is: 'Noun',
    },
    PluralSuffix: {
      aliases: [null, '複数接尾辞'],
    },
    MaleNoun: {
      is: 'Noun',
      not: ['FemaleNoun', 'NeuterNoun'],
    },
    FemaleNoun: {
      is: 'Noun',
      not: ['MaleNoun', 'NeuterNoun'],
    },
    NeuterNoun: {
      is: 'Noun',
      not: ['MaleNoun', 'FemaleNoun'],
    },
  };

  // only our own tags, and what differs from the shared tagset - see ../plugin.js
  var verbs$1 = {
    Verb: {
      aliases: [null, '動詞'],
    },
    ConditionalVerb: {
      aliases: [null, '条件形'],
      // an adjective has one too - 安ければ
      is: undefined,
    },
    Passive: {
      aliases: [null, '受身'],
    },
    Causative: {
      aliases: [null, '使役'],
      is: 'Verb',
    },
    PresentTense: {
      aliases: [null, '現在形'],
      is: undefined,
      not: ['PastTense'],
    },
    Infinitive: {
      aliases: [null, '辞書形'],
      is: 'Verb',
    },
    Imperative: {
      aliases: [null, '命令形'],
      not: undefined,
    },
    Gerund: {
      aliases: [null, 'て形'],
      is: undefined,
      not: undefined,
    },
    PastTense: {
      aliases: [null, '過去形'],
      is: undefined,
      not: ['PresentTense'],
    },
    Copula: {
      aliases: [null, 'コピュラ'],
    },
    Modal: {
    },
    PerfectTense: {
      is: 'Verb',
      not: ['Gerund'],
    },
    Pluperfect: {
      is: 'Verb',
    },
    Participle: {
    },
    PhrasalVerb: {
    },
    Particle: {
    },
    Auxiliary: {
      aliases: [null, '助動詞'],
      not: ['Conjunction'],
    },
    Negative: {
      aliases: [null, '否定'],
      not: ['Noun', 'Value'],
    },
    Polite: {
      aliases: [null, '丁寧'],
    },
    Volitional: {
      aliases: [null, '意向形'],
      is: 'Verb',
    },
    Potential: {
      aliases: [null, '可能形'],
      is: 'Verb',
    },
    Progressive: {
      aliases: [null, '進行形'],
      is: 'Verb',
    },
    Desire: {
      aliases: [null, '願望'],
      is: 'Verb',
    },
    Representative: {
      aliases: [null, 'たり形'],
      is: 'Verb',
    },
    Presumptive: {
      aliases: [null, '推量'],
    },
    Continuative: {
      aliases: [null, 'ながら形'],
      is: 'Verb',
    },
    VerbStem: {
      aliases: [null, '連用形'],
      is: 'Noun',
    },
    SuruVerb: {
      aliases: [null, 'サ変名詞'],
      is: 'Noun',
    },
  };

  // only our own tags, and what differs from the shared tagset - see ../plugin.js
  var values = {
    Value: {
      aliases: [null, '数'],
    },
    Ordinal: {
      aliases: [null, '序数'],
    },
    Cardinal: {
      aliases: [null, '基数'],
    },
    Fraction: {
      aliases: [null, '分数'],
    },
    Multiple: {
      aliases: [null, '倍数'],
      is: 'Value',
    },
    RomanNumeral: {
      aliases: [null, 'ローマ数字'],
      not: ['TextValue'],
    },
    TextValue: {
      aliases: [null, '数詞'],
      not: ['NumericValue'],
    },
    TextOrdinal: {
      is: 'TextValue',
      also: ['Ordinal'],
    },
    TextCardinal: {
      is: 'TextValue',
      also: ['Cardinal'],
    },
    NumericValue: {
      aliases: [null, '数値'],
      not: ['TextValue'],
    },
    Money: {
      aliases: [null, '金額'],
    },
    Counter: {
      aliases: [null, '助数詞'],
      is: 'Noun',
      not: ['Verb', 'Adjective', 'Adverb'],
    },
    TimeCounter: {
      aliases: [null, '時刻助数詞'],
      is: 'Counter',
    },
    DurationCounter: {
      aliases: [null, '期間助数詞'],
      is: 'Counter',
      also: ['Duration'],
    },
    DateCounter: {
      aliases: [null, '日付助数詞'],
      is: 'Counter',
    },
    NumberPhrase: {
      aliases: [null, '数量表現'],
    },
    Percent: {
      aliases: [null, 'パーセント'],
    },
  };

  // only our own tags, and what differs from the shared tagset - see ../plugin.js
  var dates = {
    Date: {
      aliases: [null, '日付'],
    },
    Month: {
      aliases: [null, '月'],
      also: undefined,
      not: ['Year', 'WeekDay', 'Time'],
    },
    WeekDay: {
      aliases: [null, '曜日'],
      is: 'Noun',
      also: ['Date'],
      not: undefined,
    },
    Year: {
      aliases: [null, '年'],
      not: ['RomanNumeral'],
    },
    FinancialQuarter: {
      aliases: [null, '四半期'],
      not: 'Fraction',
    },
    Holiday: {
      aliases: [null, '祝日'],
    },
    Season: {
      aliases: [null, '季節'],
      not: undefined,
    },
    Timezone: {
      aliases: [null, 'タイムゾーン'],
      is: 'Noun',
      also: ['Date'],
    },
    Time: {
      aliases: [null, '時刻'],
      not: ['AtMention'],
    },
    Duration: {
      aliases: [null, '期間'],
      is: 'Noun',
      also: ['Date'],
    },
    Day: {
      aliases: [null, '日'],
      is: 'Date',
    },
    Era: {
      aliases: [null, '元号'],
      is: 'Date',
    },
    AmPm: {
      aliases: [null, '午前午後'],
      is: 'Time',
    },
  };

  // only our own tags, and what differs from the shared tagset - see ../plugin.js
  var misc = {
    Hiragana: {
      aliases: [null, 'ひらがな'],
      not: ['Katakana', 'Kanji', 'Ascii'],
    },
    Kanji: {
      aliases: [null, '漢字'],
      not: ['Hiragana', 'Katakana', 'Ascii'],
    },
    Katakana: {
      aliases: [null, 'カタカナ'],
      not: ['Hiragana', 'Kanji', 'Ascii'],
    },
    Ascii: {
      not: ['Hiragana', 'Kanji', 'Katakana'],
    },
    Adjective: {
      aliases: [null, '形容詞'],
    },
    IAdjective: {
      aliases: [null, 'イ形容詞'],
      is: 'Adjective',
    },
    NaAdjective: {
      aliases: [null, 'ナ形容詞', '形容動詞'],
      is: 'Adjective',
    },
    Adnominal: {
      aliases: [null, '連体詞'],
    },
    Comparable: {
    },
    Comparative: {
      aliases: [null, '比較級'],
    },
    Superlative: {
      aliases: [null, '最上級'],
    },
    NumberRange: {
      aliases: [null, '数値範囲'],
    },
    Adverb: {
      aliases: [null, '副詞'],
    },
    Determiner: {
      aliases: [null, '限定詞'],
    },
    Conjunction: {
      aliases: [null, '接続詞'],
      is: undefined,
      not: ['Noun', 'Verb', 'Adjective', 'Adverb', 'Value', 'QuestionWord'],
    },
    Preposition: {
      is: undefined,
      not: ['Noun', 'Verb', 'Adjective', 'Adverb', 'QuestionWord'],
    },
    QuestionWord: {
      aliases: [null, '疑問詞'],
    },
    Currency: {
      aliases: [null, '通貨'],
    },
    Expression: {
      aliases: [null, '感動詞'],
    },
    Abbreviation: {
      aliases: [null, '略語'],
    },
    Url: {
      not: ['HashTag', 'PhoneNumber', 'Verb', 'Adjective', 'Value', 'AtMention', 'Email'],
    },
    PhoneNumber: {
      aliases: [null, '電話番号'],
      not: ['HashTag', 'Verb', 'Adjective', 'Value', 'AtMention', 'Email'],
    },
    HashTag: {
      aliases: [null, 'ハッシュタグ'],
    },
    AtMention: {
      aliases: [null, 'メンション'],
      not: ['HashTag', 'Email'],
    },
    Emoji: {
      aliases: [null, '絵文字'],
      not: ['HashTag', 'Verb', 'Adjective', 'Value', 'AtMention'],
    },
    Emoticon: {
      aliases: [null, '顔文字'],
      not: ['HashTag', 'Verb', 'Adjective', 'Value', 'AtMention'],
    },
    Email: {
      aliases: [null, 'メール'],
      not: ['HashTag', 'Verb', 'Adjective', 'Value', 'AtMention'],
    },
    Acronym: {
      aliases: [null, '頭字語'],
      not: ['Plural', 'RomanNumeral'],
    },
    Condition: {
      aliases: [null, '条件'],
      is: undefined,
    },
  };

  // only our own tags, and what differs from the shared tagset - see ../plugin.js
  var particles = {
    Particle: {
      aliases: [null, '助詞'],
      is: undefined,
      not: ['Noun', 'Verb', 'Adjective', 'Adverb', 'Value'],
    },
    CaseParticle: {
      aliases: [null, '格助詞'],
      is: 'Particle',
      also: ['Preposition'],
      not: ['TopicParticle', 'AdverbialParticle', 'ConjunctiveParticle', 'SentenceParticle', 'AdnominalParticle', 'QuotativeParticle'],
    },
    TopicParticle: {
      aliases: [null, '係助詞'],
      is: 'Particle',
      also: ['Preposition'],
      not: ['CaseParticle', 'AdverbialParticle', 'ConjunctiveParticle', 'SentenceParticle', 'AdnominalParticle', 'QuotativeParticle'],
    },
    AdverbialParticle: {
      aliases: [null, '副助詞'],
      is: 'Particle',
      also: ['Preposition'],
      not: ['CaseParticle', 'TopicParticle', 'ConjunctiveParticle', 'SentenceParticle', 'AdnominalParticle', 'QuotativeParticle'],
    },
    ConjunctiveParticle: {
      aliases: [null, '接続助詞'],
      is: 'Particle',
      also: ['Conjunction'],
      not: ['CaseParticle', 'TopicParticle', 'AdverbialParticle', 'SentenceParticle', 'AdnominalParticle', 'QuotativeParticle'],
    },
    SentenceParticle: {
      aliases: [null, '終助詞'],
      is: 'Particle',
      not: ['CaseParticle', 'TopicParticle', 'AdverbialParticle', 'ConjunctiveParticle', 'AdnominalParticle', 'QuotativeParticle'],
    },
    AdnominalParticle: {
      aliases: [null, '連体助詞'],
      is: 'Particle',
      also: ['Preposition'],
      not: ['CaseParticle', 'TopicParticle', 'AdverbialParticle', 'ConjunctiveParticle', 'SentenceParticle', 'QuotativeParticle'],
    },
    QuotativeParticle: {
      aliases: [null, '引用助詞'],
      is: 'Particle',
      also: ['Conjunction'],
      not: ['CaseParticle', 'TopicParticle', 'AdverbialParticle', 'ConjunctiveParticle', 'SentenceParticle', 'AdnominalParticle'],
    },
  };

  const ours = Object.assign({}, nouns$1, verbs$1, values, dates, particles, misc);

  // start from the shared tagset, then apply our own tags and changes
  const tags = { ...allTags };

  Object.keys(ours).forEach(tag => {
    const en = tags[tag];
    if (!en) {
      tags[tag] = ours[tag];
      return
    }
    // our aliases lead, so the first one stays the preferred name - then the english ones, like #NN
    const aliases = (ours[tag].aliases || [null]).concat((en.aliases || []).filter(str => str));
    tags[tag] = { ...en, ...ours[tag], aliases };
  });

  var tagset = {
    tags
  };

  const every = function (str, fn) {
    for (let i = 0; i < str.length; i += 1) {
      const c = charAt(str, i);
      if (!fn(c)) {
        return false
      }
      i += c.length - 1;
    }
    return str.length > 0
  };

  const isUrl = /^(?:https?:\/\/|www\.)\S+$/i;
  const isEmail = /^[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/;
  const isPhone = /^\d{2,5}-\d{1,4}-\d{3,4}$/;

  const tagScript = function (terms, setTag, world) {
    const reason = 'script';
    terms.forEach(term => {
      // the plain-width form - ｺﾝﾋﾟｭｰﾀ is katakana, and １２３ is a number
      const str = term.normal || term.text;
      if (every(str, c => isEmoji(c) || isEmojiJoiner(c))) {
        setTag([term], 'Emoji', world, null, reason);
        return
      }
      if (isUrl.test(str)) {
        setTag([term], 'Url', world, null, reason);
        return
      }
      if (isEmail.test(str)) {
        setTag([term], 'Email', world, null, reason);
        return
      }
      if (isPhone.test(str)) {
        setTag([term], 'PhoneNumber', world, null, reason);
        return
      }
      if (every(str, isHiragana)) {
        setTag([term], 'Hiragana', world, null, reason);
        return
      }
      if (every(str, c => isKatakana(c) || c === 'ー')) {
        setTag([term], 'Katakana', world, null, reason);
        // a katakana word is nearly always a loanword noun
        if (term.tags.size <= 1) {
          setTag([term], 'Noun', world, null, reason);
        }
        return
      }
      if (every(str, isKanji)) {
        setTag([term], 'Kanji', world, null, reason);
        return
      }
      if (every(str, isNumber$2)) {
        setTag([term], 'Value', world, null, reason);
        setTag([term], 'Cardinal', world, null, reason);
        return
      }
      if (every(str, isAscii)) {
        setTag([term], 'Ascii', world, null, reason);
        return
      }
      // a mixed kanji+hiragana word (書いた, 食べる) - no single script tag
    });
  };

  // what a particle tells us about the word in front of it.
  // this is the workhorse of japanese pos-tagging: the particle *is* the syntax.
  const reason$5 = 'particle';

  // particles that only ever follow a noun-phrase
  const nounBefore = {
    'は': 'Topic',
    'が': 'Noun',
    'を': 'Object',
    'へ': 'Noun',
    'から': 'Noun',
    'まで': 'Noun',
    'より': 'Noun',
    'の': 'Possessive',
  };
  // …but a kana adverb can come before these, and stay an adverb
  const kanaAdverbBefore = new Set(['の', 'より']);
  const allKana = /^[ぁ-ゖー]+$/;
  // に and で follow nouns, but also verb-stems (見に行く) and な-adjectives (静かで)
  const softNounBefore = new Set(['に', 'で', 'と', 'も']);

  // particles that only ever follow a verb or adjective
  const verbBefore = new Set(['て', 'ば', 'たら', 'ながら', 'ので', 'のに', 'けれど', 'けれども', 'けど', 'たり']);

  const tagParticles = function (terms, setTag, world) {
    for (let i = 0; i < terms.length; i += 1) {
      const t = terms[i];
      const prev = terms[i - 1];
      const next = terms[i + 1];
      const str = t.text;

      // な before a noun is the adnominal copula (静かな人), not a final particle
      if (str === 'な' && next && !next.tags.has('Verb')) {
        setTag([t], 'AdnominalParticle', world, null, reason$5);
        // (雨|な|のに - a noun we know is still a noun, before なので and なのに)
        const isNoun = prev && prev.tags.has('Noun') && !prev.tags.has('Adjective') && (next.text === 'ので' || next.text === 'のに');
        if (prev && !isNoun) {
          setTag([prev], 'NaAdjective', world, null, reason$5);
        }
        continue
      }
      // か at the end of a clause is a question-marker, not 'or'
      if (str === 'か' && (!next || next.tags.has('SentenceParticle'))) {
        setTag([t], 'SentenceParticle', world, null, reason$5);
        setTag([t], 'QuestionWord', world, null, reason$5);
        continue
      }
      // と after a verb introduces a quote;  between two nouns it means 'and'
      if (str === 'と' && prev) {
        if (prev.tags.has('Verb') || prev.tags.has('Copula')) {
          setTag([t], 'QuotativeParticle', world, null, reason$5);
          continue
        }
        if (next && !next.tags.has('Verb')) {
          setTag([t], 'Conjunction', world, null, reason$5);
        }
      }
      // で after a noun is 'at/by'; after a な-adjective it's the copula
      if (str === 'で' && prev && prev.tags.has('NaAdjective')) {
        setTag([t], 'Copula', world, null, reason$5);
        setTag([t], 'Gerund', world, null, reason$5);
        continue
      }
      // 撮るのが趣味で、… - 'X is my hobby, and …' is the copula too, closing its clause
      if (str === 'で' && prev && prev.tags.has('Noun') && /^[、,]/.test(t.post || '') && terms[i - 2] && terms[i - 2].text === 'が') {
        setTag([t], 'Copula', world, null, reason$5);
        setTag([t], 'Gerund', world, null, reason$5);
        continue
      }

      // a particle never marks another particle
      if (!prev || prev.tags.has('Particle')) {
        continue
      }
      if (nounBefore[str] !== undefined) {
        // 遅く|まで, 早く|から - an adverb stays one
        if (prev.tags.has('Adverb') && (str === 'まで' || str === 'から')) {
          continue
        }
        // たくさん|の, いつも|より - and so does a kana one, here.  (普通|の is a noun)
        if (prev.tags.has('Adverb') && kanaAdverbBefore.has(str) && allKana.test(prev.text)) {
          continue
        }
        if (prev.tags.has('Expression') && str === 'が' && /^[、,]/.test(t.post || '')) {
          // すみません|が、 - 'excuse me, but'
          continue
        }
        if (!prev.tags.has('Verb') && !prev.tags.has('Adjective')) {
          setTag([prev], nounBefore[str], world, null, reason$5);
        } else if (str === 'の' || str === 'が') {
          // 走るの / 行くが - the verb is nominalized or the clause continues
          setTag([t], str === 'の' ? 'AdnominalParticle' : 'ConjunctiveParticle', world, null, reason$5);
        }
        continue
      }
      if (softNounBefore.has(str) && !prev.tags.has('Verb') && !prev.tags.has('Adjective') && prev.tags.size <= 1) {
        setTag([prev], 'Noun', world, null, reason$5);
        continue
      }
      if (verbBefore.has(str) && prev.tags.size <= 1) {
        setTag([prev], 'Verb', world, null, reason$5);
      }
    }
  };

  const reason$4 = 'adjSuffix';

  // い-adjective endings.  the old rule was 'ends in い → Adjective', which
  // swallowed every negative verb (行かない), every masu-stem noun (お願い),
  // and 弟/はい/せい besides.
  const looksAdjective = /[したなからわがばざさはまよるすつぬぶむぐゆろそおこのほもどぼぽごぞづべでげぜえけせてねへめれ]い$/;
  // endings that look like an い-adjective but aren't
  const notAdjective = /(ない|たい|らしい|っぽい)$/;

  const adjSuffixes = function (terms, setTag, world) {
    terms.forEach(term => {
      const str = term.text;
      if (term.tags.size > 1 || term.tags.has('Verb') || term.tags.has('Adjective')) {
        return
      }
      if (str.length < 3 || !str.endsWith('い')) {
        return
      }
      // ない/たい are verb endings, and are already handled as such
      if (notAdjective.test(str) && !term.tags.has('Adjective')) {
        return
      }
      // 美しい - kanji stem plus a hiragana tail is the classic shape
      if (isKanji(str[0]) && looksAdjective.test(str)) {
        setTag([term], 'Adjective', world, null, reason$4);
        setTag([term], 'IAdjective', world, null, reason$4);
      }
    });
  };

  // 〜さ nominalises an adjective (高さ), 〜たち pluralises a noun (子供たち)
  const nounSuffixes = function (terms, setTag, world) {
    terms.forEach(term => {
      if (term.text.length > 2 && /(たち|達)$/.test(term.text)) {
        setTag([term], 'Plural', world, null, 'nounSuffix');
        setTag([term], 'Noun', world, null, 'nounSuffix');
      }
    });
  };

  // お元気, ご家族 - a word with an honorific prefix is whatever it was without one
  const prefix = /^[おご御]/;
  const scriptOnly$1 = new Set(['Kanji', 'Hiragana', 'Katakana', 'Ascii']);
  const keep = ['Adjective', 'NaAdjective', 'IAdjective', 'SuruVerb'];

  const honorificPrefix = function (terms, setTag, world) {
    terms.forEach(term => {
      const str = term.text;
      if (str.length < 2 || !prefix.test(str) || !isKanji(str[1]) || [...term.tags].some(t => !scriptOnly$1.has(t))) {
        return
      }
      const rest = str.slice(1);
      if (!Object.prototype.hasOwnProperty.call(lexicon$1, rest)) {
        return
      }
      const tags = [].concat(lexicon$1[rest]);
      // お待ち, お願い - a verb's stem, with お on it, is a noun
      if (tags.includes('Verb') && !tags.includes('VerbStem')) {
        return
      }
      const found = keep.filter(tag => tags.includes(tag));
      if (found.length === 0 || tags.includes('Noun')) {
        found.push('Noun');
      }
      found.forEach(tag => setTag([term], tag, world, null, 'honorificPrefix'));
    });
  };

  var adjectives = { adjSuffixes, nounSuffixes, honorificPrefix };

  const reason$3 = 'honorific';

  // 田中さん - an honorific proves the word before it is a person
  const tagPeople = function (terms, setTag, world) {
    for (let i = 0; i < terms.length; i += 1) {
      const t = terms[i];
      if (!t.tags.has('Honorific')) {
        continue
      }
      const prev = terms[i - 1];
      // 新しい|先生 is no name - only a noun, or a word we don't know, can be
      const notName = ['Verb', 'Particle', 'Adjective', 'Adverb', 'Determiner', 'Conjunction', 'Expression', 'Value', 'Date', 'Pronoun'];
      if (prev && !notName.some(tag => prev.tags.has(tag))) {
        setTag([prev], 'Person', world, null, reason$3);
      }
    }
    // 田中さん may have tokenized as one word - the suffix is still a signal
    terms.forEach(term => {
      if (term.text.length > 2 && /(さん|様|さま|ちゃん|くん|氏)$/.test(term.text) && term.tags.size <= 1) {
        setTag([term], 'Person', world, null, reason$3);
      }
    });
  };

  // 助数詞 - counters.
  // japanese can't count a noun directly: it's 本を三冊, never 三本.
  // the counter says what *kind* of thing is being counted, so it's the closest
  // thing japanese has to a unit.
  //
  // the value is the tag the counter gets, on top of #Counter.
  var counters = {
    // ---- generic ----
    'つ': 'Counter',      // native numerals - 一つ, 二つ
    '個': 'Counter',
    'ヶ': 'Counter',
    '箇': 'Counter',
    '件': 'Counter',
    '点': 'Counter',
    '品': 'Counter',

    // ---- living things ----
    '人': 'Counter',      // people
    '名': 'Counter',      // people, formal
    '匹': 'Counter',      // small animals
    '頭': 'Counter',      // large animals
    '羽': 'Counter',      // birds, rabbits
    '尾': 'Counter',      // fish

    // ---- shapes ----
    '本': 'Counter',      // long thin things - pens, bottles, trees
    '枚': 'Counter',      // flat things - paper, plates, shirts
    '冊': 'Counter',      // bound things - books
    '台': 'Counter',      // machines, vehicles
    '軒': 'Counter',      // buildings
    '棟': 'Counter',
    '隻': 'Counter',      // ships
    '着': 'Counter',      // clothing
    '足': 'Counter',      // footwear, in pairs
    '杯': 'Counter',      // cupfuls
    '皿': 'Counter',
    '粒': 'Counter',
    '束': 'Counter',
    '組': 'Counter',
    '対': 'Counter',
    '通': 'Counter',      // letters
    '通り': 'Counter',
    '切れ': 'Counter',
    '面': 'Counter',
    '部': 'Counter',
    '室': 'Counter',
    '席': 'Counter',
    '発': 'Counter',
    '筆': 'Counter',

    // ---- time ----
    '秒': 'TimeCounter',
    '分': 'TimeCounter',
    '時': 'TimeCounter',
    '時間': 'DurationCounter',
    '分間': 'DurationCounter',
    '秒間': 'DurationCounter',
    '日間': 'DurationCounter',
    '週': 'DurationCounter',
    '週間': 'DurationCounter',
    'ヶ月': 'DurationCounter',
    'か月': 'DurationCounter',
    'カ月': 'DurationCounter',
    '箇月': 'DurationCounter',
    'ヵ月': 'DurationCounter',
    '年間': 'DurationCounter',
    '世紀': 'DurationCounter',
    '泊': 'DurationCounter',
    // 年/月/日 are dates *or* durations, decided by context in 07-dates.js
    '年': 'DateCounter',
    '月': 'DateCounter',
    '日': 'DateCounter',

    // ---- money ----
    '円': 'Currency',
    'ドル': 'Currency',
    'ユーロ': 'Currency',
    'ポンド': 'Currency',
    '元': 'Currency',
    'ウォン': 'Currency',
    '銭': 'Currency',

    // ---- measures ----
    '歳': 'Counter',      // years of age
    '才': 'Counter',
    '度': 'Counter',      // degrees, occurrences
    '回': 'Counter',      // times
    '倍': 'Counter',      // -fold
    '割': 'Counter',      // tenths
    '%': 'Percent',
    '％': 'Percent',
    'パーセント': 'Percent',
    'メートル': 'Counter',
    'キロ': 'Counter',
    'センチ': 'Counter',
    'ミリ': 'Counter',
    'グラム': 'Counter',
    'キロメートル': 'Counter',
    'キログラム': 'Counter',
    'リットル': 'Counter',
    'トン': 'Counter',
    'インチ': 'Counter',
    'ページ': 'Counter',
    '頁': 'Counter',
    '階': 'Counter',      // storeys
    '号': 'Counter',
    '章': 'Counter',
    '課': 'Counter',
    '番': 'Ordinal',      // 三番 - third
    '番目': 'Ordinal',
    '個目': 'Ordinal',
    '人目': 'Ordinal',
    '回目': 'Ordinal',
    '位': 'Ordinal',
  };

  // where a negative number keeps its sign.
  // punctuation is never part of a term, so '-5' is a 5 with a '-' in front of it

  // マイナス5, and 氷点下5度 - five degrees below freezing
  const minusWords = new Set(['マイナス', '氷点下', '零下']);
  // right up against the number - not the dash of a list
  const minusSign = /[-−－]$/;

  /**
   * 'pre' for -5, 'post' for 気温は-5度, 'word' for マイナス5 - or null.
   * the number after another number is not negative - 3-5人 is a range
   */
  const signOf = function (terms, i) {
    const prev = terms[i - 1];
    if (prev && minusWords.has(prev.text)) {
      return 'word'
    }
    if (minusSign.test(terms[i].pre)) {
      return 'pre'
    }
    if (prev && minusSign.test(prev.post) && typeof prev.number !== 'number') {
      return 'post'
    }
    return null
  };

  const reason$2 = 'number';

  // ¥1,000 - the symbol is punctuation, in front of the number
  const moneySign = /[¥￥$＄€£]$/;

  // 二十三, 23, and a decimal the tokenizer has already joined - 1.5, 一・五.
  // a number always starts with a numeral, so 「点」 on its own is never one
  const isNumber$1 = function (str) {
    return str.length > 0 && isNumeral(str[0]) && toNumber(str) !== null
  };

  // 一つ, 二つ - the native numerals fuse with their counter
  const nativeNumeral = /^([一二三四五六七八九]|ひと|ふた|みっ|よっ|いつ|むっ|なな|やっ|ここの)つ$/;
  const nativeValue = {
    ひとつ: 1, ふたつ: 2, みっつ: 3, よっつ: 4, いつつ: 5,
    むっつ: 6, ななつ: 7, やっつ: 8, ここのつ: 9, とお: 10,
  };

  // 1/2 and １／２ - and ½, which unicode spells out as 1⁄2
  const slashed = /^(\d+)[/⁄](\d+)$/;
  // 1/5(金) and 1/5日 are the fifth of january
  const dateAfter = /^[(（]?[月火水木金土日]/;

  // the value of a fraction written with a slash - or null
  const slashFraction = function (term, next) {
    let str = term.normal || term.text;
    if (str.length === 1) {
      str = str.normalize('NFKC');
    }
    const m = slashed.exec(str);
    if (m === null || Number(m[2]) === 0) {
      return null
    }
    if (next && dateAfter.test(term.post + next.pre + next.text)) {
      return null
    }
    return Number(m[1]) / Number(m[2])
  };

  /**
   * tag numbers, and the counter that follows them.
   * 本 is a book far more often than it's a counter for long objects - the only
   * thing that makes it a counter is a number sitting in front of it.
   */
  const tagNumbers = function (terms, setTag, world) {
    for (let i = 0; i < terms.length; i += 1) {
      const t = terms[i];
      const str = t.text;

      // ---- is this a number? ----
      let value = null;
      if (nativeValue[str] !== undefined) {
        value = nativeValue[str];
      } else if (nativeNumeral.test(str)) {
        value = toNumber(str.slice(0, -1));
      } else if (isNumber$1(str)) {
        value = toNumber(str);
      }
      // 1/2, ½
      const fraction = value === null ? slashFraction(t, terms[i + 1]) : null;
      if (fraction !== null) {
        value = fraction;
      }
      // 何人, 何冊 - 'how many' takes a counter exactly like a number does,
      // but there's no value to record
      const isQuestion = str === '何' || str === 'なん' || str === '幾' || str === 'いく';
      if (value === null && !isQuestion) {
        continue
      }
      const next = terms[i + 1];
      if (value !== null) {
        // -5, マイナス5, 氷点下5度
        if (value > 0 && signOf(terms, i) !== null) {
          value = -value;
        }
        setTag([t], 'Value', world, null, reason$2);
        setTag([t], fraction === null ? 'Cardinal' : 'Fraction', world, null, reason$2);
        t.number = value;
        // 2½ is two-and-a-half - the whole number in front carries the total
        const whole = terms[i - 1];
        if (fraction !== null && str.length === 1 && whole && Number.isInteger(whole.number) && whole.post === '' && t.pre === '') {
          whole.number += whole.number < 0 ? -fraction : fraction;
        }
        if (moneySign.test(t.pre)) {
          setTag([t], 'Money', world, null, reason$2);
        }
        // 2分の1 is one-half - the denominator comes first
        const top = terms[i + 3];
        const isOver = Boolean(top) && next.text === '分' && terms[i + 2].text === 'の' && isNumber$1(top.text);
        if (value !== 0 && isOver) {
          setTag([t, top], 'Value', world, null, reason$2);
          setTag([t, top], 'Fraction', world, null, reason$2);
          t.number = toNumber(top.text) / value;
          i += 3;
          continue
        }
      }

      // ---- is the next word its counter? ----
      if (!next || counters[next.text] === undefined) {
        continue
      }
      // a counter can't also be the verb or particle it looks like
      if (next.tags.has('Verb') || next.tags.has('Particle')) {
        continue
      }
      const kind = counters[next.text];
      // #Percent and #Ordinal live in the #Value family, which is exclusive
      // with #Noun - tagging those #Counter as well would just strip it again
      if (kind === 'Percent' || kind === 'Ordinal') {
        setTag([next], kind, world, null, reason$2);
      } else {
        setTag([next], 'Counter', world, null, reason$2);
        if (kind !== 'Counter') {
          setTag([next], kind, world, null, reason$2);
        }
      }
      // mark the pair, so `#NumberPhrase` finds 三冊 and 2時間
      setTag([t, next], 'NumberPhrase', world, null, reason$2);
      if (value !== null) {
        next.number = value;
      }
    }
  };

  const reason$1 = 'date';

  // 年, 月 and 日 are the same word whether they mean a date or a span of time.
  // 三月 is March, but 三ヶ月 is three months;  十日 is the 10th, but 十日間 is
  // ten days.  the number in front, and the word behind, decide which.
  const dateCounter = { '年': 'Year', '月': 'Month', '日': 'Day' };

  const inRange = { Year: [1, 9999], Month: [1, 12], Day: [1, 31] };

  const tagDates = function (terms, setTag, world) {
    for (let i = 0; i < terms.length; i += 1) {
      const t = terms[i];
      const prev = terms[i - 1];
      const next = terms[i + 1];

      // ---- 令和5年 - an era makes the number after it a year ----
      if (t.tags.has('Era') && next && next.tags.has('Value')) {
        const after = terms[i + 2];
        if (after && after.text === '年') {
          setTag([next], 'Year', world, null, reason$1);
          setTag([after], 'Year', world, null, reason$1);
          setTag([t, next, after], 'Date', world, null, reason$1);
          i += 2;
          continue
        }
      }

      // ---- 3時30分 - a point on the clock ----
      if (t.tags.has('Value') && next && next.text === '時' && next.tags.has('Counter')) {
        setTag([t, next], 'Time', world, null, reason$1);
        setTag([t, next], 'Date', world, null, reason$1);
        // ..and the 分 that may follow it
        const n2 = terms[i + 2];
        const n3 = terms[i + 3];
        if (n2 && n3 && n2.tags.has('Value') && n3.text === '分') {
          setTag([n2, n3], 'Time', world, null, reason$1);
          setTag([n2, n3], 'Date', world, null, reason$1);
          i += 3;
        } else {
          i += 1;
        }
        continue
      }

      // ---- 1995年 / 3月 / 10日 ----
      if (!t.tags.has('Value') || !next || dateCounter[next.text] === undefined) {
        continue
      }
      if (!next.tags.has('Counter')) {
        continue
      }
      const kind = dateCounter[next.text];
      const value = t.number;

      // 三日間 / 十年間 - 間 turns any of them into a span
      const after = terms[i + 2];
      if (after && (after.text === '間' || after.text === 'ぶり' || after.text === '目')) {
        setTag([next], 'Duration', world, null, reason$1);
        i += 1;
        continue
      }
      // a number outside the calendar's range is a count, not a date -
      // 「五十年」 is fifty years, not the year 50 of anything
      const [lo, hi] = inRange[kind];
      if (typeof value !== 'number' || value < lo || value > hi) {
        setTag([next], 'Duration', world, null, reason$1);
        i += 1;
        continue
      }
      // 年 only reads as a calendar year when it's a plausible one
      if (kind === 'Year' && value < 100 && !(prev && prev.tags.has('Era'))) {
        setTag([next], 'Duration', world, null, reason$1);
        i += 1;
        continue
      }
      setTag([t], kind, world, null, reason$1);
      setTag([next], kind, world, null, reason$1);
      setTag([t, next], 'Date', world, null, reason$1);
      i += 1;
    }

    // (三時半 and 一時間半 are done in ../../leftRight/by-word.js)

    // ---- 午前/午後 belong to the time beside them ----
    terms.forEach((t, i) => {
      if (!t.tags.has('AmPm')) {
        return
      }
      const next = terms[i + 1];
      if (next && next.tags.has('Date')) {
        setTag([t], 'Date', world, null, reason$1);
      }
    });
  };

  // anything still unlabelled at the end is a noun - the safest guess in japanese
  const reason = 'noun-fallback';
  const scriptOnly = new Set(['Kanji', 'Hiragana', 'Katakana', 'Ascii']);

  const fallback = function (terms, setTag, world) {
    terms.forEach(term => {
      const tags = [...term.tags];
      if (tags.length === 0 || tags.every(t => scriptOnly.has(t))) {
        setTag([term], 'Noun', world, null, reason);
      }
    });
  };

  const preTagger$1 = function (view) {
    const setTag = view.methods.one.setTag || function () { };
    const world = view.world;
    view.document.forEach(terms => {
      // 1. which script is each token written in?
      tagScript(terms, setTag, world);
      // お元気 is 元気
      adjectives.honorificPrefix(terms, setTag, world);
      // 2. verbs we don't have in the lexicon, read off their conjugation
      verbs$2.tagUnknownVerbs(terms, setTag, world);
      // 3. い-adjectives by their shape
      adjectives.adjSuffixes(terms, setTag, world);
      // 4. particles, and what they imply about their neighbour
      tagParticles(terms, setTag, world);
      // 5. 勉強 + します
      verbs$2.tagSuruVerbs(terms, setTag, world);
      // 6. an auxiliary passes its tense back to its verb
      verbs$2.tagAuxiliary(terms, setTag, world);
      // 7. 読んで + いました is one progressive verb-phrase
      verbs$2.tagCompoundVerbs(terms, setTag, world);
      // 8. numbers, and the counter that follows them
      tagNumbers(terms, setTag, world);
      // 9. dates and times, built out of number + counter
      tagDates(terms, setTag, world);
      // rules for one word, by the word or tag on either side of it - 三時半, 新しい先生
      const clauses = world.methods.two.quickSplit([terms]);
      world.methods.two.leftRight(clauses, world.model.two.leftRight, world);
      // 10. plural and honorific suffixes
      adjectives.nounSuffixes(terms, setTag, world);
      tagPeople(terms, setTag, world);
      // 11. whatever's left is a noun
      fallback(terms, setTag, world);
    });
    return view
  };

  // roughly split each sentence into its clauses - at a comma, a colon or a semicolon
  // (this is quickSplit from compromise, without its english words. it will come from compromise/shared in its next release)
  const hasComma = /[,:;、，：；]/;
  const isNumber = /^[0-9]+$/;

  // is the comma before this term the end of a clause?
  const isSplit = function (terms, i) {
    const term = terms[i];
    const before = terms[i - 1];
    // a place or a date goes on, over its comma - 'toronto, canada', 'tuesday, march 2nd'
    if (term.tags.has('Place') || term.tags.has('Date') || before.tags.has('Date')) {
      return false
    }
    // so does a list of adjectives - 'pretty, nice, and fun'
    if (term.tags.has('Adjective') || before.tags.has('Adjective')) {
      return false
    }
    // .. and a list of small numbers - '1, 2, 3'
    const len = term.normal.length;
    if ((len === 1 || len === 2 || len === 4) && isNumber.test(term.normal)) {
      return false
    }
    return true
  };

  // turn a list of sentences into a list of clauses
  const quickSplit = function (document) {
    const clauses = [];
    document.forEach(terms => {
      let start = 0;
      for (let i = 0; i < terms.length - 1; i += 1) {
        if (hasComma.test(terms[i].post) && isSplit(terms, i + 1)) {
          clauses.push(terms.slice(start, i + 1));
          start = i + 1;
        }
      }
      if (start < terms.length) {
        clauses.push(terms.slice(start));
      }
    });
    return clauses
  };

  var methods = {
    two: { quickSplit },
  };

  // the whole tagging process, for re-tagging text after a change
  const tagger = view => view.compute(['freeze', 'lexicon', 'preTagger', 'unfreeze']);

  var preTagger = {
    compute: {
      preTagger: preTagger$1,
      tagger
    },
    methods,
    hooks: ['preTagger'],
  };

  // the left-right tagger - rules that change one term, by looking at the word or tag on either side of it.
  // this is the same rule-format, and the same runner, as compromise's own 'left-right' tagger
  // - it is copied here because compromise does not export it yet.
  // this file has no language in it. the rules are in ./by-word.js and ./by-tag.js

  // a neighbour is a word or a #Tag
  const isContext = /^(?:#[A-Za-z][A-Za-z0-9]*|[\p{L}\p{N}][\p{L}\p{N}'’-]*)$/u;
  // an action is a #Tag to add, or a !#Tag to remove
  const isAction = /^!?#[a-z][a-z0-9]*$/i;

  // 'foo', '#Noun', or '(foo|#Noun)' - these all describe one neighbour
  const parseContext = function (str, fail) {
    const isList = str.startsWith('(') && str.endsWith(')');
    const list = isList ? str.slice(1, -1).split('|') : [str];
    if ((isList && list.length < 2) || list.some(s => !isContext.test(s))) {
      fail();
    }
    const words = new Set();
    const tags = [];
    list.forEach(s => {
      if (s.startsWith('#')) {
        tags.push(s.slice(1));
      } else {
        words.add(s);
      }
    });
    return { words, tags }
  };

  // turn '[left] _ [right] -> #Tag | !#Tag' into an object
  const parse$3 = function (key, str) {
    const fail = () => {
      throw new Error(`Invalid left-right rule for "${key}": ${str}. Expected "[left] _ [right] -> #Tag | !#Tag".`)
    };
    if (typeof str !== 'string') {
      fail();
    }
    const parts = str.split('->').map(s => s.trim());
    if (parts.length !== 2) {
      fail();
    }
    // every action is done, in this order
    const actions = parts[1].split('|').map(s => {
      s = s.trim();
      if (!isAction.test(s)) {
        fail();
      }
      return s.startsWith('!') ? { unTag: s.slice(2) } : { tag: s.slice(1) }
    });
    // '_' is our term, with one neighbour at most on each side
    const terms = parts[0].split(/\s+/);
    const index = terms.indexOf('_');
    if (index < 0 || index > 1 || terms.length - index > 2) {
      fail();
    }
    const rule = { actions, reason: str };
    if (index === 1) {
      let left = terms[0];
      if (left.startsWith('^')) {
        left = left.slice(1);
        // how far our term is from the start of its clause
        rule.start = left ? 1 : 0;
      }
      if (left) {
        rule.pre = parseContext(left, fail);
      }
    }
    if (index < terms.length - 1) {
      let right = terms[index + 1];
      if (right.endsWith('$')) {
        right = right.slice(0, -1);
        // how far our term is from the end of its clause
        rule.end = right ? 1 : 0;
      }
      if (right) {
        rule.post = parseContext(right, fail);
      }
    }
    return rule
  };

  // parse all the rules once, when the model loads.
  // a key can be several words - 'foo|bar'
  const compile = function (rules) {
    const out = {};
    Object.entries(rules).forEach(([key, list]) => {
      if (typeof list !== 'string' && !Array.isArray(list)) {
        throw new Error(`Left-right rules for "${key}" must be a string or an array.`)
      }
      const parsed = [list].flat().map(str => parse$3(key, str));
      key.split('|').forEach(k => {
        k = k.replace(/^#/, '');
        out[k] = out[k] || [];
        out[k].push(...parsed);
      });
    });
    return out
  };

  // no context means anything can be on that side
  const isMatch = function (term, context) {
    if (context === undefined) {
      return true
    }
    if (!term) {
      return false
    }
    // the first half of a contraction
    if (context.words.has(term.normal) || (term.machine && context.words.has(term.machine))) {
      return true
    }
    return context.tags.some(tag => term.tags.has(tag))
  };

  // find the rules in this list that fit the term at i
  const collect = function (list, terms, i, todo) {
    for (let r = 0; r < list.length; r += 1) {
      const rule = list[r];
      if (rule.start !== undefined && i !== rule.start) {
        continue
      }
      if (rule.end !== undefined && i !== terms.length - 1 - rule.end) {
        continue
      }
      if (isMatch(terms[i - 1], rule.pre) && isMatch(terms[i + 1], rule.post)) {
        todo.push([terms[i], rule]);
      }
    }
  };

  // go through the document once.
  // every rule looks at the tags as they were, and then all the tagging is done at the end.
  const leftRight$1 = function (document, model, world) {
    const { byWord, byTag } = model;
    const { setTag, unTag } = world.methods.one;
    const todo = [];
    document.forEach(terms => {
      for (let i = 0; i < terms.length; i += 1) {
        const term = terms[i];
        if (Object.hasOwn(byWord, term.normal)) {
          collect(byWord[term.normal], terms, i, todo);
        }
        // the second half of a contraction
        if (term.machine && term.machine !== term.normal && Object.hasOwn(byWord, term.machine)) {
          collect(byWord[term.machine], terms, i, todo);
        }
        term.tags.forEach(tag => {
          if (Object.hasOwn(byTag, tag)) {
            collect(byTag[tag], terms, i, todo);
          }
        });
      }
    });
    todo.forEach(([term, rule]) => {
      const reason = 'left-right: ' + rule.reason;
      rule.actions.forEach(action => {
        if (action.unTag) {
          unTag([term], action.unTag, world.model.one.tagSet, reason);
        } else {
          setTag([term], action.tag, world, null, reason);
        }
      });
    });
  };

  // rules for one word, by the word or tag on either side of it.
  // '_' is our word - '#TimeCounter _ -> #Time' means 'after a TimeCounter, tag this as a Time'
  // the syntax is in ./README.md
  var byWord = {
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
  };

  // rules for any word that has this tag, by the word or tag on either side of it.
  // '_' is our word - '#Adjective _ -> !#Honorific' means 'after an Adjective, remove the Honorific tag'
  // the syntax is in ./README.md
  var byTag = {
    '#Honorific': [
      // 新しい[先生] is 'a new teacher' - a title comes after a name, not after an adjective
      '#Adjective _ -> !#Honorific',
    ],
    '#NaAdjective': [
      // [健康]のために - before の, a な-adjective is being used as a noun
      '_ の -> #Noun',
    ],
  };

  // this is called by the postTagger, before its other rules
  var leftRight = {
    model: {
      two: {
        leftRight: {
          byWord: compile(byWord),
          byTag: compile(byTag),
        },
      },
    },
    methods: {
      two: { leftRight: leftRight$1 },
    },
  };

  var version = '0.3.0';

  // a number → 漢数字.
  //
  // japanese numerals are fully compositional - 23 is 二十三, literally
  // 'two-ten-three' - so this is arithmetic rather than a lookup table.
  // the one wrinkle is that japanese groups by 10,000 (万) and not by 1,000.

  const digit = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  // powers that stack inside a group of four digits
  const small = [['千', 1000], ['百', 100], ['十', 10]];
  // powers that close a group off
  const large = [['京', 1e16], ['兆', 1e12], ['億', 1e8], ['万', 1e4]];

  // one group of four digits: 千百十 plus the remaining digit
  const toGroup = function (n) {
    let out = '';
    for (let i = 0; i < small.length; i += 1) {
      const [kanji, power] = small[i];
      const d = Math.floor(n / power);
      if (d === 0) {
        continue
      }
      // 一十 and 一百 aren't written - 10 is 十, not 一十
      out += (d === 1 ? '' : digit[d]) + kanji;
      n -= d * power;
    }
    return out + digit[n]
  };

  /** 23 → 二十三 */
  const toKanji = function (num) {
    if (typeof num !== 'number' || !Number.isFinite(num)) {
      return null
    }
    if (num < 0) {
      return 'マイナス' + toKanji(Math.abs(num))
    }
    // a decimal is read digit-by-digit after the point - 1.5 is 一・五
    const [whole, decimal] = String(num).split('.');
    if (decimal !== undefined && /^\d+$/.test(whole) && /^\d+$/.test(decimal)) {
      const digits = decimal.split('').map(d => digit[Number(d)] || '〇').join('');
      return toKanji(Number(whole)) + '・' + digits
    }
    num = Math.round(num);
    if (num === 0) {
      return '〇'
    }
    let out = '';
    for (let i = 0; i < large.length; i += 1) {
      const [kanji, power] = large[i];
      const chunk = Math.floor(num / power);
      if (chunk === 0) {
        continue
      }
      // 万 and up keep their 一 - 10,000 is 一万, never just 万
      out += toGroup(chunk) + kanji;
      num -= chunk * power;
    }
    return out + toGroup(num)
  };

  // 23 → '23',  using the same width of digit the source used
  const fullWidth = '０１２３４５６７８９';
  const toDigits = function (num, wide) {
    const str = String(num);
    if (!wide) {
      return str
    }
    return str.replace(/[0-9]/g, d => fullWidth[Number(d)]).replace('.', '．')
  };

  const isWide = /[０-９]/;
  const isKanjiNumeral = /[〇零一二三四五六七八九十百千万億兆壱弐参拾]/;

  // pull the number out of a match, along with how it was written
  const parse$2 = function (view) {
    const terms = view.docs[0] || [];
    let term = terms.find(t => typeof t.number === 'number');
    if (!term) {
      // not computed yet - read it off the text
      term = terms[0];
      const num = term ? toNumber(term.text) : null;
      return { num, term, kanji: term ? isKanjiNumeral.test(term.text) : false, wide: false }
    }
    return {
      num: term.number,
      term,
      kanji: isKanjiNumeral.test(term.text),
      wide: isWide.test(term.text),
      // 1,000 - thousands were grouped with a comma
      grouped: /[,，]/.test(term.text),
    }
  };

  // 1234 → 1,234 - or １，２３４, if that is how it was typed
  const withCommas = function (num, wide) {
    const str = num.toLocaleString('en-US', { maximumFractionDigits: 20 });
    if (!wide) {
      return str
    }
    return str.replace(/[0-9]/g, d => String.fromCharCode(d.charCodeAt(0) + 0xfee0)).replace('.', '．').replace(/,/g, '，')
  };

  // the new text brings its own sign, so remove the old one - '-|5' → '-4'
  // returns the number that is left to write
  const clearSign = function (view, term, num) {
    const terms = view.document[view.fullPointer[0][0]];
    const i = terms.indexOf(term);
    const kind = signOf(terms, i);
    if (kind === 'pre') {
      term.pre = term.pre.replace(minusSign, '');
    } else if (kind === 'post') {
      terms[i - 1].post = terms[i - 1].post.replace(minusSign, '');
    } else if (kind === 'word') {
      // マイナス5 → マイナス4 - the word is already there
      if (num < 0) {
        return Math.abs(num)
      }
      // ... or has nothing left to say - マイナス5 → 3
      terms[i - 1].text = '';
      terms[i - 1].normal = '';
    }
    return num
  };

  // swap a term's text in place.  .replaceWith() would put a space between the
  // number and its counter, and japanese doesn't use one - 五冊, never 五 冊
  const setText$2 = function (term, str, num) {
    term.text = str;
    term.normal = str.toLowerCase();
    if (typeof num === 'number') {
      term.number = num;
    }
  };

  // write a number back in the shape it was found in
  const write = function (view, num, form) {
    const { term, kanji, wide, grouped } = parse$2(view);
    // there is no way to write 1.5 as 2分の1
    if (!term || typeof num !== 'number' || view.has('#Fraction')) {
      return view
    }
    const left = clearSign(view, term, num);
    let str;
    if (form === 'kanji' || (form === undefined && kanji)) {
      str = toKanji(left);
    } else if (grouped && form === undefined) {
      str = withCommas(left, wide);
    } else {
      str = toDigits(left, form === undefined ? wide : false);
    }
    if (str === null) {
      return view
    }
    setText$2(term, str, num);
    return view
  };


  const addMethod = function (View) {
    class Numbers extends View {
      constructor(document, pointer, groups) {
        super(document, pointer, groups);
        this.viewType = 'Numbers';
      }
      /** the parsed number, plus how it was written */
      parse(n) {
        // an empty array when there's nothing - compromise's .map() would hand back a view
        return this.getNth(n).map(parse$2, [])
      }
      /** the value of each number - 「二十三」 gives 23 */
      get(n) {
        // the second .map is a plain Array.map - compromise's own .map() only
        // unwraps to an array when the callback returns strings or objects
        return this.getNth(n).map(parse$2, []).map(o => o.num)
      }
      json(n) {
        const opts = typeof n === 'object' ? n : {};
        return this.getNth(n).map(m => {
          const json = m.toView().json(opts)[0];
          const found = parse$2(m);
          json.number = { num: found.num, counter: m.units().text() || null };
          return json
        }, [])
      }
      /** the 助数詞 attached to each number - 五冊 gives 冊 */
      units() {
        return this.growRight('#Counter').match('#Counter$')
      }
      /** only the ordinals - 三番目 */
      isOrdinal() {
        return this.if('#Ordinal')
      }
      /** only the cardinals */
      isCardinal() {
        return this.if('#Cardinal')
      }
      /** write each number in digits - 二十三 becomes 23 */
      toNumber() {
        this.forEach(m => {
          const { num } = parse$2(m);
          if (num !== null) {
            write(m, num, 'digits');
          }
        });
        return this
      }
      /** write each number in kanji - 23 becomes 二十三 */
      toText() {
        this.forEach(m => {
          const { num } = parse$2(m);
          if (num !== null) {
            write(m, num, 'kanji');
          }
        });
        return this
      }
      /** add thousands-separators - 1234 becomes 1,234 */
      toLocaleString() {
        this.forEach(m => {
          const { num, term } = parse$2(m);
          if (num === null || !term) {
            return
          }
          // the default would round 1234.5678 off to three decimals
          setText$2(term, num.toLocaleString(undefined, { maximumFractionDigits: 20 }), num);
        });
        return this
      }
      /** replace each number with this one, keeping its script */
      set(n) {
        if (typeof n !== 'number') {
          return this
        }
        this.forEach(m => write(m, n));
        return this
      }
      add(n) {
        if (typeof n !== 'number') {
          return this
        }
        this.forEach(m => {
          const { num } = parse$2(m);
          if (num !== null) {
            write(m, num + n);
          }
        });
        return this
      }
      subtract(n) {
        return this.add(-1 * n)
      }
      increment() {
        return this.add(1)
      }
      decrement() {
        return this.add(-1)
      }
      isEqual(n) {
        return this.filter(m => parse$2(m).num === n)
      }
      greaterThan(n) {
        return this.filter(m => parse$2(m).num > n)
      }
      lessThan(n) {
        return this.filter(m => parse$2(m).num < n)
      }
      between(min, max) {
        return this.filter(m => {
          const { num } = parse$2(m);
          return num > min && num < max
        })
      }
      update(pointer) {
        const m = new Numbers(this.document, pointer);
        m._cache = this._cache;
        return m
      }
    }

    /** every number in the document */
    View.prototype.numbers = function (n) {
      // 2分の1 is one number
      const found = this.match('(#Fraction 分 の #Fraction|#Value+)');
      // punctuation between two numbers makes them two numbers - 1、2、3
      const pointers = [];
      found.fullPointer.forEach(ptr => {
        const [sentence, start, end] = ptr;
        const terms = this.document[sentence];
        let from = start;
        for (let i = start; i < end - 1; i += 1) {
          if (terms[i].post !== '' || terms[i + 1].pre !== '') {
            pointers.push([sentence, from, i + 1]);
            from = i + 1;
          }
        }
        pointers.push([sentence, from, end]);
      });
      const m = new Numbers(this.document, pointers);
      return typeof n === 'number' ? m.eq(n) : m
    };
    /** .numbers() alias, to match english compromise */
    View.prototype.values = View.prototype.numbers;

    /** every 助数詞 in the document */
    View.prototype.counters = function (n) {
      const m = this.match('#Counter');
      return typeof n === 'number' ? m.eq(n) : m
    };
    /** every 円/ドル amount */
    View.prototype.money = function (n) {
      // 1,000円, or ¥1,000
      const m = this.match('(#Value+ #Currency|#Money)');
      return typeof n === 'number' ? m.eq(n) : m
    };
    /** every percentage */
    View.prototype.percentages = function (n) {
      const m = this.match('#Value+ #Percent');
      return typeof n === 'number' ? m.eq(n) : m
    };
  };

  var numbers = { api: addMethod };

  // japanese nouns don't inflect for number - 本 is 'book' and 'books'.
  // only people (and things we treat like people) can take a plural suffix,
  // and it's always optional - 子供たち

  const irregular = {
    '人': '人々',
    '我': '我々',
    'われ': 'われわれ',
  };
  const fromIrregular = {};
  Object.keys(irregular).forEach(k => {
    fromIrregular[irregular[k]] = k;
  });

  // the same suffixes the tagger reads as #Plural
  const suffix = /(?:たち|達)$/;

  // the nouns that sound right with 〜たち
  const animate = new Set([
    '男', '女', '男性', '女性', '子', '子供', '大人', '男の子', '女の子', '赤ちゃん',
    '先生', '学生', '生徒', '医者', '看護師', '店員', '会社員', '社員', '選手', '客',
    '親', '兄', '姉', '弟', '妹', '息子', '娘', '孫',
    '猫', '犬', '鳥', '馬', '動物',
  ]);
  const people = ['Pronoun', 'Person', 'Honorific', 'Actor'];
  // 誰たち, これたち
  const never = ['QuestionWord', 'Demonstrative', 'Plural'];

  const isPlural = function (term) {
    return term.tags.has('Plural') || fromIrregular.hasOwnProperty(term.text)
  };

  // can this word take a plural suffix?
  const canPlural = function (term) {
    if (isPlural(term) || never.some(tag => term.tags.has(tag))) {
      return false
    }
    if (irregular.hasOwnProperty(term.text) || animate.has(term.text)) {
      return true
    }
    return people.some(tag => term.tags.has(tag))
  };

  const toPlural = function (str) {
    if (irregular.hasOwnProperty(str)) {
      return irregular[str]
    }
    return str + 'たち'
  };

  const toSingular = function (str) {
    if (fromIrregular.hasOwnProperty(str)) {
      return fromIrregular[str]
    }
    return str.replace(suffix, '')
  };

  // return the nth elem of a doc
  const getNth$1 = (doc, n) => (typeof n === 'number' ? doc.eq(n) : doc);

  const getTerm = (m) => (m.docs[0] || [])[0];

  // what the noun is doing in its sentence is said by the particle after it
  const getParticle = function (m) {
    const ptr = m.fullPointer[0];
    if (!ptr) {
      return null
    }
    const next = (m.document[ptr[0]] || [])[ptr[2]];
    return next && next.tags.has('Particle') ? next.text : null
  };

  const parse$1 = function (m) {
    const term = getTerm(m);
    const plural = isPlural(term);
    return {
      root: plural ? toSingular(term.text) : term.text,
      plural,
      particle: getParticle(m),
    }
  };

  // swap a word's text in place - .replaceWith() would re-tokenize it
  const setText$1 = function (term, str, plural) {
    term.text = str;
    term.normal = str;
    term.dirty = true;
    delete term.root;
    if (plural) {
      term.tags.add('Plural');
      term.tags.delete('Singular');
    } else {
      term.tags.delete('Plural');
    }
  };

  const api$1 = function (View) {
    class Nouns extends View {
      constructor(document, pointer, groups) {
        super(document, pointer, groups);
        this.viewType = 'Nouns';
      }
      /** each noun's bare form, its number, and the particle that follows it */
      parse(n) {
        return getNth$1(this, n).map(parse$1, [])
      }
      json(opts, n) {
        // .json(0) is fine, too
        if (typeof opts === 'number') {
          n = opts;
          opts = {};
        }
        return getNth$1(this, n).map(m => {
          const json = m.toView().json(opts)[0] || {};
          json.noun = parse$1(m);
          return json
        }, [])
      }
      /** both forms of each noun - most have only the one */
      conjugate(n) {
        return getNth$1(this, n).map(m => {
          const term = getTerm(m);
          if (isPlural(term)) {
            return { singular: toSingular(term.text), plural: term.text }
          }
          return { singular: term.text, plural: canPlural(term) ? toPlural(term.text) : term.text }
        }, [])
      }
      /** only the nouns marked as plural - 子供たち, 人々 */
      isPlural(n) {
        return getNth$1(this, n).filter(m => isPlural(getTerm(m)))
      }
      /** only the nouns without a plural marker */
      isSingular(n) {
        return getNth$1(this, n).filter(m => !isPlural(getTerm(m)))
      }
      /** 子供 → 子供たち - only for people, the rest are already both */
      toPlural(n) {
        getNth$1(this, n).forEach(m => {
          const term = getTerm(m);
          if (canPlural(term)) {
            setText$1(term, toPlural(term.text), true);
          }
        });
        return this
      }
      /** 子供たち → 子供 */
      toSingular(n) {
        getNth$1(this, n).forEach(m => {
          const term = getTerm(m);
          if (isPlural(term)) {
            setText$1(term, toSingular(term.text), false);
          }
        });
        return this
      }
      // overloaded - keep Noun class
      update(pointer) {
        const m = new Nouns(this.document, pointer);
        m._cache = this._cache; // share this full thing
        return m
      }
    }

    /** every 名詞 in the document */
    View.prototype.nouns = function (n) {
      const m = this.match('#Noun');
      return getNth$1(new Nouns(this.document, m.pointer), n)
    };
  };

  var nouns = {
    api: api$1,
  };

  // a japanese verb stacks tense, polarity and politeness onto one word.
  // each 'paradigm' here is the eight ways those three can combine,
  // keyed by past/negative/polite - '101' is past + polite, 食べました
  const toKey = (o) => (o.past ? '1' : '0') + (o.negative ? '1' : '0') + (o.polite ? '1' : '0');

  const fromKey = (key) => ({ past: key[0] === '1', negative: key[1] === '1', polite: key[2] === '1' });

  const fromVerb = function (c, prefix = '') {
    return {
      '000': prefix + c.PresentTense,
      '100': prefix + c.PastTense,
      '010': prefix + c.Negative,
      '110': prefix + c.PastNegative,
      '001': prefix + c.Polite,
      '101': prefix + c.PolitePast,
      '011': prefix + c.PoliteNegative,
      '111': prefix + c.PolitePastNegative,
    }
  };

  // 食べたい inflects like an い-adjective
  const fromAdjective = function (c) {
    return {
      '000': c.PresentTense,
      '100': c.PastTense,
      '010': c.Negative,
      '110': c.PastNegative,
      '001': c.Polite,
      '101': c.PolitePast,
      '011': c.PoliteNegative,
      '111': c.PastNegative + 'です',
    }
  };

  // the copula is its own thing - and じゃ is only a spoken では
  const copula = function (neg) {
    return {
      '000': 'だ',
      '100': 'だった',
      '010': neg + 'ない',
      '110': neg + 'なかった',
      '001': 'です',
      '101': 'でした',
      '011': neg + 'ありません',
      '111': neg + 'ありませんでした',
    }
  };
  const copulas = [copula('じゃ'), copula('では')];

  const hasText = (paradigm, str) => Object.keys(paradigm).find(k => paradigm[k] === str);

  const iru = conjugate$1('いる');
  // forms which are themselves a verb, with a tense of their own - 食べられ + た
  const derived = ['Potential', 'Passive', 'Causative', 'CausativePassive'];

  // every paradigm this word may be sitting in
  const paradigms = function* (root) {
    const c = conjugate$1(root);
    if (!c) {
      return
    }
    yield fromVerb(c);
    // 食べている
    yield fromVerb(iru, c.Gerund);
    // 食べたい
    const desire = conjugateAdjective(c.Desire);
    if (desire) {
      yield fromAdjective(desire);
    }
    for (const k of derived) {
      const d = conjugate$1(c[k]);
      if (d) {
        yield fromVerb(d);
      }
    }
  };

  // find where a word sits among its forms, so we can step to a neighbouring one.
  // a word that's not found - 食べよう, 食べれば - has no tense to change
  const findForms = function (str, root, isCopula) {
    if (isCopula) {
      for (const p of copulas) {
        const key = hasText(p, str);
        if (key) {
          return { paradigm: p, key }
        }
      }
      return null
    }
    for (const p of paradigms(root)) {
      const key = hasText(p, str);
      if (key) {
        return { paradigm: p, key }
      }
    }
    return null
  };

  // the full list of copula forms, for .conjugate()
  const copulaForms = {
    Infinitive: 'だ',
    PresentTense: 'だ',
    PastTense: 'だった',
    Negative: 'じゃない',
    PastNegative: 'じゃなかった',
    Gerund: 'で',
    Polite: 'です',
    PolitePast: 'でした',
    PoliteNegative: 'じゃありません',
    PolitePastNegative: 'じゃありませんでした',
    Presumptive: 'だろう',
    Provisional: 'なら',
  };

  // return the nth elem of a doc
  const getNth = (doc, n) => (typeof n === 'number' ? doc.eq(n) : doc);

  // pull-apart a verb-phrase - 読んで + いました
  const parse = function (vb) {
    vb.compute('root');
    const terms = vb.docs[0] || [];
    // the first word has the meaning, and the last one has the tense
    const main = terms[0];
    const last = terms[terms.length - 1];
    const has = (tag) => terms.some(t => t.tags.has(tag));
    const isCopula = Boolean(main) && main.tags.has('Copula');
    // the copula has no dictionary-form to walk back to - it's だ
    let root = main ? main.root || main.text : '';
    if (isCopula) {
      root = 'だ';
    }
    let tense = null;
    if (last && last.tags.has('PastTense')) {
      tense = 'PastTense';
    } else if (last && last.tags.has('PresentTense')) {
      tense = 'PresentTense';
    }
    return {
      root,
      class: isCopula ? null : vb.methods.two.transform.verb.verbClass(root),
      tense,
      negative: has('Negative'),
      polite: has('Polite'),
      copula: isCopula,
      main: vb.terms(0),
      auxiliary: terms.length > 1 ? vb.terms().slice(1) : vb.none(),
    }
  };

  // swap a word's text in place - .replaceWith() would re-tokenize it
  const setText = function (term, str) {
    term.text = str;
    term.normal = str;
    term.dirty = true;
  };

  const setTag = function (term, tag, bool) {
    if (bool) {
      term.tags.add(tag);
    } else {
      term.tags.delete(tag);
    }
  };

  // move a verb to another of its forms, changing only what we're asked to
  const inflect = function (vb, change) {
    vb.compute('root');
    const terms = vb.docs[0] || [];
    // the last word carries the inflection - 読んで [いました]
    const term = terms[terms.length - 1];
    if (!term) {
      return
    }
    const found = findForms(term.text, term.root, term.tags.has('Copula'));
    if (!found) {
      return
    }
    const want = Object.assign(fromKey(found.key), change);
    const str = found.paradigm[toKey(want)];
    if (!str || str === term.text) {
      return
    }
    setText(term, str);
    // keep the tags honest
    setTag(term, 'PastTense', want.past);
    setTag(term, 'PresentTense', !want.past);
    setTag(term, 'Infinitive', str === term.root);
    terms.forEach(t => {
      setTag(t, 'Negative', want.negative);
      setTag(t, 'Polite', want.polite);
      // the tagger hands a helper's past-tense back to its て-form
      if (t !== term) {
        setTag(t, 'PastTense', want.past);
      }
    });
  };

  const api = function (View) {
    class Verbs extends View {
      constructor(document, pointer, groups) {
        super(document, pointer, groups);
        this.viewType = 'Verbs';
      }
      /** the pieces of each verb - its root, class, tense, polarity and politeness */
      parse(n) {
        return getNth(this, n).map(parse, [])
      }
      json(opts, n) {
        // .json(0) is fine, too
        if (typeof opts === 'number') {
          n = opts;
          opts = {};
        }
        return getNth(this, n).map(vb => {
          const json = vb.toView().json(opts)[0] || {};
          const res = parse(vb);
          json.verb = {
            root: res.root,
            class: res.class,
            tense: res.tense,
            negative: res.negative,
            polite: res.polite,
            copula: res.copula,
            auxiliary: res.auxiliary.termList().map(t => t.text).join(''),
          };
          return json
        }, [])
      }
      /** every form of each verb - 食べた gives the paradigm of 食べる */
      conjugate(n) {
        const { verb } = this.methods.two.transform;
        return getNth(this, n).map(vb => {
          const res = parse(vb);
          if (res.copula) {
            return Object.assign({}, copulaForms)
          }
          return verb.verb(res.root) || { Infinitive: res.root }
        }, [])
      }
      /** the dictionary-form of each verb - 読んでいました gives 読む */
      toInfinitive(n) {
        const arr = [];
        getNth(this, n).forEach(vb => arr.push(parse(vb).root));
        return arr
      }
      /** 食べる → 食べた,  食べません → 食べませんでした */
      toPastTense(n) {
        getNth(this, n).forEach(vb => inflect(vb, { past: true }));
        return this
      }
      /** 食べた → 食べる - japanese has no future tense, so this is that, too */
      toPresentTense(n) {
        getNth(this, n).forEach(vb => inflect(vb, { past: false }));
        return this
      }
      /** 食べる → 食べない,  食べました → 食べませんでした */
      toNegative(n) {
        getNth(this, n).forEach(vb => inflect(vb, { negative: true }));
        return this
      }
      /** 食べない → 食べる */
      toPositive(n) {
        getNth(this, n).forEach(vb => inflect(vb, { negative: false }));
        return this
      }
      /** 丁寧語 - 食べる → 食べます */
      toPolite(n) {
        getNth(this, n).forEach(vb => inflect(vb, { polite: true }));
        return this
      }
      /** 普通体 - 食べます → 食べる */
      toPlain(n) {
        getNth(this, n).forEach(vb => inflect(vb, { polite: false }));
        return this
      }
      /** only the negated verbs - 食べない */
      isNegative() {
        return this.if('#Negative')
      }
      /** only the verbs that aren't negated */
      isPositive() {
        return this.ifNo('#Negative')
      }
      /** only the です/ます verbs */
      isPolite() {
        return this.if('#Polite')
      }
      /** only the plain-form verbs */
      isPlain() {
        return this.ifNo('#Polite')
      }
      /** only the commands - 走れ, 食べてください */
      isImperative() {
        return this.if('#Imperative')
      }
      // overloaded - keep Verb class
      update(pointer) {
        const m = new Verbs(this.document, pointer);
        m._cache = this._cache; // share this full thing
        return m
      }
    }
    Verbs.prototype.toPast = Verbs.prototype.toPastTense;
    Verbs.prototype.toPresent = Verbs.prototype.toPresentTense;

    /** every 動詞 in the document, with its helper-verbs */
    View.prototype.verbs = function (n) {
      const m = new Verbs(this.document, find(this));
      return getNth(m, n)
    };
  };

  var verbs = {
    api,
  };

  nlp.plugin(tokenizer);
  nlp.plugin(tagset);
  nlp.plugin(lexicon);
  nlp.plugin(output);
  nlp.plugin(romanji);
  nlp.plugin(leftRight);
  nlp.plugin(preTagger);
  nlp.plugin(numbers);
  nlp.plugin(nouns);
  nlp.plugin(verbs);

  // language-neutral plugins, shared with compromise
  nlp.plugin(lazy$1); // nlp.lazy() - only tags the sentences that may match

  // word-segmentation happens in the tokenizer plugin, so this is all there is
  const ja = function (txt, lex) {
    return nlp(txt, lex)
  };

  // copy constructor methods over
  Object.keys(nlp).forEach(k => {
    if (nlp.hasOwnProperty(k)) {
      ja[k] = nlp[k];
    }
  });

  // this one is hidden
  Object.defineProperty(ja, '_world', {
    value: nlp._world,
    writable: true,
  });
  /** log the decision-making to console */
  ja.verbose = function (set) {
    const env = typeof process === 'undefined' ? self.env || {} : process.env; //use window, in browser
    env.DEBUG_TAGS = set === 'tagger' || set === true ? true : '';
    env.DEBUG_MATCH = set === 'match' || set === true ? true : '';
    env.DEBUG_CHUNKS = set === 'chunker' || set === true ? true : '';
    return this
  };

  // conjugation helpers, usable without a document
  Object.assign(ja, methods$2);

  /** parse a japanese numeral - nlp.toNumber('二十三') === 23 */
  ja.toNumber = toNumber;

  /** write a number in kanji - nlp.toKanji(23) === '二十三' */
  ja.toKanji = toKanji;

  ja.version = version;

  return ja;

}));
