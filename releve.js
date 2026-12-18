/* Relevé de chantier, photos annotées et fiche PDF pour le devis.
   S'appuie sur window.CVC, exposé par index.html. */
{
const C=window.CVC,{$,esc,fmt,eur,num,uid}=C;
const today=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`};
const frDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')?s.split('-').reverse().join('/'):(s||'');

/* ---------- listes ---------- */
const POSE={mural:'Murale, en hauteur',plafond:'Plafond / faux plafond',combles:'Combles / local technique',sol:'Au sol / en allège'};
const GOUL={blanche:'Goulotte PVC blanche 60×45',grande:'Goulotte PVC 80×60',deco:'Goulotte décorative clim',encastre:'Encastré (saignée + rebouchage)',combles:'Passage en combles / faux plafond',aucune:'Aucune'};
const COND={grav:'Écoulement gravitaire',pompe:'Pompe de relevage',exist:'Raccord sur évacuation existante'};
const MUR={parpaing:'Parpaing / brique',beton:'Béton',pierre:'Pierre',bois:'Ossature bois',placo:'Cloison placo'};
const EMPL={sol:'Au sol / terrasse',facade:'En façade',toit:'Toiture-terrasse',balcon:'Balcon',local:'Local technique / combles'};
const SUPP={plots:'Plots + silentblocs',dalle:'Dalle béton + silentblocs',console:'Console murale + silentblocs',toiture:'Châssis toiture-terrasse',existant:'Support existant conservé'};
const ACCES={aucun:'Aucun moyen particulier',escabeau:'Escabeau / PIRL',echaf:'Échafaudage',nacelle:'Nacelle'};
const PASS={goul:'Apparent sous goulotte',icta:'Sous gaine ICTA (encastré / combles)',tpc:'Enterré sous gaine TPC',exist:'Chemin de câbles existant'};
const CEXT={libre:'Écoulement libre au sol',evac:'À raccorder à une évacuation'};
const TRAP={non:'Non',oui:'Oui, à créer'};
const ZON={non:'Non (un seul thermostat)',airzone:'Airzone',altech:'Altech',koolnova:'Koolnova',shoogun:'Shoogun',autre:'Autre / à définir'};
const ZDIF={auto:'Selon la marque (Airzone, Koolnova : plénum motorisé)',plenum:'Plénum motorisé à registres',regis:'Registres motorisés sur les gaines'};
const EMET={exist:'Radiateurs existants conservés',plancher:'Plancher chauffant existant',ventilo:'Ventilo-convecteurs',creer:'Émetteurs à créer (à chiffrer)'};
const ECS={non:'Pas d’eau chaude sanitaire',integre:'Ballon intégré au module',separe:'Ballon séparé à fournir',existant:'Ballon existant conservé'};
const ONZ={non:'Non',oui:'Oui'};
const TAB={inconnu:'Non vérifié',normes:'Aux normes',vetuste:'Vétuste : à remplacer / mettre aux normes'};
const PLACE={inconnu:'Non vérifié',oui:'Oui',non:'Non : coffret supplémentaire'};
const TERRE={inconnu:'À vérifier',ok:'Présente',absente:'Absente'};
const DIFF={prevoir:'À prévoir',exist:'Existant pour ce circuit'};
const ABO={mono:'Monophasé',tri:'Triphasé'};
const DP={averif:'À vérifier',non:'Non nécessaire',oui:'Oui, à déposer'};
const COPRO={non:'Non',oui:'Oui : accord du syndic nécessaire'};

const MO0={int_mural:3,int_console:3,int_cassette:5,int_plafonnier:4,int_gainable:8,int_hyd:8,ext_split:3,ext_drv:6,ext_pac:6,m_frigo:.25,m_goul:.15,m_alim:.08,m_gaine:.3,carot:.75,pompe:.75,mes:2,mes_drv:6,zone:1,zone_mes:2};
const MOL={int_mural:'Pose unité murale',int_console:'Pose console',int_cassette:'Pose cassette',int_plafonnier:'Pose plafonnier',int_gainable:'Pose gainable',int_hyd:'Pose module hydraulique',ext_split:'Pose groupe ext. split / multi',ext_drv:'Pose groupe ext. DRV',ext_pac:'Pose PAC extérieure',m_frigo:'Liaisons frigo / hydrauliques, par m',m_goul:'Goulotte, par m',m_alim:'Câbles électriques, par m',m_gaine:'Gaines, par m',carot:'Carottage, par unité',pompe:'Pompe de relevage, par unité',mes:'Mise en service split / PAC, par système',mes_drv:'Mise en service DRV',zone:'Régulation pièce par pièce, par zone',zone_mes:'Paramétrage de la régulation de zones'};

let assets=null,downloads=null,db=null,MO={...MO0},lastS=null,lastSig='',mem={},moTimer=0;

/* ---------- état ---------- */
function N(){
  const S=C.S;if(!S)return null;
  S.cli={nom:'',contact:'',tel:'',mail:'',adr:'',cp:'',ville:'',chAdr:'',...(S.cli||{})};
  S.ch={visite:today(),tech:'',acces:'',etage:'',copro:'non',dp:'averif',depose:'',recup:'non',annexes:'',delai:'',notes:'',...(S.ch||{})};
  S.el={tab:'inconnu',place:'inconnu',terre:'inconnu',diff:'prevoir',abo:'mono',kva:'',rem:'',...(S.el||{})};
  if(!S.inst||typeof S.inst!=='object')S.inst={};
  if(!Array.isArray(S.photos))S.photos=[];
  if(typeof S.extra!=='string')S.extra='';
  return S;
}
function solution(){
  const S=C.S;if(!S||!S.pick)return null;
  const T=C.targets(),g=C.gammesFor().find(x=>x.id===S.pick);if(!g)return null;
  const e=C.evalG(g,T);return e.ok?{g,e}:null;
}
const fmName=x=>x.r&&C.FMTS[x.r.fp]&&x.r.fp!=='auto'?C.FMTS[x.r.fp]:(x.g?C.stOf(x.g):'');
function units(sol){
  if(!sol)return[];
  const {g,e}=sol,S=C.S,mode=S.mode,U=[];
  const I=(key,label,m,f,o={})=>U.push({key,k:'int',label,m:m||{},f:String(f||'').toLowerCase(),...o});
  const E=(key,label,m,o={})=>U.push({key,k:'ext',label,m:m||{},...o});
  if(e.compo){
    e.sel.forEach(x=>{
      I('int:'+x.r.id,x.r.n,x.m,x.t,{gain:x.t==='gainable',nb:1});
      if(x.link==='mono')E('ext:'+x.r.id,'Groupe extérieur — '+x.r.n,{modele:x.m.ref_ext,pf:x.m.pf,pc:x.m.pc,alim:x.m.alim});
    });
    if(e.nMulti)E('ext:main','Groupe extérieur multisplit',e.grp?.m||{modele:null,pf:e.tot});
  }else if(mode==='drv'){
    E('ext:main','Groupe extérieur DRV',e.m,{drv:true});
    e.sel.forEach(x=>I('int:'+x.r.id,x.r.n,x.m,fmName(x),{drv:true}));
  }else if(mode==='tertiaireSplit'){
    e.sel.forEach(x=>{I('int:'+x.r.id,x.r.n,x.m,fmName(x));E('ext:'+x.r.id,'Groupe extérieur — '+x.r.n,{modele:x.m.ref_ext,pf:x.m.pf,pc:x.m.pc,alim:x.m.alim})});
  }else if(C.PER.includes(mode)&&e.mono){
    e.sel.forEach(x=>{I('int:'+x.r.id,x.r.n,x.m,mode);E('ext:'+x.r.id,'Groupe extérieur — '+x.r.n,{modele:x.m.ref_ext,pf:x.m.pf,pc:x.m.pc,alim:x.m.alim})});
  }else if(C.PER.includes(mode)){
    e.sel.forEach(x=>I('int:'+x.r.id,x.r.n,x.m,mode));
    const one=e.sel.length===1,m0=e.sel[0].m;
    E('ext:main',one?'Groupe extérieur':'Groupe extérieur multisplit',one?{modele:m0.ref_ext,pf:m0.pf,pc:m0.pc,alim:m0.alim}:(e.grp?.m||{modele:null,pf:e.tot}));
  }else if(C.HYD.includes(mode)){
    E('ext:main',mode==='eauEau'?'PAC eau/eau':'PAC air/eau (unité extérieure)',e.m,{hyd:true});
    I('int:main','Module hydraulique / chaufferie',e.m,'module hydraulique',{hyd:true});
  }else{
    const rooms=mode==='gainable'?S.rooms.filter(r=>r.g):S.rooms;
    I('int:main',(C.TYPES[mode]||'Unité')+' — '+rooms.map(r=>r.n).join(', '),e.m,mode,{gain:mode==='gainable',nb:rooms.length});
    E('ext:main','Groupe extérieur',{modele:e.m.ref_ext,pf:e.m.pf,pc:e.m.pc,alim:e.m.alim});
  }
  return U;
}
function fieldsOf(u){
  if(u.k==='ext')return[
    ['empl','Emplacement','sel',EMPL],['supp','Support','sel',SUPP],['haut','Hauteur de pose (m)','num'],['acces','Moyen d’accès','sel',ACCES],
    ['alimL','Alimentation depuis le tableau (m)','num'],['pass','Passage de l’alimentation','sel',PASS],
    ...(u.drv||u.hyd&&C.S.mode==='eauEau'?[]:[['condExt','Condensats du groupe','sel',CEXT]]),
    ['rem','Remarque','txt']];
  if(u.hyd)return[
    ['frigo',C.S.mode==='eauEau'?'Liaison hydraulique / captage (m)':'Liaison PAC ↔ module (m)','num'],['liais','Câble de commande / sonde (m)','num'],
    ['emet','Émetteurs','sel',EMET],['ecs','Eau chaude sanitaire','sel',ECS],['desemb','Désembouage du réseau','sel',ONZ],
    ['carot','Carottages (nb)','num'],['mur','Mur traversé','sel',MUR],['rem','Remarque','txt']];
  return[
    ['pose','Pose','sel',POSE],['haut','Hauteur de pose (m)','num'],
    ['frigo','Liaison frigorifique (m)','num'],[ 'liais',u.drv?'Bus de communication (m)':'Câble de liaison int./ext. (m)','num'],
    ...(u.drv?[['alimUI','Alimentation 230 V de l’unité (m)','num']]:[]),
    ['goul','Goulotte (m)','num'],['goulT','Type de goulotte','sel',GOUL],
    ['cond','Condensats','sel',COND],['condL','Évacuation des condensats (m)','num'],
    ['carot','Carottages (nb)','num'],['mur','Mur traversé','sel',MUR],
    ...(u.gain?[['gaine','Gaines isolées (m)','num'],['bouches','Bouches de soufflage (nb)','num'],['trappe','Trappe de visite','sel',TRAP],['zon','Régulation pièce par pièce','sel',ZON],...(C.S.inst[u.key]?.zon&&C.S.inst[u.key].zon!=='non'?[['zones','Nombre de zones (pièces régulées)','num'],['zdif','Diffusion motorisée','sel',ZDIF]]:[])]:[]),
    ['rem','Remarque','txt']];
}
function defaults(u){
  const d=C.S.inst[u.key]=C.S.inst[u.key]||{};
  for(const [k,,t,o] of fieldsOf(u))if(t==='sel'&&!(d[k] in o))d[k]=Object.keys(o)[0];
  if(u.gain&&d.bouches==null)d.bouches=u.nb;
  if(u.gain&&d.zon&&d.zon!=='non'&&d.zones==null)d.zones=Math.max(2,u.nb||2);
  if(u.k==='int'&&!u.hyd&&d.pose==='mural'&&/gainable|cassette|plafonnier/.test(u.f))d.pose='plafond';
  if(u.k==='int'&&!u.hyd&&d.pose==='mural'&&/console/.test(u.f))d.pose='sol';
  return d;
}

/* ---------- règles métier ---------- */
const diam=pf=>pf==null?'diamètres selon notice':pf<=5.2?'1/4" – 3/8"':pf<=7.5?'1/4" – 1/2"':pf<=16?'3/8" – 5/8"':'3/8" – 3/4"';
const SECS=[1.5,2.5,4,6,10,16,25];
const CAL={1.5:'10 A',2.5:'16 / 20 A',4:'25 A',6:'32 A',10:'40 A',16:'63 A',25:'80 A'};
function cable(m,L){
  const p=num(m.pf)||num(m.pc)||0;
  const tri=/tri/i.test(m.alim||'')||(!m.alim&&C.S.el.abo==='tri'&&p>12);
  let s=tri?(p<=14?2.5:p<=23?4:p<=34?6:p<=50?10:16):(p<=7.5?2.5:p<=11?4:6);
  if((num(L)||0)>30)s=SECS[Math.min(SECS.length-1,SECS.indexOf(s)+1)];
  return{tri,s,txt:`Câble d’alimentation R2V ${tri?5:3}G${String(s).replace('.',',')} mm²`,cal:CAL[s]};
}
function moKey(u){
  if(u.k==='ext')return u.drv?'ext_drv':u.hyd?'ext_pac':'ext_split';
  if(u.hyd)return'int_hyd';
  return /gainable/.test(u.f)?'int_gainable':/cassette/.test(u.f)?'int_cassette':/plafonnier/.test(u.f)?'int_plafonnier':/console|allège/.test(u.f)?'int_console':'int_mural';
}

/* ---------- bordereau ---------- */
const GRPS=['Matériel','Liaisons et fournitures','Électricité','Main d’œuvre','Divers et options'];
function build(){
  const S=N(),sol=solution(),U=units(sol),L=[],todo=[];
  if(!S||!sol)return{L,U,todo,sol};
  U.forEach(defaults);
  const add=(grp,des,q,u,rem='',prix=null,chk=false)=>L.push({grp,des,q:q===''||q==null?'':Math.round(q*100)/100,u,rem,prix,chk});
  const acc={},bump=(grp,des,q,u,rem='',chk=false)=>{const k=grp+'|'+des;if(!acc[k])acc[k]={grp,des,q:0,u,rem,chk};acc[k].q+=q||0};
  const {g,e}=sol,mode=S.mode,ref=m=>[m.modele,m.ref_ext].filter(Boolean).join(' + ');
  if(e.compo){
    e.sel.forEach(x=>add('Matériel',x.link==='mono'
      ?`Ensemble monosplit ${C.CT[x.t].toLowerCase()} ${g.marque} ${x.g.gamme} ${fmt(x.m.pf)} / ${fmt(x.m.pc)} kW (unité intérieure + groupe extérieur) — ${x.r.n}`
      :`Unité ${x.t==='mural'?'murale':C.CT[x.t].toLowerCase()} pour multisplit ${g.marque} ${x.g.gamme} ${fmt(x.m.pf??x.m.pc)} kW — ${x.r.n}`,
      1,'u',x.link==='mono'?ref(x.m):(x.m.modele||''),x.pu??null,x.compat===false));
    if(e.nMulti)add('Matériel',`Groupe extérieur multisplit ${g.marque}${e.grp?.s?' '+e.grp.s+' sorties':''} (${e.nMulti} unité${e.nMulti>1?'s':''})`,1,'u',e.grp?.m.modele||'à choisir',e.grp?.m.prix??null,!e.grp||e.warn.length>0);
    e.warn.forEach(w=>todo.push(w));
    todo.push('Combinaison multisplit à valider dans le livret du fabricant');
  }

  /* matériel (composition sur mesure : lignes ajoutées plus haut) */
  if(e.compo){/* déjà fait */}
  else if(mode==='drv'){
    add('Matériel',`Groupe extérieur DRV ${g.marque} ${g.gamme}${e.m.cv?' — '+fmt(num(e.m.cv))+' CV':''} (${fmt(e.m.pf)} kW froid / ${fmt(e.m.pc)} kW chaud)`,1,'u',ref(e.m),e.m.prix);
    e.sel.forEach(x=>add('Matériel',`Unité intérieure DRV ${fmName(x)} ${x.g.gamme} ${fmt(x.m.pf)} kW — ${x.r.n}`,1,'u',ref(x.m),x.m.prix));
    add('Matériel',`Dérivations frigorifiques ${g.marque} (joints / collecteurs)`,Math.max(1,e.sel.length-1),'u','nombre et références selon le logiciel du fabricant',null,true);
    if(/3 tubes|r[ée]cup/i.test(String(g.systeme||'')+g.gamme)&&S.sys!=='2')add('Matériel','Boîtiers de récupération (sélecteurs de mode) du fabricant','','u','selon schéma frigorifique',null,true);
    add('Matériel','Commande filaire par unité intérieure',e.sel.length,'u','vérifier si fournie avec l’unité',null,true);
    add('Matériel','Commande centralisée / interface GTB',1,'u','à définir avec le client',null,true);
  }else if(mode==='tertiaireSplit'){
    e.sel.forEach(x=>add('Matériel',`Ensemble split ${fmName(x)} ${x.g.marque} ${x.g.gamme} ${fmt(x.m.pf)} / ${fmt(x.m.pc)} kW — ${x.r.n}`,1,'u',ref(x.m),x.m.prix));
  }else if(C.PER.includes(mode)&&e.mono){
    e.sel.forEach(x=>add('Matériel',`Ensemble monosplit ${C.UL[mode].toLowerCase()} ${g.marque} ${g.gamme} ${fmt(x.m.pf)} / ${fmt(x.m.pc)} kW (unité intérieure + groupe extérieur) — ${x.r.n}`,1,'u',[x.m.modele,x.m.ref_ext].filter(Boolean).join(' + '),x.m.prix));
  }else if(C.PER.includes(mode)){
    e.sel.forEach(x=>add('Matériel',`${C.UL[mode]} ${g.marque} ${g.gamme} ${fmt(x.m.pf??x.m.pc)} kW — ${x.r.n}`,1,'u',x.m.modele||'',x.pu??null));
    if(e.sel.length>1)add('Matériel',`Groupe extérieur multisplit ${g.marque} ${e.grp?.s?e.grp.s+' sorties':e.sel.length+' sorties'}`,1,'u',e.grp?.m.modele||'à choisir',e.grp?.m.prix??null,!e.grp);
    else if(e.sel[0].m.ref_ext)add('Matériel',`Unité extérieure ${g.marque}`,1,'u',e.sel[0].m.ref_ext,null);
  }else{
    const lbl={gainable:'Ensemble gainable',console:'Ensemble console',cassette:'Ensemble cassette',airEau:'Pompe à chaleur air/eau',eauEau:'Pompe à chaleur eau/eau'}[mode];
    add('Matériel',`${lbl} ${g.marque} ${g.gamme} ${fmt(e.m.pf)} / ${fmt(e.m.pc)} kW`,1,'u',ref(e.m),e.m.prix);
  }

  /* par unité */
  let hFrigo=0,hGoul=0,hAlim=0,hGaine=0,nCarot=0,nPompe=0,charge=[];
  for(const u of U){
    const d=S.inst[u.key],n=k=>num(d[k]),name=u.label;
    add('Main d’œuvre',`${MOL[moKey(u)]} — ${name}`,MO[moKey(u)],'h');
    if(u.k==='ext'){
      bump('Liaisons et fournitures',`Support du groupe extérieur : ${SUPP[d.supp]}`,1,'u');
      if(d.acces==='echaf'||d.acces==='nacelle')bump('Divers et options',`Location ${d.acces==='nacelle'?'nacelle':'échafaudage'} (groupe en hauteur${n('haut')?' : '+fmt(n('haut'))+' m':''})`,1,'forfait','',true);
      const cb=cable(u.m,d.alimL);
      if(n('alimL')){bump('Électricité',cb.txt,n('alimL'),'m','section indicative : vérifier l’intensité maxi de la notice et la chute de tension',true);hAlim+=n('alimL');
        if(d.pass==='goul')bump('Électricité','Goulotte / conduit pour alimentation électrique',n('alimL'),'m');
        if(d.pass==='icta')bump('Électricité','Gaine ICTA',n('alimL'),'m');
        if(d.pass==='tpc')bump('Électricité','Gaine TPC enterrée + tranchée',n('alimL'),'m','tranchée à chiffrer selon terrain',true);
      }else todo.push(`Longueur d’alimentation électrique à relever : ${name}`);
      bump('Électricité',`Disjoncteur ${cb.tri?'tétrapolaire':'bipolaire'} ${cb.cal} courbe C (ou D selon notice)`,1,'u','',true);
      bump('Électricité','Interrupteur de proximité / sectionneur cadenassable près du groupe',1,'u');
      if(d.condExt==='evac')bump('Liaisons et fournitures','Évacuation des condensats du groupe extérieur (+ cordon chauffant si risque de gel)',1,'forfait','',true);
      if(d.empl==='toit'||d.empl==='facade'&&n('haut')>3)bump('Liaisons et fournitures','Kit anti-vibratile / fixations renforcées',1,'u');
      continue;
    }
    if(u.hyd){
      if(n('frigo')){bump('Liaisons et fournitures',S.mode==='eauEau'?'Liaison hydraulique / captage isolée':'Liaison PAC ↔ module (frigorifique ou hydraulique selon modèle)',n('frigo'),'m','diamètres selon notice',true);hFrigo+=n('frigo')}
      else todo.push(`Longueur de liaison PAC ↔ module à relever : ${name}`);
      if(n('liais')){bump('Électricité','Câble de commande / sonde extérieure',n('liais'),'m');hAlim+=n('liais')}
      if(d.emet==='creer')add('Divers et options','Émetteurs de chauffage à créer','','forfait','à chiffrer (radiateurs / plancher)',null,true);
      if(d.emet==='ventilo')add('Divers et options','Ventilo-convecteurs','','u','nombre et puissance à définir',null,true);
      if(d.ecs==='separe')add('Matériel','Ballon d’eau chaude sanitaire thermodynamique / sur PAC','1','u','volume à définir selon le foyer',null,true);
      if(d.desemb==='oui')add('Divers et options','Désembouage du réseau de chauffage existant',1,'forfait');
      add('Liaisons et fournitures','Kit de raccordement hydraulique (vannes, filtre, vase d’expansion, purgeurs)',1,'lot','vérifier ce qui est intégré au module',null,true);
      if(n('carot')){bump('Liaisons et fournitures',`Carottage Ø 60–80 mm (${MUR[d.mur]})`,n('carot'),'u');nCarot+=n('carot')}
      continue;
    }
    const pf=num(u.m.pf);
    if(n('frigo')){
      bump('Liaisons et fournitures',`Liaison frigorifique cuivre isolée ${u.drv?'(diamètres selon logiciel fabricant)':diam(pf)}`,n('frigo'),'m',u.drv?'':'diamètres indicatifs, à confirmer sur la notice',!u.drv);
      hFrigo+=n('frigo');if(!u.drv&&n('frigo')>7.5)charge.push(name);
    }else todo.push(`Longueur de liaison frigorifique à relever : ${name}`);
    const lq=n('liais')??n('frigo');
    if(lq){bump('Électricité',u.drv?'Bus de communication blindé 2 × 1 mm²':'Câble de liaison unité intérieure / extérieure 4G1,5 mm² (5G1,5 selon notice)',lq,'m');hAlim+=lq}
    if(u.drv){if(n('alimUI')){bump('Électricité','Alimentation 230 V des unités intérieures 3G1,5 mm² (circuit dédié)',n('alimUI'),'m');hAlim+=n('alimUI')}else todo.push(`Alimentation 230 V de l’unité intérieure à relever : ${name}`)}
    if(n('goul')&&['blanche','grande','deco'].includes(d.goulT)){bump('Liaisons et fournitures',GOUL[d.goulT],n('goul'),'m');hGoul+=n('goul')}
    if(n('goul')&&d.goulT==='encastre'){bump('Divers et options','Saignée, encastrement et rebouchage des liaisons',n('goul'),'m','reprise de peinture non comprise',true);hGoul+=n('goul')*2}
    if(d.cond==='pompe'){bump('Liaisons et fournitures','Pompe de relevage des condensats',1,'u');nPompe++}
    if(n('condL'))bump('Liaisons et fournitures','Tube d’évacuation des condensats PVC',n('condL'),'m');
    if(n('carot')){bump('Liaisons et fournitures',`Carottage Ø 60–80 mm (${MUR[d.mur]})`,n('carot'),'u');nCarot+=n('carot')}
    if(n('haut')>3.5)bump('Divers et options',`Travail en hauteur pour l’unité intérieure (${fmt(n('haut'))} m) : échafaudage roulant / PIRL`,1,'forfait','',true);
    if(u.gain){
      if(n('gaine')){bump('Liaisons et fournitures','Gaine isolée souple Ø 160–200 mm',n('gaine'),'m','diamètres selon débit par pièce',true);hGaine+=n('gaine')}else todo.push('Longueur de gaines à relever');
      if(n('bouches'))bump('Liaisons et fournitures','Bouche de soufflage + plénum',n('bouches'),'u');
      bump('Liaisons et fournitures','Grille de reprise + plénum de reprise + filtre',1,'u');
      bump('Liaisons et fournitures','Plénum de soufflage piquages',1,'u');
      if(d.trappe==='oui')bump('Divers et options','Création d’une trappe de visite',1,'u');
      if(d.zon&&d.zon!=='non'){
        const z=Math.max(2,n('zones')||u.nb||2),mq=ZON[d.zon],pl=d.zdif==='plenum'||d.zdif!=='regis'&&/airzone|koolnova/.test(d.zon),ar=' — à chiffrer chez le fabricant';
        add('Matériel',`Régulation pièce par pièce ${mq} : carte centrale / passerelle compatible ${u.m?.modele||'unité gainable'} — ${name}`,1,'u','compatibilité avec le gainable à confirmer'+ar,null,true);
        add('Matériel',pl?`Plénum de soufflage motorisé ${mq} ${z} sorties (registres intégrés)`:`Registre motorisé ${mq} Ø selon gaine`,pl?1:z,'u',pl?'dimensions selon le gainable'+ar:'un par zone'+ar,null,true);
        add('Matériel',`Thermostat d’ambiance ${mq} (filaire ou radio)`,z,'u','un par pièce régulée'+ar,null,true);
        add('Matériel','Registre de by-pass / décompression (ou gestion du débit d’air minimum)',1,'u','selon recommandation du fabricant'+ar,null,true);
        if(!pl)add('Liaisons et fournitures','Câble bus / alimentation des registres et thermostats',z*8,'m','estimation 8 m par zone',null,true);
        add('Main d’œuvre',`Régulation de zones ${mq} (${z} zones) — ${name}`,z*MO.zone+MO.zone_mes,'h');
        if(d.bouches!=null&&n('bouches')<z)todo.push(`${name} : moins de bouches (${n('bouches')||0}) que de zones (${z})`);
      }
      if(!d.zon||d.zon==='non')bump('Électricité','Thermostat / commande filaire',1,'u','vérifier si fourni',true);
    }
  }
  if(charge.length)add('Liaisons et fournitures','Complément de charge en fluide frigorigène (liaison au-delà de la longueur pré-chargée)','','kg','à calculer d’après la notice : '+charge.join(', '),null,true);
  bump('Liaisons et fournitures','Consommables (brasure, azote, isolant, colliers, chevilles, raccords)',1,'forfait');
  Object.values(acc).forEach(a=>add(a.grp,a.des,a.q,a.u,a.rem,null,a.chk));

  /* électricité générale */
  const el=S.el;
  if(el.diff==='prevoir')add('Électricité','Interrupteur différentiel 30 mA type A',1,'u');
  if(el.tab==='vetuste')add('Électricité','Mise aux normes / remplacement du tableau électrique',1,'forfait','à chiffrer (électricien)',null,true);
  if(el.tab==='inconnu')todo.push('État du tableau électrique à vérifier');
  if(el.place==='non')add('Électricité','Coffret / rangée modulaire supplémentaire',1,'u');
  if(el.terre==='absente')add('Électricité','Création / reprise de la prise de terre',1,'forfait','',null,true);
  if(el.terre==='inconnu')todo.push('Prise de terre à vérifier');
  if(el.abo==='mono'&&U.some(u=>u.k==='ext'&&/tri/i.test(u.m.alim||'')))add('Électricité','Passage de l’abonnement en triphasé (demande Enedis)',1,'forfait','le matériel retenu est en triphasé',null,true);

  /* main d'œuvre */
  if(hFrigo)add('Main d’œuvre',`Liaisons frigorifiques / hydrauliques (${fmt(hFrigo)} m)`,hFrigo*MO.m_frigo,'h');
  if(hGoul)add('Main d’œuvre',`Goulottes / encastrement (${fmt(hGoul)} m)`,hGoul*MO.m_goul,'h');
  if(hAlim)add('Main d’œuvre',`Câbles électriques (${fmt(hAlim)} m)`,hAlim*MO.m_alim,'h');
  if(hGaine)add('Main d’œuvre',`Gaines (${fmt(hGaine)} m)`,hGaine*MO.m_gaine,'h');
  if(nCarot)add('Main d’œuvre',`Carottages (${nCarot})`,nCarot*MO.carot,'h');
  if(nPompe)add('Main d’œuvre',`Pompes de relevage (${nPompe})`,nPompe*MO.pompe,'h');
  const nSys=U.filter(u=>u.k==='ext').length;
  add('Main d’œuvre',mode==='drv'?'Tirage au vide, essais et mise en service DRV':`Tirage au vide, essais et mise en service (${nSys} système${nSys>1?'s':''})`,mode==='drv'?MO.mes_drv:MO.mes*nSys,'h');

  /* divers */
  const ch=S.ch;
  if(mode==='drv')add('Divers et options','Mise en service par le fabricant',1,'forfait','obligatoire sur DRV pour la garantie',null,true);
  if(!C.HYD.includes(mode)||U.some(u=>u.k==='ext'&&u.m.ref_ext))add('Divers et options','Fiche d’intervention fluide (Cerfa 15497) et attestation de capacité',1,'u');
  if(ch.depose)add('Divers et options',`Dépose de l’ancien matériel : ${ch.depose}`,1,'forfait');
  if(ch.recup==='oui')add('Divers et options','Récupération du fluide de l’ancienne installation + bordereau déchets',1,'forfait');
  if(ch.annexes)add('Divers et options',`Travaux annexes : ${ch.annexes}`,1,'forfait','',null,true);
  if(ch.copro==='oui')todo.push('Copropriété : obtenir l’accord du syndic avant travaux');
  if(ch.dp==='oui')add('Divers et options','Déclaration préalable en mairie (groupe visible en façade)',1,'u');
  if(ch.dp==='averif')todo.push('Déclaration préalable en mairie : à vérifier (groupe visible depuis la rue ?)');
  S.extra.split('\n').map(l=>l.split(';').map(s=>s.trim())).filter(a=>a[0]).forEach(([des,q,u])=>add('Divers et options',des,num(q)??'',u||'u','ajout manuel'));

  if(!S.cli.nom)todo.push('Nom du client non renseigné');
  if(!S.cli.adr&&!S.cli.chAdr)todo.push('Adresse du chantier non renseignée');
  L.filter(l=>l.chk).forEach(l=>todo.push(`${l.des}${l.rem?' : '+l.rem:''}`));
  const order=x=>GRPS.indexOf(x.grp);
  L.sort((a,b)=>order(a)-order(b));
  return{L,U,todo,sol,h:L.filter(l=>l.grp==='Main d’œuvre').reduce((t,l)=>t+(Number(l.q)||0),0)};
}

/* ---------- rendu ---------- */
const box=$('#releve');
const opt=(o,v)=>Object.entries(o).map(([a,b])=>`<option value="${a}"${a===v?' selected':''}>${esc(b)}</option>`).join('');
const sid=s=>String(s).replace(/[^a-zA-Z0-9]/g,'_');
function fld(u,[k,l,t,o]){
  const v=(C.S.inst[u.key]||{})[k]??'',id=`u_${sid(u.key)}_${k}`,a=`id="${id}" data-u="${esc(u.key)}" data-k="${k}"`;
  return `<div${t==='txt'?' class="wide"':''}><label for="${id}">${esc(l)}</label>${t==='sel'?`<select ${a}>${opt(o,v)}</select>`:`<input ${a} ${t==='num'?'type="number" inputmode="decimal" min="0" step="0.5"':'autocomplete="off"'} value="${esc(v)}">`}</div>`;
}
function pf(path,l,t='txt',o){
  const [a,b]=path.split('.'),v=C.S[a][b]??'',id='p_'+a+'_'+b,at=`id="${id}" data-p="${path}"`;
  return `<div${t==='area'?' class="wide"':''}><label for="${id}">${esc(l)}</label>${t==='sel'?`<select ${at}>${opt(o,v)}</select>`:t==='area'?`<textarea ${at} rows="3">${esc(v)}</textarea>`:`<input ${at} ${t==='date'?'type="date"':t==='tel'?'type="tel" autocomplete="off"':t==='mail'?'type="email" autocomplete="off"':'autocomplete="off"'} value="${esc(v)}">`}</div>`;
}
function renderStatic(){
  box.innerHTML=`
<section class="pn" data-pg="cli" id="client-chantier" aria-labelledby="h-cli">
<h2 id="h-cli">Client et chantier</h2>
<div class="f2">${pf('cli.nom','Nom du client')}${pf('cli.contact','Contact sur place')}${pf('cli.tel','Téléphone','tel')}${pf('cli.mail','E-mail','mail')}
${pf('cli.adr','Adresse')}${pf('cli.cp','Code postal')}${pf('cli.ville','Ville')}${pf('cli.chAdr','Adresse du chantier, si différente')}
${pf('ch.visite','Date de la visite','date')}${pf('ch.tech','Visite faite par')}${pf('ch.etage','Étage / niveau')}${pf('ch.delai','Délai souhaité')}</div>
<div class="f2">${pf('ch.acces','Accès, stationnement, contraintes')}${pf('ch.copro','Copropriété','sel',COPRO)}${pf('ch.dp','Déclaration préalable en mairie','sel',DP)}
${pf('ch.depose','Dépose d’ancien matériel (laisser vide si aucune)')}${pf('ch.recup','Récupération de fluide','sel',ONZ)}${pf('ch.annexes','Travaux annexes (peinture, faux plafond…)')}</div>
</section>

<section class="pn" data-pg="rel" id="releve-install" aria-labelledby="h-inst">
<h2 id="h-inst">Relevé d’installation</h2>
<p class="note" style="margin:0 0 10px">Une fiche par unité de la solution retenue. Les longueurs servent directement au chiffrage des fournitures et de la main d’œuvre.</p>
<div id="units"></div>
<h3 style="margin-top:18px">Électricité</h3>
<div class="f2">${pf('el.tab','Tableau électrique','sel',TAB)}${pf('el.place','Place dans le tableau','sel',PLACE)}${pf('el.terre','Prise de terre','sel',TERRE)}
${pf('el.diff','Différentiel 30 mA type A','sel',DIFF)}${pf('el.abo','Abonnement','sel',ABO)}${pf('el.kva','Puissance souscrite (kVA)')}${pf('el.rem','Remarque électrique')}</div>
</section>

<section class="pn" data-pg="pho" id="photos" aria-labelledby="h-ph">
<div class="row" style="justify-content:space-between"><h2 id="h-ph" style="margin:0">Photos du chantier</h2>
<label class="btn pri" for="phIn">Ajouter des photos</label><input id="phIn" type="file" accept="image/*" multiple class="vh"></div>
<p class="note" id="phNote">Ajoutez les photos de la visite, puis « Annoter » pour dessiner, placer des repères numérotés et écrire des notes.</p>
<div id="phList" class="phs"></div>
<p class="msg" id="phMsg"></p>
</section>

<section class="pn" data-pg="dev" id="fiche-devis" aria-labelledby="h-fd">
<div class="row" style="justify-content:space-between"><h2 id="h-fd" style="margin:0">Fiche pour le devis</h2>
<div class="row"><button id="bdCopy" class="sm">Copier le bordereau</button><button id="pdf" class="sm pri">Télécharger la fiche PDF</button></div></div>
<p class="note">Tout ce qu’il faut pour taper le devis sans connaissance technique : matériel, fournitures, électricité, heures de main d’œuvre, options et points à faire confirmer. Prix = prix publics fabricant, quand le catalogue les donne.</p>
<div id="todo"></div>
<div class="scroll"><table id="bd" class="stack"><thead><tr><th>Désignation</th><th class="n">Qté</th><th>Unité</th><th>Réf. / remarque</th><th class="n">Prix HT cat.</th></tr></thead><tbody></tbody></table></div>
<div style="margin-top:12px"><label for="extra">Lignes supplémentaires, une par ligne : désignation ; quantité ; unité</label><textarea id="extra" rows="3" placeholder="Habillage du groupe extérieur ; 1 ; u"></textarea></div>
<details class="flt" style="margin-top:12px"><summary>Temps de main d’œuvre (vos valeurs, en heures)</summary>
<div class="f4" style="margin-top:10px" id="moBox"></div>
<p class="note" style="margin:0">Valeurs de départ à ajuster selon vos habitudes. ${'Elles sont enregistrées pour toutes les affaires.'}</p></details>
<p class="msg" id="pdfMsg"></p>
</section>`;
  $('#extra').value=C.S.extra;
  $('#moBox').innerHTML=Object.keys(MO0).map(k=>`<div><label for="mo_${k}">${esc(MOL[k])}</label><input id="mo_${k}" data-mo="${k}" type="number" inputmode="decimal" min="0" step="0.05" value="${MO[k]}"></div>`).join('');
}
function renderUnits(U){
  $('#units').innerHTML=U.length?`<div class="units">${U.map(u=>`<div class="unit"><h3>${u.k==='ext'?'Extérieur':'Intérieur'} — ${esc(u.label)}</h3><p class="ref" style="margin:-4px 0 8px">${esc([u.m.modele,u.m.ref_ext].filter(Boolean).join(' + ')||'')}${u.m.pf?' · '+fmt(u.m.pf)+' kW':''}</p><div class="f2">${fieldsOf(u).map(f=>fld(u,f)).join('')}</div></div>`).join('')}</div>`
    :'<p class="note">Retenez d’abord une solution à l’étape 3, Matériel : les unités à poser apparaîtront ici.</p>';
}
function renderBd(B){
  const tb=$('#bd tbody');
  if(!B.sol){tb.innerHTML='<tr><td colspan="5">Aucune solution retenue.</td></tr>';$('#todo').innerHTML='';return}
  tb.innerHTML=GRPS.map(gp=>{const ls=B.L.filter(l=>l.grp===gp);if(!ls.length)return'';
    return `<tr class="grp"><td colspan="5">${esc(gp)}${gp==='Main d’œuvre'?' — total '+fmt(Math.round(B.h*10)/10)+' h':''}</td></tr>`+ls.map(l=>`<tr${l.chk?' class="chk"':''}><td>${esc(l.des)}</td><td class="n">${l.q===''?'à définir':fmt(l.q)}</td><td>${esc(l.u)}</td><td>${l.chk?'<b>À vérifier</b> ':''}${esc(l.rem)}</td><td class="n">${l.prix!=null?eur(l.prix):''}</td></tr>`).join('')}).join('');
  const t=[...new Set(B.todo)];
  $('#todo').innerHTML=t.length?`<details class="flt todo"><summary>${t.length} point${t.length>1?'s':''} à relever ou à faire confirmer</summary><ul>${t.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>`:'';
}
function phSrc(p){return mem[p.id]||p.u||mem[p.id+':o']||p.ou||''}
function renderPhotos(){
  const S=C.S,U=units(solution());
  $('#phList').innerHTML=S.photos.map((p,i)=>`<figure class="ph"><img src="${esc(phSrc(p))}" alt="${esc(p.cap||'Photo '+(i+1))}"><figcaption><b>${esc(p.cap||'Photo '+(i+1))}</b>${p.unit?`<span class="ref">${esc((U.find(u=>u.key===p.unit)||{}).label||'')}</span>`:''}${p.note?`<span class="ref">${esc(p.note)}</span>`:''}</figcaption><div class="row"><button class="sm" data-an="${esc(p.id)}">Annoter</button><button class="sm x" data-phrm="${esc(p.id)}">Suppr.</button></div></figure>`).join('');
  $('#phNote').hidden=S.photos.length>0;
}
function render(){
  const S=N();if(!S||!box)return;
  const B=build(),sig=S.pick+'|'+S.mode+'|'+B.U.map(u=>u.key+(u.m.modele||'')+(u.gain&&S.inst[u.key]?.zon!=='non'?'z':'')).join(',');
  if(lastS!==S){lastS=S;renderStatic();lastSig='';renderPhotos()}
  if(sig!==lastSig){lastSig=sig;renderUnits(B.U)}
  renderBd(B);
}

/* ---------- saisie ---------- */
box.addEventListener('input',e=>{
  const t=e.target,S=C.S;if(!S)return;
  if(t.dataset.u){S.inst[t.dataset.u]={...(S.inst[t.dataset.u]||{}),[t.dataset.k]:t.value};if(t.dataset.k==='zon'){render();document.getElementById(t.id)?.focus()}else renderBd(build());return}
  if(t.dataset.p){const [a,b]=t.dataset.p.split('.');S[a][b]=t.value;if(a==='cli'&&b==='nom'&&!S.client){/* référence affaire reprise du nom */}renderBd(build());return}
  if(t.id==='extra'){S.extra=t.value;renderBd(build());return}
  if(t.dataset.mo){const v=num(t.value);if(v==null)return;MO={...MO,[t.dataset.mo]:v};renderBd(build());clearTimeout(moTimer);moTimer=setTimeout(()=>{db?.doc('reglages/mo').set(MO).catch(()=>{})},800)}
});

/* ---------- photos ---------- */
const imgOf=src=>new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ko(new Error('image illisible'));i.src=src});
async function toData(src){
  if(!src)return null;if(src.startsWith('data:'))return src;
  const r=await fetch(src);if(!r.ok)throw new Error('photo introuvable');const b=await r.blob();
  return await new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.readAsDataURL(b)});
}
const dataToBlob=d=>fetch(d).then(r=>r.blob());
async function up(data){if(!assets)return null;try{return await assets.upload(await dataToBlob(data))}catch(err){$('#phMsg').textContent='Photo gardée seulement pour cette session : '+(err?.message||err);return null}}
box.addEventListener('change',async e=>{
  if(e.target.id!=='phIn')return;
  const files=[...e.target.files];e.target.value='';if(!files.length)return;
  $('#phMsg').textContent=`Préparation de ${files.length} photo${files.length>1?'s':''}…`;
  let i=0;
  for(const f of files){
    try{
      const url=URL.createObjectURL(f),img=await imgOf(url);URL.revokeObjectURL(url);
      const k=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');
      c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      const d=c.toDataURL('image/jpeg',.85),p={id:uid(),cap:f.name.replace(/\.[^.]+$/,''),unit:'',note:'',marks:[],w:c.width,h:c.height};
      mem[p.id+':o']=d;
      const a=await up(d);if(a){p.o=a.id;p.ou=a.url}
      C.S.photos.push(p);i++;
      $('#phMsg').textContent=`${i} / ${files.length} photo${files.length>1?'s':''} ajoutée${i>1?'s':''}${assets?'':' (conservées pour cette session seulement)'}`;
      renderPhotos();
    }catch(err){$('#phMsg').textContent=`${f.name} : ${err?.message||err}`}
  }
});
box.addEventListener('click',async e=>{
  const an=e.target.closest('[data-an]'),rm=e.target.closest('[data-phrm]');
  if(an)openEd(an.dataset.an);
  if(rm){
    if(!rm.dataset.arm){rm.dataset.arm=1;rm.textContent='Confirmer ?';setTimeout(()=>{if(rm.isConnected){delete rm.dataset.arm;rm.textContent='Suppr.'}},3000);return}
    const S=C.S,p=S.photos.find(x=>x.id===rm.dataset.phrm);if(!p)return;
    S.photos=S.photos.filter(x=>x!==p);renderPhotos();
    for(const id of [p.a,p.o])if(id&&assets)assets.delete(id).catch(()=>{});
  }
  if(e.target.id==='bdCopy'){
    const B=build(),txt=GRPS.map(gp=>{const ls=B.L.filter(l=>l.grp===gp);return ls.length?[gp.toUpperCase(),...ls.map(l=>`${l.des}\t${l.q===''?'à définir':fmt(l.q)}\t${l.u}${l.rem?'\t'+l.rem:''}`)].join('\n'):''}).filter(Boolean).join('\n\n');
    try{await navigator.clipboard.writeText(txt);$('#pdfMsg').textContent='Bordereau copié.'}catch{$('#pdfMsg').textContent='Copie refusée par le navigateur.'}
  }
  if(e.target.id==='pdf')makePdf();
});

/* ---------- éditeur d'annotations ---------- */
const ed=$('#anDlg'),cv=$('#anCv'),cx=cv.getContext('2d');
let cur=null,marks=[],bimg=null,tool='arrow',col='#e53322',tmp=null;
const COLS=['#e53322','#ffd400','#1e88e5','#ffffff','#111111'];
$('#anCols').innerHTML=COLS.map(c=>`<button class="sm sw" data-col="${c}" style="--c:${c}" aria-label="Couleur ${c}" aria-pressed="${c===col}"></button>`).join('');
function paint(x,k,W){
  const lw=Math.max(3,W/250);x.save();x.strokeStyle=x.fillStyle=k.c;x.lineWidth=lw;x.lineCap=x.lineJoin='round';
  if(k.t==='pen'){x.beginPath();k.p.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.stroke()}
  if(k.t==='rect')x.strokeRect(k.a[0],k.a[1],k.b[0]-k.a[0],k.b[1]-k.a[1]);
  if(k.t==='arrow'){const [x1,y1]=k.a,[x2,y2]=k.b,an=Math.atan2(y2-y1,x2-x1),h=lw*5;x.beginPath();x.moveTo(x1,y1);x.lineTo(x2,y2);x.stroke();x.beginPath();x.moveTo(x2,y2);x.lineTo(x2-h*Math.cos(an-.45),y2-h*Math.sin(an-.45));x.lineTo(x2-h*Math.cos(an+.45),y2-h*Math.sin(an+.45));x.closePath();x.fill()}
  const light=k.c==='#ffffff'||k.c==='#ffd400';
  if(k.t==='text'){const fs=Math.round(W/28);x.font=`700 ${fs}px Arial,sans-serif`;x.textBaseline='middle';x.lineWidth=fs/5;x.strokeStyle=light?'#000':'#fff';x.strokeText(k.s,k.a[0],k.a[1]);x.fillText(k.s,k.a[0],k.a[1])}
  if(k.t==='num'){const r=W/38;x.beginPath();x.arc(k.a[0],k.a[1],r,0,Math.PI*2);x.fill();x.lineWidth=r/5;x.strokeStyle=light?'#000':'#fff';x.stroke();x.fillStyle=light?'#000':'#fff';x.font=`700 ${Math.round(r*1.15)}px Arial,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(String(k.n),k.a[0],k.a[1]+1)}
  x.restore();
}
function draw(){cx.drawImage(bimg,0,0,cv.width,cv.height);for(const k of marks)paint(cx,k,cv.width);if(tmp)paint(cx,tmp,cv.width)}
async function openEd(id){
  const p=C.S.photos.find(x=>x.id===id);if(!p)return;
  try{bimg=await imgOf(mem[p.id+':o']||p.ou)}catch{$('#phMsg').textContent='Photo d’origine introuvable.';return}
  cur=p;marks=JSON.parse(JSON.stringify(p.marks||[]));cv.width=bimg.naturalWidth;cv.height=bimg.naturalHeight;
  $('#anCap').value=p.cap||'';$('#anNote').value=p.note||'';$('#anTxt').value='';$('#anMsg').textContent='';
  const U=units(solution());$('#anUnit').innerHTML=`<option value="">Général</option>`+U.map(u=>`<option value="${esc(u.key)}"${u.key===p.unit?' selected':''}>${esc((u.k==='ext'?'Ext. — ':'Int. — ')+u.label)}</option>`).join('');
  setTool(tool);draw();ed.showModal();
}
function setTool(t){tool=t;document.querySelectorAll('#anTools [data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===t));$('#anTxtW').hidden=t!=='text'}
$('#anTools').addEventListener('click',e=>{const b=e.target.closest('[data-tool]');if(b)setTool(b.dataset.tool)});
$('#anCols').addEventListener('click',e=>{const b=e.target.closest('[data-col]');if(!b)return;col=b.dataset.col;document.querySelectorAll('#anCols [data-col]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
const pt=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]};
cv.addEventListener('pointerdown',e=>{
  if(!bimg)return;const p=pt(e);
  if(tool==='text'){const s=$('#anTxt').value.trim();if(!s){$('#anMsg').textContent='Tapez d’abord le texte, puis touchez la photo à l’endroit voulu.';$('#anTxt').focus();return}marks.push({t:'text',a:p,s,c:col});$('#anTxt').value='';$('#anMsg').textContent='';draw();return}
  if(tool==='num'){marks.push({t:'num',a:p,n:marks.filter(m=>m.t==='num').length+1,c:col});draw();return}
  cv.setPointerCapture(e.pointerId);tmp=tool==='pen'?{t:'pen',p:[p],c:col}:{t:tool,a:p,b:p,c:col};
});
cv.addEventListener('pointermove',e=>{if(!tmp)return;const p=pt(e);if(tmp.t==='pen')tmp.p.push(p);else tmp.b=p;draw()});
const endStroke=()=>{if(!tmp)return;const k=tmp;tmp=null;if(k.t==='pen'?k.p.length>1:Math.hypot(k.b[0]-k.a[0],k.b[1]-k.a[1])>8)marks.push(k);draw()};
cv.addEventListener('pointerup',endStroke);cv.addEventListener('pointercancel',endStroke);
$('#anUndo').addEventListener('click',()=>{marks.pop();draw()});
let clrArm=0;
$('#anClear').addEventListener('click',e=>{if(!clrArm){clrArm=1;e.target.textContent='Tout effacer ?';setTimeout(()=>{clrArm=0;e.target.textContent='Tout effacer'},3000);return}clrArm=0;e.target.textContent='Tout effacer';marks=[];draw()});
$('#anCancel').addEventListener('click',()=>{ed.close();cur=null});
$('#anSave').addEventListener('click',async()=>{
  const p=cur;if(!p)return;
  p.cap=$('#anCap').value.trim();p.note=$('#anNote').value.trim();p.unit=$('#anUnit').value;p.marks=marks;
  $('#anMsg').textContent='Enregistrement…';
  const old=p.a;
  if(marks.length){tmp=null;draw();const d=cv.toDataURL('image/jpeg',.85);mem[p.id]=d;const a=await up(d);p.a=a?.id||null;p.u=a?.url||null}
  else{delete mem[p.id];p.a=null;p.u=null}
  if(old&&old!==p.a&&assets)assets.delete(old).catch(()=>{});
  ed.close();cur=null;renderPhotos();
});

/* ---------- PDF ---------- */
const loadJs=src=>new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>ko(new Error('bibliothèque PDF non chargée'));document.head.append(s)});
async function lib(){
  if(!window.jspdf)await loadJs('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
  if(!window.jspdf.jsPDF.API.autoTable)await loadJs('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js');
  return window.jspdf.jsPDF;
}
const T=s=>String(s??'').replace(/[\u202f\u00a0\u2009]/g,' ').replace(/≥/g,'>=').replace(/≤/g,'<=').replace(/[→↔]/g,'-').replace(/[★☆]/g,'*').replace(/[^\x09\x0a\x20-\x7e\xa0-\xff€–—‘’“”…•œŒ]/g,'');
let logoD=null;
async function logo(){if(logoD!==null)return logoD;try{const b=await (await fetch('logo-acf.png')).blob();logoD=await new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=ko;r.readAsDataURL(b)})}catch(e){logoD=''}return logoD}
async function makePdf(){
  const S=N(),B=build(),msg=$('#pdfMsg');
  if(!B.sol){msg.textContent='Retenez d’abord une solution à l’étape 3, Matériel.';return}
  msg.textContent='Création du PDF…';
  try{
    const J=await lib(),doc=new J({unit:'mm',format:'a4'}),W=210,H=297,m=14,ACC=[226,72,61],NAVY=[10,84,156],INK=[13,20,36],MUT=[84,91,105],SOFT=[228,234,245],LG=await logo();
    const cli=S.cli,ch=S.ch,ref=S.client||cli.nom||'Affaire';
    const tx=LG?m+34:m;if(LG)doc.addImage(LG,'PNG',m,4,30,22.2);
    doc.setFillColor(...NAVY);doc.rect(0,28.5,W,2.2,'F');doc.setFillColor(...ACC);doc.rect(0,30.7,W,.9,'F');
    doc.setTextColor(...NAVY);doc.setFont('helvetica','bold');doc.setFontSize(17);doc.text(T('Fiche de chiffrage — '+ref),tx,14);
    doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(...MUT);doc.text(T(`Visite du ${frDate(ch.visite)}${ch.tech?' par '+ch.tech:''} · établie le ${frDate(today())}`),tx,21);
    let y=41;
    const need=h=>{if(y+h>H-16){doc.addPage();y=18}};
    const sec=t=>{need(16);doc.setTextColor(...NAVY);doc.setFont('helvetica','bold');doc.setFontSize(12.5);doc.text(T(t),m,y);y+=3};
    const at=o=>{doc.autoTable({startY:y,margin:{left:m,right:m},styles:{font:'helvetica',fontSize:9,cellPadding:1.6,textColor:INK,lineColor:[214,217,223],lineWidth:.1,overflow:'linebreak'},headStyles:{fillColor:NAVY,textColor:255,fontStyle:'bold'},...o});y=doc.lastAutoTable.finalY+8};
    const kv=rows=>at({body:rows.filter(r=>r[1]!==''&&r[1]!=null).map(r=>[T(r[0]),T(r[1])]),theme:'plain',columnStyles:{0:{fontStyle:'bold',cellWidth:52,textColor:MUT}}});

    sec('Client et chantier');
    kv([['Client',cli.nom],['Contact sur place',cli.contact],['Téléphone',cli.tel],['E-mail',cli.mail],['Adresse',[cli.adr,[cli.cp,cli.ville].filter(Boolean).join(' ')].filter(Boolean).join(', ')],['Adresse du chantier',cli.chAdr],['Étage / niveau',ch.etage],['Accès, contraintes',ch.acces],['Copropriété',COPRO[ch.copro]],['Déclaration préalable',DP[ch.dp]],['Délai souhaité',ch.delai],['Référence affaire',S.client]]);

    const {g,e}=B.sol,kc=C.sum(S.rooms,C.kc),kf=C.sum(S.rooms,C.kf);
    sec('Besoins et solution retenue');
    kv([['Type de client',S.seg==='ter'?'Tertiaire / collectivité':'Résidentiel'],['Surface',fmt(C.sum(S.rooms,r=>Number(r.s)||0))+' m²'],['Besoins',`chaud ${fmt(Math.round(kc*10)/10)} kW · froid ${fmt(Math.round(kf*10)/10)} kW`],['Pièces',S.rooms.filter(r=>Number(r.s)>0).map(r=>`${r.n} ${fmt(r.s)} m²`).join(' · ')],['Solution',`${C.TYPES[S.mode]} — ${g.marque} ${g.gamme}`],...(S.mode==='drv'?[['Taux de raccordement',`${e.taux!=null?Math.round(e.taux)+' %':'?'} (plage ${e.rg[0]}–${e.rg[1]} %)`]]:[])]);

    sec('Bordereau de chiffrage');
    const body=[];
    GRPS.forEach(gp=>{const ls=B.L.filter(l=>l.grp===gp);if(!ls.length)return;
      body.push([{content:T(gp+(gp==='Main d’œuvre'?' — total '+fmt(Math.round(B.h*10)/10)+' h':'')),colSpan:5,styles:{fillColor:SOFT,fontStyle:'bold',textColor:NAVY}}]);
      ls.forEach(l=>body.push([T(l.des),T(l.q===''?'à définir':fmt(l.q)),T(l.u),{content:T([l.chk?'À VÉRIFIER':'',l.rem].filter(Boolean).join(' — ')),styles:l.chk?{textColor:ACC}:{}},T(l.prix!=null?eur(l.prix):'')]))});
    at({head:[['Désignation','Qté','Unité','Réf. / remarque','Prix HT cat.']],body,columnStyles:{0:{cellWidth:78},1:{halign:'right',cellWidth:16},2:{cellWidth:16},4:{halign:'right',cellWidth:22}}});
    const tot=B.L.filter(l=>l.grp==='Matériel'),tp=tot.every(l=>l.prix!=null)?tot.reduce((t,l)=>t+l.prix*(Number(l.q)||1),0):null;
    if(tp!=null){need(8);doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(...INK);doc.text(T(`Total matériel principal au prix public fabricant : ${eur(tp)} HT`),m,y-3);y+=3}

    const t=[...new Set(B.todo)];
    if(t.length){sec('À relever ou à faire confirmer');at({body:t.map(x=>['•',T(x)]),theme:'plain',columnStyles:{0:{cellWidth:5,textColor:ACC}}})}

    sec('Relevé par unité');
    for(const u of B.U){
      const d=S.inst[u.key]||{},rows=fieldsOf(u).map(([k,l,tp2,o])=>[l,tp2==='sel'?(o[d[k]]||''):(d[k]??'')]).filter(r=>r[1]!=='');
      need(20);doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(...INK);
      doc.text(T(`${u.k==='ext'?'Extérieur':'Intérieur'} — ${u.label}${u.m.modele?' ('+u.m.modele+')':''}`),m,y);y+=2;
      kv(rows);
    }
    sec('Électricité');
    kv([['Tableau électrique',TAB[S.el.tab]],['Place dans le tableau',PLACE[S.el.place]],['Prise de terre',TERRE[S.el.terre]],['Différentiel 30 mA type A',DIFF[S.el.diff]],['Abonnement',ABO[S.el.abo]+(S.el.kva?' — '+S.el.kva+' kVA':'')],['Remarque',S.el.rem]]);
    if(ch.depose||ch.annexes||ch.recup==='oui'){sec('Dépose et travaux annexes');kv([['Dépose',ch.depose],['Récupération de fluide',ch.recup==='oui'?'Oui':''],['Travaux annexes',ch.annexes]])}

    if(S.photos.length){
      doc.addPage();y=18;sec('Photos du chantier');y+=2;
      const U=B.U;
      for(const [i,p] of S.photos.entries()){
        let d=null;try{d=await toData(phSrc(p))}catch{}
        if(!d)continue;
        const im=await imgOf(d),r=im.naturalWidth/im.naturalHeight,maxW=W-2*m,maxH=105;
        let w=maxW,h=w/r;if(h>maxH){h=maxH;w=h*r}
        const capL=doc.splitTextToSize(T(`${i+1}. ${p.cap||'Photo'}${p.unit?' — '+((U.find(u=>u.key===p.unit)||{}).label||''):''}`),maxW),noteL=p.note?doc.splitTextToSize(T(p.note),maxW):[];
        need(h+10+capL.length*5+noteL.length*4.5);
        doc.addImage(d,'JPEG',m,y,w,h);y+=h+5;
        doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(...INK);doc.text(capL,m,y);y+=capL.length*5;
        if(noteL.length){doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(...MUT);doc.text(noteL,m,y);y+=noteL.length*4.5}
        y+=6;
      }
    }
    const n=doc.getNumberOfPages();
    for(let i=1;i<=n;i++){doc.setPage(i);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(...MUT);doc.setDrawColor(...NAVY);doc.setLineWidth(.3);doc.line(m,H-12,W-m,H-12);doc.text(T(`ACF Chappert — ${ref} — fiche de chiffrage — page ${i} / ${n}`),m,H-8);doc.text(T('Prix publics fabricant indicatifs · sélection à valider sur la documentation du fabricant'),W-m,H-4.5,{align:'right'})}
    const name=`Fiche devis - ${ref}`.replace(/[\\/:*?"<>|]+/g,' ').slice(0,80)+'.pdf',blob=doc.output('blob');
    if(downloads){
      try{await downloads.save({filename:name,data:blob});msg.textContent=`PDF téléchargé : ${name}. Joignez-le au mail pour l’assistante.`}
      catch(err){msg.textContent=err?.code==='declined'?'Téléchargement annulé.':'Téléchargement impossible : '+(err?.message||err)}
    }else{
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
      msg.textContent=`PDF créé : ${name}. Joignez-le au mail pour l’assistante.`;
    }
  }catch(err){msg.textContent='Création du PDF impossible : '+(err?.message||err)}
}

/* ---------- branchements ---------- */
window.RELEVE={render,setDb(d){db=d;if(!db)return;db.collection('reglages').onSnapshot(s=>{const d0=s.docs.find(x=>x.id==='mo');if(d0){MO={...MO0,...d0.data()};document.querySelectorAll('[data-mo]').forEach(i=>{if(document.activeElement!==i)i.value=MO[i.dataset.mo]});renderBd(build())}},()=>{})}};
(async()=>{
  try{assets=await window.claude?.use?.('assets')}catch{assets=null}
  try{downloads=await window.claude?.use?.('downloads')}catch{downloads=null}
})();
if(C.db())window.RELEVE.setDb(C.db());
render();
}
