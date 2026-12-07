(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  else root.HanjaCore=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const glyph=/^\p{Unified_Ideograph}$/u;
  const forbidden=new Set(['__proto__','constructor','prototype']);
  const safeId=id=>typeof id==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(id)&&!forbidden.has(id);
  const clean=(value,max=5000)=>{if(value==null)return '';if(typeof value!=='string'||value.length>max)throw Error('문자열이 아니거나 너무 긴 항목이 있어.');return value.normalize('NFC').trim();};
  const normalize=s=>String(s).normalize('NFC').replace(/[\s·,，]/g,'').toLowerCase();
  function merge(...values){
    const seen=new Set();
    return values.flatMap(v=>String(v||'').split(/[,，]/)).map(v=>v.trim()).filter(v=>{const key=normalize(v);if(!key||seen.has(key))return false;seen.add(key);return true;}).join(', ');
  }
  function validateDeck(raw){
    if(!raw||typeof raw!=='object'||Array.isArray(raw)||!safeId(raw.id))throw Error('단어장 id는 영문·숫자·하이픈·밑줄로 적어 줘.');
    if(raw.kind&&raw.kind!=='hanja-deck')throw Error('단어장 파일이 아니야. 학습 기록은 별도 메뉴로 올려 줘.');
    if(raw.version!=null&&raw.version!==1)throw Error('지원하지 않는 단어장 버전이야.');
    const name=clean(raw.name,120);if(!name)throw Error('단어장 이름이 없어.');
    const chars=raw.characters??raw.cards??[],words=raw.words??[];
    if(!Array.isArray(chars)||!Array.isArray(words)||chars.length>10000||words.length>10000)throw Error('단어장 형식 또는 크기를 확인해 줘.');
    const cm=new Map(),wm=new Map();
    for(const item of chars){
      const c={hanja:clean(Array.isArray(item)?item[0]:item?.hanja,10),meaning:clean(Array.isArray(item)?item[1]:item?.meaning),radical:clean(item?.radical),explanation:clean(item?.explanation??item?.tip)};
      if(!glyph.test(c.hanja))throw Error('낱글자는 한자 한 글자씩 넣어 줘: '+c.hanja);
      if(cm.has(c.hanja)){const old=cm.get(c.hanja);for(const key of ['meaning','radical','explanation'])old[key]=merge(old[key],c[key]);}
      else cm.set(c.hanja,c);
    }
    for(const item of words){
      const w={hanja:clean(Array.isArray(item)?item[0]:item?.hanja,100),reading:clean(Array.isArray(item)?item[1]:item?.reading,500)};
      if(!w.hanja||![...w.hanja].every(c=>glyph.test(c)))throw Error('단어는 한자로 적어 줘: '+w.hanja);
      if(!w.reading)throw Error('단어의 한글 읽기가 없어: '+w.hanja);
      if(wm.has(w.hanja))wm.get(w.hanja).reading=merge(wm.get(w.hanja).reading,w.reading);else wm.set(w.hanja,w);
      for(const c of w.hanja)if(!cm.has(c))cm.set(c,{hanja:c,meaning:'',radical:'',explanation:''});
    }
    if(!cm.size&&!wm.size)throw Error('낱글자나 단어를 하나 이상 넣어 줘.');
    // Explicit allowlist: deck exports can never contain progress or arbitrary fields.
    return {kind:'hanja-deck',version:1,id:raw.id,name,characters:[...cm.values()],words:[...wm.values()]};
  }
  const counter=x=>Number.isSafeInteger(x)&&x>=0?x:0;
  const clone=x=>JSON.parse(JSON.stringify(x));
  function validateProgress(raw){
    if(!raw||raw.kind!=='hanja-progress'||raw.version!==1||!raw.decks||typeof raw.decks!=='object'||Array.isArray(raw.decks))throw Error('학습 기록 백업 파일이 아니야.');
    const decks=Object.create(null);let count=0;
    for(const [id,data] of Object.entries(raw.decks)){
      if(!safeId(id)||!data||typeof data!=='object')throw Error('학습 기록의 단어장 ID가 잘못됐어.');
      const deck={name:clean(data.name,120),char:Object.create(null),word:Object.create(null)};
      for(const type of ['char','word']){
        if(data[type]!=null&&(typeof data[type]!=='object'||Array.isArray(data[type])))throw Error('학습 기록 형식을 확인해 줘.');
        for(const [key,value] of Object.entries(data[type]||{})){
          if(++count>50000||!key||key.length>100||![...key].every(c=>glyph.test(c))||(type==='char'&&[...key].length!==1)||!value||typeof value!=='object')throw Error('학습 기록 항목이 잘못됐어.');
          for(const field of ['wrong','attempts','updatedAt','wrongResetAt'])if(value[field]!=null&&(!Number.isSafeInteger(value[field])||value[field]<0))throw Error('오답 횟수나 기록 시간이 잘못됐어.');
          if(value.known!=null&&typeof value.known!=='boolean')throw Error('알아요 기록은 true 또는 false여야 해.');
          deck[type][key]={known:!!value.known,wrong:counter(value.wrong),attempts:counter(value.attempts),updatedAt:counter(value.updatedAt),wrongResetAt:counter(value.wrongResetAt)};
        }
      }
      decks[id]=deck;
    }
    return {kind:'hanja-progress',version:1,decks};
  }
  class Model{
    constructor(decks,active,progress){
      this.decks=decks.map(validateDeck);
      if(new Set(this.decks.map(d=>d.id)).size!==this.decks.length)throw Error('단어장 ID가 중복돼.');
      this.active=new Set((active??this.decks.map(d=>d.id)).filter(id=>this.decks.some(d=>d.id===id)));
      this.progress=progress?validateProgress(progress):{kind:'hanja-progress',version:1,decks:Object.create(null)};
    }
    exportDeck(id){const deck=this.decks.find(d=>d.id===id);if(!deck)throw Error('단어장이 없어.');return validateDeck(deck);}
    exportProgress(){const out=validateProgress(this.progress);for(const d of this.decks)if(out.decks[d.id])out.decks[d.id].name=d.name;return out;}
    install(rawDecks){
      const incoming=rawDecks.map(validateDeck);
      if(new Set(incoming.map(d=>d.id)).size!==incoming.length)throw Error('한 번에 올린 파일들의 ID가 중복돼.');
      for(const deck of incoming){const i=this.decks.findIndex(d=>d.id===deck.id);if(i<0)this.decks.push(deck);else this.decks[i]=deck;this.active.add(deck.id);}
    }
    remove(id){this.decks=this.decks.filter(d=>d.id!==id);this.active.delete(id);}
    items(type){
      const map=new Map(),field=type==='char'?'characters':'words';
      for(const d of this.decks){if(!this.active.has(d.id))continue;for(const entry of d[field]){
        if(!map.has(entry.hanja))map.set(entry.hanja,{...entry,sources:[]});
        const item=map.get(entry.hanja);
        for(const key of (type==='char'?['meaning','radical','explanation']:['reading']))item[key]=merge(item[key],entry[key]);
        item.sources.push(d.id);
      }}
      return [...map.values()];
    }
    details(char){return this.items('char').find(c=>c.hanja===char)||{hanja:char,meaning:'',radical:'',explanation:'',sources:[]};}
    record(id,type,key){return this.progress.decks[id]?.[type]?.[key]||{known:false,wrong:0,attempts:0,updatedAt:0};}
    status(item,type){const rows=item.sources.map(id=>({id,...this.record(id,type,item.hanja)}));return {known:rows.length>0&&rows.every(r=>r.known),wrong:rows.reduce((sum,r)=>sum+r.wrong,0),rows};}
    set(item,type,known,attempt=false){
      const current=this.items(type).find(x=>x.hanja===item.hanja);
      // Only currently active memberships count, even if an old quiz item is passed.
      for(const id of current?.sources||[]){
        let deck=this.progress.decks[id];if(!deck)deck=this.progress.decks[id]={name:this.decks.find(d=>d.id===id).name,char:Object.create(null),word:Object.create(null)};
        const prev=this.record(id,type,item.hanja);
        deck[type][item.hanja]={known,wrong:Math.min(Number.MAX_SAFE_INTEGER,prev.wrong+(attempt&&!known?1:0)),attempts:Math.min(Number.MAX_SAFE_INTEGER,prev.attempts+(attempt?1:0)),updatedAt:Date.now(),wrongResetAt:prev.wrongResetAt||0};
      }
    }
    resetWrong(ids=[...this.active],type=null){
      if(type!==null&&!['char','word'].includes(type))throw Error('잘못된 항목 종류');
      let changed=0;
      for(const id of ids){const deck=this.progress.decks[id];if(!deck)continue;
        for(const kind of type?[type]:['char','word'])for(const record of Object.values(deck[kind])){
          record.wrong=0;record.wrongResetAt=Math.max(Date.now(),(record.wrongResetAt||0)+1);changed++;
        }
      }
      return changed;
    }
    importProgress(raw){
      const incoming=validateProgress(raw);
      for(const [id,data] of Object.entries(incoming.decks)){
        if(!this.progress.decks[id]){this.progress.decks[id]=data;continue;}
        const old=this.progress.decks[id];
        for(const type of ['char','word'])for(const [key,next] of Object.entries(data[type])){
          const prev=old[type][key];if(!prev){old[type][key]=next;continue;}
          const previousReset=prev.wrongResetAt||0,nextReset=next.wrongResetAt||0;
          const wrong=nextReset>previousReset?next.wrong:nextReset<previousReset?prev.wrong:Math.max(prev.wrong,next.wrong);
          old[type][key]={known:next.updatedAt>prev.updatedAt?next.known:prev.known,wrong,attempts:Math.max(prev.attempts,next.attempts),updatedAt:Math.max(prev.updatedAt,next.updatedAt),wrongResetAt:Math.max(previousReset,nextReset)};
        }
      }
    }
    migrateLegacy(known){
      for(const d of this.decks)for(const [type,field] of [['char','characters'],['word','words']])for(const item of d[field]){
        if(typeof known?.[type]?.[item.hanja]!=='boolean'||this.progress.decks[d.id]?.[type]?.[item.hanja])continue;
        if(!this.progress.decks[d.id])this.progress.decks[d.id]={name:d.name,char:Object.create(null),word:Object.create(null)};
        this.progress.decks[d.id][type][item.hanja]={known:known[type][item.hanja],wrong:0,attempts:0,updatedAt:0};
      }
    }
  }
  function answerMatches(value,expected){const given=normalize(value);return given!==''&&String(expected).split(/[,，]/).some(v=>normalize(v)===given);}
  return {Model,validateDeck,validateProgress,merge,normalize,answerMatches,clone};
});
