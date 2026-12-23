(function(){
if(window.__rdi)return;window.__rdi=1;
var RM=false;try{RM=matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){}
function chip(){try{var bl=(D.bloqueados||[]).filter(function(s){return new Date(s.inicio).getTime()>Date.now()}),n=jogos.length+bl.length,t=jogos.concat(bl).filter(function(g){return dayKey(new Date(g.inicio))===dayKey(new Date())}).length;return n?n+(n>1?' jogos estudados':' jogo estudado')+(t&&t<n?' ('+t+' hoje)':t?' hoje':''):'Análises novas todos os dias às 8h'}catch(e){return 'Análises novas todos os dias'}}
function word(){var w='ODDSLAB',o='';for(var i=0;i<w.length;i++){o+=(i>=4?'<b':'<span')+' style="--i:'+i+'">'+w[i]+(i>=4?'</b>':'</span>')}return o}
function html(){
var P='pathLength="1"';
var pit='<svg viewBox="0 0 680 1050" aria-hidden="true"><rect x="40" y="40" width="600" height="970" rx="6" '+P+'/><path d="M40 525H640" '+P+'/><circle cx="340" cy="525" r="92" '+P+'/><rect x="190" y="40" width="300" height="150" '+P+'/><rect x="190" y="860" width="300" height="150" '+P+'/><rect x="265" y="40" width="150" height="58" '+P+'/><rect x="265" y="952" width="150" height="58" '+P+'/><path d="M268 190A92 92 0 0 0 412 190" '+P+'/><path d="M268 860A92 92 0 0 1 412 860" '+P+'/><circle class="sp" cx="340" cy="525" r="6"/></svg>';
var ball='<svg viewBox="-50 -50 100 100"><circle r="46" fill="#f4f1e8" stroke="#16201a" stroke-width="3"/><polygon points="0,-16 15,-5 9,13 -9,13 -15,-5" fill="#16201a"/><path d="M0 -16V-46M15 -5L44 -14M9 13L27 38M-9 13L-27 38M-15 -5L-44 -14" stroke="#16201a" stroke-width="3" fill="none"/></svg>';
var sp='';for(var i=0;i<14;i++){sp+='<s style="--a:'+(i*(360/14)+(i%2?6:-6))+'deg;--d:'+(70+(i*37)%60)+'px"></s>'}
return '<div class="rdw-bg"></div><div class="rdw-beam l"></div><div class="rdw-beam r"></div><div class="rdw-tw l"></div><div class="rdw-tw r"></div>'
+'<div class="rdw-pitch"><div class="rdw-pl"><i></i>'+pit+'</div></div>'
+'<svg class="rdw-ring" viewBox="-50 -50 100 100" aria-hidden="true"><ellipse rx="48" ry="16"/></svg><svg class="rdw-ring b" viewBox="-50 -50 100 100" aria-hidden="true"><ellipse rx="48" ry="16"/></svg><div class="rdw-sp">'+sp+'</div>'
+'<div class="rdw-ballw"><div class="rdw-bp"><div class="rdw-ball">'+ball+'</div><u class="rdw-bs"></u></div></div>'
+'<div class="rdw-c"><svg class="rdw-lg" viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="16" pathLength="1"/><path d="M16 42 26 30l8 7 14-17" pathLength="1"/></svg>'
+'<h1 class="rdw-w" aria-label="ODDSLAB">'+word()+'</h1><div class="rdw-ul"></div>'
+'<p class="rdw-t"><span><i>Palpites ficam para o café.</i></span><span><i>Aqui há números.</i></span></p></div>'
+'<div class="rdw-f"><span class="rdw-k"><i></i>'+chip()+'</span><span class="rdw-pr"><i></i></span><em class="rdw-h">Toca para entrar</em></div>';
}
var tm,t0=0,playing=false;
function realClose(then){clearTimeout(tm);playing=false;var el=document.getElementById('intro');if(!el||el.hidden){if(then)then();return}
el.classList.add('out');setTimeout(function(){el.hidden=true;el.className='intro';document.body.style.overflow='';try{renderInicio()}catch(e){}if(then)then()},640)}
function start(){var el=document.getElementById('intro'),wl=document.getElementById('wl');if(!el||!wl)return;
wl.innerHTML=html();el.className='intro h4w rdw';el.hidden=false;document.body.style.overflow='hidden';playing=true;t0=Date.now();
requestAnimationFrame(function(){requestAnimationFrame(function(){el.classList.add('on')})});
clearTimeout(tm);tm=setTimeout(function(){realClose()},RM?1400:5600)}
window.openSplash=openSplash=function(){start()};
window.closeSplash=closeSplash=function(then){var ev=window.event;var click=ev&&ev.type==='click';
if(playing&&!then){if(click&&Date.now()-t0>500){return realClose()}return}
return realClose(then)};
var it=document.getElementById('intro');if(it&&!it.hidden){start()}
})();
