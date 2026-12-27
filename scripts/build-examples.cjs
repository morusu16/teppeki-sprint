// Input: uncompressed Tatoeba eng/jpn detailed TSVs and jpn-eng link TSV,
// plus jpn.txt from ManyThings. See examples/SOURCES.md.
const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');
const directory = process.argv[2];
const output = path.join(__dirname, '..', 'examples');
async function rows(file, accept) {
  const stream = fs.createReadStream(path.join(directory, file), {encoding:'utf8'});
  for await (const line of readline.createInterface({input:stream, crlfDelay:Infinity})) accept(line.split('\t'));
}
async function build() {
  const links = new Map(), wanted = new Set();
  await rows('jpn-eng_links.tsv', ([ja,en]) => {
    wanted.add(en);
    if (!links.has(ja)) links.set(ja, []);
    links.get(ja).push(en);
  });
  const english = new Map();
  await rows('eng_sentences_detailed.tsv', ([id,,sentence,author]) => {
    if (wanted.has(id)) english.set(id, [sentence,author]);
  });
  const candidates = [], seen = new Set();
  function add(en, ja, ei, ea, ji, jaAuthor, preferred) {
    if (!en || !ja || !ea || !jaAuthor || ea === '\\N' || jaAuthor === '\\N') return;
    if (seen.has(en) || /[<>\r\n]/.test(en + ja)) return;
    const tokens = en.toLowerCase().match(/[a-z]+(?:['’-][a-z]+)*/g) || [];
    if (tokens.length < 3 || tokens.length > 28 || ja.length > 200 || !/[ぁ-んァ-ン一-龯]/.test(ja)) return;
    if (/\b(?:fuck\w*|shit\w*|bitch\w*|porn\w*|rape[ds]?|nigg\w*|cunt\w*|slut\w*)\b/i.test(en)) return;
    seen.add(en);
    const score = Math.abs(tokens.length-9) + (preferred ? 0 : 4);
    candidates.push({row:[en,ja,Number(ei),ea,Number(ji),jaAuthor], tokens:new Set(tokens), score});
  }
  await rows('jpn.txt', ([en,ja,credit='']) => {
    const ids=credit.match(/#(\d+) \(([^)]+)\) & #(\d+) \(([^)]+)\)/);
    if (ids) add(en,ja,ids[1],ids[2],ids[3],ids[4],true);
  });
  await rows('jpn_sentences_detailed.tsv', ([ji,,ja,jaAuthor]) => {
    for (const ei of links.get(ji) || []) {
      const source=english.get(ei);
      if (source) add(source[0],ja,ei,source[1],ji,jaAuthor,false);
    }
  });
  candidates.sort((a,b)=>a.score-b.score || a.row[2]-b.row[2]);
  const counts=new Map(), selected=[];
  for (const {row,tokens} of candidates) {
    if (![...tokens].some(word=>(counts.get(word)||0)<4)) continue;
    selected.push(row);
    for (const word of tokens) counts.set(word,(counts.get(word)||0)+1);
  }
  // Small static shards share one in-memory index and one offline cache version.
  const size=Math.ceil(selected.length/8);
  for (let i=0;i<8;i++) {
    const content=selected.slice(i*size,(i+1)*size).map(row=>JSON.stringify(row)).join(',\n');
    fs.writeFileSync(path.join(output,'sentences-'+i+'.js'),
      '// Tatoeba contributors · CC BY 2.0 FR · see SOURCES.md\n(window.sprintSentenceRows ||= []).push(\n'+content+'\n);\n');
  }
  console.log(selected.length+' bilingual pairs, '+counts.size+' distinct word forms');
}
build().catch(e=>{console.error(e);process.exitCode=1});
