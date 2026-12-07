(function(){
  'use strict';
  const C=window.HanjaCore,$=id=>document.getElementById(id);
  const keys={decks:'hanja-study-decks-v2',active:'hanja-study-active-v2',progress:'hanja-study-progress-v2',settings:'hanja-study-settings-v2'};
  const warnings=[];
  function read(key,fallback){try{const value=localStorage.getItem(key);return value===null?fallback:JSON.parse(value);}catch{warnings.push('저장된 일부 내용을 읽지 못했어. 브라우저 저장 공간·개인정보 설정을 확인해 줘.');return fallback;}}
  function tell(message){$('notice').textContent=message;$('notice').hidden=!message;}
  function store(key,data){try{localStorage.setItem(key,JSON.stringify(data));return true;}catch{tell('이 브라우저에 저장하지 못했어. 지금 기록은 화면에만 있으니 ‘기록 내려받기’로 백업해 줘. 시크릿 모드·저장 공간도 확인해 줘.');return false;}}
  function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
  function button(text,fn,cls){const b=node('button',cls,text);b.addEventListener('click',fn);return b;}
  let model;
  try{
    const oldActive=read('hanja-study-active-sets-v1',[3]);
    model=new C.Model(read(keys.decks,window.HANJA_BUILTIN_DECKS),read(keys.active,Array.isArray(oldActive)?oldActive.map(n=>'list-'+n):['list-3']),read(keys.progress,null));
  }catch(e){model=new C.Model(window.HANJA_BUILTIN_DECKS,['list-3']);warnings.push('기존 파일·기록 형식을 읽지 못해 기본 목록을 열었어. 원래 저장값은 지우지 않았어. '+e.message);}
  if(!read(keys.progress,null)){
    model.migrateLegacy(read('hanja-study-known-v1',{}));
    if(Object.keys(model.progress.decks).length)store(keys.progress,model.exportProgress());
  }
  let settings=read(keys.settings,{})||{};
  if(typeof settings!=='object'||Array.isArray(settings))settings={};
  const bounded=(v,min,max,otherwise)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):otherwise;
  settings={fontFamily:['default','sans','serif','kai','song','custom'].includes(settings.fontFamily)?settings.fontFamily:'default',fontWeight:['300','400','600','800'].includes(String(settings.fontWeight))?String(settings.fontWeight):'400',fontSize:bounded(settings.fontSize,32,112,64),padWidth:bounded(settings.padWidth,260,720,360),padHeight:bounded(settings.padHeight,220,850,360),penSize:bounded(settings.penSize,1,28,7),wrongFirst:!!settings.wrongFirst};
  const fonts={default:'-apple-system,BlinkMacSystemFont,"PingFang TC","Microsoft JhengHei",sans-serif',sans:'"HanjaSans",sans-serif',serif:'"HanjaSerif",serif',kai:'"HanjaBrush","HanjaKai",serif',song:'"HanjaHand",serif',custom:'"UserHanja","HanjaSerif",serif'};
  const bundledFamilies={sans:'HanjaSans',serif:'HanjaSerif',kai:'HanjaBrush',song:'HanjaHand'};
  let requestedFont='';
  async function checkFont(){
    const selected=settings.fontFamily,family=bundledFamilies[selected],status=$('fontStatus');
    if(selected==='default'){requestedFont='';status.textContent='기본 · 이 기기의 기본 한자 글꼴을 사용해. 별도 다운로드는 없어.';return;}
    if(!family){requestedFont='';status.textContent='직접 고른 글꼴을 적용해. 새로 열면 다시 선택해 줘.';return;}
    if(requestedFont===selected)return;requestedFont=selected;
    if(!document.fonts?.load){status.textContent='포함된 글꼴 파일을 사용해.';return;}
    status.textContent='포함된 글꼴을 불러오는 중…';
    try{
      const loaded=await document.fonts.load('400 32px "'+family+'"','漢字强敎眞緖迹');
      if(settings.fontFamily!==selected)return;
      if(!loaded.length)throw Error('글꼴을 찾지 못했어.');
      status.textContent='글꼴 준비 완료 · 아래 미리보기에서 모양을 확인해 줘.'+(selected==='kai'?' 원본에 없는 娛强敎狀緖脫說 7자는 보완 글꼴로 표시해.':'');
    }catch{
      if(settings.fontFamily!==selected)return;requestedFont='';
      status.textContent='글꼴을 불러오지 못했어. 새로고침하거나, 로컬 파일이면 fonts 폴더도 함께 있는지 확인해 줘.';
    }
  }
  let customFont=null;
  function applySettings(){
    const s=document.documentElement.style;
    s.setProperty('--hanja-font',fonts[settings.fontFamily]);s.setProperty('--hanja-weight',settings.fontWeight);s.setProperty('--hanja-size',settings.fontSize+'px');s.setProperty('--pad-width',settings.padWidth+'px');s.setProperty('--pad-height',settings.padHeight+'px');
    for(const id of ['fontFamily','fontWeight','fontSize','padWidth','padHeight','penSize']){ $(id).value=settings[id];if($(id+'Value'))$(id+'Value').textContent=settings[id];}
    $('wrongFirst').checked=settings.wrongFirst;
    checkFont();
  }
  applySettings();
  const pad=window.createHanjaPad($('freeCanvas'),{size:$('penSize'),pen:$('pen'),fountain:$('fountain'),eraser:$('eraser'),strokeEraser:$('strokeEraser'),undo:$('undo'),clear:$('clearPad')});
  for(const id of ['fontFamily','fontWeight','fontSize','padWidth','padHeight','penSize']){const updateSetting=()=>{
    settings[id]=['fontFamily','fontWeight'].includes(id)?$(id).value:Number($(id).value);applySettings();pad.resize();store(keys.settings,settings);
    if(id==='fontFamily'&&settings.fontFamily==='custom'&&!customFont)tell('내 글꼴을 쓰려면 아래 ‘글꼴 파일 적용’에서 파일을 골라 줘.');
  };$(id).addEventListener('input',updateSetting);if(['fontFamily','fontWeight'].includes(id))$(id).addEventListener('change',updateSetting);}
  const modes={charMeaning:{type:'char',label:'이 한자의 뜻과 음은?',manual:false,question:i=>i.hanja,answer:i=>i.meaning},charHanja:{type:'char',label:'이 뜻·음에 맞는 한자는?',manual:true,question:i=>i.meaning||'뜻·음 미등록',answer:i=>i.hanja},wordReading:{type:'word',label:'이 한자 단어를 한글로 쓰면?',manual:false,question:i=>i.hanja,answer:i=>i.reading},wordHanja:{type:'word',label:'이 단어를 한자로 쓰면?',manual:true,question:i=>i.reading,answer:i=>i.hanja}};
  let view='quiz',mode='charMeaning',bookType='char',quiz=[],index=0,score=0,revealed=false,judged=false;
  const deckName=id=>model.decks.find(d=>d.id===id)?.name||model.progress.decks[id]?.name||id;
  function mistakes(item,type){const s=model.status(item,type);return '오답 합계 '+s.wrong+'회'+(s.rows.length?' · '+s.rows.map(r=>deckName(r.id)+' '+r.wrong+'회').join(', '):'');}
  function refreshSets(){
    $('setButtons').replaceChildren(...model.decks.map(d=>{const b=button(d.name,()=>{if(model.active.has(d.id))model.active.delete(d.id);else model.active.add(d.id);store(keys.active,[...model.active]);refreshSets();reset();renderBook();});const selected=model.active.has(d.id);b.classList.toggle('active',selected);b.setAttribute('aria-pressed',selected);return b;}));
    if(!model.decks.length)$('setButtons').append(node('span','muted','단어장 파일을 올려 줘.'));
    $('subtitle').textContent=model.items('char').length+'개 낱글자 · '+model.items('word').length+'개 단어 · 랜덤 10문제';
  }
  function shuffle(items){const out=[...items];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
  function reset(){
    const cfg=modes[mode];let pool=shuffle(model.items(cfg.type).filter(i=>!model.status(i,cfg.type).known&&(cfg.type!=='char'||!!i.meaning)));
    if(settings.wrongFirst)pool.sort((a,b)=>model.status(b,cfg.type).wrong-model.status(a,cfg.type).wrong);
    quiz=pool.slice(0,10);index=0;score=0;render();
  }
  function render(){
    revealed=false;judged=false;$('questionMistakes').hidden=true;$('questionMistakes').textContent='';$('answerDetails').replaceChildren();$('answerDetails').hidden=true;$('manualActions').hidden=true;$('next').hidden=true;$('restart').hidden=true;$('message').textContent='';$('message').className='message';$('answer').value='';
    const cfg=modes[mode],item=quiz[index];$('score').textContent='정답 '+score+'개';$('number').textContent=quiz.length?(index+1)+' / '+quiz.length:'0 / 0';$('bar').style.width=(quiz.length?index/quiz.length*100:100)+'%';
    $('answerForm').hidden=!item;$('answer').hidden=cfg.manual;$('check').hidden=cfg.manual;$('show').hidden=false;
    if(!item){$('questionLabel').textContent='';$('question').textContent=model.active.size?'출제할 항목이 없어':'목록을 선택해 줘';$('question').className='question korean';$('message').textContent='알아요 항목은 제외되고, 뜻·음 없는 낱글자도 출제되지 않아.';$('restart').hidden=false;return;}
    $('questionLabel').textContent=cfg.label;$('question').textContent=cfg.question(item);$('question').className='question'+(cfg.manual?' korean':' hanja');
    $('answer').placeholder=cfg.type==='char'?'예: 풀 해':'한글 읽기를 입력해 줘';
    // No forced focus: iPad Scribble must not steal the Pencil when a new question opens.
  }
  function field(label,text){const p=node('p','answer-entry');p.append(node('strong','',label),document.createTextNode(text));return p;}
  function showDetails(item,cfg){
    const detail=$('answerDetails'),solution=node('div','answer-solution');solution.append(node('small','','정답'),node('strong',cfg.manual?'hanja':'',cfg.answer(item)||'뜻·음 미등록'));detail.replaceChildren(solution);
    const seen=new Set();for(const char of item.hanja){if(seen.has(char))continue;seen.add(char);const c=model.details(char),row=node('div','answer-letter'),desc=node('div','');desc.append(node('strong','answer-meaning',c.meaning||'뜻·음 미등록'));if(c.radical)desc.append(field('부수',c.radical));if(c.explanation)desc.append(field('글자 구성·풀이',c.explanation));row.append(node('span','answer-glyph hanja',char),desc);detail.append(row);}
    detail.append(node('p','answer-note','현재 모양의 풀이와 옛 글자의 유래는 구별해서 봐 줘.'));detail.hidden=false;
  }
  function continueButtons(){if(index<quiz.length-1)$('next').hidden=false;else{$('restart').hidden=false;$('bar').style.width='100%';$('message').append(node('span','muted',' · 이번 점수 '+score+' / '+quiz.length));}}
  function grade(ok){
    if(judged||!quiz[index])return;judged=true;const cfg=modes[mode],item=quiz[index];
    model.set(item,cfg.type,ok,true);store(keys.progress,model.exportProgress());if(ok)score++;
    $('score').textContent='정답 '+score+'개';$('message').className='message '+(ok?'correct':'wrong');$('message').textContent=ok?'정답 · 알아요로 저장':'오답 1회씩 기록 · 몰라요로 저장';$('questionMistakes').textContent=mistakes(item,cfg.type);$('manualActions').hidden=true;continueButtons();
  }
  function reveal(check){
    if(revealed||!quiz[index])return;const cfg=modes[mode],item=quiz[index];revealed=true;pad.release();$('answer').blur();showDetails(item,cfg);$('answerForm').hidden=true;$('questionMistakes').textContent=mistakes(item,cfg.type);$('questionMistakes').hidden=false;
    if(cfg.manual){$('manualActions').hidden=false;$('message').textContent='직접 쓴 답과 비교해서 골라 줘.';}
    else if(check)grade(C.answerMatches($('answer').value,cfg.answer(item)));
    else{$('message').textContent='내 답과 비교해서 골라 줘. 아직 횟수에는 반영하지 않았어.';$('manualActions').hidden=false;}
  }
  $('answerForm').addEventListener('submit',e=>{e.preventDefault();reveal(true);});$('show').addEventListener('click',()=>reveal(false));$('wrong').addEventListener('click',()=>{if(revealed)grade(false);});$('right').addEventListener('click',()=>{if(revealed)grade(true);});$('next').addEventListener('click',()=>{index++;render();});$('restart').addEventListener('click',reset);
  $('wrongFirst').addEventListener('change',()=>{settings.wrongFirst=$('wrongFirst').checked;store(keys.settings,settings);reset();});
  for(const b of document.querySelectorAll('[data-mode]'))b.addEventListener('click',()=>{mode=b.dataset.mode;for(const x of document.querySelectorAll('[data-mode]')){x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',x===b);}reset();});
  function renderBook(){
    let items=model.items(bookType);if($('bookSort').value==='wrong')items.sort((a,b)=>model.status(b,bookType).wrong-model.status(a,bookType).wrong);
    const known=items.filter(i=>model.status(i,bookType).known).length;$('bookStatus').textContent='알아요 '+known+' / '+items.length+' · 몰라요 '+(items.length-known);
    $('resetWrong').textContent='활성 목록 · '+(bookType==='char'?'낱글자':'단어')+' 오답 초기화';
    $('bookList').replaceChildren(...items.map(item=>{
      const status=model.status(item,bookType),row=node('div','book-item'+(status.known?' is-known':'')),title=node('div','');title.append(node('span','book-title hanja',item.hanja),node('span','book-reading',bookType==='char'?item.meaning||'뜻·음 미등록':item.reading));
      const actions=node('div','book-actions');for(const [label,value] of [['몰라요',false],['알아요',true]]){const b=button(label,()=>{model.set(item,bookType,value);store(keys.progress,model.exportProgress());renderBook();reset();},status.known===value?(value?'known-selected':'unknown-selected'):'');b.setAttribute('aria-pressed',status.known===value);actions.append(b);}
      row.append(title,node('p','mistakes',mistakes(item,bookType)),actions);return row;
    }));
    const table=node('table',''),head=node('tr','');for(const text of ['틀린 횟수','항목 수'])head.append(node('th','',text));const thead=node('thead','');thead.append(head);const body=node('tbody','');for(let n=0;n<=5;n++){const row=node('tr','');row.append(node('td','',n===5?'5회 이상':n+'회'),node('td','',String(items.filter(i=>n===5?model.status(i,bookType).wrong>=5:model.status(i,bookType).wrong===n).length)));body.append(row);}table.append(thead,body);$('distribution').replaceChildren(table);
  }
  $('bookSort').addEventListener('change',renderBook);
  for(const b of document.querySelectorAll('[data-book]'))b.addEventListener('click',()=>{bookType=b.dataset.book;for(const x of document.querySelectorAll('[data-book]')){x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',x===b);}renderBook();});
  function bulk(value){const items=model.items(bookType);if(!items.length)return;if(!confirm('활성 목록의 '+items.length+'개를 전부 '+(value?'알아요':'몰라요')+'로 바꿀까? 오답 횟수는 유지돼.'))return;for(const item of items)model.set(item,bookType,value);store(keys.progress,model.exportProgress());renderBook();reset();}
  $('allKnown').addEventListener('click',()=>bulk(true));$('allUnknown').addEventListener('click',()=>bulk(false));
  function resetMistakes(all=false){
    const ids=all?Object.keys(model.progress.decks):[...model.active],type=all?null:bookType;
    const scope=all?'저장된 모든 단어장의 낱글자·단어':ids.map(deckName).join(', ')+'의 '+(type==='char'?'낱글자':'단어');
    if(!ids.length){tell('초기화할 목록이 없어.');return;}
    if(!confirm(scope+' 오답 횟수를 0으로 초기화할까? 알아요/몰라요와 시도 횟수는 유지돼. 초기화한 횟수는 예전 백업을 합쳐도 자동 복원되지 않아.'))return;
    const next=new C.Model(model.decks,[...model.active],model.exportProgress());next.resetWrong(ids,type);
    if(!store(keys.progress,next.exportProgress()))return;model=next;reset();renderBook();tell(scope+' 오답 횟수를 초기화했어. 알아요/몰라요는 그대로야.');
  }
  $('resetWrong').addEventListener('click',()=>resetMistakes(false));$('resetAllWrong').addEventListener('click',()=>resetMistakes(true));
  for(const b of document.querySelectorAll('[data-view]'))b.addEventListener('click',()=>{view=b.dataset.view;for(const x of document.querySelectorAll('[data-view]')){x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',x===b);}for(const name of ['quiz','book','files'])$(name+'View').hidden=view!==name;if(view==='book')renderBook();if(view==='files')renderManager();pad.release();});
  function download(filename,data){const blob=new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),a=node('a','');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
  function renderManager(){
    $('deckManager').replaceChildren(...model.decks.map(d=>{const el=node('div','deck-row'),actions=node('div','actions');el.append(node('strong','',d.name),node('div','deck-id',d.id+' · 낱글자 '+d.characters.length+' · 단어 '+d.words.length));actions.append(button('이 단어장 내려받기',()=>download(d.id+'.json',model.exportDeck(d.id))),button('목록에서 제거',()=>{if(!confirm(d.name+'을 목록에서 제거할까? 학습 기록은 남겨 두고, 같은 ID로 다시 추가하면 이어져.'))return;const next=new C.Model(model.decks,[...model.active],model.exportProgress());next.remove(d.id);if(!store(keys.decks,next.decks))return;model=next;store(keys.active,[...model.active]);refreshSets();reset();renderBook();renderManager();}));el.append(actions);return el;}));
  }
  async function parseFile(file,max=5*1024*1024){if(file.size>max)throw Error(file.name+' 파일이 너무 커.');try{return JSON.parse((await file.text()).replace(/^\uFEFF/,''));}catch(e){throw Error(file.name+': JSON 형식을 확인해 줘. '+e.message);}}
  async function importFiles(files,folder=false){
    try{
      const selected=[...files].filter(f=>f.name.toLowerCase().endsWith('.json'));if(!selected.length)throw Error('JSON 단어장 파일을 선택해 줘.');if(selected.length>100||selected.reduce((n,f)=>n+f.size,0)>20*1024*1024)throw Error('한 번에 100개·20MB 이내로 올려 줘.');
      const incoming=[];let ignored=0;
      for(const file of selected){const raw=await parseFile(file);if(folder&&!['hanja-deck','hanja-deck-bundle'].includes(raw?.kind)&&!raw?.characters&&!raw?.cards){ignored++;continue;}if(raw.kind==='hanja-deck-bundle'){if(raw.version!==1||!Array.isArray(raw.decks))throw Error('단어장 묶음 형식을 확인해 줘.');incoming.push(...raw.decks.map(C.validateDeck));}else incoming.push(C.validateDeck(raw));}
      if(!incoming.length)throw Error('폴더 안에서 단어장 JSON을 찾지 못했어.');
      const replaced=incoming.filter(d=>model.decks.some(old=>old.id===d.id));if(replaced.length&&!confirm(replaced.map(d=>d.name).join(', ')+'의 내용을 교체할까? 같은 ID의 학습 기록은 유지돼.'))return;
      const next=new C.Model(model.decks,[...model.active],model.exportProgress());next.install(incoming);if(!store(keys.decks,next.decks))return;model=next;store(keys.active,[...model.active]);refreshSets();reset();renderBook();renderManager();tell(incoming.length+'개 단어장을 적용했어. 학습 기록은 그대로야.'+(ignored?' 단어장 아닌 JSON '+ignored+'개는 건너뛰었어.':''));
    }catch(e){tell('파일을 적용하지 않았어. '+e.message);}
  }
  $('importDecks').addEventListener('click',()=>$('deckFiles').click());$('importFolder').addEventListener('click',()=>$('deckFolder').click());$('deckFiles').addEventListener('change',async e=>{await importFiles(e.target.files);e.target.value='';});$('deckFolder').addEventListener('change',async e=>{await importFiles(e.target.files,true);e.target.value='';});
  $('exportDecks').addEventListener('click',()=>download('hanja-decks.json',{kind:'hanja-deck-bundle',version:1,decks:model.decks.map(d=>model.exportDeck(d.id))}));
  $('template').addEventListener('click',()=>download('my-deck.json',{kind:'hanja-deck',version:1,id:'my-deck',name:'내 단어장',characters:[{hanja:'北',meaning:'북녘 북, 도망갈 배',radical:'匕 비수 비',explanation:'여기에 글자 구성과 풀이를 적어 줘.'}],words:[{hanja:'北',reading:'북'}]}));
  $('exportProgress').addEventListener('click',()=>download('hanja-progress-'+new Date().toISOString().slice(0,10)+'.json',model.exportProgress()));$('importProgress').addEventListener('click',()=>$('progressFile').click());
  $('progressFile').addEventListener('change',async e=>{try{if(!e.target.files.length)return;const incoming=await parseFile(e.target.files[0],10*1024*1024);C.validateProgress(incoming);if(!confirm('학습 기록을 합칠까? 횟수는 큰 값을 유지하고 알아요는 최근 상태를 써.'))return;const next=new C.Model(model.decks,[...model.active],model.exportProgress());next.importProgress(incoming);if(!store(keys.progress,next.exportProgress()))return;model=next;reset();renderBook();tell('기록을 합쳤어. 단어장 내용과 활성 목록은 바꾸지 않았어.');}catch(err){tell('기록을 적용하지 않았어. '+err.message);}finally{e.target.value='';}});
  $('importFont').addEventListener('click',()=>$('fontFile').click());$('fontFile').addEventListener('change',async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>20*1024*1024)throw Error('20MB 이하의 글꼴을 골라 줘.');if(!window.FontFace)throw Error('이 브라우저는 글꼴 파일 적용을 지원하지 않아.');const face=new FontFace('UserHanja',await f.arrayBuffer());await face.load();if(customFont)document.fonts.delete(customFont);customFont=face;document.fonts.add(face);settings.fontFamily='custom';applySettings();store(keys.settings,settings);tell(f.name+' 글꼴을 이 화면에 적용했어. 서버로 전송하지 않았어.');}catch(err){tell('글꼴을 적용하지 못했어. '+err.message);}finally{e.target.value='';}});
  refreshSets();reset();renderBook();renderManager();if(warnings.length)tell([...new Set(warnings)].join('\n'));
})();
