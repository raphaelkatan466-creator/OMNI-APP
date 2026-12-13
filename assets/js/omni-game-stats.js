(() => {
  "use strict";
  const STORAGE_KEY = "omni_arcade_launch_stats_v1";
  const GAMES = Object.freeze([
    {id:"simon",title:"Simon Says",icon:"🧠"},
    {id:"snake",title:"Snake Cyber",icon:"🐍"},
    {id:"memory",title:"Memory Matrix",icon:"🧩"},
    {id:"reflex",title:"Réflexe Néon",icon:"⚡"},
    {id:"pong",title:"Pong Neon",icon:"🏓"},
    {id:"2048",title:"2048 Cyber",icon:"🔢"},
    {id:"morpion",title:"Morpion Cyber",icon:"⭕"},
    {id:"space",title:"Space Dodger",icon:"🚀"},
    {id:"quiz",title:"Quiz Cyber",icon:"💡"},
    {id:"word",title:"Mot Mystère",icon:"🔤"},
    {id:"maze",title:"Labyrinthe Cyber",icon:"🧭"},
    {id:"math",title:"Calcul Mental",icon:"🧮"},
    {id:"logic",title:"Puzzle Logique",icon:"💡"}
  ]);
  const GAME_IDS = Object.freeze(GAMES.map(game=>game.id));
  const MAX_LAUNCHES = 1000000;
  let stats = null;
  let listNode = null;
  let totalNode = null;
  let distinctNode = null;
  let bestNode = null;
  let statusNode = null;
  let initialized = false;

  function normalizeStats(raw) {
    let source=raw;
    if(typeof source==="string"){try{source=JSON.parse(source);}catch{source=null;}}
    const result={version:1,games:{}};
    GAME_IDS.forEach(id=>{result.games[id]={launches:0,lastPlayed:0};});
    if(!source||typeof source!=="object"||Array.isArray(source)||source.version!==1)return result;
    GAME_IDS.forEach(id=>{
      const entry=source.games&&source.games[id];
      if(!entry||typeof entry!=="object"||Array.isArray(entry))return;
      const launches=Number(entry.launches);
      const lastPlayed=Number(entry.lastPlayed);
      result.games[id]={
        launches:Number.isSafeInteger(launches)&&launches>=0?Math.min(launches,MAX_LAUNCHES):0,
        lastPlayed:Number.isFinite(lastPlayed)&&lastPlayed>0?Math.floor(lastPlayed):0
      };
    });
    return result;
  }
  function recordLaunch(raw,id,now=Date.now()) {
    const current=normalizeStats(raw);
    if(!GAME_IDS.includes(id))return current;
    const timestamp=Number(now);
    const safeTime=Number.isFinite(timestamp)&&timestamp>0?Math.floor(timestamp):Date.now();
    current.games[id].launches=Math.min(MAX_LAUNCHES,current.games[id].launches+1);
    current.games[id].lastPlayed=safeTime;
    return current;
  }
  function summarize(raw) {
    const current=normalizeStats(raw);
    const rows=GAMES.map((game,index)=>({
      ...game,
      launches:current.games[game.id].launches,
      lastPlayed:current.games[game.id].lastPlayed,
      index
    }));
    const totalLaunches=rows.reduce((sum,row)=>sum+row.launches,0);
    const distinctGames=rows.filter(row=>row.launches>0).length;
    const mostPlayed=rows.filter(row=>row.launches>0)
      .sort((a,b)=>b.launches-a.launches||a.index-b.index)[0]||null;
    return {
      totalLaunches,
      distinctGames,
      mostPlayed:mostPlayed?{id:mostPlayed.id,title:mostPlayed.title,icon:mostPlayed.icon,launches:mostPlayed.launches}:null,
      rows:rows.sort((a,b)=>b.launches-a.launches||b.lastPlayed-a.lastPlayed||a.index-b.index)
    };
  }
  function safeRead() {
    try{return window.localStorage.getItem(STORAGE_KEY);}
    catch(error){console.warn("OMNI Arcade stats : stockage local indisponible.",error);return null;}
  }
  function safeWrite() {
    try{window.localStorage.setItem(STORAGE_KEY,JSON.stringify(stats));return true;}
    catch(error){console.warn("OMNI Arcade stats : impossible d'enregistrer les statistiques.",error);return false;}
  }
  function formatDate(value) {
    return value?new Date(value).toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"}):"Jamais lancé";
  }
  function element(tag,className,text) {
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text!==undefined)node.textContent=String(text);
    return node;
  }
  function setStatus(message) {
    if(statusNode)statusNode.textContent=message;
  }
  function render() {
    if(!listNode||!stats)return;
    const summary=summarize(stats);
    if(totalNode)totalNode.textContent=summary.totalLaunches.toLocaleString("fr-FR");
    if(distinctNode)distinctNode.textContent=summary.distinctGames+" / "+GAMES.length;
    if(bestNode)bestNode.textContent=summary.mostPlayed
      ?summary.mostPlayed.icon+" "+summary.mostPlayed.title
      :"Aucun favori statistique pour le moment.";
    listNode.replaceChildren();
    if(!summary.totalLaunches) {
      listNode.append(element("p","omni-game-stats-empty","Lance un mini-jeu pour commencer à construire tes statistiques personnelles."));
      return;
    }
    const maximum=Math.max(1,...summary.rows.map(row=>row.launches));
    summary.rows.filter(row=>row.launches>0).forEach(row=>{
      const card=element("article","omni-game-stats-row");
      const icon=element("span","omni-game-stats-icon",row.icon);
      icon.setAttribute("aria-hidden","true");
      const copy=element("div","omni-game-stats-copy");
      copy.append(element("strong","",row.title),element("small","",row.launches+" lancement"+(row.launches>1?"s":"")+" • "+formatDate(row.lastPlayed)));
      const bar=element("span","omni-game-stats-bar");
      const fill=element("span","omni-game-stats-bar-fill");
      fill.style.width=(row.launches/maximum*100)+"%";
      fill.setAttribute("aria-hidden","true");
      bar.appendChild(fill);
      const count=element("strong","omni-game-stats-count",row.launches.toLocaleString("fr-FR"));
      const play=element("button","omni-game-stats-replay","Relancer");
      play.type="button";
      play.addEventListener("click",()=>window.ouvrirMiniJeu&&window.ouvrirMiniJeu(row.id));
      card.append(icon,copy,bar,count,play);
      listNode.appendChild(card);
    });
  }
  function record(id) {
    const before=stats;
    const next=recordLaunch(stats,id,Date.now());
    if(next===before)return false;
    stats=next;
    const saved=safeWrite();
    render();
    setStatus(saved
      ?"Lancement enregistré localement. Ces chiffres comptent les ouvertures de jeux, pas les victoires."
      :"Le jeu est lancé, mais les statistiques n'ont pas pu être enregistrées sur cet appareil.");
    return saved;
  }
  function installLaunchHook() {
    const original=window.ouvrirMiniJeu;
    if(typeof original!=="function"||original.__omniGameStatsWrapped)return;
    const wrapped=function(id) {
      const result=original.apply(this,arguments);
      const gamePanel=document.getElementById("omni-game-"+id);
      const stage=document.getElementById("omni-game-stage");
      if(GAME_IDS.includes(id)&&gamePanel&&!gamePanel.hidden&&stage&&!stage.hidden)record(id);
      return result;
    };
    wrapped.__omniGameStatsWrapped=true;
    window.ouvrirMiniJeu=wrapped;
  }
  function initialize() {
    if(initialized)return;
    initialized=true;
    const menu=document.getElementById("omni-arcade-menu");
    const grid=menu&&menu.querySelector(".omni-game-grid");
    if(!menu||!grid)return;
    const root=element("section","omni-game-stats-panel");
    root.id="omni-game-stats-panel";
    root.setAttribute("aria-labelledby","omni-game-stats-title");
    const heading=element("div","omni-game-stats-heading");
    const headingCopy=element("div","");
    headingCopy.append(element("span","omni-eyebrow","OMNI PERSONAL ARCADE DATA"));
    const title=element("h3","","📊 Mes statistiques Arcade");
    title.id="omni-game-stats-title";
    headingCopy.appendChild(title);
    const summary=element("div","omni-game-stats-summary");
    totalNode=element("strong","","0");
    distinctNode=element("strong","","0 / "+GAMES.length);
    summary.append(
      buildMetric("LANCEMENTS",totalNode),
      buildMetric("JEUX TESTÉS",distinctNode)
    );
    heading.append(headingCopy,summary);
    const best=element("p","omni-game-stats-most-played","Aucun favori statistique pour le moment.");
    bestNode=best;
    const list=element("div","omni-game-stats-list");
    listNode=list;
    statusNode=element("p","omni-game-stats-status","Statistiques personnelles enregistrées uniquement sur cet appareil.");
    const reset=element("button","omni-game-stats-reset","Réinitialiser mes statistiques");
    reset.type="button";
    reset.addEventListener("click",()=>{
      stats=normalizeStats(null);
      if(safeWrite())setStatus("Statistiques de lancement réinitialisées. Les records individuels et la progression des jeux sont conservés.");
      else setStatus("Impossible d’enregistrer la réinitialisation.");
      render();
    });
    root.append(heading,best,list,statusNode,reset);
    grid.insertAdjacentElement("afterend",root);
    stats=normalizeStats(safeRead());
    render();
    installLaunchHook();
  }
  function buildMetric(label,value) {
    const item=element("div","omni-game-stats-metric");
    item.append(element("span","",label),value);
    return item;
  }

  window.OMNI_GAME_STATS_API=Object.freeze({
    version:1,
    storageKey:STORAGE_KEY,
    gameIds:GAME_IDS,
    normalizeStats,
    recordLaunch,
    summarize
  });
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initialize,{once:true});
  else initialize();
})();
