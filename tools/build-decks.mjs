import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {validateDeck}=createRequire(import.meta.url)('../core.js');
const decks=fs.readdirSync(path.join(root,'decks')).filter(n=>n.endsWith('.json')).sort().map(name=>validateDeck(JSON.parse(fs.readFileSync(path.join(root,'decks',name),'utf8'))));
if(new Set(decks.map(d=>d.id)).size!==decks.length) throw Error('중복된 단어장 ID');
fs.writeFileSync(path.join(root,'decks','builtin.js'),'// Generated from decks/*.json. Run npm run build after editing.\nwindow.HANJA_BUILTIN_DECKS = '+JSON.stringify(decks,null,2)+';\n');
// Keep the previous entry filename available for same-location local migrations.
fs.copyFileSync(path.join(root,'index.html'),path.join(root,'hanja_quiz.html'));
console.log(`Built ${decks.length} decks; no study records included.`);
