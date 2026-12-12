(() => {
  "use strict";
  const TROPHIES_KEY="omni_achievements_unlocked_v1";
  const PERIODIC_KEY="omni_periodic_missions_v1";
  const SEEN_LEVEL_KEY="omni_profile_level_seen_v1";
  const XP_PER_TROPHY=100, XP_PER_BADGE=75;
  const LEVELS=Object.freeze([
    Object.freeze({level:1,name:"Étincelle",threshold:0,icon:"✨"}),
    Object.freeze({level:2,name:"Curieux",threshold:150,icon:"🔎"}),
    Object.freeze({level:3,name:"Explorateur",threshold:350,icon:"🧭"}),
    Object.freeze({level:4,name:"Aventurier",threshold:600,icon:"🚀"}),
    Object.freeze({level:5,name:"Stratège",threshold:900,icon:"🧠"}),
    Object.freeze({level:6,name:"Architecte",threshold:1250,icon:"🏗️"}),
    Object.freeze({level:7,name:"Maître OMNI",threshold:1650,icon:"👑"}),
    Object.freeze({level:8,name:"Légende",threshold:2100,icon:"🏆"}),
    Object.freeze({level:9,name:"Cosmique",threshold:2600,icon:"🌌"}),
    Object.freeze({level:10,name:"Nébuleuse",threshold:3200,icon:"🪐"}),
    Object.freeze({level:11,name:"Singularité",threshold:4000,icon:"💠"}),
    Object.freeze({level:12,name:"Infini",threshold:5000,icon:"♾️"})
  ]);
  let lastSeenLevel=null,homePanel=null,pointsPanel=null;

  function count(value){
    const number=Number(value);
    return Number.isSafeInteger(number)&&number>=0?Math.min(number,1000000):0;
  }
  function parseArray(raw){
    let source=raw;
    if(typeof source==="string"){try{source=JSON.parse(source);}catch{return [];}}
    if(!Array.isArray(source))return [];
    const seen=new Set();
    return source.filter(item=>{
      const id=item&&typeof item==="object"&&!Array.isArray(item)?item.id:item;
      if(typeof id!=="string"||!id.trim()||seen.has(id))return false;
      seen.add(id);return true;
    });
  }
  function parseObject(raw){
    let source=raw;
    if(typeof source==="string"){try{source=JSON.parse(source);}catch{return null;}}
    return source&&typeof source==="object"&&!Array.isArray(source)?source:null;
  }
  function calculateLevel(trophyCount,badgeCount){
    const trophies=count(trophyCount),badges=count(badgeCount);
    const xp=trophies*XP_PER_TROPHY+badges*XP_PER_BADGE;
    let current=LEVELS[0],next=null;
    for(const level of LEVELS){if(level.threshold<=xp)current=level;else{next=level;break;}}
    const progressStart=current.threshold,progressEnd=next?next.threshold:current.threshold;
    const progressNeeded=next?Math.max(1,progressEnd-progressStart):0;
    const progressValue=next?Math.max(0,Math.min(progressNeeded,xp-progressStart)):0;
    return {
      xp,trophies,badges,level:current.level,name:current.name,icon:current.icon,
      nextLevel:next?next.level:null,nextName:next?next.name:null,
      progress:next?Math.round(progressValue/progressNeeded*100):100,
      progressValue,progressNeeded,xpToNext:next?Math.max(0,progressEnd-xp):0,
      maxLevel:!next
    };
  }
  function safeRead(key){try{return window.localStorage.getItem(key);}catch(error){console.warn("OMNI Niveaux : lecture locale indisponible.",error);return null;}}
  function readProgression(){
    const records=parseArray(safeRead(TROPHIES_KEY));
    const trophyIds=new Set(records.map(item=>item&&typeof item==="object"?item.id:item).filter(id=>typeof id==="string"));
    const periodic=parseObject(safeRead(PERIODIC_KEY))||{};
    let badges=count(periodic.lifetimeBadges);
    if(periodic.lifetimeBadges===undefined){
      const periods=[periodic.currentWeek,periodic.currentMonth,
        ...(Array.isArray(periodic.weeklyHistory)?periodic.weeklyHistory:[]),
        ...(Array.isArray(periodic.monthlyHistory)?periodic.monthlyHistory:[])];
      badges=periods.reduce((sum,period)=>{
        const ids=period&&Array.isArray(period.unlocked)?new Set(period.unlocked.filter(id=>typeof id==="string")):new Set();
        return sum+ids.size;
      },0);
    }
    return calculateLevel(trophyIds.size,badges);
  }
  function element(tag,className,text){
    const node=document.createElement(tag);if(className)node.className=className;
    if(text!==undefined)node.textContent=String(text);return node;
  }
  function buildPanel(id){
    const panel=element("section","omni-profile-level-panel");
    panel.id=id;panel.setAttribute("aria-label","Niveau global de profil OMNI");
    const heading=element("div","omni-profile-level-heading");
    const intro=element("div","omni-profile-level-intro");
    intro.append(element("span","omni-eyebrow","OMNI PROFILE PROGRESSION"),element("h3","","Ton niveau global"));
    const identity=element("div","omni-profile-level-identity");
    const icon=element("span","omni-profile-level-icon","✨");icon.setAttribute("aria-hidden","true");
    const titles=element("div","omni-profile-level-titles");
    const name=element("strong","omni-profile-level-name","Étincelle");name.dataset.omniLevelName="";
    const number=element("small","omni-profile-level-number","Niveau 1");number.dataset.omniLevelNumber="";
    titles.append(name,number);identity.append(icon,titles);heading.append(intro,identity);
    const xpRow=element("div","omni-profile-level-xp-row");
    const xp=element("strong","omni-profile-level-xp","0 XP");xp.dataset.omniLevelXp="";
    const next=element("small","omni-profile-level-next","Niveau suivant : Curieux");next.dataset.omniLevelNext="";
    xpRow.append(xp,next);
    const track=element("div","omni-profile-level-track");
    track.setAttribute("role","progressbar");track.setAttribute("aria-label","Progression vers le prochain niveau");
    track.setAttribute("aria-valuemin","0");track.setAttribute("aria-valuemax","100");track.setAttribute("aria-valuenow","0");
    const fill=element("span","");fill.dataset.omniLevelFill="";track.append(fill);
    const breakdown=element("div","omni-profile-level-breakdown");
    const trophies=element("span","","🏆 0 trophée × "+XP_PER_TROPHY+" XP");trophies.dataset.omniLevelTrophies="";
    const badges=element("span","","🏅 0 badge × "+XP_PER_BADGE+" XP");badges.dataset.omniLevelBadges="";
    breakdown.append(trophies,badges);
    const note=element("p","omni-profile-level-note","XP de profil décorative uniquement : ce n’est pas une monnaie et cela ne modifie aucun jeu, achat ou solde.");
    panel.append(heading,xpRow,track,breakdown,note);return panel;
  }
  function updatePanel(panel,level){
    if(!panel)return;
    const query=selector=>panel.querySelector(selector);
    const name=query("[data-omni-level-name]"),number=query("[data-omni-level-number]");
    const xp=query("[data-omni-level-xp]"),next=query("[data-omni-level-next]");
    const fill=query("[data-omni-level-fill]"),track=query(".omni-profile-level-track");
    const icon=query(".omni-profile-level-icon"),trophy=query("[data-omni-level-trophies]"),badge=query("[data-omni-level-badges]");
    if(name)name.textContent=level.name;
    if(number)number.textContent="Niveau "+level.level;
    if(xp)xp.textContent=level.xp.toLocaleString("fr-FR")+" XP";
    if(next)next.textContent=level.maxLevel?"Niveau maximal atteint":level.xpToNext+" XP avant le niveau "+level.nextLevel+" • "+level.nextName;
    if(fill)fill.style.width=level.progress+"%";
    if(track)track.setAttribute("aria-valuenow",String(level.progress));
    if(icon)icon.textContent=level.icon;
    if(trophy)trophy.textContent="🏆 "+level.trophies+" trophée(s) × "+XP_PER_TROPHY+" XP";
    if(badge)badge.textContent="🏅 "+level.badges+" badge(s) × "+XP_PER_BADGE+" XP";
    panel.dataset.level=String(level.level);
  }
  function persistSeenLevel(level){try{window.localStorage.setItem(SEEN_LEVEL_KEY,String(level));return true;}catch(error){return false;}}
  function readSeenLevel(){
    try{const raw=window.localStorage.getItem(SEEN_LEVEL_KEY);if(raw===null)return null;const value=Number(raw);return Number.isSafeInteger(value)&&value>=1?value:null;}
    catch(error){return null;}
  }
  function celebrate(level){
    if(typeof window.CustomEvent==="function"){
      document.dispatchEvent(new window.CustomEvent("omni:profile-level-up",{
        detail:{targetId:"omni-profile-level-home",level:level.level,name:level.name}
      }));
    }
    const motion=window.OMNI_MOTION_API;
    if(pointsPanel&&motion&&typeof motion.play==="function")motion.play("wave",pointsPanel);
    const notifications=window.OMNI_NOTIFICATIONS_API;
    if(notifications&&typeof notifications.notify==="function"){
      notifications.notify({id:"profile-level-"+level.level,category:"achievement",title:"Nouveau niveau de profil",message:"Tu atteins le niveau "+level.level+" — "+level.name+". Ton XP de profil est décorative et ne change pas tes Points OMNI."});
    }
  }
  function render(){
    const level=readProgression();updatePanel(homePanel,level);updatePanel(pointsPanel,level);
    if(lastSeenLevel===null){
      lastSeenLevel=readSeenLevel();
      if(lastSeenLevel===null){lastSeenLevel=level.level;persistSeenLevel(level.level);}
    }
    if(level.level>lastSeenLevel){lastSeenLevel=level.level;persistSeenLevel(level.level);celebrate(level);}
    else if(level.level<lastSeenLevel){lastSeenLevel=level.level;persistSeenLevel(level.level);}
    return level;
  }
  function buildUI(){
    const home=document.getElementById("page-home"),dashboard=home&&home.querySelector("#omni-home-dashboard"),hero=home&&home.querySelector(".omni-hero");
    if(home&&!homePanel){homePanel=buildPanel("omni-profile-level-home");if(dashboard)dashboard.insertAdjacentElement("afterend",homePanel);else if(hero)hero.insertAdjacentElement("afterend",homePanel);}
    const points=document.getElementById("page-points"),balance=points&&points.querySelector(".omni-points-balance-card");
    if(points&&!pointsPanel){pointsPanel=buildPanel("omni-profile-level-points");if(balance)balance.insertAdjacentElement("afterend",pointsPanel);else points.appendChild(pointsPanel);}
  }
  function installRefreshHooks(){
    const originalSave=window.sauvegarderDonnees;
    if(typeof originalSave==="function"&&!originalSave.__omniProfileLevelsWrapped){
      const wrapped=function(){const result=originalSave.apply(this,arguments);if(result===true)render();return result;};
      wrapped.__omniProfileLevelsWrapped=true;window.sauvegarderDonnees=wrapped;
    }
    document.addEventListener("omni:achievement-unlocked",render);
    document.addEventListener("omni:mission-badge-unlocked",render);
    window.addEventListener("storage",event=>{if(event.key===TROPHIES_KEY||event.key===PERIODIC_KEY)render();});
  }
  function initialize(){if(!window.OMNI_STATE)return;buildUI();installRefreshHooks();render();}
  window.OMNI_PROFILE_LEVELS_API=Object.freeze({
    version:1,xpPerTrophy:XP_PER_TROPHY,xpPerBadge:XP_PER_BADGE,
    levels:LEVELS,calculateLevel,normalizeCount:count
  });
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initialize,{once:true});
  else initialize();
})();
