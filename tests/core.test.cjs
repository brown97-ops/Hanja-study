const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {Model,validateDeck,validateProgress,answerMatches}=require('../core.js');
const fixture=(id,meaning='북녘 북')=>({kind:'hanja-deck',version:1,id,name:id,characters:[{hanja:'北',meaning,radical:'匕 비수 비',explanation:'모양 풀이'}],words:[{hanja:'北方',reading:'북방'}]});
test('기본 5개 목록: 270개 낱글자 항목, 고유 239자, 145단어와 모든 풀이',()=>{
  const decks=fs.readdirSync(path.join(__dirname,'../decks')).filter(n=>n.endsWith('.json')).map(n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../decks',n))));
  const m=new Model(decks);assert.equal(m.decks.length,5);assert.equal(m.decks.reduce((n,d)=>n+d.characters.length,0),270);assert.equal(m.items('char').length,239);assert.equal(m.items('word').length,145);
  for(const d of m.decks){for(const c of d.characters){assert.ok(c.meaning);assert.ok(c.radical);assert.ok(c.explanation);assert.doesNotMatch(c.explanation,/외워/);}for(const w of d.words)for(const c of w.hanja)assert.ok(d.characters.find(i=>i.hanja===c)?.explanation);}
});
test('동일 한자와 단어 병합, 뜻·음 중복/띄어쓰기 제거와 복수정답',()=>{
  const b=fixture('b','도망갈 배');b.characters.push({hanja:'北',meaning:'북녘북',radical:'匕 비수 비',explanation:'다른 풀이'});b.words[0].reading='북방, 북쪽';
  const m=new Model([fixture('a'),b]);const item=m.details('北');assert.equal(item.meaning,'북녘 북, 도망갈 배');assert.equal(item.radical,'匕 비수 비');assert.equal(item.explanation,'모양 풀이, 다른 풀이');assert.deepEqual(item.sources,['a','b']);assert.equal(m.items('word').length,1);assert.equal(m.items('word')[0].reading,'북방, 북쪽');
  assert.ok(answerMatches('도망갈배',item.meaning));assert.ok(answerMatches('북녘 북',item.meaning));assert.ok(!answerMatches('',item.meaning));assert.ok(!answerMatches('북',item.meaning));
});
test('활성 목록에만 오답 누적, 활성 합계, 낱글자/단어 기록 독립',()=>{
  const m=new Model([fixture('a'),fixture('b')],['a']);m.set(m.details('北'),'char',false,true);assert.equal(m.record('a','char','北').wrong,1);assert.equal(m.record('b','char','北').wrong,0);
  m.active.add('b');m.set(m.details('北'),'char',false,true);assert.equal(m.record('a','char','北').wrong,2);assert.equal(m.record('b','char','北').wrong,1);assert.equal(m.status(m.details('北'),'char').wrong,3);
  m.set(m.items('word')[0],'word',false,true);assert.equal(m.record('a','word','北方').wrong,1);assert.equal(m.record('a','char','北').wrong,2);
  m.active.delete('a');assert.equal(m.status(m.details('北'),'char').wrong,1);assert.equal(m.details('北').sources.join(','),'b');
});
test('묵은 문제 객체를 전달해도 현재 활성 소속만 변경',()=>{
  const m=new Model([fixture('a'),fixture('b')]);const stale=m.details('北');m.active.delete('a');m.set(stale,'char',false,true);assert.equal(m.record('a','char','北').wrong,0);assert.equal(m.record('b','char','北').wrong,1);
});
test('알아요/몰라요 분류는 횟수 변경 없음, 모든 활성 소속 알아야 출제 제외',()=>{
  const m=new Model([fixture('a'),fixture('b')],['a']);m.set(m.details('北'),'char',true);assert.equal(m.record('a','char','北').wrong,0);assert.equal(m.record('a','char','北').attempts,0);assert.equal(m.status(m.details('北'),'char').known,true);
  m.active.add('b');assert.equal(m.status(m.details('北'),'char').known,false);m.set(m.details('北'),'char',true,true);assert.equal(m.status(m.details('北'),'char').known,true);assert.equal(m.record('a','char','北').attempts,1);
});
test('목록 제거/재추가/내용 교체 후에도 기록 유지',()=>{
  const m=new Model([fixture('a')]);m.set(m.details('北'),'char',false,true);m.remove('a');assert.equal(m.items('char').length,0);m.install([fixture('a','도망갈 배')]);assert.equal(m.details('北').meaning,'도망갈 배');assert.equal(m.record('a','char','北').wrong,1);m.install([fixture('a')]);assert.equal(m.record('a','char','北').wrong,1);
});
test('단어장 내보내기는 허용한 학습 내용만, 기록/임의 필드는 절대 포함 안 함',()=>{
  const input=fixture('a');input.progress={wrong:99};input.characters[0].wrong=20;const m=new Model([input]);m.set(m.details('北'),'char',false,true);const out=JSON.stringify(m.exportDeck('a'));assert.doesNotMatch(out,/wrong|attempts|known|progress|updatedAt/);assert.match(out,/북녘 북/);assert.equal(m.exportProgress().decks.a.char['北'].wrong,1);
});
test('기록 백업은 반복 병합 시 멱등, 큰 횟수와 최근 상태 유지',()=>{
  const m=new Model([fixture('a')]);m.set(m.details('北'),'char',false,true);const backup=m.exportProgress();backup.decks.a.char['北'].updatedAt+=5;backup.decks.a.char['北'].known=true;backup.decks.a.char['北'].wrong=5;m.importProgress(backup);m.importProgress(backup);assert.equal(m.record('a','char','北').wrong,5);assert.ok(m.record('a','char','北').known);
  const restored=new Model([fixture('a')],['a'],m.exportProgress());assert.equal(restored.record('a','char','北').wrong,5);restored.remove('a');const absent=restored.exportProgress();assert.equal(absent.decks.a.char['北'].wrong,5);
});
test('이전 알아요 이관: 모든 소속에 복원, 없는 오답은 소급하지 않음',()=>{
  const m=new Model([fixture('a'),fixture('b')],['a']);m.migrateLegacy({char:{北:true},word:{北方:true}});assert.ok(m.record('b','char','北').known);assert.equal(m.record('a','word','北方').wrong,0);m.set(m.details('北'),'char',false,true);m.migrateLegacy({char:{北:true}});assert.equal(m.record('a','char','北').known,false);
});
test('잘못된 파일/버전/프로토타입 키/음수 기록 거절 및 일괄 설치 원자성',()=>{
  assert.throws(()=>validateDeck({...fixture('a'),id:'__proto__'}));assert.throws(()=>validateDeck({...fixture('a'),version:9}));assert.throws(()=>validateDeck({...fixture('a'),characters:[{hanja:'두자'}]}));assert.throws(()=>validateProgress({kind:'hanja-progress',version:1,decks:{a:{char:{北:{wrong:-1}}}}}));
  const m=new Model([fixture('a')]);assert.throws(()=>m.install([fixture('b'),{...fixture('c'),id:'../bad'}]));assert.equal(m.decks.length,1);assert.throws(()=>m.install([fixture('b'),fixture('b')]));assert.equal(m.decks.length,1);
});
