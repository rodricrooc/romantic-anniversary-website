// A 9-row, 10-column romantic demo puzzle.
const WORD_SIZE=10;
const WORD_ROWS=9;
const WORD_GRID=["ACMYGZYTVC","VLQSIKADFJ","XFAVORITEP","BNRTQOWBQY","SYCNOXNEUF","LIHPNADLMV","MPERSONRGB","NFSOUMNISA","JOKWKHEVER"];
const WORDS=[
 {word:'MY',row:0,col:2,dr:0,dc:1},
 {word:'FAVORITE',row:2,col:1,dr:0,dc:1},
 {word:'PERSON',row:6,col:1,dr:0,dc:1},
 {word:'EVER',row:8,col:6,dr:0,dc:1}
];
function wordPath(start,end){
 const r=Math.floor(start/WORD_SIZE),c=start%WORD_SIZE,er=Math.floor(end/WORD_SIZE),ec=end%WORD_SIZE;
 const dy=er-r,dx=ec-c;
 if(dx&&dy&&Math.abs(dx)!==Math.abs(dy))return [];
 const steps=Math.max(Math.abs(dx),Math.abs(dy)),dr=Math.sign(dy),dc=Math.sign(dx);
 return Array.from({length:steps+1},(_,i)=>(r+dr*i)*WORD_SIZE+c+dc*i);
}
function makeWordPuzzle(){
 return WORD_GRID.join('').split('');
}
function identifyWord(letters,path){
 const text=path.map(i=>letters[i]).join('');
 return WORDS.find(w=>{
  if(w.word!==text&&w.word!==[...text].reverse().join(''))return false;
  const start=w.row*WORD_SIZE+w.col,end=(w.row+(w.word.length-1)*w.dr)*WORD_SIZE+w.col+(w.word.length-1)*w.dc;
  return path.length===w.word.length&&((path[0]===start&&path.at(-1)===end)||(path[0]===end&&path.at(-1)===start));
 })?.word||null;
}
function setUpWordSearch(section){
 if(!section||section.dataset.ready)return;
 section.dataset.ready='true';
 const board=section.querySelector('.word-board'),grid=section.querySelector('.word-grid'),marks=section.querySelector('.word-marks'),status=section.querySelector('.word-status'),complete=section.querySelector('.word-complete');
 const letters=makeWordPuzzle(),found=new Map(),cells=[];
 let anchor=null,draft=null,gesture=null;
 const ns='http://www.w3.org/2000/svg';
 const reducedMotion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
 const sheet=section.querySelector('.word-sheet');
 const progressHearts=Array.from(section.querySelectorAll('.word-heart-progress'));
 const effects=document.createElement('div');
 effects.className='word-effects';effects.setAttribute('aria-hidden','true');board.append(effects);
 function play(node,keyframes,options){
  if(!reducedMotion()&&typeof node.animate==='function')return node.animate(keyframes,options);
 }
 function burst(path,celebrate=false){
  if(reducedMotion())return;
  const last=path.at(-1);
  const [x,y]=celebrate?[50,45]:[...point(last)];
  const count=celebrate?22:7;
  for(let i=0;i<count;i++){
   const heart=document.createElement('span');heart.className='word-particle';
   heart.textContent=i%3===0?'♥':'♡';
   const angle=2*Math.PI*i/count+(celebrate?.24:0);
   const distance=(celebrate?75:24)+(i%4)*10;
   heart.style.left=x+'%';heart.style.top=(y/90*100)+'%';
   heart.style.setProperty('--dx',Math.cos(angle)*distance+'px');
   heart.style.setProperty('--dy',Math.sin(angle)*distance-(celebrate?55:18)+'px');
   heart.style.setProperty('--spin',((i%2?1:-1)*(15+i*6))+'deg');
   heart.style.setProperty('--duration',(celebrate?1050+i%4*130:620+i%3*90)+'ms');
   heart.style.setProperty('--delay',(celebrate?i*24:i*12)+'ms');
   effects.append(heart);
   heart.addEventListener('animationend',()=>heart.remove(),{once:true});
   setTimeout(()=>heart.remove(),2200);
  }
 }
 function enter(){
  if(reducedMotion())return;
  sheet.classList.add('word-entered');
 }
 // Animate only once, and only when the actual card becomes visible.
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting)){enter();observer.disconnect();}
  },{threshold:0.2});
  observer.observe(sheet);
 }else enter();
 for(let i=0;i<letters.length;i++){
  const b=document.createElement('button');b.type='button';b.className='word-cell';b.dataset.index=i;b.tabIndex=i===0?0:-1;
  b.setAttribute('aria-label',letters[i]+', fila '+(Math.floor(i/WORD_SIZE)+1)+', columna '+(i%WORD_SIZE+1));b.setAttribute('aria-pressed','false');
  const span=document.createElement('span');span.textContent=letters[i];
  b.style.setProperty('--entry-delay',(Math.floor(i/WORD_SIZE)*32+(i%WORD_SIZE)*16)+'ms');
  b.append(span);grid.append(b);cells.push(b);
 }
 function focusCell(i){cells.forEach((cell,j)=>cell.tabIndex=i===j?0:-1);cells[i].focus({preventScroll:true});}
 function point(i){return [(i%WORD_SIZE+.5)*10,(Math.floor(i/WORD_SIZE)+.5)*10];}
 function stroke(path,kind,fresh=false){
  if(!path?.length)return;
  const [x1,y1]=point(path[0]),[x2,y2]=point(path[path.length-1]);
  const dx=x2-x1,dy=y2-y1,length=Math.hypot(dx,dy),radius=4.15;
  const ux=length?dx/length:1,uy=length?dy/length:0,nx=-uy*radius,ny=ux*radius;
  const a=[x1-ux*1.7,y1-uy*1.7],b=[x2+ux*1.7,y2+uy*1.7];
  function append(d,cls){const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('class',cls+(fresh?' marker-fresh':''));p.setAttribute('pathLength','1');marks.append(p);}
  if(kind!=='marker-draft')append('M'+x1+' '+y1+'L'+x2+' '+y2,'marker-fill');
  append('M'+(a[0]+nx)+' '+(a[1]+ny)+'L'+(b[0]+nx)+' '+(b[1]+ny)+'A'+radius+' '+radius+' 0 0 0 '+(b[0]-nx)+' '+(b[1]-ny)+'L'+(a[0]-nx)+' '+(a[1]-ny)+'A'+radius+' '+radius+' 0 0 0 '+(a[0]+nx)+' '+(a[1]+ny)+'Z',kind);
 }
 function draw(newWord=null){
  marks.replaceChildren();const used=new Set();
  for(const [word,path] of found){stroke(path,'marker-outline',word===newWord);path.forEach(i=>used.add(i));}
  if(draft?.length)stroke(draft,'marker-draft');else if(anchor!==null)stroke([anchor],'marker-draft');
  const selecting=new Set(draft||[]);
  cells.forEach((cell,i)=>{
   cell.setAttribute('aria-pressed',String(used.has(i)||i===anchor));
   cell.classList.toggle('word-selecting',selecting.has(i)||i===anchor);
  });
  progressHearts.forEach((heart,i)=>heart.classList.toggle('found',i<found.size));
  complete.hidden=found.size!==WORDS.length;
 }
 function finish(a,b){
  const path=wordPath(a,b),word=identifyWord(letters,path);
  anchor=null;draft=null;
  const fresh=word&&!found.has(word);
  if(fresh){found.set(word,path);status.textContent=found.size+' de '+WORDS.length+' palabras encontradas.'+(found.size===WORDS.length?' ¡Lo encontraste todo!':'');}
  else if(word)status.textContent='Ya encontraste esa palabra. '+found.size+' de '+WORDS.length+'.';
  else status.textContent='Sigue buscando. '+found.size+' de '+WORDS.length+' palabras encontradas.';
  draw(fresh?word:null);
  if(fresh){
   path.forEach((i,n)=>play(cells[i],[{scale:1},{scale:1.2},{scale:1}],{duration:370,delay:n*38,easing:'ease-out'}));
   const progress=progressHearts[found.size-1];
   if(progress)play(progress,[{transform:'scale(1)'},{transform:'scale(1.24)'},{transform:'scale(.96)'},{transform:'scale(1)'}],{duration:520,easing:'ease-out'});
   const finished=found.size===WORDS.length;
   burst(path,finished);
   if(finished){
    sheet.classList.add('word-celebrated');
    play(complete,[{opacity:0,transform:'translateY(12px) rotate(-1.5deg)'},{opacity:1,transform:'translateY(0) rotate(0)'}],{duration:740,easing:'cubic-bezier(.18,.8,.2,1)'});
   }
  }else if(!word){
   const attempt=path.length?path:[a,b];
   attempt.forEach(i=>play(cells[i],[{color:'#332821'},{color:'#ac7a80'},{color:'#332821'}],{duration:280}));
  }
 }
 function tap(i){if(anchor===null){anchor=i;draft=null;draw();}else if(anchor===i){anchor=null;draw();}else finish(anchor,i);}
 function at(x,y){
  const rect=board.getBoundingClientRect();
  if(x<rect.left||x>=rect.right||y<rect.top||y>=rect.bottom)return null;
  return Math.floor((y-rect.top)/rect.height*WORD_ROWS)*WORD_SIZE+Math.floor((x-rect.left)/rect.width*WORD_SIZE);
 }
 board.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  const i=at(e.clientX,e.clientY);if(i===null)return;
  e.preventDefault();focusCell(i);gesture={id:e.pointerId,start:i,end:i,moved:false};
  board.setPointerCapture(e.pointerId);
 });
 board.addEventListener('pointermove',e=>{
  if(gesture?.id!==e.pointerId)return;
  const i=at(e.clientX,e.clientY);if(i===null)return;
  if(i!==gesture.start)gesture.moved=true;
  if(gesture.moved){gesture.end=i;anchor=null;draft=wordPath(gesture.start,i);draw();}
 });
 board.addEventListener('pointerup',e=>{
  if(gesture?.id!==e.pointerId)return;
  const g=gesture;gesture=null;const end=at(e.clientX,e.clientY);
  if(end===null){draft=null;anchor=null;draw();return;}
  if(g.moved||end!==g.start)finish(g.start,end);else tap(g.start);
 });
 function cancel(){gesture=null;draft=null;anchor=null;draw();}
 board.addEventListener('pointercancel',cancel);
 board.addEventListener('lostpointercapture',()=>{if(gesture)cancel();});
 grid.addEventListener('click',e=>{const cell=e.target.closest('.word-cell');if(cell&&e.detail===0)tap(Number(cell.dataset.index));});
 grid.addEventListener('keydown',e=>{
  const cell=e.target.closest('.word-cell');if(!cell)return;
  const i=Number(cell.dataset.index),r=Math.floor(i/WORD_SIZE),c=i%WORD_SIZE;
  const moves={ArrowLeft:r*WORD_SIZE+Math.max(0,c-1),ArrowRight:r*WORD_SIZE+Math.min(WORD_SIZE-1,c+1),ArrowUp:Math.max(0,r-1)*WORD_SIZE+c,ArrowDown:Math.min(WORD_ROWS-1,r+1)*WORD_SIZE+c,Home:r*WORD_SIZE,End:r*WORD_SIZE+WORD_SIZE-1};
  if(Object.hasOwn(moves,e.key)){e.preventDefault();focusCell(moves[e.key]);}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancel();}
 });
 section.querySelector('.word-reset').addEventListener('click',()=>{found.clear();progressHearts.forEach(heart=>heart.getAnimations?.().forEach(a=>a.cancel()));effects.replaceChildren();sheet.classList.remove('word-celebrated');cells.forEach(cell=>cell.getAnimations?.().forEach(a=>a.cancel()));complete.getAnimations?.().forEach(a=>a.cancel());cancel();status.textContent='0 de 4 palabras encontradas.';focusCell(0);});
 draw();
}
