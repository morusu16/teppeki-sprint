function buildSprintExampleLookup(rows) {
  const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").trim();
  const tokens = value => normalize(value).match(/[a-z0-9]+(?:'[a-z0-9]+)*/g) || [];
  const byWord = new Map();
  const cache = new Map();
  let indexed = false;
  function indexRows() {
    for (const row of rows) {
      for (const word of new Set(tokens(row[0]))) {
        if (!byWord.has(word)) byWord.set(word, []);
        byWord.get(word).push(row);
      }
    }
    indexed = true;
  }
  const irregular = {
    be:'am is are was were been being', have:'has had', do:'does did done', go:'goes went gone',
    make:'made', take:'took taken', get:'got gotten', give:'gave given', see:'saw seen',
    come:'came', become:'became', find:'found', think:'thought', know:'knew known', run:'ran',
    lead:'led', keep:'kept', feel:'felt', hold:'held', bring:'brought', buy:'bought',
    catch:'caught', teach:'taught', seek:'sought', leave:'left', rise:'rose risen',
    arise:'arose arisen', speak:'spoke spoken', write:'wrote written', break:'broke broken',
    choose:'chose chosen', grow:'grew grown', draw:'drew drawn', build:'built', lose:'lost',
    mean:'meant', bear:'bore borne born', pay:'paid', say:'said', tell:'told',
    stand:'stood', understand:'understood', deal:'dealt', meet:'met', eat:'ate eaten',
    child:'children', person:'people', criterion:'criteria', phenomenon:'phenomena', analysis:'analyses'
  };
  function forms(base) {
    const result = new Set([base, ...(Object.hasOwn(irregular,base) ? irregular[base].split(' ') : [])]);
    if (base.length < 2) return result;
    result.add(/[^aeiou]y$/.test(base) ? base.slice(0,-1)+'ies' : /(?:s|sh|ch|x|z|o)$/.test(base) ? base+'es' : base+'s');
    result.add(/[^aeiou]y$/.test(base) ? base.slice(0,-1)+'ied' : base.endsWith('e') ? base+'d' : base+'ed');
    result.add(base.endsWith('ie') ? base.slice(0,-2)+'ying' : /[^e]e$/.test(base) ? base.slice(0,-1)+'ing' : base+'ing');
    if (/[aeiou][bdgklmnprt]$/.test(base)) {
      result.add(base+base.slice(-1)+'ed'); result.add(base+base.slice(-1)+'ing');
    }
    return result;
  }
  return function lookup(term, meaning = '') {
    const key = normalize(term)+'\n'+meaning;
    if (cache.has(key)) return cache.get(key);
    if (!indexed) indexRows();
    const words = tokens(term);
    if (!words.length) return null;
    const headForms = forms(words[0]);
    const glosses = meaning.split(/[、，,；;／/・（）()]/).flatMap(g => {
      const gloss = g.trim().replace(/^[～〜…をがに]+/,'');
      return [gloss, gloss.replace(/(?:する|した|な|の|い|る)$/,'')].filter(Boolean);
    });
    let best = null, bestScore = -Infinity;
    for (const head of headForms) {
      for (const row of byWord.get(head) || []) {
        if (words.length > 1) {
          const sentence = tokens(row[0]);
          if (!sentence.some((token,i)=>token===head && words.slice(1).every((part,j)=>sentence[i+j+1]===part))) continue;
        }
        const match = glosses.reduce((max,g)=>row[1].includes(g) ? Math.max(max,g.length) : max,0);
        const score = Math.min(match,10)*12 + (head===words[0] ? 3 : 0) - Math.abs(row[0].length-50)/12;
        if (score > bestScore) { best=row; bestScore=score; }
      }
    }
    cache.set(key,best);
    return best;
  };
}
