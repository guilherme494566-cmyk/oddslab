(function(){
var KEY='olMeu1',tab='ap',form=false,legs=[],legStake='',draft={gid:'',m:'',o:'',s:'',free:'',q:'',cat:'todos'},lg={gid:'',m:'',o:'',q:'',cat:'todos'},confirmDel='',okOver=false;
function load(){try{var d=JSON.parse(localStorage.getItem(KEY)||'{}');d.bets=d.bets||[];d.lim=d.lim||{};d.pend=d.pend||{};return d}catch(e){return {bets:[],lim:{},pend:{}}}}
function save(d){try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}}
function buz(n){try{navigator.vibrate&&navigator.vibrate(n||10)}catch(e){}}
function eur(v,s){var a=Math.abs(v),t=a.toFixed(2).replace('.',',').replace(/,00$/,'');return (s&&v>0?'+':v<0?'−':'')+t+' €'}
function f2(n){return n.toFixed(2).replace('.',',')}
function T2(s){return new Date(s).getTime()}
function lst(){var a=Date.now()-72*36e5,b=Date.now()+10*864e5;try{return openList().filter(function(g){return T2(g.inicio)>a&&T2(g.inicio)<b}).sort(function(x,y){var ax=T2(x.inicio)>=Date.now()-3*36e5,ay=T2(y.inicio)>=Date.now()-3*36e5;if(ax!==ay)return ax?-1:1;return ax?T2(x.inicio)-T2(y.inicio):T2(y.inicio)-T2(x.inicio)})}catch(e){return []}}
function when(g){return (dayKey(new Date(g.inicio))===today?'Hoje':cap(dayLabel(g.inicio).split(',')[0]))+' '+hm(g.inicio)}
function sels(g){try{return markets(g).all}catch(e){return []}}
function pOf(gid,t){var g=byId(gid);if(!g)return 0;var s=sels(g).filter(function(x){return x.t===t})[0];return s?s.p:0}
/* ---------- períodos e limites ---------- */
function starts(){var n=new Date(),d=new Date(n.getFullYear(),n.getMonth(),n.getDate()),w=new Date(d);w.setDate(d.getDate()-((d.getDay()+6)%7));var m=new Date(n.getFullYear(),n.getMonth(),1);return {d:+d,w:+w,m:+m}}
function spent(d){var S=starts(),o={d:0,w:0,m:0};d.bets.forEach(function(b){if(b.r==='v')return;['d','w','m'].forEach(function(k){if(b.ts>=S[k])o[k]+=b.s})});return o}
function applyPend(d){var ch=false;Object.keys(d.pend).forEach(function(k){if(d.pend[k]&&Date.now()>=d.pend[k].at){d.lim[k]=d.pend[k].v;delete d.pend[k];ch=true}});if(ch)save(d)}
function setLim(d,k,v){var cur=d.lim[k];if(v==null||v!==v){v=null}
 if(cur==null&&v==null){delete d.pend[k];return}
 var up=(cur!=null)&&(v==null||v>cur);
 if(up){d.pend[k]={v:v,at:Date.now()+24*36e5}}else{d.lim[k]=v;delete d.pend[k]}
 save(d)}
function overBy(d,s){var sp=spent(d),L=d.lim,m=[];[['d','diário'],['w','semanal'],['m','mensal']].forEach(function(x){if(L[x[0]]!=null&&sp[x[0]]+s>L[x[0]])m.push(x[1])});return m}
/* ---------- estatísticas ---------- */
function stats(d){var L=d.bets.filter(function(b){return b.r==='w'||b.r==='l'}),st=0,lu=0,w=0;L.forEach(function(b){st+=b.s;if(b.r==='w'){w++;lu+=b.s*(b.o-1)}else lu-=b.s});
 var ult=d.bets.filter(function(b){return b.r!=='p'}).slice(0,12);
 return {n:L.length,w:w,st:st,lu:lu,roi:st?lu/st*100:0,acc:L.length?w/L.length*100:0,pend:d.bets.filter(function(b){return b.r==='p'}).length,ult:ult}}
function badge(d){try{var n=d.bets.filter(function(b){return b.r==='p'}).length;if(navigator.setAppBadge){n?navigator.setAppBadge(n):navigator.clearAppBadge()}}catch(e){}}
/* ---------- vistas ---------- */

function norm2(x){return String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
function gamePick(st,pre,freeOk){
 var g=st.gid&&st.gid!=='__livre'&&byId(st.gid);
 if(g)return '<div class="mb-sel"><div><small>'+flag(g.pais)+esc(g.liga)+' · '+when(g)+'</small><b>'+esc(g.casa)+' – '+esc(g.fora)+'</b></div><button type="button" class="mb-x" data-mbsw="'+pre+'">Trocar</button></div>';
 if(st.gid==='__livre')return '<div class="mb-sel"><div><small>Jogo que não estudámos</small><b>Outro jogo</b></div><button type="button" class="mb-x" data-mbsw="'+pre+'">Trocar</button></div>';
 var q=norm2(st.q),L=lst().filter(function(x){return !q||norm2(x.casa+' '+x.fora+' '+x.liga).indexOf(q)>=0}),used={};
 (pre==='l'?legs:[]).forEach(function(l){used[l.gid]=1});
 var h='<label class="mb-s"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" data-mbq="'+pre+'" placeholder="Procurar equipa ou liga" value="'+esc(st.q||'')+'" autocomplete="off"></label><div class="mb-gl">';
 if(freeOk)h+='<button type="button" class="mb-g mb-free" data-mbg="'+pre+'" data-id="__livre"><b>Outro jogo (escrever)</b><small>Para um jogo da tua casa que não está aqui</small></button>';
 var last='';
 L.forEach(function(x){var d=T2(x.inicio)<Date.now()-3*36e5?'Já jogados':(dayKey(new Date(x.inicio))===today?'Hoje':cap(dayLabel(x.inicio).split(',')[0]));if(d!==last){h+='<div class="mb-gh">'+d+'</div>';last=d}
  h+='<button type="button" class="mb-g'+(used[x.id]?' used':'')+'" data-mbg="'+pre+'" data-id="'+esc(x.id)+'"><small>'+flag(x.pais)+esc(x.liga)+' · '+hm(x.inicio)+'</small><b>'+esc(x.casa)+' – '+esc(x.fora)+'</b>'+(used[x.id]?'<small>Já está na múltipla</small>':'')+'</button>'});
 if(!L.length)h+='<div class="mb-empty">'+(q?'Nenhum jogo com «'+esc(st.q)+'».':'De momento não há jogos na lista.')+(freeOk?' Usa «Outro jogo» para registares a tua aposta na mesma.':' ')+'</div>';
 return h+'</div>'}
function mkPick(st,pre){
 var g=byId(st.gid);if(!g)return '';var M;try{M=markets(g)}catch(e){return ''}
 var cats=[['todos','Todos']].concat((typeof MCAT!=='undefined'?MCAT:[]).filter(function(c){return M.G.some(function(x){return x.cat===c[0]})})),c=st.cat||'todos';
 var h='<div class="mb-gh">Escolhe a aposta</div><div class="seg mb-cats" role="group">'+cats.map(function(k){return '<button type="button" data-mbcat="'+pre+'" data-c="'+k[0]+'" aria-pressed="'+(k[0]===c)+'">'+esc(k[1])+'</button>'}).join('')+'</div><div class="mb-ml">';
 M.G.forEach(function(gr){if(c!=='todos'&&gr.cat!==c)return;gr.sel.forEach(function(x){h+='<button type="button" class="mb-mk'+(x.t===st.m?' on':'')+'" data-mbm="'+pre+'" data-t="'+esc(x.t)+'"><span>'+esc(x.t)+'</span><b class="m">'+Math.round(x.p*100)+'%</b></button>'})});
 return h+'</div>'}
function vApostas(d){
 var S=stats(d),h='';
 h+='<section class="mb-hero card"><div class="mb-big"><b class="'+(S.lu>=0?'mb-pos':'mb-neg')+'">'+(S.n?eur(S.lu,1):'0 €')+'</b><span>lucro nas apostas liquidadas</span></div>'
 +'<div class="mb-k"><div><small>Acerto</small><b>'+(S.n?Math.round(S.acc)+'%':'–')+'</b></div><div><small>Retorno (ROI)</small><b>'+(S.st?(S.roi>0?'+':'')+Math.round(S.roi)+'%':'–')+'</b></div><div><small>Em aberto</small><b>'+S.pend+'</b></div></div>'
 +(S.ult.length?'<div class="mb-dots" aria-label="Últimas apostas">'+S.ult.map(function(b){return '<i class="'+b.r+'"></i>'}).join('')+'</div>':'')+'</section>';
 h+='<div class="mb-act"><button type="button" class="btn acc" data-mb="novo">'+(form?'Fechar':'Registar aposta')+'</button><button type="button" class="btn ghost'+(S.n?'':' off')+'" data-mb="share">Partilhar resumo</button></div>';
 if(form)h+=vForm(d);
 if(!d.bets.length)h+='<div class="mb-empty card">Ainda não registaste nenhuma aposta. Toca em «Registar aposta», escolhe o jogo, escreve a odd da casa e quanto apostaste. A app calcula o teu lucro, o teu acerto e vigia os teus limites.</div>';
 d.bets.forEach(function(b){h+=vBet(b)});
 return h}
function vForm(d){
 var g=draft.gid&&draft.gid!=='__livre'&&byId(draft.gid),p=g&&draft.m?pOf(draft.gid,draft.m):0,o=num(draft.o),s=num(draft.s),v=(p&&o>1)?vbVerdict(p,o):null;
 var h='<div class="mb-f card"><b class="mb-t">1. Jogo</b>'+gamePick(draft,'f',true);
 if(draft.gid==='__livre')h+='<label>Jogo e aposta<input data-mbf="free" type="text" placeholder="Ex.: Porto – Benfica, mais de 1,5 golos" value="'+esc(draft.free)+'"></label>';
 else if(g)h+=mkPick(draft,'f');
 if(draft.gid&&(draft.gid==='__livre'||draft.m)){
  h+='<b class="mb-t">2. Odd e valor</b><div class="mb-r2"><label>Odd da casa<input data-mbf="o" inputmode="decimal" placeholder="1,65" value="'+esc(draft.o)+'"></label><label>Apostei (€)<input data-mbf="s" inputmode="decimal" placeholder="10" value="'+esc(draft.s)+'"></label></div>';
  if(v)h+='<div class="mb-vd '+v.k+'"><b>'+v.t+' '+(v.e>=0?'+':'')+Math.round(v.e*100)+'%</b><span>'+v.d+'</span></div>';
  var okAdd=(draft.gid==='__livre'?draft.free.trim().length>2:(g&&draft.m))&&o>1&&s>0;
  if(okAdd){var ov=overBy(d,s);if(ov.length)h+='<div class="mb-warn red">Esta aposta passa o teu limite '+ov.join(' e ')+'. Pensa se queres mesmo apostar isto.</div>'}
  h+='<button type="button" class="btn acc'+(okAdd?'':' off')+'" data-mb="add">'+(okAdd&&overBy(d,s).length&&!okOver?'Registar mesmo assim':'Guardar aposta')+'</button>'}
 return h+'</div>'}
function vBet(b){
 var au='',cl=b.r==='w'?'w':b.r==='l'?'l':'',tx=b.r==='w'?'Ganha':b.r==='l'?'Perdida':b.r==='v'?'Anulada':'Em aberto';
 if(b.r==='p'&&b.gid){var hh=(D.historico||[]).filter(function(x){return x.tipo==='escolha'&&x.id===b.gid&&x.aposta===b.m&&(x.resultado==='won'||x.resultado==='lost')})[0];if(hh)au='<div class="mb-vd"><b>O nosso registo diz: '+(hh.resultado==='won'?'ganha':'perdida')+(hh.placar?' ('+esc(hh.placar)+')':'')+'</b><button type="button" class="mb-x" data-mb="set" data-id="'+b.id+'" data-r="'+(hh.resultado==='won'?'w':'l')+'">Aplicar a esta aposta</button></div>'}
 var ret=b.r==='w'?eur(b.s*(b.o-1),1):b.r==='l'?eur(-b.s,0):b.r==='v'?'0 €':'+'+eur(b.s*(b.o-1)).replace('−','');
 return '<article class="mb-b card"><div class="mb-bh"><div><b>'+esc(b.g)+'</b><br><small>'+esc(b.m)+'</small></div><span class="mb-st '+cl+'">'+tx+'</span></div>'
 +'<div class="mb-m"><span>Odd '+f2(b.o)+'</span><span>'+eur(b.s)+'</span><span class="'+(b.r==='w'?'mb-pos':b.r==='l'?'mb-neg':'')+'">'+(b.r==='p'?'Pode dar '+ret:ret)+'</span></div>'+au
 +(b.r==='p'?'<div class="mb-ba"><button type="button" class="g" data-mb="set" data-id="'+b.id+'" data-r="w">Ganhei</button><button type="button" class="p" data-mb="set" data-id="'+b.id+'" data-r="l">Perdi</button><button type="button" data-mb="set" data-id="'+b.id+'" data-r="v">Anulada</button></div>':'<div class="mb-ba"><button type="button" data-mb="set" data-id="'+b.id+'" data-r="p">Reabrir</button></div>')
 +'<button type="button" class="mb-x" data-mb="del" data-id="'+b.id+'">'+(confirmDel===b.id?'Toca outra vez para apagar':'Apagar')+'</button></article>'}
function vMulti(d){
 var g=lg.gid&&byId(lg.gid),o=num(lg.o);
 var h='<div class="mb-f card"><b class="mb-t">Juntar um jogo</b>'+gamePick(lg,'l',false);
 if(g)h+=mkPick(lg,'l');
 if(g&&lg.m)h+='<label>Odd da casa<input data-mbl="o" inputmode="decimal" placeholder="1,65" value="'+esc(lg.o)+'"></label><button type="button" class="btn acc'+(o>1?'':' off')+'" data-mb="addleg">Juntar à múltipla</button>';
 h+='</div>';
 if(!legs.length)return h+'<div class="mb-empty card">Junta aqui os jogos da tua múltipla com a odd que a casa paga em cada um. Dizemos-te a probabilidade de sair, a odd justa e se compensa. Só um mercado por jogo, porque no mesmo jogo os resultados dependem uns dos outros.</div>';
 var P=1,O=1;legs.forEach(function(l,i){P*=l.p;O*=l.o;var v=vbVerdict(l.p,l.o);
  h+='<div class="mb-lg card"><div><b>'+esc(l.n)+'</b><button type="button" class="mb-x" data-mb="rmleg" data-i="'+i+'">Tirar</button></div><small>'+esc(l.m)+' · nós '+Math.round(l.p*100)+'% · casa '+f2(l.o)+'</small>'
  +(l.o<1.3?'<div class="mb-warn">Odd muito baixa: quase não acrescenta e custa-te probabilidade.</div>':'')+(v?'<div class="mb-vd '+v.k+'"><b>'+v.t+' '+(v.e>=0?'+':'')+Math.round(v.e*100)+'%</b></div>':'')+'</div>'});
 var vt=vbVerdict(P,O),s=num(legStake);
 h+='<section class="mb-tot card"><div class="mb-m"><span>Odd total '+f2(O)+'</span><span>Sai em '+(P*100).toFixed(P<.1?1:0).replace('.',',')+'%</span></div><small>Odd justa '+f2(1/P)+' · '+legs.length+' jogos</small>'
 +(vt?'<div class="mb-vd '+vt.k+'"><b>'+vt.t+' '+(vt.e>=0?'+':'')+Math.round(vt.e*100)+'%</b><span>'+vt.d+(legs.length>1?' Assumimos que os jogos são independentes.':'')+'</span></div>':'')
 +'<label class="mb-f" style="padding:0;border:0;background:none"><label>Quanto vais apostar (€)<input data-mbl="s" inputmode="decimal" placeholder="10" value="'+esc(legStake)+'"></label></label>'
 +(s>0?'<div class="mb-m"><span>Retorno '+eur(s*O)+'</span><span class="mb-pos">Lucro '+eur(s*(O-1),1)+'</span></div>':'')
 +'<div class="mb-act" style="margin:0"><button type="button" class="btn acc'+(s>0?'':' off')+'" data-mb="savemu">Guardar no boletim</button><button type="button" class="btn ghost" data-mb="clrmu">Limpar</button></div></section>';
 return h}
function vLimites(d){
 var sp=spent(d),h='<div class="mb-warn" style="margin-bottom:12px">Estes limites vigiam o que registas aqui. Os limites oficiais define-os na tua casa de apostas.</div>';
 [['d','Limite diário'],['w','Limite semanal'],['m','Limite mensal']].forEach(function(x){
  var k=x[0],L=d.lim[k],pe=d.pend[k],u=spent(d)[k],pc=L?Math.min(100,u/L*100):0,cl=!L?'':u>L?'o':u>=L*.8?'w':'';
  h+='<div class="mb-lg card"><div><b>'+x[1]+'</b><span class="m">'+eur(u)+(L!=null?' de '+eur(L):'')+'</span></div>'
  +(L!=null?'<div class="mb-bar '+cl+'"><i style="width:'+pc+'%"></i></div>':'')
  +'<label class="mb-f" style="padding:0;border:0;background:none"><label>Limite em € (vazio = sem limite)<input data-mbc="'+k+'" inputmode="decimal" placeholder="Sem limite" value="'+(L!=null?String(L).replace('.',','):'')+'"></label></label>'
  +(pe?'<small>Aumento para '+(pe.v==null?'sem limite':eur(pe.v))+' só entra em vigor a '+new Date(pe.at).toLocaleString('pt-PT',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+'.</small>':'<small>Baixar o limite vale logo. Aumentar demora 24 horas, para não decidires a quente.</small>')
  +(L!=null&&u>L?'<div class="mb-warn red">Passaste este limite. Faz uma pausa.</div>':L!=null&&u>=L*.8?'<div class="mb-warn">Estás perto do limite.</div>':'')+'</div>'});
 h+='<div class="mb-help card"><b>Se o jogo te está a afetar</b><br>Fala com o ICAD ou pede a autoexclusão ao SRIJ, que vale para todas as casas licenciadas em Portugal. Podes também fazer uma pausa nas tuas casas de apostas. Apostar é para quem tem 18 anos ou mais e nunca é uma forma de ganhar dinheiro garantido.</div>';
 return h}
function render(){var el=document.getElementById('mbBody');if(!el)return;var d=load();applyPend(d);badge(d);
 var y=window.scrollY||0,h0=el.offsetHeight;el.style.minHeight=h0+'px';el.innerHTML=tab==='ap'?vApostas(d):tab==='mu'?vMulti(d):vLimites(d);window.scrollTo(0,y);
 document.querySelectorAll('[data-mbt]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.mbt===tab?'true':'false')});
 requestAnimationFrame(function(){window.scrollTo(0,y);setTimeout(function(){el.style.minHeight=''},350)});var n=document.getElementById('mbNow');if(n){var S=stats(d);n.textContent=S.pend?S.pend+(S.pend>1?' em aberto':' em aberto'):''}}
/* ---------- partilha ---------- */
function share(){var d=load(),S=stats(d);if(!S.n)return;var W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;var x=c.getContext('2d');
 var f='700 "Barlow Condensed","Roboto Condensed","Liberation Sans Narrow",Arial Narrow,sans-serif',sn='600 34px system-ui,sans-serif';
 x.fillStyle='#060807';x.fillRect(0,0,W,H);for(var i=0;i<14;i++){x.fillStyle=i%2?'rgba(56,138,90,.10)':'rgba(30,88,58,.06)';x.fillRect(0,H*0.48+i*62,W,62)}
 x.strokeStyle='rgba(233,242,234,.16)';x.lineWidth=4;x.strokeRect(70,H*0.56,W-140,H*0.36);x.beginPath();x.moveTo(70,H*0.74);x.lineTo(W-70,H*0.74);x.stroke();x.beginPath();x.arc(W/2,H*0.74,110,0,7);x.stroke();
 x.fillStyle='#f3f5f1';x.font='700 64px '+f.split('700 ')[1];x.textBaseline='alphabetic';x.fillText('ODDS',80,130);var w=x.measureText('ODDS').width;x.fillStyle='#f5be3c';x.fillText('LAB',80+w,130);
 x.fillStyle='#b8c1ba';x.font=sn;x.fillText('O meu boletim',80,200);
 x.fillStyle=S.lu>=0?'#39d98a':'#ff5f5f';x.font='700 300px '+f.split('700 ')[1];x.fillText(eur(S.lu,1),70,560);
 x.fillStyle='#b8c1ba';x.font=sn;x.fillText('lucro em '+S.n+(S.n>1?' apostas liquidadas':' aposta liquidada'),80,640);
 var K=[['Acerto',Math.round(S.acc)+'%'],['Retorno',(S.roi>0?'+':'')+Math.round(S.roi)+'%'],['Ganhas',S.w+' de '+S.n]];
 K.forEach(function(k,i){var X=80+i*320;x.fillStyle='#7f8b83';x.font='600 30px system-ui,sans-serif';x.fillText(k[0],X,760);x.fillStyle='#f3f5f1';x.font='700 110px '+f.split('700 ')[1];x.fillText(k[1],X,870)});
 S.ult.slice(0,12).forEach(function(b,i){x.fillStyle=b.r==='w'?'#39d98a':b.r==='l'?'#ff5f5f':'#7f8b83';x.fillRect(80+i*60,930,44,44)});
 x.fillStyle='#7f8b83';x.font='500 28px system-ui,sans-serif';x.fillText('Registo pessoal, feito à mão. Estimativas, não certezas. 18+',80,H-90);x.fillText('oddslab-weld.vercel.app',80,H-48);
 c.toBlob(function(bl){if(!bl)return;var file;try{file=new File([bl],'oddslab-boletim.png',{type:'image/png'})}catch(e){}
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})){navigator.share({files:[file],title:'O meu boletim ODDSLAB'}).catch(function(){})}
  else{var u=URL.createObjectURL(bl),o=document.createElement('div');o.className='mb-ov';o.innerHTML='<img alt="Resumo do boletim" src="'+u+'"><p>Mantém o dedo na imagem para guardar ou partilhar.</p><button type="button" class="btn acc" id="mbOvX">Fechar</button>';document.body.appendChild(o);o.addEventListener('click',function(e){if(e.target.id==='mbOvX'||e.target===o){o.remove();URL.revokeObjectURL(u)}})}},'image/png')}
/* ---------- eventos ---------- */
document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-mbt],[data-mb],[data-mbg],[data-mbm],[data-mbsw],[data-mbcat]');if(!t||!document.getElementById('pg-meu')||document.getElementById('pg-meu').hidden)return;
 if(t.dataset.mbt){tab=t.dataset.mbt;render();return}
 var st=function(k){return k==='f'?draft:lg};
 if(t.dataset.mbg){var S1=st(t.dataset.mbg);S1.gid=t.dataset.id;S1.m='';S1.cat='todos';S1.q='';okOver=false;buz(6);render();return}
 if(t.dataset.mbm){st(t.dataset.mbm).m=t.dataset.t;okOver=false;buz(6);render();return}
 if(t.dataset.mbsw){var S2=st(t.dataset.mbsw);S2.gid='';S2.m='';S2.q='';render();return}
 if(t.dataset.mbcat){st(t.dataset.mbcat).cat=t.dataset.c;render();return}
 var a=t.dataset.mb,d=load();
 if(a==='novo'){form=!form;render();if(form)setTimeout(function(){var f=document.querySelector('#pg-meu .mb-f');if(f)f.scrollIntoView({behavior:'smooth',block:'start'})},60);return}
 if(a==='share'){share();return}
 if(a==='add'){var g=draft.gid==='__livre'?null:byId(draft.gid),o=num(draft.o),s=num(draft.s);if(!((draft.gid==='__livre'?draft.free.trim().length>2:(g&&draft.m))&&o>1&&s>0))return;var ov=overBy(d,s);if(ov.length&&!okOver){okOver=true;render();return}
  d.bets.unshift({id:'b'+Date.now().toString(36),ts:Date.now(),g:g?g.casa+' – '+g.fora:draft.free.trim(),gid:g?g.id:'',m:g?draft.m:'Aposta livre',o:o,s:s,r:'p'});save(d);draft={gid:'',m:'',o:'',s:'',free:'',q:'',cat:'todos'};okOver=false;form=false;buz(14);render();return}
 if(a==='set'){d.bets.forEach(function(b){if(b.id===t.dataset.id)b.r=t.dataset.r});save(d);buz(10);render();return}
 if(a==='del'){if(confirmDel===t.dataset.id){d.bets=d.bets.filter(function(b){return b.id!==t.dataset.id});save(d);confirmDel=''}else confirmDel=t.dataset.id;render();return}
 if(a==='addleg'){var g2=byId(lg.gid);if(!(g2&&lg.m&&num(lg.o)>1))return;legs.push({gid:g2.id,n:g2.casa+' – '+g2.fora,m:lg.m,p:pOf(g2.id,lg.m),o:num(lg.o)});lg={gid:'',m:'',o:'',q:'',cat:'todos'};buz(8);render();return}
 if(a==='rmleg'){legs.splice(+t.dataset.i,1);render();return}
 if(a==='clrmu'){legs=[];legStake='';render();return}
 if(a==='savemu'){if(!(num(legStake)>0)||!legs.length)return;var P=1,O=1;legs.forEach(function(l){P*=l.p;O*=l.o});d.bets.unshift({id:'b'+Date.now().toString(36),ts:Date.now(),g:'Múltipla de '+legs.length+' jogos',gid:'',m:legs.map(function(l){return l.n+': '+l.m}).join(' · '),o:O,s:num(legStake),r:'p'});save(d);legs=[];legStake='';tab='ap';buz(14);render();return}
});
document.addEventListener('change',function(e){var t=e.target;if(!t.matches)return;
 if(t.matches('[data-mbf]')){draft[t.dataset.mbf]=t.value;setTimeout(render,260);return}
 if(t.matches('[data-mbl]')){var k2=t.dataset.mbl;if(k2==='s')legStake=t.value;else lg[k2]=t.value;setTimeout(render,260);return}
 if(t.matches('[data-mbc]')){var d=load(),v=num(t.value);setLim(d,t.dataset.mbc,v>0?v:null);render()}});
