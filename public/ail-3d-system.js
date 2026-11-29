(function(){
  var root=document.documentElement;
  root.classList.add('ail-3d-ready');

  function el(tag,cls,html){
    var n=document.createElement(tag);
    if(cls)n.className=cls;
    if(html)n.innerHTML=html;
    return n;
  }
  function emblem(){
    return el('span','a3-emblem','<i></i><i></i><i></i><i></i>');
  }
  function atlas(hero){
    var box=el('div','a3-atlas'+(hero?' a3-atlas--hero':''),
      '<div class="a3-stage">'+
        '<i class="a3-slab s1"></i><i class="a3-slab s2"></i><i class="a3-slab s3"></i>'+
      '</div>'+
      '<span class="a3-chip c1">Sourcing</span>'+
      '<span class="a3-chip c2">Support</span>'+
      '<span class="a3-chip c3">Supply</span>');
    box.setAttribute('aria-hidden','true');
    return box;
  }

  var pointerBound=false;
  function init(){
    var h1=document.querySelector('main h1')||document.querySelector('h1');
    if(h1 && !h1.querySelector('.a3-emblem')){
      var mark=emblem();
      mark.setAttribute('aria-hidden','true');
      h1.insertBefore(mark,h1.firstChild);
    }

    var heroPanel=document.querySelector('.hero-panel');
    if(heroPanel && !heroPanel.querySelector('.a3-atlas')){
      heroPanel.appendChild(atlas(true));
    } else {
      var host=document.querySelector('main .card')||document.querySelector('main')||document.getElementById('root');
      if(host && !host.querySelector('.a3-atlas')){
        if(getComputedStyle(host).position==='static')host.style.position='relative';
        host.appendChild(atlas(false));
      }
    }

    if(!pointerBound && matchMedia('(pointer:fine)').matches){
      pointerBound=true;
      document.addEventListener('pointermove',function(e){
        var t=e.target && e.target.closest ? e.target.closest('.a3-atlas,.a3-emblem') : null;
        if(!t)return;
        var r=t.getBoundingClientRect();
        var x=(e.clientX-r.left)/r.width-.5;
        t.style.setProperty('--a3-ry',(x*10).toFixed(2)+'deg');
      },{passive:true});
      document.addEventListener('pointerout',function(e){
        var t=e.target && e.target.closest ? e.target.closest('.a3-atlas,.a3-emblem') : null;
        if(t)t.style.setProperty('--a3-ry','0deg');
      },{passive:true});
    }
  }

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
  else init();
  setTimeout(init,600);
  var mount=document.getElementById('root');
  if(mount && window.MutationObserver){
    var tries=0;
    var obs=new MutationObserver(function(){
      init();
      if(++tries>8)obs.disconnect();
    });
    obs.observe(mount,{childList:true,subtree:true});
  }
})();
