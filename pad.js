(function(root){
  'use strict';
  root.createHanjaPad=function(canvas,controls){
    const ctx=canvas.getContext('2d'),strokes=[],history=[];
    let current=null,tool='pen',pointerId=null;
    const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
    function paint(){
      const w=canvas.width,h=canvas.height;
      ctx.clearRect(0,0,w,h);
      for(const s of [...strokes,...(current?[current]:[])]){
        ctx.globalCompositeOperation=s.tool==='eraser'?'destination-out':'source-over';
        const pts=s.points,width=s.width*Math.min(w,h);
        ctx.fillStyle=ctx.strokeStyle='#243c62';
        if(s.tool==='fountain'){
          for(let j=0;j<pts.length;j++){
            const a=pts[Math.max(0,j-1)],b=pts[j],steps=Math.max(1,Math.ceil(Math.hypot((b.x-a.x)*w,(b.y-a.y)*h)/2));
            for(let i=0;i<=steps;i++){
              const t=i/steps,pressure=clamp(a.p+(b.p-a.p)*t,.15,1),r=Math.max(.7,width*(.3+pressure*.8)/2);
              ctx.beginPath();ctx.ellipse((a.x+(b.x-a.x)*t)*w,(a.y+(b.y-a.y)*t)*h,r,Math.max(.6,r*.35),-Math.PI/4,0,Math.PI*2);ctx.fill();
            }
          }
        }else{
          ctx.lineWidth=s.tool==='eraser'?Math.max(width*3,25*(root.devicePixelRatio||1)):width;
          ctx.lineCap=ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(pts[0].x*w,pts[0].y*h);
          if(pts.length===1)ctx.lineTo(pts[0].x*w+.01,pts[0].y*h+.01);
          for(const p of pts.slice(1))ctx.lineTo(p.x*w,p.y*h);ctx.stroke();
        }
      }
      ctx.globalCompositeOperation='source-over';
    }
    function resize(){
      const r=canvas.getBoundingClientRect(),dpr=Math.min(3,root.devicePixelRatio||1);
      if(!r.width||!r.height)return;
      const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;paint();}
    }
    const point=e=>{const r=canvas.getBoundingClientRect();return {x:clamp((e.clientX-r.left)/r.width,0,1),y:clamp((e.clientY-r.top)/r.height,0,1),p:e.pressure>0?e.pressure:.5};};
    function distance(p,a,b){
      const r=canvas.getBoundingClientRect(),ax=a.x*r.width,ay=a.y*r.height,dx=(b.x-a.x)*r.width,dy=(b.y-a.y)*r.height;
      const t=clamp(((p.x*r.width-ax)*dx+(p.y*r.height-ay)*dy)/(dx*dx+dy*dy||1),0,1);
      return Math.hypot(p.x*r.width-ax-t*dx,p.y*r.height-ay-t*dy);
    }
    function erase(p){
      for(let i=strokes.length-1;i>=0;i--){const s=strokes[i];if(s.tool==='eraser')continue;
        if(s.points.some((a,j)=>distance(p,a,s.points[j+1]||a)<Math.max(14,s.width*Math.min(canvas.clientWidth,canvas.clientHeight)/2+8))){strokes.splice(i,1);history.push({kind:'remove',stroke:s,index:i});paint();return;}
      }
    }
    function finish(){
      if(current){strokes.push(current);history.push({kind:'add',stroke:current});current=null;paint();}
      const previous=pointerId;pointerId=null;
      try{if(previous!==null&&canvas.hasPointerCapture?.(previous))canvas.releasePointerCapture(previous);}catch{}
    }
    function begin(e){
      if(e.pointerType==='mouse'&&e.button!==0)return;
      // A missing pointerup after a DOM/focus change must not lock out the next pen stroke.
      if(pointerId!==null){if(e.isPrimary===false)return;finish();}
      if(e.cancelable)e.preventDefault();
      root.document?.activeElement?.blur?.();
      pointerId=e.pointerId;
      try{canvas.setPointerCapture?.(e.pointerId);}catch{}
      resize();const p=point(e);
      if(tool==='strokeEraser'){erase(p);return;}
      current={tool,width:Number(controls.size.value)/Math.max(1,Math.min(canvas.clientWidth,canvas.clientHeight)),points:[p]};paint();
    }
    function move(e){
      if(pointerId!==e.pointerId)return;if(e.cancelable)e.preventDefault();
      if(tool==='strokeEraser'){erase(point(e));return;}
      if(!current)return;
      const events=typeof e.getCoalescedEvents==='function'?e.getCoalescedEvents():[];
      for(const sample of events.length?events:[e])current.points.push(point(sample));paint();
    }
    function end(e){if(pointerId===e.pointerId){if(e.cancelable)e.preventDefault();finish();}}
    canvas.addEventListener('pointerdown',begin,{passive:false});canvas.addEventListener('pointermove',move,{passive:false});
    // Capture on window catches release outside the canvas or after revealing a long answer.
    root.addEventListener('pointerup',end,true);root.addEventListener('pointercancel',end,true);
    canvas.addEventListener('lostpointercapture',e=>{if(pointerId===e.pointerId&&!canvas.hasPointerCapture?.(e.pointerId))finish();});root.addEventListener('blur',finish);
    root.document.addEventListener('visibilitychange',()=>{if(root.document.hidden)finish();});
    for(const name of ['contextmenu','selectstart','dragstart'])canvas.addEventListener(name,e=>e.preventDefault());
    canvas.closest('.free-panel').addEventListener('selectstart',e=>e.preventDefault());
    for(const name of ['touchstart','touchmove'])canvas.addEventListener(name,e=>e.preventDefault(),{passive:false});
    if(!root.PointerEvent){
      const touch=e=>{const t=e.changedTouches[0];return {clientX:t.clientX,clientY:t.clientY,pressure:t.force||.5,pointerId:1,cancelable:true,preventDefault:()=>e.preventDefault()};};
      canvas.addEventListener('touchstart',e=>begin(touch(e)),{passive:false});canvas.addEventListener('touchmove',e=>move(touch(e)),{passive:false});root.addEventListener('touchend',()=>finish());root.addEventListener('touchcancel',()=>finish());
    }
    for(const name of ['pen','fountain','eraser','strokeEraser'])controls[name].addEventListener('click',()=>{finish();tool=name;for(const n of ['pen','fountain','eraser','strokeEraser']){controls[n].classList.toggle('active',n===name);controls[n].setAttribute('aria-pressed',n===name);}});
    controls.undo.addEventListener('click',()=>{finish();const last=history.pop();if(!last)return;if(last.kind==='add'){const i=strokes.indexOf(last.stroke);if(i>=0)strokes.splice(i,1);}else if(last.kind==='remove')strokes.splice(last.index,0,last.stroke);else strokes.push(...last.strokes);paint();});
    controls.clear.addEventListener('click',()=>{finish();if(strokes.length)history.push({kind:'clear',strokes:[...strokes]});strokes.length=0;paint();});
    if(root.ResizeObserver)new root.ResizeObserver(resize).observe(canvas);root.addEventListener('resize',resize);resize();
    return {release:finish,resize,strokeCount:()=>strokes.length};
  };
})(typeof window!=='undefined'?window:globalThis);
