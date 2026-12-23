(function(){
if(window.__rdm)return;window.__rdm=1;
var RM=false;try{RM=matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){}
var R=document.documentElement;
function qa(r,s){return Array.prototype.slice.call(r.querySelectorAll(s))}
/* ---- cabeçalho + parallax (leve) ---- */
var tk=0;function onS(){if(tk)return;tk=requestAnimationFrame(function(){tk=0;var y=window.scrollY||0;R.classList.toggle('rd-sc',y>8);if(!RM)R.style.setProperty('--rd-sy',Math.min(y,900))})}
addEventListener('scroll',onS,{passive:true});onS();
/* ---- dock: indicador deslizante ---- */
function dock(){var n=document.querySelector('.dock .in');if(!n)return;var ind=n.querySelector('.rd-ind');if(!ind){ind=document.createElement('span');ind.className='rd-ind';ind.setAttribute('aria-hidden','true');n.insertBefore(ind,n.firstChild)}
var a=n.querySelector('button[aria-current="page"]:not(.ctr)');if(!a){ind.style.opacity='0';return}
ind.style.opacity='1';ind.style.width=(a.offsetWidth+4)+'px';ind.style.transform='translateX('+(a.offsetLeft-2)+'px)'}
function dockWatch(){var n=document.querySelector('.dock .in');if(!n){return setTimeout(dockWatch,400)}dock();new MutationObserver(dock).observe(n,{attributes:true,subtree:true,attributeFilter:['aria-current']});addEventListener('resize',dock);setTimeout(dock,600);setTimeout(dock,1800)}
dockWatch();
if(RM){R.classList.add('rd-rm');return}
R.classList.add('rd-mo');
/* ---- ondulação ---- */
addEventListener('pointerdown',function(e){var t=e.target&&e.target.closest&&e.target.closest('.btn,.bt-chip,.h4-card,.h4-btn,.e2-home,.dock button');if(!t||t.classList.contains('ctr'))return;
var cs=getComputedStyle(t);if(cs.position==='static')t.style.position='relative';if(cs.overflow==='visible')t.style.overflow='hidden';
var b=t.getBoundingClientRect(),s=document.createElement('span');s.className='rd-rp';s.style.left=(e.clientX-b.left)+'px';s.style.top=(e.clientY-b.top)+'px';t.appendChild(s);setTimeout(function(){s.remove()},720)},{passive:true});
/* ---- entradas ---- */
var SEL='.ph,.spc,.kpi,.h4-top,.pm-hero,.h4-sh,.h4-card,.h4-md,.e2-home,.pv-fold,.bt-pbn,.h4-pc,.pm-steps,.pm-trust,.card,.row,.vb-r,.rn-day,.rn-hero,.mx-h,.mx-b,.mx-up,.rg,.od-g,.od-r,.seg,.h3k-h';
var rvd={},batch=0,bt=0;
var io=new IntersectionObserver(function(es){es.forEach(function(en){if(!en.isIntersecting)return;var e=en.target;io.unobserve(e);var d=Math.min(batch++,7)*70;clearTimeout(bt);bt=setTimeout(function(){batch=0},120);e.style.transitionDelay=d+'ms';e.classList.add('rd-in');count(e);setTimeout(function(){e.style.transitionDelay=''},d+900)})},{threshold:.06,rootMargin:'0px 0px -4% 0px'});
function pg(e){return e.closest('section[id^="pg-"]')}
function prep(root){if(!root||root.nodeType!==1)return;var l=(root.matches&&root.matches(SEL))?[root]:[];l=l.concat(qa(root,SEL));l.forEach(function(e){if(e.dataset.rv)return;if(e.parentElement&&e.parentElement.closest(SEL))return;e.dataset.rv='1';var p=pg(e);if(!p||rvd[p.id]||p.id==='pg-odd'&&false){e.classList.add('rd-in','rd-ns');return}e.classList.add('rd-pre');io.observe(e)})}
function arm(id){rvd[id]=false;setTimeout(function(){rvd[id]=true},1600)}
/* ---- contadores ---- */
function ease(t){return 1-Math.pow(1-t,3)}
function count(root){qa(root,'.rn-dots i,summary em i').forEach(function(d,i){d.style.setProperty('--k',i)});qa(root,'b').concat(root.tagName==='B'?[root]:[]).forEach(function(b){var f=b.firstChild,l=b.lastChild;if(!f||f.nodeType!==3||b.dataset.cn)return;var m=/^\s*(\d{1,3})(%?)\s*$/.exec(f.nodeValue);if(!m||(b.childNodes.length>1&&!(l.tagName==='SUP')))return;if(m[2]&&b.childNodes.length>1)return;if(b.closest('.rd-ns'))return;
var end=+m[1],sf=m[2]||'',txt=f.nodeValue;b.dataset.cn='1';var t0=performance.now()+250;f.nodeValue='0'+sf;
(function st(now){var p=Math.min(1,Math.max(0,(now-t0)/1100));f.nodeValue=String(Math.round(end*ease(p)))+sf;if(p<1)requestAnimationFrame(st);else f.nodeValue=txt})(performance.now());
setTimeout(function(){f.nodeValue=txt},1900)})}
/* ---- observar páginas ---- */
var mo=new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType===1&&!(n.classList&&(n.classList.contains('rd-rp')||n.classList.contains('rd-ind'))))prep(n)})})});
function boot(){var r=document.body;qa(r,'section[id^="pg-"]').forEach(function(s){});prep(r);mo.observe(r,{childList:true,subtree:true});arm('pg-inicio')}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
/* ---- navegação: repetir a entrada da página ---- */
var g=window.go;if(typeof g==='function'){window.go=go=function(p){var r=g.apply(this,arguments);try{var s=document.getElementById('pg-'+p);if(s){arm(s.id);qa(s,'[data-rv]').forEach(function(e){e.classList.remove('rd-in','rd-ns');e.classList.add('rd-pre');io.observe(e)});window.scrollTo(0,0)}}catch(x){}return r}}
/* ---- inclinação do herói (rato) ---- */
try{if(matchMedia('(hover:hover) and (pointer:fine)').matches){var th=null;document.addEventListener('pointermove',function(e){var h=e.target.closest&&e.target.closest('.pm-hero');if(!h){if(th){th.style.transform='';th=null}return}th=h;var b=h.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;h.style.transition='transform .12s';h.style.transform='perspective(900px) rotateY('+(x*5)+'deg) rotateX('+(-y*5)+'deg)'},{passive:true});document.addEventListener('pointerleave',function(){if(th){th.style.transform=''}},true)}}catch(e){}
})();