document.addEventListener('input',function(e){var t=e.target;if(!t.matches)return;if(t.matches('[data-mbq]')){var S3=t.dataset.mbq==='f'?draft:lg;S3.q=t.value;var pos=t.selectionStart;render();var n=document.querySelector('[data-mbq="'+t.dataset.mbq+'"]');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(x){}}return}if(t.matches('input[data-mbf]'))draft[t.dataset.mbf]=t.value;else if(t.matches('input[data-mbl]')){if(t.dataset.mbl==='s')legStake=t.value;else lg[t.dataset.mbl]=t.value}});
PAGES.push('meu');
var _g2=go;go=function(pg){var r=_g2(pg);if(pg==='meu')render();return r};
MXT.unshift(['meu','O meu boletim','As tuas apostas, a tua múltipla e os teus limites. Fica só no teu telemóvel.','<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>']);
try{badge(load())}catch(e){}
/* atalhos do ícone da app: /?ir=odd|meu|res|jogos */
try{var ir=new URLSearchParams(location.search).get('ir');if(ir&&PAGES.indexOf(ir)>=0){var tries=0,iv=setInterval(function(){tries++;try{go(ir);}catch(e){}if(tries>3)clearInterval(iv)},1800)}}catch(e){}
/* dados novos: verifica sozinho e avisa (jogos e análises atualizados) */
(function(){var last=0,shown=false;function pill(){if(shown)return;shown=true;var el=document.createElement('div');el.setAttribute('role','status');el.style.cssText='position:fixed;left:50%;top:calc(64px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:96;display:flex;gap:10px;align-items:center;padding:8px 8px 8px 14px;border-radius:99px;background:#0d1210;border:1px solid rgba(57,217,138,.55);color:#f3f5f1;font:600 13px system-ui,sans-serif;max-width:94vw';el.innerHTML='<span>Há jogos e análises novas</span><button type="button" style="min-height:36px;padding:0 14px;border-radius:99px;border:0;background:#f5be3c;color:#1a1305;font:700 13px system-ui,sans-serif">Atualizar</button>';el.querySelector('button').onclick=function(){location.reload()};document.body.appendChild(el)}
function chk(){if(document.hidden||navigator.onLine===false||Date.now()-last<8*60e3)return;last=Date.now();try{fetch(location.pathname+location.search,{cache:'no-store'}).then(function(r){return r.ok?r.text():''}).then(function(t){var m=t&&t.match(/id="app-data">([\s\S]*?)<\/script>/);if(!m)return;var n=JSON.parse(m[1]);if(n&&n.atualizado&&D&&String(n.atualizado)!==String(D.atualizado))pill()}).catch(function(){})}catch(e){}}
document.addEventListener('visibilitychange',function(){if(!document.hidden)setTimeout(chk,1200)});setInterval(chk,10*60e3);setTimeout(chk,25000)})();
/* aviso sem ligação */
(function(){var el;function sh(){if(el)return;el=document.createElement('div');el.setAttribute('role','status');el.style.cssText='position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:96;padding:9px 14px;border-radius:99px;background:#1a1305;border:1px solid rgba(245,190,60,.6);color:#ffd774;font:600 13px system-ui,sans-serif;max-width:92vw;text-align:center';el.textContent='Sem ligação. A mostrar os dados da última vez.';document.body.appendChild(el)}
function hd(){if(el){el.remove();el=null}}
addEventListener('offline',sh);addEventListener('online',hd);if(navigator.onLine===false)sh()})();
})();
