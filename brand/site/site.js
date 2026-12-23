{
const $=i=>document.getElementById(i),still=matchMedia('(prefers-reduced-motion:reduce)').matches,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=t=>t*t*(3-2*t);
const each=(id,a,f)=>$(id).innerHTML=a.map(f).join('');

/* contenus */
const spreads=[
 ['welcome','Accueil','WELCOME','Quelqu\'un lève la tête quand vous entrez. On pose sa valise, on dit ce qu\'il nous faut, on est guidé.',['24 casiers à bagages','Un comptoir avec une partie abaissée','Une ligne de lumière au sol, à suivre'],'#12284c','#dbe8f4','#fff'],
 ['food','Café et repas','FOOD','Un café chaud, une soupe, une chaise qui n\'est pas un siège d\'embarquement.',['Un comptoir ouvert sur le hall','Trois petites tables et une grande','Boissons, salades, soupes et fruits'],'#c99f6e','#14213a','#12284c'],
 ['rest','Repos','REST','Une arche, une porte qui se ferme, une lune au mur. Derrière, il n\'y a plus de gare.',['Six cabines individuelles','Une cabine accessible de 3 m de large','Lit, tablette, miroir et tabouret'],'#bfddf2','#1b2738','#12284c'],
 ['mind','Lecture et calme','MIND','Lire vingt pages, finir un dossier, ou ne rien faire dans un bon fauteuil.',['Une bibliothèque sur tout un mur','Trois alcôves pour travailler','Une façade vitrée, le bruit reste dehors'],'#ffffff','#1b2738','#12284c'],
 ['wellness','Détente','WELLNESS','S\'allonger face à un mur végétal et relâcher les épaules. Sans promesse médicale.',['Deux fauteuils allongés','Un mur végétal','Lumière basse et linge propre'],'#1b3763','#dbe8f4','#fff']];
each('stage',spreads,([k,t,en,d,l,bg,fg,hd],i)=>`<article class="spread" style="z-index:${9-i};--bg:${bg};--fg:${fg};--hd:${hd}"><div class="pg l">${k==='welcome'?'<img src="img/welcome.jpg" alt="Le comptoir d\'accueil sous sa lune murale">':`<video src="video/${k}.mp4" poster="img/${k}.jpg" muted loop playsinline preload="metadata" aria-label="Plan filmé dans la maquette : ${t}"></video>`}</div><div class="pg r"><small>${en}</small><h2>${t}</h2><p>${d}</p><ul>${l.map(x=>`<li>${x}</li>`).join('')}</ul></div></article>`);

const tales=[
 ['Mon train est à 6 h 12. L\'hôtel coûte trop cher pour quatre heures, et le banc a un accoudoir au milieu.','Camille, 34 ans','Correspondance de nuit'],
 ['Je conduis depuis cinq heures. Je n\'ai pas besoin d\'un café de plus, j\'ai besoin de fermer les yeux.','Idriss, 47 ans','Chauffeur, entre deux courses'],
 ['Deux partiels le même jour, et la bibliothèque est pleine. Je révise assise par terre.','Lina, 20 ans','Étudiante'],
 ['En fauteuil, on me montre toujours la solution d\'à côté. Je voudrais entrer par la même porte que tout le monde.','Marc, 58 ans','Voyageur régulier'],
 ['Je sors de garde. Chez moi, c\'est à une heure et demie. J\'ai peur de m\'endormir en route.','Aïcha, 41 ans','Infirmière de nuit']];
$('reel').innerHTML=tales.map(([q,n,r])=>`<article><blockquote>« ${q} »</blockquote><p><b>${n}</b>${r} · personnage fictif</p></article>`).join('')+'<article class="free"><blockquote>Cette place attend le premier vrai témoignage.</blockquote><p><b>Après l\'ouverture du pilote</b>Un avis réel, daté, publié avec l\'accord de son auteur.</p></article>';

each('vals',[['Respect','On écoute jusqu\'au bout. On critique un travail, jamais une personne.'],['Transparence','On dit ce que l\'on sait, et ce que l\'on ne sait pas encore. Les prix aussi restent à confirmer.'],['Ponctualité','On respecte le temps des clients et celui des équipes.'],['Convivialité','On accueille vraiment. On ne force personne.'],['Parole','Chacun peut proposer. Chacun reçoit une réponse.']],([a,b])=>`<article><h3>${a}</h3><p>${b}</p></article>`);
each('steps',[['Prouver','Un magasin pilote : sécurité, satisfaction, fréquentation réelle.'],['Consolider','Un modèle qui s\'équilibre et une équipe stable.'],['Développer','Un réseau en France, avec la même qualité partout.'],['Adapter','D\'autres pays, avec leur droit et des partenaires vérifiés.']],([a,b])=>`<li><h3>${a}</h3><p>${b}</p></li>`);

/* façade : la lumière suit le curseur */
const hero=$('haut'),sw=$('switch');let hx=.52,hy=.4,tx=hx,ty=hy,moved=0,heroOn=true;
hero.addEventListener('pointermove',e=>{const r=hero.getBoundingClientRect();tx=(e.clientX-r.left)/r.width;ty=(e.clientY-r.top)/r.height;moved=performance.now()});
sw.onclick=()=>{const on=hero.classList.toggle('all');sw.setAttribute('aria-pressed',on);sw.querySelector('span').textContent=on?'Éteindre le lieu':'Allumer le lieu'};
const place=()=>{hero.style.setProperty('--x',hx*hero.clientWidth+'px');hero.style.setProperty('--y',hy*hero.clientHeight+'px')};
const glide=t=>{if(heroOn&&!hero.classList.contains('all')){if(t-moved>2600||!moved){tx=.5+.3*Math.sin(t/2600);ty=.4+.05*Math.sin(t/1700)}hx+=(tx-hx)*.09;hy+=(ty-hy)*.09;place()}requestAnimationFrame(glide)};
place();if(!still)requestAnimationFrame(glide);

/* film et chapitres */
const v=$('walk'),chaps=[[0,'Le hall','Des annonces, des valises, du monde. Le bandeau marine se voit de loin.'],[.3,'L\'accueil','Une lune, un comptoir, quelqu\'un. Le bruit baisse déjà.'],[.56,'La galerie','Le sol passe au bois. Les arches annoncent les cabines.'],[.8,'La cabine','Une porte se ferme. Il ne reste qu\'un lit et une lune.']];
each('chap',chaps,([,t])=>`<button type="button"><i></i>${t}</button>`);
/* chargé en entier : les chapitres marchent même si l'hébergeur ne sert pas les vidéos par morceaux */
fetch('video/visite.mp4').then(r=>r.ok?r.blob():Promise.reject()).then(b=>v.src=URL.createObjectURL(b.type?b:new Blob([b],{type:'video/mp4'}))).catch(()=>v.src='video/visite.mp4').finally(()=>{if(seen&&!stopped)v.play().catch(()=>{})});
let seen=false,stopped=still;const cb=[...$('chap').children],lab=()=>$('play').textContent=v.paused?'Lire':'Pause';
cb.forEach((b,i)=>b.onclick=()=>{if(v.duration){v.currentTime=chaps[i][0]*v.duration+.05;stopped=false;v.play().catch(()=>{})}});
$('play').onclick=()=>{if(v.paused){stopped=false;if(v.ended)v.currentTime=0;v.play().catch(()=>{})}else{stopped=true;v.pause()}};
v.onplay=v.onpause=v.onended=lab;lab();let cur=0;
const tick=()=>{if(v.duration){const p=v.currentTime/v.duration;let k=0;cb.forEach((b,i)=>{const a=chaps[i][0],z=chaps[i+1]?.[0]??1;b.style.setProperty('--p',clamp((p-a)/(z-a)));if(p>=a)k=i});if(k!==cur){cur=k;$('capT').textContent=chaps[k][1];$('capD').textContent=chaps[k][2]}}if(!v.paused)requestAnimationFrame(tick)};
v.addEventListener('play',tick);v.addEventListener('seeked',tick);
const seeV=new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(seen){if(!stopped&&!v.ended)v.play().catch(()=>{})}else v.pause()},{threshold:.35});seeV.observe(v);

