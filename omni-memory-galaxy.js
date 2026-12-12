/* OMNI-APP — Memory Galaxy : mémoire avancée, sans achats ni monnaie virtuelle. */
(() => {
  "use strict";
  const STORAGE_KEY = "omni_memory_galaxy_stats_v1";
  const SIZES = Object.freeze([4, 6]);
  const SYMBOLS = Object.freeze(["🌙","🚀","🪐","⭐","☄️","🌌","🛰️","👾","💎","🧩","🦊","🐉","🦄","🌈","🔮","🎮","⚡","🪄"]);
  function normalizeSize(value) { return Number(value) === 6 ? 6 : 4; }
  function createDeck(sizeValue) {
    const pairs = normalizeSize(sizeValue) ** 2 / 2;
    return Array.from({length:pairs},(_,index)=>({pairId:index,symbol:SYMBOLS[index]}))
      .flatMap(card=>[{...card},{...card}]);
  }
  function shuffleDeck(cardsValue, randomValue = Math.random) {
    const cards = Array.isArray(cardsValue)
      ? cardsValue.filter(card=>card&&typeof card==="object").map(card=>({pairId:card.pairId,symbol:card.symbol}))
      : [];
    const random = typeof randomValue==="function" ? randomValue : Math.random;
    for(let index=cards.length-1;index>0;index--){
      let sample=0;
      try{const value=Number(random());if(Number.isFinite(value))sample=Math.max(0,Math.min(.999999999,value));}catch{sample=0;}
      const target=Math.floor(sample*(index+1));
      [cards[index],cards[target]]=[cards[target],cards[index]];
    }
    return cards;
  }
  function resolvePair(first,second){
    if(!first||!second||typeof first!=="object"||typeof second!=="object"||first===second)return "invalid";
    return first.pairId===second.pairId?"match":"mismatch";
  }
  function normalizeStats(rawValue){
    let source=rawValue;
    if(typeof source==="string"){try{source=JSON.parse(source);}catch{source={};}}
    if(!source||typeof source!=="object"||Array.isArray(source))source={};
    const played={},wins={},bestMoves={};
    SIZES.forEach(size=>{
      const safe=value=>{const number=Number(value);return Number.isSafeInteger(number)&&number>=0?number:0;};
      played[size]=safe(source.played&&source.played[size]);
      wins[size]=Math.min(played[size],safe(source.wins&&source.wins[size]));
      const best=Number(source.bestMoves&&source.bestMoves[size]);
      bestMoves[size]=Number.isSafeInteger(best)&&best>0?best:null;
    });
    return {played,wins,bestMoves};
  }
  let initialized=false,board=null,size=4,moves=0,matchedPairs=0,firstIndex=null;
  let pendingMismatch=null,mismatchTimer=null,gameComplete=false,stats=normalizeStats(null);
  let gridNode=null,statusNode=null,sizeSelect=null,movesNode=null,pairsNode=null,bestNode=null,playedNode=null,winsNode=null;
  function readStats(){
    try{return normalizeStats(window.localStorage.getItem(STORAGE_KEY));}
    catch(error){console.warn("OMNI Memory Galaxy : statistiques locales indisponibles.",error);return normalizeStats(null);}
  }
  function saveStats(){
    try{window.localStorage.setItem(STORAGE_KEY,JSON.stringify(stats));return true;}
    catch(error){console.warn("OMNI Memory Galaxy : impossible d'enregistrer les statistiques.",error);return false;}
  }
  function announce(message){if(statusNode)statusNode.textContent=message;}
  function clearMismatchTimer(){
    if(mismatchTimer!==null)window.clearTimeout(mismatchTimer);
    mismatchTimer=null;pendingMismatch=null;
  }
  function updateStats(){
    if(movesNode)movesNode.textContent=String(moves);
    if(pairsNode)pairsNode.textContent=String(matchedPairs);
    if(bestNode)bestNode.textContent=stats.bestMoves[size]===null?"—":stats.bestMoves[size]+" coups";
    if(playedNode)playedNode.textContent=String(stats.played[size]);
    if(winsNode)winsNode.textContent=String(stats.wins[size]);
  }
  function dispatchMotionEvent(name){
    if(typeof window.CustomEvent!=="function")return;
    document.dispatchEvent(new window.CustomEvent(name,{detail:{targetId:"omni-memory-galaxy-grid"}}));
  }
  function focusCard(index){
    if(!gridNode||!Number.isInteger(index))return;
    const target=gridNode.querySelector('[data-memory-galaxy-index="'+index+'"]');
    if(!target||typeof target.focus!=="function")return;
    try{target.focus({preventScroll:true});}catch{target.focus();}
  }
  function renderBoard(focusIndex=null){
    if(!gridNode||!Array.isArray(board))return;
    gridNode.style.setProperty("--omni-memory-galaxy-size",String(size));
    gridNode.dataset.size=String(size);
    gridNode.setAttribute("aria-label","Memory Galaxy, grille "+size+" par "+size+", "+matchedPairs+" paires trouvées sur "+(board.length/2)+".");
    gridNode.replaceChildren();
    board.forEach((card,index)=>{
      const button=document.createElement("button");
      button.type="button";button.className="omni-memory-galaxy-card";
      button.dataset.memoryGalaxyIndex=String(index);
      button.style.setProperty("--omni-card-index",String(index));
      button.disabled=Boolean(card.matched)||gameComplete;
      if(card.revealed)button.classList.add("is-revealed");
      if(card.matched)button.classList.add("is-matched");
      button.setAttribute("aria-label",card.matched?"Paire trouvée : "+card.symbol:card.revealed?"Carte révélée : "+card.symbol:"Carte "+(index+1)+", face cachée. Sélectionner pour la révéler.");
      const face=document.createElement("span");
      face.className="omni-memory-galaxy-face";face.setAttribute("aria-hidden","true");
      face.textContent=card.revealed||card.matched?card.symbol:"✦";
      button.appendChild(face);
      button.addEventListener("click",()=>revealCard(index));
      gridNode.appendChild(button);
    });
    updateStats();
    if(focusIndex!==null)focusCard(focusIndex);
  }
  function finishGame(){
    gameComplete=true;stats.wins[size]++;
    if(stats.bestMoves[size]===null||moves<stats.bestMoves[size])stats.bestMoves[size]=moves;
    saveStats();renderBoard();
    announce("🌟 Galaxie explorée ! Tu as trouvé les "+(board.length/2)+" paires en "+moves+" coups.");
    dispatchMotionEvent("omni:game-win");
  }
  function revealCard(index){
    if(!Array.isArray(board)||gameComplete||pendingMismatch!==null)return false;
    const card=board[index];
    if(!card||card.revealed||card.matched)return false;
    card.revealed=true;
    if(firstIndex===null){
      firstIndex=index;renderBoard(index);announce("Carte révélée. Cherche son double.");dispatchMotionEvent("omni:game-step");return true;
    }
    const previousIndex=firstIndex,previous=board[previousIndex];
    firstIndex=null;moves++;
    const result=resolvePair(previous,card);
    if(result==="match"){
      previous.matched=true;card.matched=true;matchedPairs++;renderBoard(index);
      announce("✨ Paire trouvée ! "+matchedPairs+" / "+(board.length/2)+" paires.");
      dispatchMotionEvent("omni:game-step");
      if(matchedPairs===board.length/2)finishGame();
      return true;
    }
    pendingMismatch=[previousIndex,index];renderBoard(index);
    announce("Pas de paire cette fois. Les deux cartes vont se retourner.");dispatchMotionEvent("omni:game-step");
    mismatchTimer=window.setTimeout(()=>{
      if(!Array.isArray(board)||!pendingMismatch)return;
      const [first,second]=pendingMismatch;
      if(board[first]&&!board[first].matched)board[first].revealed=false;
      if(board[second]&&!board[second].matched)board[second].revealed=false;
      clearMismatchTimer();renderBoard(second);
      announce("À toi de jouer. Essaie de mémoriser les positions.");
    },850);
    return true;
  }
  function startNewGame(){
    if(!gridNode)return false;
    clearMismatchTimer();size=normalizeSize(sizeSelect?sizeSelect.value:size);
    moves=0;matchedPairs=0;firstIndex=null;gameComplete=false;
    board=shuffleDeck(createDeck(size));stats.played[size]++;saveStats();renderBoard();
    announce("Nouvelle galaxie "+size+" × "+size+" ! Trouve les "+(board.length/2)+" paires.");
    return true;
  }
  function openGame(){
    initialize();
    if(!Array.isArray(board)||gameComplete)return startNewGame();
    if(pendingMismatch){
      const [first,second]=pendingMismatch;
      if(board[first]&&!board[first].matched)board[first].revealed=false;
      if(board[second]&&!board[second].matched)board[second].revealed=false;
      clearMismatchTimer();firstIndex=null;
    }
    renderBoard();return true;
  }
  function initialize(){
    if(initialized)return;
    gridNode=document.getElementById("omni-memory-galaxy-grid");if(!gridNode)return;
    initialized=true;
    statusNode=document.getElementById("omni-memory-galaxy-status");
    sizeSelect=document.getElementById("omni-memory-galaxy-size");
    movesNode=document.getElementById("omni-memory-galaxy-moves");
    pairsNode=document.getElementById("omni-memory-galaxy-pairs");
    bestNode=document.getElementById("omni-memory-galaxy-best");
    playedNode=document.getElementById("omni-memory-galaxy-played");
    winsNode=document.getElementById("omni-memory-galaxy-wins");
    stats=readStats();
    const newButton=document.getElementById("omni-memory-galaxy-new");
    if(newButton)newButton.addEventListener("click",startNewGame);
    if(sizeSelect)sizeSelect.addEventListener("change",()=>{
      const next=normalizeSize(sizeSelect.value);
      announce("Mode "+next+" × "+next+" sélectionné. Lance une nouvelle galaxie pour jouer.");
    });
    window.addEventListener("pagehide",clearMismatchTimer);updateStats();
  }
  window.initialiserMemoryGalaxy=openGame;
  window.OMNI_MEMORY_GALAXY_API=Object.freeze({
    version:1,storageKey:STORAGE_KEY,sizes:SIZES,symbols:SYMBOLS,
    normalizeSize,createDeck,shuffleDeck,resolvePair,normalizeStats
  });
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initialize,{once:true});
  else initialize();
})();