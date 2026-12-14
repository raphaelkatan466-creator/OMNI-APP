(() => {
  "use strict";
  const SOURCES = Object.freeze({
    simon:{key:"omni_simon_best_score",title:"Simon Says",icon:"🧠",label:"Meilleure séquence",format:v=>v+" séquences"},
    snake:{key:"omni_snake_best",title:"Snake Cyber",icon:"🐍",label:"Meilleur score",format:v=>v+" bonus"},
    memory:{key:"omni_memory_best_moves",title:"Memory Matrix",icon:"🧩",label:"Meilleure partie",format:v=>v+" coups",lower:true},
    "memory-pro":{key:"omni_memory_galaxy_stats_v1",title:"Memory Galaxy",icon:"🌌",label:"Meilleurs parcours",shape:"memoryGalaxy",lower:true},
    reflex:{key:"omni_reflex_best",title:"Réflexe Néon",icon:"⚡",label:"Meilleur temps",format:v=>v+" ms",lower:true},
    pong:{title:"Pong Neon",icon:"🏓",label:"Record personnel"},
    "2048":{key:"omni_2048_best",title:"2048 Cyber",icon:"🔢",label:"Meilleur score",format:v=>v.toLocaleString("fr-FR")+" points"},
    morpion:{title:"Morpion Cyber",icon:"⭕",label:"Record personnel"},
    space:{key:"omni_space_best",title:"Space Dodger",icon:"🚀",label:"Meilleur score",format:v=>v.toLocaleString("fr-FR")+" points"},
    quiz:{key:"omni_quiz_best",title:"Quiz Cyber",icon:"💡",label:"Meilleur score",format:v=>v+" / 100"},
    word:{key:"omni_word_game_stats_v1",title:"Mot Mystère",icon:"🔤",label:"Meilleure série",shape:"word"},
    maze:{key:"omni_maze_stats_v1",title:"Labyrinthe Cyber",icon:"🧭",label:"Meilleur parcours",shape:"maze",lower:true},
    math:{key:"omni_math_game_stats_v1",title:"Calcul Mental",icon:"🧮",label:"Meilleur score",shape:"math"},
    logic:{key:"omni_logic_grid_stats_v1",title:"Puzzle Logique",icon:"💠",label:"Meilleurs parcours",shape:"logic",lower:true},
    slide:{key:"omni_slide_puzzle_stats_v1",title:"Puzzle Glissant",icon:"🔢",label:"Meilleur parcours",shape:"slide",lower:true},
    minesweeper:{key:"omni_minesweeper_stats_v1",title:"Démineur Cyber",icon:"🧭",label:"Meilleurs parcours",shape:"minesweeper",lower:true}
  });
  const GAME_IDS=Object.freeze(["simon","snake","memory","reflex","pong","2048","morpion","space","quiz","word","maze","math","logic","slide","memory-pro","minesweeper"]);
  function count(value){
    const n=Number(value);
    return Number.isSafeInteger(n)&&n>=0?n:0;
  }
  function object(raw){
    let value=raw;
    if(typeof value==="string"){try{value=JSON.parse(value);}catch{return null;}}
    return value&&typeof value==="object"&&!Array.isArray(value)?value:null;
  }
  function record(raw){
    if(raw===null||raw===undefined||raw==="")return null;
    const n=Number(raw);
    return Number.isSafeInteger(n)&&n>=0?n:null;
  }
  function normalizeWordStats(raw){
    const s=object(raw)||{},played=count(s.played);
    return {played,wins:Math.min(played,count(s.wins)),streak:count(s.streak),bestStreak:count(s.bestStreak)};
  }
  function normalizeMazeStats(raw){
    const s=object(raw)||{},played=count(s.played);
    return {played,wins:Math.min(played,count(s.wins)),bestMoves:record(s.bestMoves)};
  }
  function normalizeMathStats(raw){
    const s=object(raw)||{};
    return {played:count(s.played),bestScore:Math.min(10,count(s.bestScore))};
  }
  function normalizeLogicStats(raw){
    const s=object(raw)||{},played={},wins={},bestMoves={};
    [3,5].forEach(size=>{
      played[size]=count(s.played&&s.played[size]);
      wins[size]=Math.min(played[size],count(s.wins&&s.wins[size]));
      bestMoves[size]=record(s.bestMoves&&s.bestMoves[size]);
    });
    return {played,wins,bestMoves};
  }
  function normalizeSlideStats(raw){
    const s=object(raw)||{},played={},wins={},bestMoves={};
    [3,4].forEach(size=>{
      played[size]=count(s.played&&s.played[size]);
      wins[size]=Math.min(played[size],count(s.wins&&s.wins[size]));
      bestMoves[size]=record(s.bestMoves&&s.bestMoves[size]);
    });
    return {played,wins,bestMoves};
  }
  function normalizeMemoryGalaxyStats(raw){
    const s=object(raw)||{},played={},wins={},bestMoves={};
    [4,6].forEach(size=>{
      played[size]=count(s.played&&s.played[size]);
      wins[size]=Math.min(played[size],count(s.wins&&s.wins[size]));
      bestMoves[size]=record(s.bestMoves&&s.bestMoves[size]);
    });
    return {played,wins,bestMoves};
  }
  function normalizeMinesweeperStats(raw){
    const s=object(raw)||{},played={},wins={},bestMoves={};
    ["easy","normal","hard"].forEach(level=>{
      played[level]=count(s.played&&s.played[level]);
      wins[level]=Math.min(played[level],count(s.wins&&s.wins[level]));
      bestMoves[level]=record(s.bestMoves&&s.bestMoves[level]);
    });
    return {played,wins,bestMoves};
  }
  function buildReport(readValue){
    const read=typeof readValue==="function"?readValue:()=>null;
    function readRecord(key){if(!key)return null;try{return record(read(key));}catch{return null;}}
    function readJson(key){try{return object(read(key));}catch{return null;}}
    const word=normalizeWordStats(readJson(SOURCES.word.key));
    const maze=normalizeMazeStats(readJson(SOURCES.maze.key));
    const math=normalizeMathStats(readJson(SOURCES.math.key));
    const logic=normalizeLogicStats(readJson(SOURCES.logic.key));
    const slide=normalizeSlideStats(readJson(SOURCES.slide.key));
    const memoryGalaxy=normalizeMemoryGalaxyStats(readJson(SOURCES["memory-pro"].key));
    const minesweeper=normalizeMinesweeperStats(readJson(SOURCES.minesweeper.key));
    const games=GAME_IDS.map(id=>{
      const source=SOURCES[id];
      let best=readRecord(source.key),played=null,wins=null,recordText="Aucun record enregistré";
      if(id==="word"){
        best=word.bestStreak||null;played=word.played;wins=word.wins;
      }else if(id==="maze"){
        best=maze.bestMoves;played=maze.played;wins=maze.wins;
      }else if(id==="math"){
        best=math.bestScore||null;played=math.played;
      }else if(id==="logic"){
        const candidates=[logic.bestMoves[3],logic.bestMoves[5]].filter(v=>v!==null);
        best=candidates.length?Math.min(...candidates):null;
      }else if(id==="slide"){
        const candidates=[slide.bestMoves[3],slide.bestMoves[4]].filter(v=>v!==null);
        best=candidates.length?Math.min(...candidates):null;
      }else if(id==="memory-pro"){
        const candidates=[memoryGalaxy.bestMoves[4],memoryGalaxy.bestMoves[6]].filter(v=>v!==null);
        best=candidates.length?Math.min(...candidates):null;
      }else if(id==="minesweeper"){
        const candidates=["easy","normal","hard"].map(level=>minesweeper.bestMoves[level]).filter(v=>v!==null);
        best=candidates.length?Math.min(...candidates):null;
      }
      if(id==="logic"){
        const parts=[3,5].filter(n=>logic.bestMoves[n]!==null).map(n=>n+"×"+n+" : "+logic.bestMoves[n]+" coups");
        recordText=parts.length?parts.join(" • "):"Aucun record enregistré";
        played=logic.played[3]+logic.played[5];
        wins=logic.wins[3]+logic.wins[5];
      }else if(id==="slide"){
        const parts=[3,4].filter(n=>slide.bestMoves[n]!==null).map(n=>n+"×"+n+" : "+slide.bestMoves[n]+" coups");
        recordText=parts.length?parts.join(" • "):"Aucun record enregistré";
        played=slide.played[3]+slide.played[4];
        wins=slide.wins[3]+slide.wins[4];
      }else if(id==="memory-pro"){
        const parts=[4,6].filter(n=>memoryGalaxy.bestMoves[n]!==null).map(n=>n+"×"+n+" : "+memoryGalaxy.bestMoves[n]+" coups");
        recordText=parts.length?parts.join(" • "):"Aucun record enregistré";
        played=memoryGalaxy.played[4]+memoryGalaxy.played[6];
        wins=memoryGalaxy.wins[4]+memoryGalaxy.wins[6];
      }else if(id==="minesweeper"){
        const labels={easy:"Découverte",normal:"Exploration",hard:"Expert"};
        const parts=["easy","normal","hard"].filter(level=>minesweeper.bestMoves[level]!==null)
          .map(level=>labels[level]+" : "+minesweeper.bestMoves[level]+" actions");
        recordText=parts.length?parts.join(" • "):"Aucun record enregistré";
        played=["easy","normal","hard"].reduce((total,level)=>total+minesweeper.played[level],0);
        wins=["easy","normal","hard"].reduce((total,level)=>total+minesweeper.wins[level],0);
      }else if(best!==null&&source.format){recordText=source.format(best);}
      const hasData=best!==null||(played!==null&&played>0);
      return {
        id,title:source.title,icon:source.icon,label:source.label,
        record:best,recordText,played,wins,
        winRate:played>0&&wins!==null?Math.round(wins/played*100):null,
        hasData,direction:source.lower?"lower":"higher"
      };
    });
    const followed=games.filter(g=>g.played!==null);
    return {
      games,trackedGames:games.filter(g=>g.hasData).length,
      recordsAvailable:games.filter(g=>g.record!==null).length,
      followedSessions:followed.reduce((n,g)=>n+count(g.played),0),
      followedWins:followed.reduce((n,g)=>n+count(g.wins),0),
      followedGamesCount:followed.length
    };
  }
  function safeRead(key){try{return window.localStorage.getItem(key);}catch(error){console.warn("OMNI Arcade : records locaux indisponibles.",error);return null;}}
  function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;}
  function animate(node,effect){const api=window.OMNI_MOTION_API;if(api&&typeof api.play==="function")api.play(effect,node);}
  function init(){
    const progression=document.getElementById("page-progression");
    const anchor=progression&&progression.querySelector("#omni-progression-statistics-anchor");
    if(!progression||!anchor||progression.querySelector(".omni-arcade-statistics"))return;
    const root=el("section","omni-arcade-statistics");
    root.setAttribute("aria-labelledby","omni-arcade-statistics-title");
    const top=el("div","omni-arcade-statistics-top");
    const copy=el("div","omni-arcade-statistics-copy");
    const title=el("h3","","Mes records & statistiques");title.id="omni-arcade-statistics-title";
    copy.append(el("span","omni-arcade-statistics-eyebrow","OMNI PLAYER PROFILE"),title,el("p","","Tes meilleurs résultats enregistrés dans ce navigateur."));
    const refresh=el("button","omni-arcade-statistics-refresh","↻ Actualiser");refresh.type="button";
    top.append(copy,refresh);
    const summary=el("div","omni-arcade-statistics-summary");
    const grid=el("div","omni-arcade-statistics-grid");grid.setAttribute("aria-live","polite");
    const note=el("p","omni-arcade-statistics-note","");
    root.append(top,summary,grid,note);
    anchor.insertAdjacentElement("afterend",root);
    function render(){
      const report=buildReport(safeRead);
      summary.replaceChildren();grid.replaceChildren();
      [
        ["JEUX AVEC DONNÉES",report.trackedGames,"sur "+report.games.length+" jeux"],
        ["PARTIES SUIVIES",report.followedSessions,"sur "+report.followedGamesCount+" jeux"],
        ["VICTOIRES SUIVIES",report.followedWins,"sur les jeux qui les comptent"],
        ["RECORDS DISPONIBLES",report.recordsAvailable,"records personnels locaux"]
      ].forEach(([label,value,detail])=>{
        const card=el("article","omni-arcade-stat-summary-card");
        card.append(el("span","",label),el("strong","",Number(value).toLocaleString("fr-FR")),el("small","",detail));
        summary.append(card);animate(card,"pop");
      });
      report.games.forEach(game=>{
        const card=el("article","omni-arcade-stat-card"+(game.hasData?" has-data":" no-data"));
        const headingNode=el("div","omni-arcade-stat-card-heading");
        const icon=el("span","omni-arcade-stat-icon",game.icon);icon.setAttribute("aria-hidden","true");
        headingNode.append(icon,el("strong","",game.title));
        const metric=el("div","omni-arcade-stat-record");
        metric.append(el("small","",game.label),el("strong","",game.recordText));
        card.append(headingNode,metric);
        if(game.played!==null)card.append(el("p","omni-arcade-stat-detail",game.played.toLocaleString("fr-FR")+" partie(s) suivie(s)"));
        if(game.wins!==null&&game.played>0){
          const rate=el("div","omni-arcade-stat-rate");
          const label=el("div","omni-arcade-stat-rate-label");
          label.append(el("span","","Taux de victoire suivi"),el("strong","",game.winRate+" %"));
          const track=el("div","omni-arcade-stat-rate-track");
          track.setAttribute("role","progressbar");track.setAttribute("aria-label","Taux de victoire "+game.title);
          track.setAttribute("aria-valuemin","0");track.setAttribute("aria-valuemax","100");track.setAttribute("aria-valuenow",String(game.winRate));
          const fill=el("span","omni-arcade-stat-rate-fill");fill.style.width=game.winRate+"%";track.append(fill);
          rate.append(label,track);card.append(rate);
        }
        if(!game.hasData)card.append(el("p","omni-arcade-stat-detail","Aucune statistique locale n’est encore disponible pour ce jeu."));
        grid.append(card);animate(card,"reveal");
      });
      note.textContent="Les parties/victoires ne sont additionnées que pour les jeux qui les suivent. Les autres records sont affichés séparément ; aucune donnée n’est inventée ni envoyée à un classement public.";
      root.dataset.gamesWithData=String(report.trackedGames);
      root.dataset.recordsAvailable=String(report.recordsAvailable);
    }
    refresh.addEventListener("click",render);
    const originalSwitch=window.switchTab;
    if(typeof originalSwitch==="function"&&!originalSwitch.__omniArcadeStatisticsWrapped){
      const wrapped=function(tab){const result=originalSwitch.apply(this,arguments);if(tab==="progression")render();return result;};
      wrapped.__omniArcadeStatisticsWrapped=true;window.switchTab=wrapped;
    }
    window.addEventListener("storage",event=>{if(event.key&&event.key.startsWith("omni_")&&/best|stats|score/.test(event.key))render();});
    render();
  }
  window.OMNI_ARCADE_STATISTICS_API=Object.freeze({
    version:1,gameIds:GAME_IDS,normalizeWordStats,normalizeMazeStats,
    normalizeMathStats,normalizeLogicStats,normalizeSlideStats,normalizeMemoryGalaxyStats,
    normalizeMinesweeperStats,buildReport
  });
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