/* défilement : film qui s'ouvre, doubles pages qui se séparent */
const film=$('visite'),grow=film.querySelector('.grow'),book=$('espaces'),sp=[...document.querySelectorAll('.spread')],vids=sp.map(s=>s.querySelector('video'));let queued=false,act=-2;
const scroll=()=>{queued=false;const H=innerHeight;$('nav').classList.toggle('on',scrollY>H*.75);heroOn=scrollY<H;
 if(still)return;
 const f=film.getBoundingClientRect();grow.style.setProperty('--c',(1-ease(clamp((H-f.top)/(H*1.35))))*14+'%');
 const b=book.getBoundingClientRect(),near=b.top<H&&b.bottom>0,q=clamp(-b.top/(b.height-H))*(sp.length-.35);let on=-1;
 sp.forEach((s,i)=>{const e=i===sp.length-1?0:ease(clamp((q-i-.5)/.5)),prev=i?ease(clamp((q-i+.5)/.5)):1;s.style.setProperty('--e',e);s.style.setProperty('--k',.94+.06*prev);s.style.visibility=e>=1||(i&&prev<=0)?'hidden':'visible';if(e<.6&&on<0)on=i});
 if(!near)on=-1;if(on!==act){act=on;vids.forEach((x,i)=>x&&(i===on||i===on+1&&on>=0?x.play().catch(()=>{}):x.pause()))}};
addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(scroll)}},{passive:true});addEventListener('resize',scroll);scroll();

/* variateur de la cabine */
const dim=$('dim'),setDim=()=>{const p=dim.value/100;$('dusk').style.opacity=clamp(p*2);$('night').style.opacity=clamp(p*2-1);$('cabT').textContent=p<.34?'Plein jour. On pose ses affaires, on trouve ses repères.':p<.75?'La lumière se réchauffe et descend. On enlève ses chaussures.':'Il ne reste que la lune au-dessus du lit. Vous pouvez dormir.'};
dim.oninput=setDim;setDim();

/* pause sur le plan (mètres : x vers la droite, y vers le fond) */
const Z={welcome:[9,0,7,6],food:[0,0,9,6],mind:[16,0,8,6],rest:[0,7.6,13,3.4],well:[13,7.6,4.5,3.4],gal:[0,6,24,1.6]};
const plans=[
 ['20 minutes',['food'],'M12.5-.6 11.2 2.6 8.6 3',[['Entrer','On demande, on est orienté.'],['Boire quelque chose','Un café ou une soupe, assis.'],['Repartir','La sortie est à quelques pas.']]],
 ['45 minutes',['well','gal'],'M12.5-.6 11 2.6 8.3 5.4 8.6 6.8 14.4 6.8 14.4 8.7',[['Déposer sa valise','Dans un casier, à l\'entrée.'],['S\'allonger','Face au mur végétal.'],['Reprendre son temps','La galerie ramène au hall.']]],
 ['1 h 30',['rest','gal'],'M12.5-.6 11 2.6 8.3 5.4 7.6 6.8 7 8.6',[['Déposer sa valise','Dans un casier, à l\'entrée.'],['Dormir','Une cabine, une porte, une lune.'],['Se réveiller','Un miroir, une tablette, et on repart.']]],
 ['Une demi-journée',['food','rest','mind','gal'],'M12.5-.6 11 2.6 8.6 3 8.3 5.4 7.6 6.8 7 8.6 7.6 6.8 17.2 6.8 17.2 4.2 19 3.6',[['Manger','Un vrai repas, à table.'],['Dormir','Une cabine au calme.'],['Travailler ou lire','Une alcôve ou un fauteuil.']]]];
const X=x=>x+.8,Y=y=>11.9-y;
const show=k=>{const[,z,d,r]=plans[k];[...$('times').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===k));
 const n=d.slice(1).match(/-?\d*\.?\d+/g).map(Number);let path='';for(let i=0;i<n.length;i+=2)path+=(i?'L':'M')+X(n[i])+' '+Y(n[i+1]);
 $('map').innerHTML=`<defs><mask id="mk"><path/><rect width="25.6" height="12.8" fill="#fff"/>${z.concat('welcome').map(q=>{const[a,b,w,h]=Z[q];return`<rect x="${X(a)}" y="${Y(b+h)}" width="${w}" height="${h}" fill="#000"/>`}).join('')}</mask></defs><rect width="25.6" height="12.8" fill="#081427" opacity=".8" mask="url(#mk)"/><path pathLength="1" d="${path}" style="stroke:#12284c;stroke-width:.3"/><path pathLength="1" d="${path}"/>`;
 each('route',r,([a,b])=>`<li><b>${a}</b>${b}</li>`)};
each('times',plans,([t])=>`<button type="button">${t}</button>`);[...$('times').children].forEach((b,i)=>b.onclick=()=>show(i));show(2);

/* récits : halo et défilement */
const reel=$('reel'),step=d=>reel.scrollBy({left:d*(reel.firstElementChild.offsetWidth+18),behavior:still?'auto':'smooth'});
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);reel.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();step(d)}};
reel.addEventListener('pointermove',e=>{const a=e.target.closest('article');if(a){const r=a.getBoundingClientRect();a.style.setProperty('--gx',e.clientX-r.left+'px');a.style.setProperty('--gy',e.clientY-r.top+'px');a.style.setProperty('--go',1)}});

/* maquette */
$('open').onclick=()=>{const b=$('open'),f=document.createElement('iframe');b.disabled=true;b.textContent='Chargement…';f.src='../14_Maquette_3D_interactive.html';f.title='Maquette 3D interactive du magasin RIPOSE';f.style.opacity=0;f.onload=()=>{f.style.opacity=1;$('maquette').querySelector('div').remove()};$('maquette').append(f)};
const seeF=new IntersectionObserver(([e])=>$('foot').classList.toggle('lit',e.isIntersecting),{threshold:.35});seeF.observe($('foot'));
}
