{
const $=i=>document.getElementById(i),still=matchMedia('(prefers-reduced-motion:reduce)').matches,small=matchMedia('(max-width:860px)'),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=t=>t*t*t*(t*(t*6-15)+10);
const each=(id,a,f)=>$(id).innerHTML=a.map(f).join(''),press=(box,i)=>[...box.children].forEach((b,k)=>b.setAttribute('aria-pressed',k===i));

/* façade : chaque pièce a son interrupteur ; sur téléphone la vue se déplace vers elle */
const lamps=[...$('lamps').children],scene=$('scene');let touched=false,view='a';
const light=(b,on)=>{b.setAttribute('aria-pressed',on);scene.querySelector('.'+b.dataset.z).classList.toggle('on',on)};
lamps.forEach(b=>b.onclick=()=>{const z=b.dataset.z,on=b.getAttribute('aria-pressed')==='true';touched=true;if(small.matches&&view!==z){view=z;scene.className='scene p'+z;light(b,true)}else light(b,!on)});
[[1,500],[0,1200],[2,1800]].forEach(([i,t])=>setTimeout(()=>touched||light(lamps[i],true),still?0:t));

/* film */
const v=$('walk'),chaps=[[0,'Le hall'],[.27,'L\'accueil'],[.56,'La galerie'],[.8,'La cabine']];
each('chap',chaps,([,t])=>`<button type="button"><i></i>${t}</button>`);
let seen=false,stopped=still;const cb=[...$('chap').children],go=()=>v.play().catch(()=>{});
const lab=()=>{$('ico').setAttribute('d',v.paused?'M8 5v14l11-7z':'M7 5h4v14H7zM13 5h4v14h-4z');$('play').setAttribute('aria-label',v.paused?'Lire la visite':'Mettre la visite en pause')};
/* chargé en entier : les chapitres marchent même si l'hébergeur ne sert pas les vidéos par morceaux */
fetch('video/visite.mp4').then(r=>r.ok?r.blob():Promise.reject()).then(b=>v.src=URL.createObjectURL(b.type?b:new Blob([b],{type:'video/mp4'}))).catch(()=>v.src='video/visite.mp4').finally(()=>{if(seen&&!stopped)go()});
cb.forEach((b,i)=>b.onclick=()=>{if(v.duration){v.currentTime=chaps[i][0]*v.duration+.02;stopped=false;go()}});
$('play').onclick=()=>{if(v.paused){stopped=false;if(v.ended)v.currentTime=0;go()}else{stopped=true;v.pause()}};
const tick=()=>{if(v.duration){const p=v.currentTime/v.duration;cb.forEach((b,i)=>{const a=chaps[i][0],z=chaps[i+1]?.[0]??1;b.style.setProperty('--p',clamp((p-a)/(z-a)));b.className=p>=a&&(p<z||z===1)?'now':''})}if(!v.paused)requestAnimationFrame(tick)};
v.addEventListener('play',()=>{lab();tick()});v.addEventListener('pause',lab);v.addEventListener('seeked',tick);lab();
const seeV=new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(seen){if(!stopped&&!v.ended)go()}else v.pause()},{threshold:.4});seeV.observe(v);

/* doubles pages */
const spreads=[
 ['welcome','Accueil','Une lune, un comptoir, quelqu\'un. On pose sa valise et on dit ce qu\'il nous faut.',['24 casiers à bagages','Un comptoir avec une partie abaissée','Une ligne de lumière au sol, à suivre']],
 ['food','Café','Un café chaud, une soupe, et une chaise qui n\'est pas un siège d\'embarquement.',['Un comptoir ouvert sur le hall','Trois petites tables et une grande','Boissons, salades, soupes et fruits']],
 ['mind','Lecture','Lire vingt pages, finir un dossier, ou ne rien faire dans un bon fauteuil.',['Une bibliothèque sur tout un mur','Trois alcôves pour travailler','Une façade vitrée sur le hall']],
 ['wellness','Détente','S\'allonger face à un mur végétal et relâcher les épaules. Sans promesse médicale.',['Deux fauteuils allongés','Un mur végétal','Une lumière basse']],
 ['rest','Repos','Une arche, une porte qui se ferme. Derrière, il n\'y a plus de gare.',['Six cabines individuelles','Une cabine accessible de 3 m de large','Lit, tablette, miroir et tabouret'],1]];
