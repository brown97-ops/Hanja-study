const {test}=require('node:test');const assert=require('node:assert/strict');const {Model}=require('../core.js');const {boot}=require('./dom-helper.cjs');
const deck=id=>({id,name:id,characters:[{hanja:'北',meaning:'북녘 북'}],words:[{hanja:'北',reading:'북'}]});
test('문제 전에는 횟수 텍스트도 숨기고, 공개/채점 뒤에만 표시, 다음 문제에서 재숨김',()=>{
  const ui=boot();for(const mode of ['charMeaning','charHanja','wordReading','wordHanja']){
    ui.mode(mode);assert.equal(ui.ids.questionMistakes.hidden,true);assert.equal(ui.ids.questionMistakes.textContent,'');ui.ids.show.click();assert.equal(ui.ids.questionMistakes.hidden,false);assert.match(ui.ids.questionMistakes.textContent,/오답 합계/);ui.ids.wrong.click();assert.match(ui.ids.questionMistakes.textContent,/오답 합계 [1-9]/);ui.ids.next.click();assert.equal(ui.ids.questionMistakes.hidden,true);assert.equal(ui.ids.questionMistakes.textContent,'');
  }
  ui.mode('wordReading');ui.ids.answer.value='틀림';ui.ids.answerForm.dispatch('submit');assert.equal(ui.ids.questionMistakes.hidden,false);assert.match(ui.ids.questionMistakes.textContent,/오답 합계/);
});
test('범위별 초기화는 활성 목록/현재 종류만, 알아요·시도 횟수·시각 보존',()=>{
  const m=new Model([deck('a'),deck('b')]);m.set(m.details('北'),'char',false,true);m.set(m.items('word')[0],'word',false,true);m.set(m.details('北'),'char',true);const before={...m.record('a','char','北')};m.active.delete('b');m.resetWrong([...m.active],'char');const after=m.record('a','char','北');assert.equal(after.wrong,0);assert.equal(after.known,true);assert.equal(after.attempts,before.attempts);assert.equal(after.updatedAt,before.updatedAt);assert.ok(after.wrongResetAt>0);assert.equal(m.record('b','char','北').wrong,1);assert.equal(m.record('a','word','北').wrong,1);
});
test('초기화 이전 백업은 오답을 되살리지 않고, 초기화 이후의 오답과 백업은 유지',()=>{
  const m=new Model([deck('a')]);m.set(m.details('北'),'char',false,true);const old=m.exportProgress();m.resetWrong();m.importProgress(old);assert.equal(m.record('a','char','北').wrong,0);m.set(m.details('北'),'char',false,true);m.importProgress(old);assert.equal(m.record('a','char','北').wrong,1);const next=m.exportProgress();const other=new Model([deck('a')],['a'],old);other.importProgress(next);assert.deepEqual(other.exportProgress(),m.exportProgress());
});
test('전체 초기화는 비활성/제거 목록까지 포함하고 두 종류의 알아요 보존',()=>{
  const m=new Model([deck('a'),deck('b')]);m.set(m.details('北'),'char',false,true);m.set(m.items('word')[0],'word',false,true);m.set(m.items('word')[0],'word',true);m.remove('b');m.resetWrong(Object.keys(m.progress.decks));for(const id of ['a','b'])for(const type of ['char','word']){assert.equal(m.record(id,type,'北').wrong,0);assert.equal(m.record(id,type,'北').attempts,1);assert.equal(m.record(id,type,'北').known,type==='word');}
});
test('초기화 UI 확인 취소는 기록 유지, 승인한 현재 종류만 변경',()=>{
  const ui=boot();ui.mode('wordHanja');ui.ids.show.click();ui.ids.wrong.click();const original=ui.storage.get('hanja-study-progress-v2');ui.ctx.confirm=()=>false;ui.ids.resetAllWrong.click();assert.equal(ui.storage.get('hanja-study-progress-v2'),original);ui.ctx.confirm=()=>true;ui.ids.resetWrong.click();let data=JSON.parse(ui.storage.get('hanja-study-progress-v2'));assert.equal(Object.values(data.decks['list-3'].word)[0].wrong,1);ui.ids.resetAllWrong.click();data=JSON.parse(ui.storage.get('hanja-study-progress-v2'));assert.equal(Object.values(data.decks['list-3'].word)[0].wrong,0);assert.equal(Object.values(data.decks['list-3'].word)[0].attempts,1);
});
