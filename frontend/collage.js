// Reversible staggered scrapbook. Each slot can be replaced by a personal photo.
const COLLAGE_WIDE=[[0.29,0.56,-0.2,-0.075,-7],[0.3,0.52,0.16,-0.11,7],[0.37,0.3,0.13,0.275,4],[0.24,0.33,-0.365,-0.29,-8],[0.28,0.27,-0.04,-0.34,5],[0.24,0.34,0.365,-0.3,8],[0.25,0.35,-0.36,0.08,6],[0.24,0.35,0.365,0.08,-6],[0.24,0.28,-0.36,0.33,-4],[0.25,0.29,-0.075,0.32,7],[0.24,0.28,0.36,0.335,-5],[0.23,0.33,0.005,0.075,-9]];
const COLLAGE_TALL=[[0.43,0.29,-0.21,-0.21,-7],[0.48,0.27,0.22,-0.09,7],[0.57,0.25,0.02,0.31,4],[0.3,0.18,-0.32,-0.37,-8],[0.38,0.2,0.03,-0.365,5],[0.27,0.22,0.34,-0.35,8],[0.3,0.24,-0.33,0.03,6],[0.37,0.2,0.29,0.13,-6],[0.3,0.22,-0.32,0.3,-4],[0.36,0.25,-0.02,0.07,7],[0.27,0.22,0.35,0.36,-5],[0.29,0.2,0.04,-0.16,-9]];
const COLLAGE_CLOCK=1.45+.09*(COLLAGE_WIDE.length-1);
function collageProgress(q,i) {
  const t=Math.max(0,Math.min(1,(q-.09*i)/1.45));
  return t<.5 ? 8*t**4 : 1-8*(1-t)**4;
}
function collagePose(w,h,i,q,mobile) {
  const U=Math.min(w,1.35*h),p=collageProgress(q,i);
  const [fw,fh,fx,fy,fr]=(mobile?COLLAGE_TALL:COLLAGE_WIDE)[i];
  const mix=(a,b)=>a+(b-a)*p;
  const angle=mix((i-5.5)*3.1+6*Math.sin(17*i),fr);
  const rad=angle*Math.PI/180,cos=Math.abs(Math.cos(rad)),sin=Math.abs(Math.sin(rad));
  let width=mix(.34*U,fw*w),height=mix(.415*U,fh*h);
  const margin=Math.min(8,w*.012,h*.018);
  let hw=(cos*width+sin*height)/2,hh=(sin*width+cos*height)/2;
  const fit=Math.min(1,(w/2-margin)/hw,(h/2-margin)/hh);
  width*=fit;height*=fit;hw*=fit;hh*=fit;
  const x=Math.max(-w/2+margin+hw,Math.min(w/2-margin-hw,mix(.004*U*(i-5.5),fx*w)));
  const y=Math.max(-h/2+margin+hh,Math.min(h/2-margin-hh,mix(0,fy*h)-.045*U*Math.sin(Math.PI*p)));
  return {p,width,height,x,y,angle};
}
// Video tiles keep their original photograph as a fallback and loading poster.
// They never start while stacked, hidden, paused or in reduced-motion mode.
function collageShouldPlay({ready,progress,visible,paused,reduced,hidden}) {
  return ready && progress >= .98 && visible && !paused && !reduced && !hidden;
}
function createCollageVideos(cards,signal) {
  const entries=[];
  for(const card of cards) {
    const src=card.dataset.video?.trim();
    const photo=card.querySelector('img');
    if(!src || !photo || card.classList.contains('collage-heart'))continue;
    const video=document.createElement('video');
    video.muted=true;video.defaultMuted=true;video.loop=true;video.playsInline=true;
    video.setAttribute('muted','');video.setAttribute('playsinline','');
    video.preload='none';video.poster=photo.getAttribute('src')||'';
    video.setAttribute('aria-label',card.dataset.videoLabel||photo.alt||'Recuerdo en video');
    video.tabIndex=-1;
    const item={card,video,src,wanted:false,pending:false,blocked:false,failed:false,manual:false};
    card.removeAttribute('aria-hidden');card.classList.add('has-video');
    card.append(video);
    video.addEventListener('playing',()=>{if(item.wanted||item.manual)card.classList.add('video-visible');else video.pause();},{signal});
    video.addEventListener('error',()=>{item.failed=true;card.classList.remove('video-visible','video-manual');video.hidden=true;},{signal});
    entries.push(item);
  }
  function load(item){if(!item.video.getAttribute('src'))item.video.src=item.src;}
  function stop(item,restore=true){
    item.wanted=false;item.blocked=false;item.video.pause();
    if(restore)item.card.classList.remove('video-visible');
  }
  return {
    sync(state){
      for(const item of entries){
        if(item.failed)continue;
        const {card,video}=item;
        const manual=state.reduced&&state.visible&&!state.hidden;
        if(manual!==item.manual){
          item.manual=manual;video.controls=manual;video.tabIndex=manual?0:-1;
          card.classList.toggle('video-manual',manual);
          if(manual){stop(item);load(item);}
          else stop(item);
        }
        if(manual)continue;
        const wanted=collageShouldPlay(state);
        if(!wanted){if(item.wanted||!video.paused)stop(item);continue;}
        item.wanted=true;
        if(item.pending||item.blocked||!video.paused)continue;
        load(item);item.pending=true;
        Promise.resolve(video.play()).catch(()=>{if(item.wanted)item.blocked=true;card.classList.remove('video-visible');}).finally(()=>{
          item.pending=false;
          if(!item.wanted&&!item.manual)video.pause();
        });
      }
    },
    retry(){for(const item of entries)item.blocked=false;},
    pause(){for(const item of entries){item.manual=false;item.video.controls=false;item.video.tabIndex=-1;item.card.classList.remove('video-manual');stop(item);}}
  };
}
function setUpCollage(section,motion) {
  if(!section)return;
  const stage=section.querySelector('.collage-stage'),board=section.querySelector('.collage-board'),cards=[...board.querySelectorAll('.collage-photo')],button=section.querySelector('.collage-pause');
  const events=new AbortController(),signal=events.signal;
  const on=(el,type,fn,opts={})=>el.addEventListener(type,fn,{...opts,signal});
  let frame=0,ready=false,paused=false,frozen=1,last=1,w=0,h=0,mobile=false;
  const videos=createCollageVideos(cards,signal);
  function syncVideos(){
    const rect=board.getBoundingClientRect();
    const visible=rect.height>0&&Math.min(innerHeight,rect.bottom)-Math.max(0,rect.top)>=rect.height*.6;
    videos.sync({ready,progress:last,visible,paused,reduced:motion.matches,hidden:document.hidden});
  }
  function render(){
    frame=0;
    if(!w||!h)return;
    const range=Math.max(1,section.offsetHeight-stage.offsetHeight);
    last=motion.matches||!ready?1:paused?frozen:Math.max(0,Math.min(1,-section.getBoundingClientRect().top/(range*.82)));
    cards.forEach((card,i)=>{
      const v=collagePose(w,h,i,last*COLLAGE_CLOCK,mobile);
      card.style.width=v.width+'px';card.style.height=v.height+'px';
      card.style.transform='translate(-50%,-50%) translate('+v.x+'px,'+v.y+'px) rotate('+v.angle+'deg)';
      card.style.boxShadow=card.classList.contains('collage-heart')?'none':'0 '+(6+5*v.p)+'px '+(18+8*v.p)+'px rgba(80,38,52,'+(.18+.01*v.p)+')';
      if(card.classList.contains('collage-polaroid'))card.style.paddingBottom=(6+Math.min(18,w*.018)*v.p)+'px';
      if(card.classList.contains('collage-heart')){card.style.setProperty('--base-opacity',1-v.p);card.style.setProperty('--heart-opacity',v.p);}
      if(card.classList.contains('collage-postcard')||card.classList.contains('collage-rounded'))card.style.borderRadius=(2+12*v.p)+'px';
      if(card.classList.contains('collage-oval'))card.style.borderRadius=(50*v.p)+'%';
    });
    syncVideos();
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(render);}
  function measure(){w=board.clientWidth;h=board.clientHeight;mobile=matchMedia('(max-width:650px) and (orientation:portrait)').matches;schedule();}
  function toggle(){
    frozen=last;paused=!paused;videos.retry();
    button.setAttribute('aria-pressed',String(paused));
    button.setAttribute('aria-label',paused?'Continuar animación del collage':'Pausar animación del collage');
    button.querySelector('path').setAttribute('d',paused?'M6 4l13 8-13 8Z':'M8 5v14M16 5v14');schedule();
  }
  function configure(){section.classList.toggle('is-animated',!motion.matches);button.hidden=motion.matches||!ready;measure();}
  on(window,'scroll',()=>{if(ready&&!motion.matches&&!paused){const r=section.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)schedule();}syncVideos();},{passive:true});
  on(window,'resize',measure);on(motion,'change',configure);on(button,'click',toggle);
  on(board,'keydown',e=>{if(e.target===board&&ready&&!motion.matches&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&(e.key===' '||e.key==='Enter')){e.preventDefault();toggle();}});
  on(window,'pageshow',measure);
  on(document,'visibilitychange',()=>{if(document.hidden)videos.pause();else schedule();});
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(measure):null;observer?.observe(board);
  on(window,'pagehide',e=>{videos.pause();cancelAnimationFrame(frame);frame=0;if(!e.persisted){events.abort();observer?.disconnect();}});
  configure();
  Promise.allSettled([...board.querySelectorAll('img')].map(img=>typeof img.decode==='function'?img.decode():Promise.resolve())).then(()=>{if(signal.aborted)return;ready=true;configure();measure();});
}
