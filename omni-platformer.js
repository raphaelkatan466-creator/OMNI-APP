(() => {
  "use strict";

  const STORAGE_KEY = "omni_platformer_stats_v1";
  const WORLD = Object.freeze({ width: 640, height: 360 });
  const PLAYER = Object.freeze({ width: 24, height: 30, speed: 218, jumpSpeed: 520, gravity: 1260, maxFallSpeed: 820 });
  const LEVELS = Object.freeze([
    Object.freeze({
      name: "Les premières plateformes",
      spawn: Object.freeze({ x: 28, y: 296 }),
      platforms: Object.freeze([
        Object.freeze({ x: 0, y: 326, width: 640, height: 34 }),
        Object.freeze({ x: 116, y: 285, width: 108, height: 14 }),
        Object.freeze({ x: 267, y: 246, width: 112, height: 14 }),
        Object.freeze({ x: 423, y: 285, width: 112, height: 14 })
      ]),
      stars: Object.freeze([
        Object.freeze({ id: "l1-star-1", x: 78, y: 302 }),
        Object.freeze({ id: "l1-star-2", x: 168, y: 258 }),
        Object.freeze({ id: "l1-star-3", x: 321, y: 219 }),
        Object.freeze({ id: "l1-star-4", x: 477, y: 258 })
      ]),
      exit: Object.freeze({ x: 582, y: 270, width: 36, height: 56 })
    }),
    Object.freeze({
      name: "Les passerelles flottantes",
      spawn: Object.freeze({ x: 24, y: 296 }),
      platforms: Object.freeze([
        Object.freeze({ x: 0, y: 326, width: 640, height: 34 }),
        Object.freeze({ x: 95, y: 288, width: 104, height: 14 }),
        Object.freeze({ x: 225, y: 250, width: 108, height: 14 }),
        Object.freeze({ x: 356, y: 212, width: 112, height: 14 }),
        Object.freeze({ x: 490, y: 278, width: 118, height: 14 })
      ]),
      stars: Object.freeze([
        Object.freeze({ id: "l2-star-1", x: 63, y: 302 }),
        Object.freeze({ id: "l2-star-2", x: 148, y: 260 }),
        Object.freeze({ id: "l2-star-3", x: 278, y: 222 }),
        Object.freeze({ id: "l2-star-4", x: 412, y: 184 }),
        Object.freeze({ id: "l2-star-5", x: 548, y: 250 })
      ]),
      exit: Object.freeze({ x: 584, y: 222, width: 36, height: 56 })
    }),
    Object.freeze({
      name: "Le grand saut cosmique",
      spawn: Object.freeze({ x: 24, y: 296 }),
      platforms: Object.freeze([
        Object.freeze({ x: 0, y: 326, width: 640, height: 34 }),
        Object.freeze({ x: 86, y: 286, width: 100, height: 14 }),
        Object.freeze({ x: 205, y: 248, width: 102, height: 14 }),
        Object.freeze({ x: 326, y: 211, width: 104, height: 14 }),
        Object.freeze({ x: 449, y: 248, width: 105, height: 14 }),
        Object.freeze({ x: 550, y: 286, width: 76, height: 14 })
      ]),
      stars: Object.freeze([
        Object.freeze({ id: "l3-star-1", x: 54, y: 302 }),
        Object.freeze({ id: "l3-star-2", x: 132, y: 258 }),
        Object.freeze({ id: "l3-star-3", x: 253, y: 220 }),
        Object.freeze({ id: "l3-star-4", x: 376, y: 183 }),
        Object.freeze({ id: "l3-star-5", x: 499, y: 220 }),
        Object.freeze({ id: "l3-star-6", x: 582, y: 258 })
      ]),
      exit: Object.freeze({ x: 594, y: 270, width: 34, height: 56 })
    })
  ]);

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function normalizeStats(raw) {
    let source = raw;
    if (typeof source === "string") {
      try { source = JSON.parse(source); } catch { source = {}; }
    }
    if (!source || typeof source !== "object" || Array.isArray(source)) source = {};
    const count = value => {
      const n = Number(value);
      return Number.isSafeInteger(n) && n >= 0 ? Math.min(n, 1000000) : 0;
    };
    const played = count(source.played);
    return {
      played,
      wins: Math.min(played, count(source.wins)),
      levelsCompleted: count(source.levelsCompleted),
      bestLevel: clamp(count(source.bestLevel), 0, LEVELS.length),
      starsCollected: count(source.starsCollected),
      falls: count(source.falls)
    };
  }

  function createPlayer(level) {
    const spawn = level && level.spawn ? level.spawn : { x: 24, y: 296 };
    return {
      x: clamp(Number(spawn.x) || 0, 0, WORLD.width - PLAYER.width),
      y: Number.isFinite(Number(spawn.y)) ? Number(spawn.y) : 296,
      vx: 0, vy: 0,
      width: PLAYER.width, height: PLAYER.height,
      grounded: false, jumpLatch: false
    };
  }

  function stepPlayer(playerValue, controlsValue, deltaValue, platformsValue) {
    const player = playerValue && typeof playerValue === "object" ? playerValue : createPlayer();
    const controls = controlsValue && typeof controlsValue === "object" ? controlsValue : {};
    const platforms = Array.isArray(platformsValue) ? platformsValue : [];
    const dt = clamp(Number(deltaValue) || 0, 0, 1 / 30);
    const next = { ...player };
    const direction = (controls.right === true ? 1 : 0) - (controls.left === true ? 1 : 0);
    next.vx = direction * PLAYER.speed;
    next.x = clamp(next.x + next.vx * dt, 0, WORLD.width - next.width);

    if (controls.jump !== true) next.jumpLatch = false;
    if (controls.jump === true && next.grounded && !next.jumpLatch) {
      next.vy = -PLAYER.jumpSpeed;
      next.grounded = false;
      next.jumpLatch = true;
    }

    const previousBottom = player.y + player.height;
    next.vy = Math.min(PLAYER.maxFallSpeed, next.vy + PLAYER.gravity * dt);
    next.y += next.vy * dt;
    next.grounded = false;

    if (next.vy >= 0) {
      const candidates = platforms
        .filter(platform =>
          previousBottom <= platform.y + 2 &&
          next.y + next.height >= platform.y &&
          next.x + next.width > platform.x &&
          next.x < platform.x + platform.width
        )
        .sort((a, b) => a.y - b.y);
      if (candidates.length) {
        next.y = candidates[0].y - next.height;
        next.vy = 0;
        next.grounded = true;
      }
    }

    const fell = next.y > WORLD.height + 70;
    return {
      player: fell ? createPlayer({ spawn: { x: 24, y: 296 } }) : next,
      fell
    };
  }

  function collectStars(player, stars, alreadyCollected) {
    const collected = new Set(Array.isArray(alreadyCollected) ? alreadyCollected : []);
    const found = [];
    (Array.isArray(stars) ? stars : []).forEach(star => {
      if (!star || collected.has(star.id)) return;
      const radius = 11;
      const overlap =
        player.x < star.x + radius &&
        player.x + player.width > star.x - radius &&
        player.y < star.y + radius &&
        player.y + player.height > star.y - radius;
      if (overlap) {
        collected.add(star.id);
        found.push(star.id);
      }
    });
    return { collected: [...collected], found };
  }

  function touchesExit(player, exitValue) {
    const exit = exitValue && typeof exitValue === "object" ? exitValue : {};
    return player.x < exit.x + exit.width &&
      player.x + player.width > exit.x &&
      player.y < exit.y + exit.height &&
      player.y + player.height > exit.y;
  }

  let panel=null, canvas=null, context=null, statusNode=null, levelNode=null;
  let starsNode=null, playedNode=null, winsNode=null, bestNode=null;
  let controls={left:false,right:false,jump:false};
  let active=false, animationFrame=null, previousFrame=0, levelIndex=0;
  let player=createPlayer(LEVELS[0]), collected=new Set();
  let stats=normalizeStats(null), storageAvailable=true;

  function safeReadStats() {
    try { return window.localStorage.getItem(STORAGE_KEY); }
    catch (error) {
      storageAvailable=false;
      console.warn("OMNI Jump : records locaux indisponibles.",error);
      return null;
    }
  }
  function saveStats() {
    try {
      window.localStorage.setItem(STORAGE_KEY,JSON.stringify(stats));
      storageAvailable=true;
      return true;
    } catch (error) {
      storageAvailable=false;
      console.warn("OMNI Jump : impossible d'enregistrer les records.",error);
      return false;
    }
  }
  function updateStatsUI() {
    if(playedNode)playedNode.textContent=String(stats.played);
    if(winsNode)winsNode.textContent=String(stats.wins);
    if(bestNode)bestNode.textContent=stats.bestLevel?"Niveau "+stats.bestLevel+" / "+LEVELS.length:"—";
    if(levelNode)levelNode.textContent="NIVEAU "+(levelIndex+1)+" / "+LEVELS.length;
    const level=LEVELS[levelIndex]||LEVELS[0];
    if(starsNode)starsNode.textContent=collected.size+" / "+level.stars.length+" étoiles";
  }
  function setStatus(message) {
    if(statusNode)statusNode.textContent=message;
  }
  function isVisible() {
    const page=document.getElementById("page-arcade");
    const stage=document.getElementById("omni-game-stage");
    return Boolean(active&&panel&&!panel.hidden&&stage&&!stage.hidden&&page&&page.classList.contains("active")&&!document.hidden);
  }
  function roundedRect(ctx,x,y,width,height,radius) {
    const r=Math.min(radius,width/2,height/2);
    ctx.beginPath();
    ctx.moveTo(x+r,y);
    ctx.lineTo(x+width-r,y);
    ctx.quadraticCurveTo(x+width,y,x+width,y+r);
    ctx.lineTo(x+width,y+height-r);
    ctx.quadraticCurveTo(x+width,y+height,x+width-r,y+height);
    ctx.lineTo(x+r,y+height);
    ctx.quadraticCurveTo(x,y+height,x,y+height-r);
    ctx.lineTo(x,y+r);
    ctx.quadraticCurveTo(x,y,x+r,y);
    ctx.closePath();
  }
  function drawStar(ctx,x,y,radius,rotation) {
    ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.beginPath();
    for(let point=0;point<10;point++){
      const angle=-Math.PI/2+point*Math.PI/5;
      const r=point%2===0?radius:radius*.43;
      const px=Math.cos(angle)*r,py=Math.sin(angle)*r;
      if(point===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
    }
    ctx.closePath();ctx.fill();ctx.restore();
  }
  function draw(now) {
    if(!context)return;
    const level=LEVELS[levelIndex]||LEVELS[0];
    const time=Number(now)||0;
    const glow=.5+Math.sin(time/330)*.18;
    context.clearRect(0,0,WORLD.width,WORLD.height);
    const background=context.createLinearGradient(0,0,0,WORLD.height);
    background.addColorStop(0,"#10264a");
    background.addColorStop(.65,"#101936");
    background.addColorStop(1,"#071224");
    context.fillStyle=background;context.fillRect(0,0,WORLD.width,WORLD.height);

    for(let index=0;index<38;index++){
      const x=(index*167+37)%WORLD.width,y=(index*71+19)%255;
      context.fillStyle="rgba(201,235,255,"+(.22+(index%4)*.1)+")";
      context.beginPath();context.arc(x,y,index%7===0?1.8:1,0,Math.PI*2);context.fill();
    }
    level.platforms.forEach((platform,index)=>{
      const gradient=context.createLinearGradient(0,platform.y,0,platform.y+platform.height);
      gradient.addColorStop(0,index===0?"#1e6780":"#4b5eb4");
      gradient.addColorStop(1,"#162a52");
      context.fillStyle=gradient;context.shadowColor="rgba(79,222,255,.35)";context.shadowBlur=12;
      context.fillRect(platform.x,platform.y,platform.width,platform.height);
      context.shadowBlur=0;context.fillStyle="rgba(155,244,255,.82)";
      context.fillRect(platform.x,platform.y,platform.width,3);
    });
    level.stars.forEach(star=>{
      if(collected.has(star.id))return;
      context.save();context.fillStyle="rgba(250,204,21,"+glow+")";
      context.shadowColor="#facc15";context.shadowBlur=15+Math.sin(time/210+star.x)*4;
      drawStar(context,star.x,star.y,10+Math.sin(time/250+star.y)*1.2,Math.sin(time/420)*.18);
      context.restore();
    });
    const exit=level.exit;
    context.save();context.strokeStyle="#b99cff";context.lineWidth=5;
    context.shadowColor="#a78bfa";context.shadowBlur=18+Math.sin(time/190)*6;
    context.beginPath();context.ellipse(exit.x+exit.width/2,exit.y+exit.height/2,15+Math.sin(time/250)*2,25+Math.sin(time/250)*2,0,0,Math.PI*2);
    context.stroke();context.fillStyle="rgba(124,58,237,.18)";context.fill();context.restore();

    context.save();context.shadowColor="#38e8ff";context.shadowBlur=18;
    const robotGradient=context.createLinearGradient(player.x,player.y,player.x,player.y+player.height);
    robotGradient.addColorStop(0,"#9af4ff");robotGradient.addColorStop(1,"#3182ce");
    context.fillStyle=robotGradient;roundedRect(context,player.x,player.y,player.width,player.height,7);context.fill();
    context.shadowBlur=0;context.fillStyle="#07152a";context.beginPath();
    context.arc(player.x+7,player.y+10,2.4,0,Math.PI*2);context.arc(player.x+17,player.y+10,2.4,0,Math.PI*2);context.fill();
    context.strokeStyle="#d9fbff";context.lineWidth=2;context.beginPath();
    context.moveTo(player.x+7,player.y+21);context.lineTo(player.x+17,player.y+21);context.stroke();
    context.restore();
    context.fillStyle="rgba(226,246,255,.88)";context.font="700 13px system-ui,sans-serif";
    context.fillText(level.name,16,23);context.font="600 11px system-ui,sans-serif";
    context.fillStyle="rgba(190,218,244,.82)";context.fillText("Récupère les étoiles, puis rejoins le portail.",16,42);
  }
  function dispatch(name,detail) {
    if(typeof window.CustomEvent==="function")document.dispatchEvent(new window.CustomEvent(name,{detail}));
  }
  function playMotion(effect) {
    const api=window.OMNI_MOTION_API;
    if(api&&typeof api.play==="function")api.play(effect,panel);
  }
  function update(delta) {
    const level=LEVELS[levelIndex];
    if(!level)return;
    const result=stepPlayer(player,controls,delta,level.platforms);
    player=result.player;
    if(result.fell){
      stats.falls+=1;saveStats();
      setStatus("Petit détour ! Tu repars du départ de ce niveau.");
      playMotion("shake");
    }
    const collection=collectStars(player,level.stars,[...collected]);
    if(collection.found.length){
      collection.found.forEach(id=>collected.add(id));
      stats.starsCollected+=collection.found.length;saveStats();
      playMotion("sparkle");updateStatsUI();
    }
    if(collected.size===level.stars.length&&touchesExit(player,level.exit))completeLevel();
  }
  function completeLevel() {
    if(!active)return;
    const completedLevel=levelIndex+1;
    stats.levelsCompleted+=1;
    stats.bestLevel=Math.max(stats.bestLevel,completedLevel);
    saveStats();updateStatsUI();
    if(levelIndex>=LEVELS.length-1){
      stats.wins+=1;saveStats();active=false;stopLoop();
      setStatus("🏆 Bravo ! Les trois niveaux sont terminés. Tu as exploré tout le parcours.");
      playMotion("levelup");
      dispatch("omni:game-complete",{targetId:"omni-game-platformer",gameId:"platformer",won:true,score:stats.levelsCompleted});
      dispatch("omni:game-win",{targetId:"omni-game-platformer",gameId:"platformer",score:stats.levelsCompleted});
      updateStatsUI();draw(Date.now());return;
    }
    dispatch("omni:game-step",{targetId:"omni-platformer-canvas",gameId:"platformer",level:completedLevel});
    playMotion("levelup");
    levelIndex+=1;player=createPlayer(LEVELS[levelIndex]);collected=new Set();updateStatsUI();
    setStatus("✨ Niveau "+(levelIndex+1)+" débloqué ! Récupère toutes les étoiles pour atteindre le portail.");
  }
  function frame(timestamp) {
    animationFrame=null;
    if(!isVisible())return;
    const now=Number(timestamp)||0;
    const delta=previousFrame?clamp((now-previousFrame)/1000,0,1/30):1/60;
    previousFrame=now;update(delta);draw(now);
    if(active&&isVisible())animationFrame=window.requestAnimationFrame(frame);
  }
  function startLoop() {
    if(!active||animationFrame!==null||!isVisible()||typeof window.requestAnimationFrame!=="function")return;
    previousFrame=0;animationFrame=window.requestAnimationFrame(frame);
  }
  function stopLoop() {
    if(animationFrame!==null&&typeof window.cancelAnimationFrame==="function")window.cancelAnimationFrame(animationFrame);
    animationFrame=null;previousFrame=0;
  }
  function clearControls(){controls={left:false,right:false,jump:false};}
  function startGame() {
    if(!panel||!canvas||!context){setStatus("Le terrain de jeu ne peut pas être affiché dans ce navigateur.");return false;}
    stopLoop();clearControls();stats.played+=1;levelIndex=0;player=createPlayer(LEVELS[0]);collected=new Set();active=true;
    saveStats();updateStatsUI();
    setStatus("Trouve les étoiles et rejoins le portail. Tu peux prendre ton temps : aucun chronomètre !");
    draw(Date.now());startLoop();return true;
  }
  function init() {
    panel=document.getElementById("omni-game-platformer");
    if(!panel)return;
    canvas=document.getElementById("omni-platformer-canvas");
    context=canvas&&typeof canvas.getContext==="function"?canvas.getContext("2d"):null;
    statusNode=document.getElementById("omni-platformer-status");
    levelNode=document.getElementById("omni-platformer-level");
    starsNode=document.getElementById("omni-platformer-stars");
    playedNode=document.getElementById("omni-platformer-played");
    winsNode=document.getElementById("omni-platformer-wins");
    bestNode=document.getElementById("omni-platformer-best");
    stats=normalizeStats(safeReadStats());updateStatsUI();
    if(!context)setStatus("Le canvas 2D n’est pas disponible dans ce navigateur. Essaie un navigateur plus récent.");

    const controlsRoot=document.getElementById("omni-platformer-controls");
    if(controlsRoot)controlsRoot.querySelectorAll("[data-omni-platformer-control]").forEach(button=>{
      const control=button.dataset.omniPlatformerControl;
      const press=event=>{if(event&&event.preventDefault)event.preventDefault();if(["left","right","jump"].includes(control))controls[control]=true;};
      const release=event=>{if(event&&event.preventDefault)event.preventDefault();if(["left","right","jump"].includes(control))controls[control]=false;};
      button.addEventListener("pointerdown",press);button.addEventListener("pointerup",release);
      button.addEventListener("pointerleave",release);button.addEventListener("pointercancel",release);
      button.addEventListener("keydown",event=>{if(event.key===" "||event.key==="Enter")press(event);});
      button.addEventListener("keyup",release);
      button.addEventListener("click",event=>{if(event.detail===0){press(event);window.setTimeout(()=>{controls[control]=false;},140);}});
    });

    document.addEventListener("keydown",event=>{
      if(!isVisible())return;
      const target=event.target;
      if(target&&(target.tagName==="INPUT"||target.tagName==="TEXTAREA"||target.tagName==="SELECT"||target.isContentEditable))return;
      const key=String(event.key||"").toLowerCase();
      if(["arrowleft","a"].includes(key))controls.left=true;
      else if(["arrowright","d"].includes(key))controls.right=true;
      else if(["arrowup","w"," "].includes(key))controls.jump=true;
      else return;
      event.preventDefault();
    });
    document.addEventListener("keyup",event=>{
      const key=String(event.key||"").toLowerCase();
      if(["arrowleft","a"].includes(key))controls.left=false;
      else if(["arrowright","d"].includes(key))controls.right=false;
      else if(["arrowup","w"," "].includes(key))controls.jump=false;
    });
    window.addEventListener("blur",clearControls);
    document.addEventListener("visibilitychange",()=>{
      if(document.hidden){stopLoop();clearControls();}else startLoop();
    });
    const reset=document.getElementById("omni-platformer-restart");
    if(reset)reset.addEventListener("click",startGame);

    const originalOpen=window.ouvrirMiniJeu;
    if(typeof originalOpen==="function"&&!originalOpen.__omniPlatformerWrapped){
      const wrapped=function(id){
        const result=originalOpen.apply(this,arguments);
        if(String(id)==="platformer")startGame();else stopLoop();
        return result;
      };
      wrapped.__omniPlatformerWrapped=true;window.ouvrirMiniJeu=wrapped;
    }
    const originalSwitch=window.switchTab;
    if(typeof originalSwitch==="function"&&!originalSwitch.__omniPlatformerWrapped){
      const wrapped=function(tabId){
        const result=originalSwitch.apply(this,arguments);
        if(tabId==="arcade")startLoop();else stopLoop();
        return result;
      };
      wrapped.__omniPlatformerWrapped=true;window.switchTab=wrapped;
    }
    if(context)draw(Date.now());
  }

  window.OMNI_PLATFORMER_API=Object.freeze({
    version:1,storageKey:STORAGE_KEY,world:WORLD,levels:LEVELS,
    normalizeStats,createPlayer,stepPlayer,collectStars,touchesExit,
    stop:()=>{active=false;stopLoop();clearControls();},
    start:startGame,getStats:()=>({...stats})
  });
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();
