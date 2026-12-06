const {test}=require('node:test');const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const {boot,Element}=require('./dom-helper.cjs');
test('기본 글꼴 네 개는 서로 다른 포함 글꼴을 선택하고 로딩 완료/실패 표시',async()=>{
  const calls=[],ui=boot({},async descriptor=>{calls.push(descriptor);return [{}];});await Promise.resolve();
  const families=new Set();for(const id of ['sans','serif','kai','song']){ui.ids.fontFamily.value=id;await ui.ids.fontFamily.dispatch('input');await Promise.resolve();families.add(ui.ctx.document.documentElement.style['--hanja-font']);assert.match(ui.ids.fontStatus.textContent,/준비 완료/);}
  assert.equal(families.size,4);assert.equal(calls.length,4);assert.ok(calls.every(d=>/Hanja/.test(d)));
  const failed=boot({'hanja-study-settings-v2':{fontFamily:'kai'}},async()=>{throw Error('404');});await new Promise(setImmediate);assert.match(failed.ids.fontStatus.textContent,/불러오지 못했어/);
  const dir=path.join(__dirname,'../fonts'),css=fs.readFileSync(path.join(dir,'fonts.css'),'utf8');assert.doesNotMatch(css,/local\(/);for(const [,file]of css.matchAll(/url\("\.\/([^\"]+)"\)/g)){const bytes=fs.readFileSync(path.join(dir,file));assert.equal(bytes.toString('ascii',0,4),'wOFF');}
});
test('기본 글꼴은 별도 복원되고 붓글씨/손글씨와 명확히 다른 패밀리를 사용',async()=>{
  const ui=boot();assert.equal(ui.ids.fontFamily.value,'default');assert.match(ui.ids.fontStatus.textContent,/기기의 기본/);
  const initial=ui.ctx.document.documentElement.style['--hanja-font'];ui.ids.fontFamily.value='kai';await ui.ids.fontFamily.dispatch('input');const brush=ui.ctx.document.documentElement.style['--hanja-font'];assert.match(brush,/HanjaBrush/);
  ui.ids.fontFamily.value='song';await ui.ids.fontFamily.dispatch('input');assert.doesNotMatch(ui.ctx.document.documentElement.style['--hanja-font'],/HanjaBrush/);
  ui.ids.fontFamily.value='default';await ui.ids.fontFamily.dispatch('input');assert.equal(ui.ctx.document.documentElement.style['--hanja-font'],initial);
});
test('앱 초기화/모드 전환, 한자→한글과 한글→한자 모두 부수·구성 표시',()=>{
  const ui=boot();assert.match(ui.ids.subtitle.textContent,/53개 낱글자/);
  for(const mode of ['charMeaning','charHanja','wordReading','wordHanja']){ui.mode(mode);ui.ids.show.click();assert.equal(ui.ids.answerDetails.hidden,false);assert.match(ui.ids.answerDetails.textContent,/부수/);assert.match(ui.ids.answerDetails.textContent,/글자 구성·풀이/);assert.equal(ui.ids.manualActions.hidden,false);}
});
test('정답보기는 오답 증가 없음, 수동 오답 중복 클릭 방지와 모드별 저장',()=>{
  const ui=boot();ui.mode('wordHanja');ui.ids.show.click();assert.equal(ui.storage.has('hanja-study-progress-v2'),false);ui.ids.wrong.click();ui.ids.wrong.click();let data=JSON.parse(ui.storage.get('hanja-study-progress-v2'));const rows=Object.values(data.decks['list-3'].word);assert.equal(rows.length,1);assert.equal(rows[0].wrong,1);assert.equal(rows[0].attempts,1);assert.equal(Object.keys(data.decks['list-3'].char).length,0);
  ui.mode('wordReading');ui.ids.answer.value='틀린답';ui.ids.answerForm.dispatch('submit');data=JSON.parse(ui.storage.get('hanja-study-progress-v2'));assert.equal(Object.values(data.decks['list-3'].word).reduce((n,r)=>n+r.wrong,0),2);assert.match(ui.ids.answerDetails.textContent,/글자 구성·풀이/);
});
test('정답 공개 뒤/포인터 해제 누락/크기 변경 후에도 필기 가능, 획 유지',()=>{
  const ui=boot(),c=ui.ids.freeCanvas;let strokes=0;const stroke=(id,finish=true)=>{c.dispatch('pointerdown',{pointerId:id,pointerType:'pen',isPrimary:true,clientX:30,clientY:30,pressure:.5});c.dispatch('pointermove',{pointerId:id,clientX:80,clientY:90,pressure:.8});if(finish)ui.emit('pointerup',{pointerId:id});};
  const calls={};for(const n of ['pen','fountain','eraser','strokeEraser'])calls[n]=new Element('button');const own=ui.ctx.createHanjaPad(c,{...calls,size:ui.ids.penSize,undo:new Element('button'),clear:new Element('button')});
  stroke(1);assert.equal(own.strokeCount(),1);ui.mode('wordHanja');ui.ids.show.click();stroke(2);assert.equal(own.strokeCount(),2);stroke(3,false);stroke(4);assert.equal(own.strokeCount(),4);c.clientWidth=440;c.clientHeight=500;own.resize();assert.equal(own.strokeCount(),4);assert.equal(c.width,440);assert.equal(c.height,500);ui.ids.padWidth.value='520';ui.ids.padWidth.dispatch('input');assert.equal(ui.ctx.document.documentElement.style['--pad-width'],'520px');stroke(5);assert.equal(own.strokeCount(),5);
});
test('정적 자산 전부 존재, 단어장과 기록 분리, 외부 통신 코드 없음',()=>{
  const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');for(const [,file]of html.matchAll(/(?:src|href)="([^"]+)"/g))assert.ok(fs.existsSync(path.join(root,file.split('?')[0])),file);
  for(const name of ['app.js','core.js','pad.js'])assert.doesNotMatch(fs.readFileSync(path.join(root,name),'utf8'),/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/);
  assert.match(html,/connect-src 'none'/);const builtin=fs.readFileSync(path.join(root,'decks/builtin.js'),'utf8');assert.doesNotMatch(builtin,/"wrong"|"known"|"attempts"|"updatedAt"/);
});
test('화면에서 단어장 업로드, 활성 범위, 다운로드 분리와 기록 재업로드',async()=>{
  const ui=boot(),deck=(id,meaning)=>({kind:'hanja-deck',version:1,id,name:id,characters:[{hanja:'北',meaning,radical:'匕 비수 비',explanation:'풀이'}],words:[{hanja:'北',reading:'북'}]}),file=(name,raw)=>({name,size:100,text:async()=>JSON.stringify(raw)});
  ui.ids.deckFiles.files=[file('a.json',deck('a','북녘 북')),file('b.json',deck('b','도망갈 배'))];await ui.ids.deckFiles.dispatch('change');
  ui.ids.setButtons.children.find(b=>b.textContent==='3번 목록').click();ui.mode('charHanja');assert.equal(ui.ids.question.textContent,'북녘 북, 도망갈 배');ui.ids.show.click();ui.ids.wrong.click();let progress=JSON.parse(ui.storage.get('hanja-study-progress-v2'));assert.equal(progress.decks.a.char['北'].wrong,1);assert.equal(progress.decks.b.char['北'].wrong,1);
  ui.ids.setButtons.children.find(b=>b.textContent==='b').click();ui.ids.show.click();ui.ids.wrong.click();progress=JSON.parse(ui.storage.get('hanja-study-progress-v2'));assert.equal(progress.decks.a.char['北'].wrong,2);assert.equal(progress.decks.b.char['北'].wrong,1);
  ui.ids.exportDecks.click();const exported=JSON.parse(await ui.downloads.at(-1).text());assert.equal(exported.kind,'hanja-deck-bundle');assert.doesNotMatch(JSON.stringify(exported),/"wrong"|"known"|"attempts"/);
  ui.ids.exportProgress.click();const backup=JSON.parse(await ui.downloads.at(-1).text());assert.equal(backup.decks.a.char['北'].wrong,2);ui.ids.progressFile.files=[file('progress.json',backup)];await ui.ids.progressFile.dispatch('change');progress=JSON.parse(ui.storage.get('hanja-study-progress-v2'));assert.equal(progress.decks.a.char['北'].wrong,2);
  ui.ids.deckFiles.files=[file('a.json',deck('a','북녘 북'))];await ui.ids.deckFiles.dispatch('change');assert.equal(JSON.parse(ui.storage.get('hanja-study-progress-v2')).decks.a.char['北'].wrong,2);
});
