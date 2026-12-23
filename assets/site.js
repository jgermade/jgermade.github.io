(function(){
  var root=document.documentElement, KEY='jg-theme';
  try{var s=localStorage.getItem(KEY); if(s) root.setAttribute('data-theme',s);}catch(e){}
  document.getElementById('theme').addEventListener('click',function(){
    var cur=root.getAttribute('data-theme');
    if(!cur){cur=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}
    var next=cur==='dark'?'light':'dark';
    root.setAttribute('data-theme',next);
    try{localStorage.setItem(KEY,next);}catch(e){}
  });

  // Full-height panels stacked with position:sticky. A panel rises with the scroll until it fills
  // the view, then stays put (it no longer moves with the scroll). After a short hold, the next one
  // rises over it while it fades and recedes. The fixed background follows the panel in front.
  var reduce=matchMedia('(prefers-reduced-motion: reduce)'), narrow=matchMedia('(max-width: 979px)');
  var panels=[].slice.call(document.querySelectorAll('.hero, .project'));
  var stage=document.getElementById('stage'), layers=[], current=-1, ticking=false;
  panels.forEach(function(el){
    var c=(el.getAttribute('data-bg')||'#888 #888').split(' '), l=document.createElement('div');
    l.className='layer'; l.style.setProperty('--c1',c[0]); l.style.setProperty('--c2',c[1]);
    stage.appendChild(l); layers.push(l);
  });
  // Header icons: one per project, built from the hero's list.
  var mini=document.getElementById('mini'), index=document.querySelector('.index'), top=document.querySelector('.top');
  var minis=[].slice.call(index.querySelectorAll('a')).map(function(a){
    var m=document.createElement('a'), im=a.querySelector('img'), name=a.querySelector('b').textContent;
    m.href=a.getAttribute('href'); m.title=name; m.setAttribute('aria-label',name);
    var i2=document.createElement('img'); i2.src=im.getAttribute('src'); i2.alt=''; m.appendChild(i2);
    mini.appendChild(m); return m;
  });
  var miniOn=-1;
  function header(shown){ document.documentElement.classList.toggle('minis',shown); }
  function mark(i){ // panel i is in front; the hero is panel 0
    var k=i-1; if(k===miniOn) return;
    if(miniOn>=0) minis[miniOn].classList.remove('on'), minis[miniOn].removeAttribute('aria-current');
    miniOn=k;
    if(k>=0){
      minis[k].classList.add('on'); minis[k].setAttribute('aria-current','true');
      // Where the row scrolls (phones), the one in view is always in its middle.
      var a=minis[k];
      if(mini.scrollWidth>mini.clientWidth) mini.scrollTo({left:a.offsetLeft-mini.clientWidth/2+a.offsetWidth/2,behavior:reduce.matches?'instant':'smooth'});
    }
  }
  // The background waits for the scroll to slow down on a project: crossing ten of them at once
  // must not start ten crossfades. A layer that has faded out is hidden by the CSS.
  var bgTimer=0;
  function background(){
    var l=layers[current], src=panels[current].getAttribute('data-bg-img');
    if(src && !l.firstChild){ var im=new Image(); im.alt=''; im.decoding='async'; im.src=src; l.appendChild(im); }
    layers.forEach(function(x){ x.classList.toggle('on',x===l); });
  }
  function show(i,shown){
    header(shown); mark(i);
    if(i===current) return;
    var first=current<0; current=i;
    clearTimeout(bgTimer);
    if(first) background(); else bgTimer=setTimeout(background,90);
  }
  // Screenshots of a panel form a deck: while the panel is pinned, each one rises with the scroll
  // and settles on top of the one before. Then the panel holds a moment, and only then the next
  // panel starts rising. The margin under each panel is that pinned scroll distance.
  var footer=document.querySelector('footer');
  var decks=panels.map(function(el){
    var m=el.querySelector('.media');
    if(!m) return [];
    // The WIP ribbon goes on a box around the shots, so it stays put when they move or scroll.
    var box=document.createElement('div'); box.className='media-box'+(m.classList.contains('has-ribbon')?' has-ribbon':'');
    m.parentNode.insertBefore(box,m); box.appendChild(m);
    var rib=m.querySelector(':scope > .ribbon'); if(rib) box.appendChild(rib);
    m.classList.remove('has-ribbon');
    var cards=[].slice.call(m.children);
    if(cards.length>1) m.classList.add('multi');
    return cards;
  });
  // In viewport heights: the scroll each card takes, how long a panel rests once its last card has
  // settled, and how much of the next panel's rise it takes to fade away. OFF: px between stacked cards.
  var STEP=0.55, REST=0.2, FADE=0.55, OFF=14;
  // Pinned panels and decks need the shots beside the text: wide screens only.
  function on(){ return !reduce.matches && !narrow.matches; }
  // The pinned scroll distance of each panel is a spacer after it, not a margin: a sticky panel
  // stays put only while its margin box fits above the end of <main>, so with margins the one
  // before the last would come loose before its last shot had risen.
  var spacers=panels.map(function(el){
    var sp=document.createElement('div'); sp.setAttribute('aria-hidden','true'); el.after(sp); return sp;
  });
  // Everything a frame needs, measured once per layout: where each panel starts in the page as if
  // nothing were pinned, its height, where it sticks, its pinned distance and where its shots start.
  // A frame then only needs scrollY; reading positions back would include the transforms it wrote.
  var geo=[], footY=0, indexEnd=0, vh=innerHeight;
  function layout(){
    var deck=on(), root=document.documentElement;
    vh=innerHeight;
    root.classList.toggle('deck',deck);
    root.classList.toggle('swipe',narrow.matches);
    var heights=panels.map(function(el){ return el.offsetHeight; });
    geo=panels.map(function(el,i){
      var g={h:heights[i],gap:0,stick:0,media:0,from:0,to:0};
      if(deck&&i){  // the hero scrolls normally
        g.gap=Math.round(vh*((Math.max(1,decks[i].length)-1)*STEP+REST));
        g.stick=Math.min(0,vh-g.h);  // a panel taller than the view sticks once its bottom reaches the bottom of the view
      }
      spacers[i].style.height=g.gap?g.gap+'px':'';
      el.style.top=deck&&i?g.stick+'px':'';
      if(!deck){
        el.style.transform=el.style.opacity=el.style.pointerEvents=el.style.visibility='';
        el.classList.remove('live');
        decks[i].forEach(function(c){ c.style.transform=c.style.zIndex=c.style.visibility=''; });
      }
      return g;
    });
    var y=scrollY;
    geo.forEach(function(g,i){
      g.y=(i?spacers[i-1].getBoundingClientRect().bottom:panels[0].getBoundingClientRect().top)+y;
      var box=panels[i].querySelector('.media-box');
      if(box) g.media=box.offsetTop+box.firstElementChild.offsetTop;
      // Where the contents start and end inside the panel.
      [].forEach.call(panels[i].children,function(c){
        g.from=g.to?Math.min(g.from,c.offsetTop):c.offsetTop; g.to=Math.max(g.to,c.offsetTop+c.offsetHeight);
      });
    });
    // The top of the next panel at which its contents reach this one's: by then this one has faded,
    // so two texts are never read one through the other.
    geo.forEach(function(g,i){
      if(i+1<geo.length) g.clear=Math.max(vh*0.2,g.stick+g.to-geo[i+1].from-vh*0.06);
    });
    footY=footer.getBoundingClientRect().top+y;
    indexEnd=index.getBoundingClientRect().bottom+y-top.offsetHeight;
  }
  function ramp(x){ x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); }
  function frame(){
    ticking=false;
    var y=scrollY, deck=on(), active=0, n=panels.length;
    var tops=geo.map(function(g,i){ return deck&&i?Math.max(g.stick,g.y-y):g.y-y; });
    for(var i=0;i<n;i++) if(tops[i]<=vh*0.5) active=i;
    show(active,y>indexEnd);
    if(!deck){
      // Narrow screens scroll normally; a panel only fades and rises a little as it comes in.
      if(!reduce.matches) panels.forEach(function(el,i){
        if(!i) return;
        var e=ramp((vh-tops[i])/(vh*0.35));
        el.style.opacity=e===1?'':String(0.2+0.8*e);
        el.style.transform=e===1?'':'translate3d(0,'+Math.round((1-e)*28)+'px,0)';
      });
      return;
    }
    panels.forEach(function(el,i){
      if(!i) return;
      var g=geo[i], at=(i+1<n?geo[i+1].y:footY)-y;
      // While the next panel rises it fades in, and this one fades and recedes out of its way.
      var e=0;
      if(i+1<n){ var start=Math.min(vh,g.clear+vh*FADE); e=ramp((start-at)/(start-g.clear)); }
      var a=i>1?ramp((vh-tops[i])/(vh*0.5)):1;
      // A panel already covered is taken out of the page, and only those in view or about to come
      // in get layers of their own. Otherwise they pile up under the last ones: over a hundred
      // full-screen layers at the end of the page.
      var gone=e===1, live=!gone&&tops[i]<vh*1.5;
      el.style.visibility=gone?'hidden':'';
      el.classList.toggle('live',live);
      if(!live){ el.style.opacity=gone?'0':''; el.style.transform=el.style.pointerEvents=''; return; }
      // deck
      var cards=decks[i];
      if(cards.length>1){
        var pinned=g.stick+g.h+g.gap-at; // scroll since it pinned
        var below=Math.max(vh-tops[i]-g.media+40,0);
        var ts=cards.map(function(c,k){
          return k?Math.min(1,Math.max(0,(pinned-(k-1)*vh*STEP)/(vh*STEP))):1;
        });
        cards.forEach(function(c,k){
          var t=ts[k], ease=1-Math.pow(1-t,3), depth=0;
          for(var j=k+1;j<cards.length;j++) depth+=ts[j];
          var dy=k?(1-ease)*below+k*OFF:0;
          c.style.zIndex=String(k+1);
          c.style.transform='translate3d(0,'+dy+'px,0) scale('+(1-0.05*depth)+')';
          c.style.visibility=(k&&t===0)?'hidden':'';
        });
      }
      var o=a*(1-e);
      el.style.opacity=o===1?'':String(o);
      el.style.transform=e?'scale('+(1-0.1*e)+')':'';
      el.style.pointerEvents=e>0.5?'none':'';
    });
  }
  function onScroll(){ if(!ticking){ ticking=true; requestAnimationFrame(frame); } }
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',function(){ layout(); onScroll(); });
  // Fonts, images or anything else that changes a panel's height moves all those after it.
  if(window.ResizeObserver){
    var ro=new ResizeObserver(function(){ layout(); onScroll(); });
    panels.concat(footer).forEach(function(el){ ro.observe(el); });
  }
  [reduce,narrow].forEach(function(q){ if(q.addEventListener) q.addEventListener('change',function(){ layout(); onScroll(); }); });
  // A link with a #project lands on it at once, with the layout settled; smooth scrolling is
  // turned on only after that, for clicks inside the page.
  var landed=-1;
  function land(){
    var t=location.hash&&document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if(!t||(landed>=0&&Math.abs(scrollY-landed)>2)) return;  // the reader has already moved on
    scrollTo({top:t.getBoundingClientRect().top+scrollY,behavior:'instant'}); landed=scrollY;
  }
  // Smooth only towards a project nearby: a far one would flash all those in between.
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href^="#"]');
    if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
    var t=document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
    var far=Math.abs(t?t.getBoundingClientRect().top:scrollY)>vh*4, root=document.documentElement;
    if(!far||!root.classList.contains('smooth')) return;
    root.classList.remove('smooth');
    setTimeout(function(){ root.classList.add('smooth'); },100);
  });
  // The other language's link lands on the project in front.
  [].slice.call(document.querySelectorAll('a.lang')).forEach(function(a){
    var base=a.getAttribute('href').split('#')[0];
    a.addEventListener('click',function(){
      var id=current>0&&panels[current].getAttribute('data-id');
      a.setAttribute('href',base+(id?'#'+id:''));
    });
  });
  layout(); land(); frame();
  addEventListener('load',function(){
    layout(); land(); frame();
    requestAnimationFrame(function(){ document.documentElement.classList.add('smooth'); });
  });

  // Tabs in code cards: click, or the arrow keys once a tab has the focus.
  document.querySelectorAll('[data-tabs]').forEach(function(card){
    var tabs=[].slice.call(card.querySelectorAll('[role=tab]'));
    function pick(t,focus){
      tabs.forEach(function(x){
        var on=x===t; x.setAttribute('aria-selected',on); x.tabIndex=on?0:-1;
        document.getElementById(x.getAttribute('aria-controls')).hidden=!on;
      });
      if(focus) t.focus();
    }
    tabs.forEach(function(t,i){
      t.addEventListener('click',function(){ pick(t); });
      t.addEventListener('keydown',function(e){
        var d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
        if(d){ pick(tabs[(i+d+tabs.length)%tabs.length],true); e.preventDefault(); }
      });
    });
  });

  // Lightbox: the shots of a project side by side, scroll-snapped one per screen. Arrows (keys or
  // buttons) move between them; a drag up or down closes it.
  var lb=document.getElementById('lb'), track=document.getElementById('lb-track'), count=document.getElementById('lb-count');
  var prevB=document.getElementById('lb-prev'), nextB=document.getElementById('lb-next'), n=0;
  function visible(fig){ // a themed figure holds a light and a dark image; take the one showing
    var imgs=[].slice.call(fig.querySelectorAll('img'));
    return imgs.filter(function(im){ return getComputedStyle(im).display!=='none'; })[0]||imgs[0];
  }
  function lbAt(){ return Math.round(track.scrollLeft/Math.max(1,track.clientWidth)); }
  function update(){ count.textContent=n>1?(lbAt()+1)+' / '+n:''; }
  function go(i,smooth){ track.scrollTo({left:i*track.clientWidth,behavior:smooth&&!reduce.matches?'smooth':'instant'}); }
  function step(d){ if(n>1) go((lbAt()+d+n)%n,true); }
  function open(fig){
    var scope=fig.closest('.project')||fig.parentNode, set=[].slice.call(scope.querySelectorAll('figure.shot'));
    track.textContent=''; n=set.length;
    set.forEach(function(f){
      var im=visible(f), fc=f.querySelector('figcaption'), slide=document.createElement('figure'), i2=document.createElement('img');
      slide.className='lb-slide'; i2.src=im.currentSrc||im.src; i2.alt=im.alt; i2.draggable=false; slide.appendChild(i2);
      var c=document.createElement('figcaption'); c.textContent=fc?fc.textContent:''; slide.appendChild(c);
      track.appendChild(slide);
    });
    prevB.hidden=nextB.hidden=n<2;
    track.style.transform=''; track.style.opacity=''; lb.style.removeProperty('--lb-dim');
    if(lb.showModal) lb.showModal();
    go(Math.max(0,set.indexOf(fig)),false); update();
  }
  document.querySelectorAll('.shot img').forEach(function(el){
    el.addEventListener('click',function(){ open(el.closest('figure')); });
  });
  track.addEventListener('scroll',update,{passive:true});
  prevB.addEventListener('click',function(){ step(-1); });
  nextB.addEventListener('click',function(){ step(1); });
  lb.addEventListener('keydown',function(e){
    if(e.key==='ArrowLeft'){ step(-1); e.preventDefault(); }
    else if(e.key==='ArrowRight'){ step(1); e.preventDefault(); }
  });
  // Drag up or down to close: the shots follow the pointer and fade; far enough, the dialog closes.
  var drag=null;
  track.addEventListener('pointerdown',function(e){
    if(e.button) return;
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,on:false};
  });
  track.addEventListener('pointermove',function(e){
    if(!drag||e.pointerId!==drag.id) return;
    var dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if(!drag.on){
      if(Math.abs(dy)<8||Math.abs(dy)<Math.abs(dx)*1.2) { if(Math.abs(dx)>8) drag=null; return; }
      drag.on=true; track.classList.add('dragging'); track.setPointerCapture(e.pointerId);
    }
    var f=Math.min(1,Math.abs(dy)/(innerHeight*0.4));
    track.style.transform='translate3d(0,'+dy+'px,0) scale('+(1-0.08*f)+')';
    track.style.opacity=String(1-0.5*f); lb.style.setProperty('--lb-dim',String(0.88*(1-0.7*f)));
  });
  function release(e){
    if(!drag||e.pointerId!==drag.id) return;
    var dy=e.clientY-drag.y, was=drag.on; drag=null;
    if(!was) return;
    track.classList.remove('dragging');
    if(Math.abs(dy)>Math.min(140,innerHeight*0.18)){
      track.style.transform='translate3d(0,'+(dy>0?1:-1)*innerHeight*0.6+'px,0) scale(.9)'; track.style.opacity='0';
      setTimeout(function(){ lb.close(); },reduce.matches?0:200);
    } else { track.style.transform=''; track.style.opacity=''; lb.style.removeProperty('--lb-dim'); }
  }
  track.addEventListener('pointerup',release); track.addEventListener('pointercancel',release);
  document.getElementById('lb-close').addEventListener('click',function(){lb.close();});
  lb.addEventListener('click',function(e){
    // a click outside the image (the dark margin of a slide) closes it too
    if(e.target===lb||e.target.classList.contains('lb-slide')) lb.close();
  });
})();
