/* All student-facing state remains on this device. No account or upload required. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const {Game, makeSectors, hitSector, dartLanding} = BookSea;
  const game = new Game();
  const colors = ['#ffd978','#b9a5ee','#8ddbd2','#ffb2a7','#98cffa','#f4b8dd','#abe1ad','#ffca93','#aebbf5','#c6e77c'];
  const quadColors = ['#83cefa','#ffd064','#89d6ac','#bea1ef'];
  let sectors = makeSectors(BOOKS), screen = 'dart-screen', selected = null, gesture = null, busy = false;
  let soundEnabled = true, audioContext, pendingConfirm, lastPhase, lastSecond = 60;
  const active = () => ['playing','frozen','revealed'].includes(game.phase);
  function tone(freq = 600, length = .12, volume = .08) {
    if (!soundEnabled) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      audioContext.resume();
      const osc = audioContext.createOscillator(), gain = audioContext.createGain();
      osc.frequency.value = freq; osc.type = 'sine';
      gain.gain.setValueAtTime(volume,audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+length);
      osc.connect(gain);gain.connect(audioContext.destination);osc.start();osc.stop(audioContext.currentTime+length);
    } catch (_) { /* Sound is optional on browsers with restricted audio. */ }
  }
  function show(id) {
    document.querySelectorAll('.screen').forEach(el => el.hidden = el.id !== id);
    screen = id; document.body.classList.toggle('is-playing', id === 'quiz');
    window.scrollTo(0,0);
  }
  function confirmAction(title, text, yes, action, no = '取消') {
    $('confirm-title').textContent = title; $('confirm-text').textContent = text;
    $('confirm-yes').textContent = yes; $('confirm-no').textContent = no;
    pendingConfirm = action; $('confirm-dialog').showModal();
  }
  $('confirm-no').onclick = () => {pendingConfirm=null;$('confirm-dialog').close();};
  $('confirm-yes').onclick = () => {const action=pendingConfirm;pendingConfirm=null;$('confirm-dialog').close();action?.();};
  $('confirm-dialog').addEventListener('cancel',()=>{pendingConfirm=null;});
  $('home').onclick=()=>{
    if(busy)return;
    const leave=()=>{game.finish('已離開');goDart();};
    if(active())confirmAction('離開這一輪？','本輪進度將不保留。','確定離開',leave,'繼續挑戰');
    else goDart();
  };
  $('fullscreen').onclick=()=>{
    if(document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().catch(()=>{});
  };
  $('sound').onclick=()=>{
    soundEnabled=!soundEnabled;
    $('sound').textContent=soundEnabled?'♪':'♪̸';
    $('sound').setAttribute('aria-label',soundEnabled?'關閉音效':'開啟音效');
    $('sound').setAttribute('aria-pressed',String(soundEnabled));
    if(soundEnabled)tone();
  };
  function goDart() {
    if(busy)return;
    selected=null;$('flying-dart').hidden=true;$('impact').hidden=true;$('dart-shadow').hidden=true;
    $('dart-message').textContent='';$('arena').classList.remove('has-hit','throwing','aiming');
    $('hand-rig').style.transform='';$('hand-rig').hidden=false;
    drawBoard();show('dart-screen');$('arena').scrollTop=0;
  }
  function svg(tag,attrs,text) {
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v]of Object.entries(attrs))el.setAttribute(k,v);
    if(text!==undefined)el.textContent=text;return el;
  }
  function drawBoard() {
    const board=$('board');board.replaceChildren();$('book-key').replaceChildren();
    // A simple colourful wheel, with no dartboard rings or target markings.
    board.append(svg('circle',{cx:350,cy:356,r:338,fill:'#c5b9ee'}));
    board.append(svg('circle',{cx:350,cy:350,r:336,fill:'#fff',stroke:'#a99bd2','stroke-width':3}));
    const labels=svg('g',{});
    sectors.forEach((s,i)=>{
      const r=314,x1=350+r*Math.cos(s.start),y1=350+r*Math.sin(s.start),x2=350+r*Math.cos(s.end),y2=350+r*Math.sin(s.end);
      const path=svg('path',{d:`M350 350 L${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2} Z`,fill:colors[i],stroke:'#fff','stroke-width':5,class:'book-sector'});
      path.append(svg('title',{},s.book.title));board.append(path);
      const mid=(s.start+s.end)/2,tx=350+217*Math.cos(mid),ty=350+217*Math.sin(mid);
      const chars=Array.from(s.book.title),lines=[];
      while(chars.length)lines.push(chars.splice(0,4).join(''));
      const label=svg('text',{x:tx,y:ty-(lines.length-1)*12,'text-anchor':'middle',fill:'#314366','font-size':23,'font-weight':700});
      lines.forEach((line,j)=>label.append(svg('tspan',{x:tx,dy:j?26:0},line)));labels.append(label);
      const nx=350+107*Math.cos(mid),ny=350+107*Math.sin(mid);
      labels.append(svg('circle',{cx:nx,cy:ny,r:21,fill:'#fff',opacity:.75}));
      labels.append(svg('text',{x:nx,y:ny+7,'text-anchor':'middle',fill:'#3d4d70','font-size':20,'font-weight':700},String(i+1).padStart(2,'0')));
      const key=document.createElement('div'),n=document.createElement('b'),t=document.createElement('span');
      key.style.setProperty('--book-color',colors[i]);key.dataset.book=s.book.id;
      n.textContent=String(i+1).padStart(2,'0');t.textContent=s.book.title;key.append(n,t);$('book-key').append(key);
    });
    board.append(labels);
    board.append(svg('circle',{cx:350,cy:350,r:47,fill:'#fff',stroke:'#b9ace0','stroke-width':3}));
    board.append(svg('path',{d:'M321 333q14-6 29 4 15-10 29-4v34q-14-6-29 4-15-10-29-4z',fill:'#a7d8ff',stroke:'#5475aa','stroke-width':3,'stroke-linejoin':'round'}));
    board.append(svg('path',{d:'M350 338v32M328 343q9-2 16 3M328 351q9-2 16 3M357 346q8-5 15-3M357 354q8-5 15-3',fill:'none',stroke:'#5475aa','stroke-width':2.5,'stroke-linecap':'round'}));
  }
  $('reshuffle').onclick=()=>{if(busy)return;sectors=makeSectors(BOOKS);drawBoard();$('dart-message').textContent='圓盤已重新配置';};
  function beginGesture(e) {
    if(busy||gesture)return;
    if(e.pointerType==='mouse'&&e.button!==0)return;
    e.preventDefault();
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,time:performance.now()};$('hand-rig').setPointerCapture(e.pointerId);
    $('arena').classList.add('aiming');$('power-meter').hidden=false;
    tone(330,.06,.025);
  }
  $('hand-rig').addEventListener('pointerdown',beginGesture);
  $('hand-rig').addEventListener('pointermove',e=>{
    if(!gesture||gesture.id!==e.pointerId)return;
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
    const rect=$('board').getBoundingClientRect(),point=dartLanding(gesture,{x:e.clientX,y:e.clientY},rect.width,rect.height,performance.now()-gesture.time);
    const aim=$('aim-reticle');aim.hidden=false;
    aim.style.left=(50+point.x*314/700*100)+'%';aim.style.top=(50+point.y*314/700*100)+'%';
    aim.classList.toggle('outside',Math.hypot(point.x,point.y)>1);
    $('power-fill').style.height=Math.min(100,Math.max(0,-dy/rect.height*220))+'%';
    $('hand-rig').style.transform=`translate(${Math.max(-65,Math.min(65,dx*.25))}px,${Math.max(-48,Math.min(20,dy*.15))}px) rotate(${dx*.025}deg)`;
  });
  function clearGesture(){
    gesture=null;$('arena').classList.remove('aiming');$('aim-reticle').hidden=true;$('power-meter').hidden=true;
    $('hand-rig').style.transform='';
  }
  $('hand-rig').addEventListener('pointercancel',clearGesture);
  $('hand-rig').addEventListener('lostpointercapture',()=>{if(gesture)clearGesture();});
  $('hand-rig').addEventListener('pointerup',e=>{
    if(!gesture||gesture.id!==e.pointerId)return;
    const start={x:gesture.x,y:gesture.y},end={x:e.clientX,y:e.clientY},duration=performance.now()-gesture.time;clearGesture();
    if(end.y>start.y-20){$('dart-message').textContent='向前滑動飛鏢，再試一次。';return;}
    const rect=$('board').getBoundingClientRect();
    throwDart(dartLanding(start,end,rect.width,rect.height,duration));
  });
  // Keyboard access uses an oscillating aim point; touch play always uses the swipe.
  $('hand-rig').addEventListener('keydown',e=>{
    if(e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();if(busy)return;
    const a=performance.now()/700;throwDart({x:Math.cos(a)*.72,y:Math.sin(a)*.72});
  });
  function throwDart(point) {
    if(busy)return;busy=true;$('reshuffle').disabled=true;
    $('dart-message').textContent='';$('impact').hidden=true;$('dart-shadow').hidden=true;
    $('arena').classList.add('throwing');$('arena').classList.remove('has-hit');
    const tip=$('flying-dart'),arena=$('arena').getBoundingClientRect(),board=$('board').getBoundingClientRect(),held=$('held-dart').getBoundingClientRect();
    const target={x:board.left-arena.left+board.width*(.5+point.x*314/700),y:board.top-arena.top+board.height*(.5+point.y*314/700)};
    const from={x:held.left-arena.left+held.width*.45,y:held.top-arena.top+8};
    tip.hidden=false;$('hand-rig').classList.add('released');
    whoosh();
    const hit=hitSector(point.x,point.y,sectors);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,duration=reduced?100:780,started=performance.now();
    function flight(now){
      const t=Math.min(1,(now-started)/duration),p=1-Math.pow(1-t,1.7);
      tip.style.left=(from.x+(target.x-from.x)*p)+'px';
      tip.style.top=(from.y+(target.y-from.y)*p-(reduced?0:Math.sin(p*Math.PI)*82))+'px';
      tip.style.transform=`translateX(-50%) rotate(${-15+39*p+Math.sin(p*Math.PI)*7}deg) scale(${1.2*(1-p)+.36*p})`;
      if(t<1){requestAnimationFrame(flight);return;}
      impactSound(!!hit);
      if(hit){
        selected=hit.book;$('dart-message').textContent='命中！'+selected.title;$('arena').classList.add('has-hit');
        const index=sectors.indexOf(hit);$('board').querySelectorAll('.book-sector')[index].classList.add('hit-sector');
        [...$('book-key').children].forEach(el=>el.classList.toggle('hit-book',el.dataset.book===selected.id));
        for(const id of ['impact','dart-shadow']){
          $(id).style.left=(50+point.x*314/700*100)+'%';$(id).style.top=(50+point.y*314/700*100)+'%';$(id).hidden=false;
        }
        if(!reduced) $('board-frame').animate([{transform:'translate(0,0)'},{transform:'translate(2px,1px)'},{transform:'translate(-1px,-1px)'},{transform:'translate(0,0)'}],{duration:180});
        navigator.vibrate?.(35);
      }else{
        $('dart-message').textContent='落在盤外了，再投一次！';
        tip.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 75px'}],{duration:400,fill:'forwards'});
      }
      setTimeout(()=>{
        busy=false;$('reshuffle').disabled=false;$('arena').classList.remove('throwing');$('hand-rig').classList.remove('released');
        tip.getAnimations().forEach(a=>a.cancel());
        if(hit){$('ready-title').textContent=selected.title;$('ready-count').textContent=selected.questions.length;show('ready');}
        else{tip.hidden=true;$('hand-rig').style.transform='';}
      },hit?1450:650);
    }
    requestAnimationFrame(flight);
  }
  function whoosh(){noise(.27,.12,1800);}
  function impactSound(hit){tone(hit ? 880 : 330,.14,.065);if(hit)setTimeout(()=>tone(1174,.16,.05),90);}
  function noise(length,volume,cutoff){
    if(!soundEnabled)return;
    try{
      audioContext ||= new (window.AudioContext||window.webkitAudioContext)();audioContext.resume();
      const buffer=audioContext.createBuffer(1,audioContext.sampleRate*length,audioContext.sampleRate),data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.exp(-i/data.length*7);
      const source=audioContext.createBufferSource(),filter=audioContext.createBiquadFilter(),gain=audioContext.createGain();
      source.buffer=buffer;filter.type='lowpass';filter.frequency.value=cutoff;gain.gain.value=volume;
      source.connect(filter);filter.connect(gain);gain.connect(audioContext.destination);source.start();
    }catch(_){}
  }
  $('rethrow').onclick=()=>confirmAction('重新投鏢？','已選定的書籍將取消。','重新投鏢',goDart);
  $('start-round').onclick=()=>{
    if(!selected||active())return;
    game.start(selected);lastPhase=null;lastSecond=60;show('quiz');renderQuestion();updateGame();tone(660,.18);
  };
  function renderQuestion() {
    const q=game.question;$('quiz-book').textContent=game.book.title;
    $('question-number').textContent=`第 ${game.index+1} / ${game.questions.length} 題`;
    $('question').textContent=q.text;$('quadrants').replaceChildren();
    q.options.forEach((option,i)=>{
      const box=document.createElement('div');box.className='quadrant';box.style.setProperty('--quad',quadColors[i]);
      const letter=document.createElement('span');letter.className='letter';letter.textContent='ABCD'[i];
      const text=document.createElement('span');text.className='option';text.textContent=option;
      box.append(letter,text);$('quadrants').append(box);
    });
    $('answer-strip').hidden=true;
  }
  function actionButton(label,cls,fn) {const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=fn;return b;}
  function renderPhase() {
    const p=game.phase,actions=$('judge-actions');actions.replaceChildren();
    $('quadrants').classList.toggle('frozen',p==='frozen');
    $('score').textContent=game.score;
    if(p==='playing'){
      $('phase-hint').textContent='⚑ 舉旗就定格';
      actions.append(actionButton('⚑ 定格','primary',()=>{game.freeze();tone(420,.15);updateGame();}));
    }else if(p==='frozen'){
      $('phase-hint').textContent='全員定格 · 計時暫停';
      actions.append(actionButton('揭示答案','primary',()=>{game.reveal();updateGame();}));
    }else if(p==='revealed'){
      const q=game.question;
      [...$('quadrants').children].forEach((box,i)=>box.classList.add(i===q.answer?'correct':'incorrect'));
      $('answer-strip').textContent=`正解 ${'ABCD'[q.answer]}　`+(q.explanation?`解析／頁碼：${q.explanation}`:'');$('answer-strip').hidden=false;
      $('phase-hint').textContent='答錯區淘汰 · 計時暫停';
      actions.append(actionButton('答對 ＋1 ／ 下一題','primary',()=>judge(true)),actionButton('答錯 ／ 結束','secondary',()=>judge(false)));
    }
  }
  function judge(correct) {
    if(game.judge(correct)){
      tone(correct?780:180,.16);
      if(game.phase==='playing')renderQuestion();
      lastPhase=null;
    }
    updateGame();
  }
  function updateGame() {
    if(screen!=='quiz')return;
    game.tick();
    if(game.phase==='ended'){
      $('confirm-dialog').close();pendingConfirm=null;
      $('result-reason').textContent=game.reason;$('final-score').textContent=game.score;$('result-book').textContent=game.book.title;
      show('result');tone(240,.5);return;
    }
    const left=Math.ceil(game.remaining/1000);
    const paused=game.phase!=='playing';
    $('timer').replaceChildren(document.createTextNode(String(left)),Object.assign(document.createElement('small'),{textContent:paused?'暫停':'秒'}));
    $('timer').classList.toggle('paused',paused);
    $('timer').classList.toggle('urgent',!paused&&left<=10);$('time-fill').style.width=(game.remaining/600)+'%';
    if(!paused&&left!==lastSecond&&left<=5)tone(880,.08,.045);lastSecond=left;
    if(lastPhase!==game.phase){renderPhase();lastPhase=game.phase;}
  }
  $('eliminated').onclick=()=>confirmAction('三位選手已全數淘汰？','確認後結束本輪並保留目前得分。','結束本輪',()=>{game.tick();if(active())game.finish('選手全數淘汰');updateGame();},'繼續挑戰');
  $('again').onclick=()=>goDart();
  document.addEventListener('visibilitychange',updateGame);
  window.addEventListener('beforeunload',e=>{if(active()){e.preventDefault();e.returnValue='';}});
  setInterval(updateGame,80);
  goDart();
})();
