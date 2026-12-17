// A deterministic 10x10 puzzle, with touch, pointer and keyboard selection.
const WORD_SIZE=10;
const WORDS=[
 {word:'MI',row:0,col:2,dr:0,dc:1},
 {word:'PERSONA',row:2,col:1,dr:0,dc:1},
 {word:'FAVORITA',row:5,col:1,dr:0,dc:1},
 {word:'SIEMPRE',row:9,col:2,dr:0,dc:1}
];
function wordPath(start,end){
 const r=Math.floor(start/WORD_SIZE),c=start%WORD_SIZE,er=Math.floor(end/WORD_SIZE),ec=end%WORD_SIZE;
 const dy=er-r,dx=ec-c;
 if(dx&&dy&&Math.abs(dx)!==Math.abs(dy))return [];
 const steps=Math.max(Math.abs(dx),Math.abs(dy)),dr=Math.sign(dy),dc=Math.sign(dx);
 return Array.from({length:steps+1},(_,i)=>(r+dr*i)*WORD_SIZE+c+dc*i);
}
function makeWordPuzzle(){
 const filler='ACGZYTVCLQSIKADFBQWBNRTQOWBQYSYCNXNEUFLIHPNADLMVJOKWKHGVTRQPLZDUSXNV';
 const letters=Array.from({length:WORD_SIZE**2},(_,i)=>filler[(i*17+Math.floor(i/WORD_SIZE)*3)%filler.length]);
 for(const w of WORDS)for(let i=0;i<w.word.length;i++)letters[(w.row+i*w.dr)*WORD_SIZE+w.col+i*w.dc]=w.word[i];
 return letters;
}
function identifyWord(letters,path){
 const text=path.map(i=>letters[i]).join('');
 return WORDS.find(w=>w.word===text||w.word===[...text].reverse().join(''))?.word||null;
}
function setUpWordSearch(section){
 if(!section||section.dataset.ready)return;
 section.dataset.ready='true';
 const board=section.querySelector('.word-board'),grid=section.querySelector('.word-grid'),marks=section.querySelector('.word-marks'),status=section.querySelector('.word-status'),complete=section.querySelector('.word-complete');
 const letters=makeWordPuzzle(),found=new Map(),cells=[];
 let anchor=null,draft=null,gesture=null;
 const ns='http://www.w3.org/2000/svg';
 for(let i=0;i<letters.length;i++){
  const b=document.createElement('button');b.type='button';b.className='word-cell';b.dataset.index=i;b.tabIndex=i===0?0:-1;
  b.setAttribute('aria-label',letters[i]+', fila '+(Math.floor(i/10)+1)+', columna '+(i%10+1));b.setAttribute('aria-pressed','false');
  const span=document.createElement('span');span.textContent=letters[i];b.append(span);grid.append(b);cells.push(b);
 }
 function focusCell(i){cells.forEach((cell,j)=>cell.tabIndex=i===j?0:-1);cells[i].focus({preventScroll:true});}
 function point(i){return [(i%10+.5)*10,(Math.floor(i/10)+.5)*10];}
 function stroke(path,kind){
  if(!path?.length)return;
  const [x1,y1]=point(path[0]),[x2,y2]=point(path[path.length-1]);
  const dx=x2-x1,dy=y2-y1,length=Math.hypot(dx,dy),radius=4.15;
  const ux=length?dx/length:1,uy=length?dy/length:0,nx=-uy*radius,ny=ux*radius;
  const a=[x1-ux*1.7,y1-uy*1.7],b=[x2+ux*1.7,y2+uy*1.7];
  function append(d,cls){const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('class',cls);marks.append(p);}
  if(kind!=='marker-draft')append('M'+x1+' '+y1+'L'+x2+' '+y2,'marker-fill');
  append('M'+(a[0]+nx)+' '+(a[1]+ny)+'L'+(b[0]+nx)+' '+(b[1]+ny)+'A'+radius+' '+radius+' 0 0 0 '+(b[0]-nx)+' '+(b[1]-ny)+'L'+(a[0]-nx)+' '+(a[1]-ny)+'A'+radius+' '+radius+' 0 0 0 '+(a[0]+nx)+' '+(a[1]+ny)+'Z',kind);
 }
 function draw(){
  marks.replaceChildren();const used=new Set();
  for(const path of found.values()){stroke(path,'marker-outline');path.forEach(i=>used.add(i));}
  if(draft?.length)stroke(draft,'marker-draft');else if(anchor!==null)stroke([anchor],'marker-draft');
  cells.forEach((cell,i)=>cell.setAttribute('aria-pressed',String(used.has(i)||i===anchor)));
  section.querySelectorAll('[data-word]').forEach(item=>item.classList.toggle('found',found.has(item.dataset.word)));
  complete.hidden=found.size!==WORDS.length;
 }
 function finish(a,b){
  const path=wordPath(a,b),word=identifyWord(letters,path);
  anchor=null;draft=null;
  if(word&&!found.has(word)){found.set(word,path);status.textContent=found.size+' de '+WORDS.length+' palabras encontradas.'+(found.size===WORDS.length?' ¡Lo encontraste todo!':'');}
  else if(word)status.textContent='Ya encontraste esa palabra. '+found.size+' de '+WORDS.length+'.';
  else status.textContent='Intenta otra combinación. '+found.size+' de '+WORDS.length+' palabras encontradas.';
  draw();
 }
 function tap(i){if(anchor===null){anchor=i;draft=null;draw();}else if(anchor===i){anchor=null;draw();}else finish(anchor,i);}
 function at(x,y){
  const rect=board.getBoundingClientRect();
  if(x<rect.left||x>=rect.right||y<rect.top||y>=rect.bottom)return null;
  return Math.floor((y-rect.top)/rect.height*10)*10+Math.floor((x-rect.left)/rect.width*10);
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
  const i=Number(cell.dataset.index),r=Math.floor(i/10),c=i%10;
  const moves={ArrowLeft:r*10+Math.max(0,c-1),ArrowRight:r*10+Math.min(9,c+1),ArrowUp:Math.max(0,r-1)*10+c,ArrowDown:Math.min(9,r+1)*10+c,Home:r*10,End:r*10+9};
  if(Object.hasOwn(moves,e.key)){e.preventDefault();focusCell(moves[e.key]);}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancel();}
 });
 section.querySelector('.word-reset').addEventListener('click',()=>{found.clear();cancel();status.textContent='0 de 4 palabras encontradas.';focusCell(0);});
 draw();
}