each('stage',spreads,([k,t,d,l,dark],i)=>`<article class="spread" style="z-index:${9-i};--bg:${dark?'#12284c':'#fff'};--fg:${dark?'#fff':'#0a1628'}"><div class="pg l"><video src="video/${k}.mp4" poster="img/${k}.jpg" muted loop playsinline preload="metadata" aria-label="Plan filmé dans la maquette : ${t}"></video></div><div class="pg r"><div><h2>${t}</h2><p>${d}</p></div><ul>${l.map(x=>`<li>${x}</li>`).join('')}</ul></div></article>`);
const book=$('espaces'),sp=[...document.querySelectorAll('.spread')].map(s=>({s,l:s.children[0],r:s.children[1],m:s.querySelector('video'),e:-1}));let goal=0,q=0,run=false,act=-2;
const paint=()=>{const X=small.matches;let on=-1;
 sp.forEach((o,i)=>{const e=i===sp.length-1?0:ease(clamp((q-i-.42)/.58)),n=i?ease(clamp((q-i+.58)/.58)):1,key=e+n*2;if(e<.55&&on<0)on=i;if(key===o.e)return;o.e=key;
  o.s.style.visibility=e>=1||n<=0?'hidden':'visible';const A=X?'X':'Y';
  o.l.style.transform=`translate${A}(${-100*e}%)`;o.r.style.transform=`translate${A}(${100*e}%)`;o.m.style.transform=`translate${A}(${35*e}%) scale(${1+.08*(1-n)})`});
 if(!near)on=-1;if(on!==act){act=on;sp.forEach((o,i)=>on>=0&&(i===on||i===on+1)?o.m.play().catch(()=>{}):o.m.pause())}};
let near=false;const loop=()=>{q+=(goal-q)*.14;if(Math.abs(goal-q)<.0006){q=goal;run=false}paint();if(run)requestAnimationFrame(loop)};
const scroll=()=>{const H=innerHeight;$('nav').classList.toggle('on',scrollY>H*.6);if(still)return;const b=book.getBoundingClientRect(),was=near;near=b.top<H&&b.bottom>0;goal=clamp(-b.top/(b.height-H))*(sp.length-.58);if(near&&!was)q=goal;if((near||was)&&!run){run=true;requestAnimationFrame(loop)}};
addEventListener('scroll',scroll,{passive:true});addEventListener('resize',()=>{sp.forEach(o=>o.e=-1);scroll()});if(!still)paint();scroll();

/* cabine : curseur, ou glisser directement sur l'image */
const dim=$('dim'),lay=$('layers');let want=0,cur=0,busy=false,held=false;
const fade=()=>{cur+=(want-cur)*(still?1:.16);if(Math.abs(want-cur)<.002){cur=want;busy=false}$('dusk').style.opacity=clamp(cur*2);$('night').style.opacity=clamp(cur*2-1);if(busy)requestAnimationFrame(fade)};
const setDim=()=>{want=dim.value/100;const t=want<.34?'Plein jour. On pose ses affaires.':want<.75?'La lumière se réchauffe. On enlève ses chaussures.':'Il ne reste que la lune. Vous pouvez dormir.';if($('cabT').textContent!==t)$('cabT').textContent=t;if(!busy){busy=true;requestAnimationFrame(fade)}};
const drag=e=>{const r=lay.getBoundingClientRect();dim.value=clamp((e.clientX-r.left)/r.width*1.16-.08)*100;setDim()};
dim.oninput=setDim;lay.onpointerdown=e=>{held=true;lay.setPointerCapture(e.pointerId);drag(e)};lay.onpointermove=e=>held&&drag(e);lay.onpointerup=lay.onpointercancel=()=>held=false;setDim();

/* pause sur le plan (mètres : x vers la droite, y vers le fond) */
const Z={welcome:[9,0,7,6],food:[0,0,9,6],mind:[16,0,8,6],rest:[0,7.6,13,3.4],well:[13,7.6,4.5,3.4],gal:[0,6,24,1.6]};
const plans=[
 ['20 min',['food'],'12.5 -.6 11.2 2.4 8.7 2.9',[['Entrer','On demande, on est orienté.'],['Boire quelque chose','Un café ou une soupe, assis.'],['Repartir','La sortie est à quelques pas.']]],
 ['45 min',['well','gal'],'12.5 -.6 11 2.4 8.4 5 8.6 6.8 14.4 6.8 14.4 8.7',[['Déposer sa valise','Dans un casier, à l\'entrée.'],['S\'allonger','Face au mur végétal.'],['Reprendre son temps','La galerie ramène au hall.']]],
 ['1\u00a0h\u00a030',['rest','gal'],'12.5 -.6 11 2.4 8.4 5 7.6 6.8 7 8.6',[['Déposer sa valise','Dans un casier, à l\'entrée.'],['Dormir','Une cabine, une porte, une lune.'],['Se réveiller','Un miroir, une tablette, et on repart.']]],
 ['Une demi-journée',['food','rest','mind','gal'],'12.5 -.6 11 2.4 8.7 2.9 8.4 5 7.6 6.8 7 8.6 7.6 6.8 17.2 6.8 17.2 4.2 19 3.6',[['Manger','Un vrai repas, à table.'],['Dormir','Une cabine au calme.'],['Travailler ou lire','Une alcôve ou un fauteuil.']]]];
