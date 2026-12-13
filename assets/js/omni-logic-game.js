(() => {
  "use strict";
  const STORAGE_KEY = "omni_logic_grid_stats_v1";
  const ALLOWED_SIZES = Object.freeze([3,5]);
  let size = 5;
  let board = [];
  let undoStack = [];
  let moves = 0;
  let started = false;
  let finished = false;
  let stats = { version:1, played:{3:0,5:0}, wins:{3:0,5:0}, bestMoves:{3:null,5:null} };
  let elements = null;

  function normalizeSize(value) {
    const number = Number(value);
    return ALLOWED_SIZES.includes(number) ? number : 5;
  }
  function cloneBoard(source) {
    if (!Array.isArray(source)) return [];
    return source.map(row => Array.isArray(row) ? row.map(Boolean) : []);
  }
  function isSolved(source) {
    return Array.isArray(source) && source.every(row => Array.isArray(row) && row.every(cell => cell === false));
  }
  function toggleCell(source,row,col) {
    const next = cloneBoard(source);
    if (!next.length || !Number.isInteger(row) || !Number.isInteger(col) ||
        row < 0 || col < 0 || row >= next.length || col >= next.length) return next;
    [[0,0],[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,dc]) => {
      const r=row+dr, c=col+dc;
      if (r>=0 && c>=0 && r<next.length && c<next.length) next[r][c]=!next[r][c];
    });
    return next;
  }
  function generatePuzzle(gridSize=5,random=Math.random,scrambleMoves) {
    const dimension=normalizeSize(gridSize);
    const count=Number.isSafeInteger(scrambleMoves) && scrambleMoves>0
      ? Math.min(scrambleMoves,dimension*dimension*5)
      : dimension===3?9:18;
    let result=Array.from({length:dimension},()=>Array(dimension).fill(false));
    const rng=typeof random==="function"?random:Math.random;
    for(let i=0;i<count;i++){
      const raw=Number(rng());
      const fraction=Number.isFinite(raw)?Math.max(0,Math.min(.999999,raw)):0;
      const index=Math.floor(fraction*dimension*dimension);
      result=toggleCell(result,Math.floor(index/dimension),index%dimension);
    }
    if(isSolved(result)) result=toggleCell(result,Math.floor(dimension/2),Math.floor(dimension/2));
    return result;
  }
  function normalizeStats(raw) {
    let source=raw;
    if(typeof source==="string"){try{source=JSON.parse(source);}catch{source=null;}}
    const result={version:1,played:{3:0,5:0},wins:{3:0,5:0},bestMoves:{3:null,5:null}};
    if(!source || typeof source!=="object" || Array.isArray(source) || source.version!==1) return result;
    ALLOWED_SIZES.forEach(n=>{
      ["played","wins"].forEach(key=>{
        const value=Number(source[key]&&source[key][n]);
        result[key][n]=Number.isSafeInteger(value)&&value>=0?Math.min(value,10000000):0;
      });
      const best=source.bestMoves&&source.bestMoves[n];
      result.bestMoves[n]=Number.isSafeInteger(best)&&best>0?Math.min(best,1000000):null;
    });
    return result;
  }
  function saveStats() {
    try{window.localStorage.setItem(STORAGE_KEY,JSON.stringify(stats));return true;}
    catch(error){console.warn("OMNI Logique : records locaux indisponibles.",error);return false;}
  }
  function updateStatsView() {
    if(!elements)return;
    const played=stats.played[size]||0;
    const wins=stats.wins[size]||0;
    const best=stats.bestMoves[size];
    elements.played.textContent=String(played);
    elements.wins.textContent=String(wins);
    elements.best.textContent=best===null?"—":String(best);
    elements.moves.textContent=String(moves);
    elements.undo.disabled=undoStack.length===0||finished;
  }
  function setStatus(message) {
    if(elements)elements.status.textContent=message;
  }
  function renderBoard() {
    if(!elements)return;
    elements.grid.replaceChildren();
    elements.grid.style.setProperty("--omni-logic-size",String(size));
    board.forEach((row,r)=>row.forEach((lit,c)=>{
      const cell=document.createElement("button");
      cell.type="button";
      cell.className="omni-logic-cell"+(lit?" is-lit":"");
      cell.setAttribute("role","gridcell");
      cell.setAttribute("aria-pressed",String(lit));
      cell.setAttribute("aria-label","Ligne "+(r+1)+", colonne "+(c+1)+", "+(lit?"allumée":"éteinte"));
      cell.textContent=lit?"✦":"";
      cell.disabled=finished;
      cell.addEventListener("click",()=>playMove(r,c));
      elements.grid.appendChild(cell);
    }));
    updateStatsView();
  }
  function finishGame() {
    if(finished)return;
    finished=true;
    stats.wins[size]=(stats.wins[size]||0)+1;
    const previous=stats.bestMoves[size];
    const isBest=previous===null||moves<previous;
    if(isBest)stats.bestMoves[size]=moves;
    saveStats();
    renderBoard();
    setStatus(isBest
      ?"✨ Grille résolue en "+moves+" coups ! Nouveau record personnel."
      :"✨ Grille résolue en "+moves+" coups. Bien joué !");
    if(typeof window.CustomEvent==="function"){
      document.dispatchEvent(new window.CustomEvent("omni:game-complete",{
        detail:{targetId:"omni-game-logic",gameId:"logic",won:true,score:moves}
      }));
      document.dispatchEvent(new window.CustomEvent("omni:game-win",{
        detail:{targetId:"omni-game-logic",gameId:"logic",score:moves}
      }));
    }
  }
  function playMove(row,col) {
    if(finished||!board.length)return;
    undoStack.push(cloneBoard(board));
    board=toggleCell(board,row,col);
    moves++;
    renderBoard();
    if(isSolved(board))finishGame();
    else setStatus("Continue : éteins toutes les cases. "+moves+" coup"+(moves>1?"s":"")+".");
    const motion=window.OMNI_MOTION_API;
    if(motion&&typeof motion.play==="function")motion.play("tap",elements.grid.children[row*size+col]);
  }
  function newPuzzle(nextSize=size) {
    size=normalizeSize(nextSize);
    if(elements.size.value!==String(size))elements.size.value=String(size);
    board=generatePuzzle(size);
    undoStack=[];
    moves=0;
    finished=false;
    started=true;
    stats.played[size]=(stats.played[size]||0)+1;
    saveStats();
    renderBoard();
    setStatus("Nouvelle grille "+size+"×"+size+". Éteins toutes les cases lumineuses.");
  }
  function undoMove() {
    if(!undoStack.length||finished)return;
    board=undoStack.pop();
    moves=Math.max(0,moves-1);
    renderBoard();
    setStatus("Dernier coup annulé. À toi de continuer !");
  }
  function init() {
    const panel=document.getElementById("omni-game-logic");
    if(!panel)return;
    elements={
      panel,
      size:document.getElementById("omni-logic-size"),
      grid:document.getElementById("omni-logic-grid"),
      moves:document.getElementById("logic-moves"),
      played:document.getElementById("logic-played"),
      wins:document.getElementById("logic-wins"),
      best:document.getElementById("logic-best"),
      status:document.getElementById("omni-logic-status"),
      undo:document.getElementById("omni-logic-undo"),
      reset:document.getElementById("omni-logic-new")
    };
    if(Object.values(elements).some(value=>!value))return;
    try{stats=normalizeStats(window.localStorage.getItem(STORAGE_KEY));}
    catch(error){stats=normalizeStats(null);}
    elements.size.addEventListener("change",()=>newPuzzle(elements.size.value));
    elements.undo.addEventListener("click",undoMove);
    elements.reset.addEventListener("click",()=>newPuzzle(elements.size.value));
    updateStatsView();
    if(!started){board=generatePuzzle(size);renderBoard();setStatus("Ouvre une partie pour commencer à résoudre la grille.");}
    const originalOpen=window.ouvrirMiniJeu;
    if(typeof originalOpen==="function"&&!originalOpen.__omniLogicWrapped){
      const wrappedOpen=function(name){
        const result=originalOpen.apply(this,arguments);
        if(name==="logic"&&!started)newPuzzle(elements.size.value);
        return result;
      };
      wrappedOpen.__omniLogicWrapped=true;
      window.ouvrirMiniJeu=wrappedOpen;
    }
  }

  window.OMNI_LOGIC_GAME_API=Object.freeze({
    version:1,
    storageKey:STORAGE_KEY,
    allowedSizes:ALLOWED_SIZES,
    normalizeSize,
    cloneBoard,
    toggleCell,
    isSolved,
    generatePuzzle,
    normalizeStats
  });
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();