const X=x=>x+.8,Y=y=>11.9-y;
const show=k=>{const[,z,d,r]=plans[k];press($('times'),k);const n=d.split(' ').map(Number),pt=[];for(let i=0;i<n.length;i+=2)pt.push([X(n[i]),Y(n[i+1])]);
 let path='M'+pt[0];for(let i=1;i<pt.length-1;i++){const c=pt[i],f=(a,s)=>{const L=Math.hypot(a[0]-c[0],a[1]-c[1]),t=Math.min(.7,L/2)/L;return[c[0]+(a[0]-c[0])*t,c[1]+(a[1]-c[1])*t]};path+='L'+f(pt[i-1])+'Q'+c+' '+f(pt[i+1])}path+='L'+pt.at(-1);
 $('map').innerHTML=`<defs><mask id="mk"><rect width="25.6" height="12.8" fill="#fff"/>${z.concat('welcome').map(q=>{const[a,b,w,h]=Z[q];return`<rect x="${X(a)}" y="${Y(b+h)}" width="${w}" height="${h}"/>`}).join('')}</mask></defs><rect width="25.6" height="12.8" fill="#fff" opacity=".78" mask="url(#mk)"/><path pathLength="1" d="${path}"/><circle cx="${pt.at(-1)[0]}" cy="${pt.at(-1)[1]}" r=".24" fill="#12284c"/>`;
 each('route',r,([a,b])=>`<li><b>${a}</b>${b}</li>`)};
each('times',plans,([t])=>`<button type="button">${t}</button>`);[...$('times').children].forEach((b,i)=>b.onclick=()=>show(i));show(2);

/* récits */
const tales=[['Mon train est à 6\u00a0h\u00a012. L\'hôtel est trop cher pour quatre heures, et le banc a un accoudoir au milieu.','Camille, 34 ans','Correspondance'],['Je conduis depuis cinq heures. Je n\'ai pas besoin d\'un café de plus, j\'ai besoin de fermer les yeux.','Idriss, 47 ans','Chauffeur'],['Deux partiels le même jour et la bibliothèque est pleine. Je révise assise par terre.','Lina, 20 ans','Étudiante'],['En fauteuil, on me montre toujours l\'autre entrée. Je voudrais passer par la même porte que tout le monde.','Marc, 58 ans','Voyageur'],['Je sors de garde et je suis à une heure et demie de chez moi. J\'ai peur de m\'endormir en route.','Aïcha, 41 ans','Infirmière'],['Cette place attend le premier vrai témoignage, daté et publié avec l\'accord de son auteur.','Vous','Après l\'ouverture']];
each('quotes',tales,([q])=>`<blockquote>${q}</blockquote>`);each('who',tales,([,n,r])=>`<button type="button"><b>${n}</b>${r}</button>`);
const tell=k=>{press($('who'),k);[...$('quotes').children].forEach((b,i)=>b.classList.toggle('on',i===k))};[...$('who').children].forEach((b,i)=>b.onclick=()=>tell(i));tell(0);

each('steps',[['Prouver','Un magasin pilote : sécurité, satisfaction, fréquentation réelle.'],['Consolider','Un modèle qui s\'équilibre et une équipe stable.'],['Développer','Un réseau en France, avec la même qualité partout.'],['Adapter','D\'autres pays, avec leur droit et des partenaires vérifiés.']],([a,b])=>`<li><h3>${a}</h3>${b}</li>`);
each('vals',[['Respect','On écoute jusqu\'au bout. On critique un travail, jamais une personne.'],['Transparence','On dit ce que l\'on sait, et ce que l\'on ne sait pas encore.'],['Ponctualité','On respecte le temps des clients et celui des équipes.'],['Convivialité','On accueille vraiment. On ne force personne.'],['Parole','Chacun peut proposer. Chacun reçoit une réponse.']],([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`);

/* maquette */
$('open').onclick=()=>{const b=$('open'),f=document.createElement('iframe');b.disabled=true;b.textContent='Chargement…';f.src='../14_Maquette_3D_interactive.html';f.title='Maquette 3D interactive du magasin RIPOSE';f.style.opacity=0;f.onload=()=>{f.style.opacity=1;b.remove()};$('box').append(f)};
}
