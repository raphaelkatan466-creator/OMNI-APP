(() => {
  "use strict";
  const STORAGE_KEY = "omni_periodic_missions_v1";
  const GAME_IDS = Object.freeze(["simon","snake","memory","reflex","pong","2048","morpion","space","quiz","word","maze","math","logic"]);
  const PAGE_IDS = Object.freeze(["home","clicker","cards","arcade","pets","sandbox","dilemme","capsule","secrets","vent","shop","codex","wheel","points","universe","notifications"]);
  const GOALS = Object.freeze({
    week: Object.freeze([
      Object.freeze({id:"arcade",title:"Tour d’Arcade",description:"Lance trois mini-jeux différents.",metric:"games",target:3,badge:"Explorateur Arcade",icon:"🎮"}),
      Object.freeze({id:"explore",title:"Curiosité OMNI",description:"Visite cinq rubriques différentes.",metric:"pages",target:5,badge:"Curieux de l’Univers",icon:"🧭"}),
      Object.freeze({id:"pizza",title:"Clics en série",description:"Effectue quarante clics Pizza Clicker.",metric:"pizzaClicks",target:40,badge:"As du Clicker",icon:"🍕"})
    ]),
    month: Object.freeze([
      Object.freeze({id:"arcade",title:"Grand explorateur Arcade",description:"Lance huit mini-jeux différents.",metric:"games",target:8,badge:"Champion Arcade",icon:"🏆"}),
      Object.freeze({id:"explore",title:"Tour de l’Univers",description:"Visite dix rubriques différentes.",metric:"pages",target:10,badge:"Cartographe OMNI",icon:"🌌"}),
      Object.freeze({id:"pizza",title:"Four cosmique",description:"Effectue deux cents clics Pizza Clicker.",metric:"pizzaClicks",target:200,badge:"Maître Pizza",icon:"🍕"}),
      Object.freeze({id:"contracts",title:"Régularité tranquille",description:"Récupère cinq contrats quotidiens déjà terminés.",metric:"contracts",target:5,badge:"Régulier OMNI",icon:"📋"})
    ])
  });
  const MAX_HISTORY = 6;
  const MAX_BADGE_HISTORY = 100;
  let store = null;
  let statusNode = null;
  let initialized = false;
  let lastObservedPizzaClicks = 0;

  function safeCount(value, maximum = 1000000) {
    const number = Number(value);
    return Number.isSafeInteger(number) && number >= 0 ? Math.min(number, maximum) : 0;
  }
  function parseObject(raw) {
    let source = raw;
    if (typeof source === "string") {
      try { source = JSON.parse(source); } catch { source = null; }
    }
    return source && typeof source === "object" && !Array.isArray(source) ? source : null;
  }
  function formatDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth()+1).padStart(2,"0");
    const d = String(date.getDate()).padStart(2,"0");
    return y+"-"+m+"-"+d;
  }
  function getWeekId(dateValue = new Date()) {
    const date = new Date(dateValue.getFullYear(),dateValue.getMonth(),dateValue.getDate());
    const day = (date.getDay()+6)%7;
    date.setDate(date.getDate()-day);
    return formatDate(date);
  }
  function getMonthId(dateValue = new Date()) {
    return dateValue.getFullYear()+"-"+String(dateValue.getMonth()+1).padStart(2,"0");
  }
  function validIds(values, allowed, maximum) {
    return [...new Set((Array.isArray(values)?values:[]).filter(value=>typeof value==="string"&&allowed.includes(value)))].slice(0,maximum);
  }
  function normalizePeriod(raw, periodId, kind) {
    const source = parseObject(raw) || {};
    const goalIds = GOALS[kind].map(goal=>goal.id);
    return {
      id: periodId,
      games: validIds(source.games,GAME_IDS,GAME_IDS.length),
      pages: validIds(source.pages,PAGE_IDS,PAGE_IDS.length),
      pizzaClicks: safeCount(source.pizzaClicks,100000),
      contracts: safeCount(source.contracts,10000),
      unlocked: validIds(source.unlocked,goalIds,goalIds.length)
    };
  }
  function periodHasActivity(period) {
    return Boolean(period && (period.games.length || period.pages.length || period.pizzaClicks || period.contracts || period.unlocked.length));
  }
  function normalizeHistory(raw, kind) {
    if (!Array.isArray(raw)) return [];
    const valid = raw.filter(item=>item&&typeof item.id==="string"&&
      (kind==="week"?/^\d{4}-\d{2}-\d{2}$/.test(item.id):/^\d{4}-\d{2}$/.test(item.id)))
      .map(item=>normalizePeriod(item,item.id,kind))
      .filter(periodHasActivity);
    const byId = new Map(valid.map(item=>[item.id,item]));
    return [...byId.values()].sort((a,b)=>a.id.localeCompare(b.id)).slice(-MAX_HISTORY);
  }
  function normalizeBadgeHistory(raw) {
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    const records = [];
    raw.forEach(entry => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return;
      const kind = entry.kind;
      if (kind !== "week" && kind !== "month") return;
      const periodId = typeof entry.periodId === "string" ? entry.periodId : "";
      const parts = periodId.split("-");
      const expectedLengths = kind === "week" ? [4,2,2] : [4,2];
      const validPeriod = parts.length === expectedLengths.length &&
        parts.every((part,index) => part.length === expectedLengths[index] &&
          [...part].every(character => character >= "0" && character <= "9"));
      if (!validPeriod || typeof entry.goalId !== "string") return;
      const goal = GOALS[kind].find(item => item.id === entry.goalId);
      if (!goal) return;
      const id = kind + "-" + periodId.replace(/-/g, "") + "-" + goal.id;
      if (seen.has(id)) return;
      seen.add(id);
      const unlockedAt = typeof entry.unlockedAt === "string" && Number.isFinite(Date.parse(entry.unlockedAt))
        ? new Date(entry.unlockedAt).toISOString()
        : null;
      const badge = typeof entry.badge === "string" && entry.badge.trim()
        ? entry.badge.trim().slice(0, 60)
        : goal.badge;
      records.push({ id, kind, periodId, goalId: goal.id, badge, unlockedAt });
    });
    records.sort((a,b) => {
      const left = a.unlockedAt ? Date.parse(a.unlockedAt) : 0;
      const right = b.unlockedAt ? Date.parse(b.unlockedAt) : 0;
      return right-left || b.id.localeCompare(a.id);
    });
    return records.slice(0,MAX_BADGE_HISTORY);
  }

  function buildLegacyBadgeHistory(weeklyHistory, monthlyHistory, currentWeek, currentMonth) {
    const periods = [
      ...(weeklyHistory || []).map(period => ({kind:"week",period})),
      ...(monthlyHistory || []).map(period => ({kind:"month",period})),
      {kind:"week",period:currentWeek},
      {kind:"month",period:currentMonth}
    ];
    return periods.flatMap(({kind,period}) =>
      (period && Array.isArray(period.unlocked) ? period.unlocked : []).map(goalId => {
        const goal = GOALS[kind].find(item => item.id === goalId);
        return goal ? {kind,periodId:period.id,goalId:goal.id,badge:goal.badge,unlockedAt:null} : null;
      }).filter(Boolean)
    );
  }

  function normalizeStore(raw, now = new Date()) {
    const source=parseObject(raw)||{};
    const currentWeekId=getWeekId(now), currentMonthId=getMonthId(now);
    let weeklyHistory=normalizeHistory(source.weeklyHistory,"week");
    let monthlyHistory=normalizeHistory(source.monthlyHistory,"month");
    if (source.currentWeek && source.currentWeek.id!==currentWeekId) {
      const previous=normalizePeriod(source.currentWeek,source.currentWeek.id,"week");
      if(periodHasActivity(previous))weeklyHistory=normalizeHistory([...weeklyHistory,previous],"week");
    }
    if (source.currentMonth && source.currentMonth.id!==currentMonthId) {
      const previous=normalizePeriod(source.currentMonth,source.currentMonth.id,"month");
      if(periodHasActivity(previous))monthlyHistory=normalizeHistory([...monthlyHistory,previous],"month");
    }
    const currentWeek=normalizePeriod(source.currentWeek,currentWeekId,"week");
    const currentMonth=normalizePeriod(source.currentMonth,currentMonthId,"month");
    const fallbackLifetimeBadges=[...weeklyHistory,...monthlyHistory,currentWeek,currentMonth]
      .reduce((total,period)=>total+period.unlocked.length,0);
    const lifetimeBadges=source.lifetimeBadges===undefined
      ? Math.min(1000000,fallbackLifetimeBadges)
      : safeCount(source.lifetimeBadges,1000000);
    const badgeHistory = normalizeBadgeHistory([
      ...buildLegacyBadgeHistory(weeklyHistory,monthlyHistory,currentWeek,currentMonth),
      ...(Array.isArray(source.badgeHistory) ? source.badgeHistory : [])
    ]);
    return {version:1,currentWeek,currentMonth,weeklyHistory,monthlyHistory,lifetimeBadges,badgeHistory};
  }
  function getGoalProgress(goal, period) {
    if(!goal||!period)return 0;
    if(goal.metric==="games")return period.games.length;
    if(goal.metric==="pages")return period.pages.length;
    if(goal.metric==="pizzaClicks")return period.pizzaClicks;
    if(goal.metric==="contracts")return period.contracts;
    return 0;
  }
  function safeRead() {
    try{return window.localStorage.getItem(STORAGE_KEY);}
    catch(error){console.warn("OMNI Missions : stockage local indisponible.",error);return null;}
  }
  function safeWrite() {
    try{window.localStorage.setItem(STORAGE_KEY,JSON.stringify(store));return true;}
    catch(error){console.warn("OMNI Missions : enregistrement impossible.",error);return false;}
  }
  function setStatus(message) {
    if(statusNode)statusNode.textContent=message;
  }
  function notifyBadge(kind,goal,periodId) {
    const notifications=window.OMNI_NOTIFICATIONS_API;
    if(notifications&&typeof notifications.notify==="function"){
      const safePeriod=periodId.replace(/[^0-9]/g,"");
      notifications.notify({
        id:"mission-"+kind+"-"+safePeriod+"-"+goal.id,
        category:"achievement",
        title:"Badge de mission débloqué",
        message:goal.badge+" : "+goal.description+" Aucun Point OMNI n’a été attribué ou dépensé."
      });
    }
  }
  function withMutation(mutator) {
    if(!store)return false;
    const before=JSON.stringify(store);
    const newlyUnlocked=[];
    mutator(store);
    for(const [kind,period] of [["week",store.currentWeek],["month",store.currentMonth]]){
      GOALS[kind].forEach(goal=>{
        if(getGoalProgress(goal,period)>=goal.target&&!period.unlocked.includes(goal.id)){
          period.unlocked.push(goal.id);
          newlyUnlocked.push({kind,periodId:period.id,goal});
        }
      });
    }
    if(newlyUnlocked.length) {
      store.lifetimeBadges=Math.min(1000000,safeCount(store.lifetimeBadges)+newlyUnlocked.length);
      const unlockedAt=new Date().toISOString();
      const newBadgeRecords=newlyUnlocked.map(item=>({
        kind:item.kind,periodId:item.periodId,goalId:item.goal.id,
        badge:item.goal.badge,unlockedAt
      }));
      store.badgeHistory=normalizeBadgeHistory([...(store.badgeHistory||[]),...newBadgeRecords]);
    }
    if(!safeWrite()){
      store=JSON.parse(before);
      setStatus("Les missions ne peuvent pas être enregistrées sur cet appareil. Tes jeux et tes Points OMNI restent inchangés.");
      render();
      return false;
    }
    render();
    newlyUnlocked.forEach(item=>{
      if(typeof window.CustomEvent==="function") {
        document.dispatchEvent(new window.CustomEvent("omni:mission-badge-unlocked",{
          detail:{kind:item.kind,goalId:item.goal.id,badge:item.goal.badge,periodId:item.periodId}
        }));
      }
      notifyBadge(item.kind,item.goal,item.periodId);
      const card=document.querySelector('[data-period="'+item.kind+'"][data-goal="'+item.goal.id+'"]');
      const motion=window.OMNI_MOTION_API;
      if(motion&&typeof motion.play==="function")motion.play("unlock",card||document.getElementById("omni-periodic-missions"));
    });
    if(newlyUnlocked.length)setStatus(newlyUnlocked.length+" badge(s) de mission débloqué(s) ! Aucun Point OMNI n’a changé.");
    return true;
  }
  function recordGame(id) {
    if(!GAME_IDS.includes(id))return;
    if(store.currentWeek.games.includes(id)&&store.currentMonth.games.includes(id))return;
    withMutation(current=>{
      if(!current.currentWeek.games.includes(id))current.currentWeek.games.push(id);
      if(!current.currentMonth.games.includes(id))current.currentMonth.games.push(id);
    });
  }
  function recordPage(id) {
    if(!PAGE_IDS.includes(id))return;
    if(store.currentWeek.pages.includes(id)&&store.currentMonth.pages.includes(id))return;
    withMutation(current=>{
      if(!current.currentWeek.pages.includes(id))current.currentWeek.pages.push(id);
      if(!current.currentMonth.pages.includes(id))current.currentMonth.pages.push(id);
    });
  }
  function recordPizzaClicks(amount) {
    const increment=safeCount(amount,100000);
    if(!increment)return;
    withMutation(current=>{
      current.currentWeek.pizzaClicks=Math.min(100000,current.currentWeek.pizzaClicks+increment);
      current.currentMonth.pizzaClicks=Math.min(100000,current.currentMonth.pizzaClicks+increment);
    });
  }
  function recordContract() {
    withMutation(current=>{
      current.currentWeek.contracts=Math.min(10000,current.currentWeek.contracts+1);
      current.currentMonth.contracts=Math.min(10000,current.currentMonth.contracts+1);
    });
  }
  function installHooks() {
    const originalSwitch=window.switchTab;
    if(typeof originalSwitch==="function"&&!originalSwitch.__omniPeriodicWrapped){
      const wrapped=function(tabId){
        const result=originalSwitch.apply(this,arguments);
        const page=document.getElementById("page-"+tabId);
        if(page&&page.classList.contains("active"))recordPage(tabId);
        return result;
      };
      wrapped.__omniPeriodicWrapped=true;
      window.switchTab=wrapped;
    }
    const originalOpen=window.ouvrirMiniJeu;
    if(typeof originalOpen==="function"&&!originalOpen.__omniPeriodicWrapped){
      const wrapped=function(gameId){
        const result=originalOpen.apply(this,arguments);
        const panel=document.getElementById("omni-game-"+gameId);
        const stage=document.getElementById("omni-game-stage");
        if(GAME_IDS.includes(gameId)&&panel&&!panel.hidden&&stage&&!stage.hidden)recordGame(gameId);
        return result;
      };
      wrapped.__omniPeriodicWrapped=true;
      window.ouvrirMiniJeu=wrapped;
    }
    const originalClaim=window.reclamerContratQuotidien;
    if(typeof originalClaim==="function"&&!originalClaim.__omniPeriodicWrapped){
      const wrapped=function(id){
        const state=window.OMNI_STATE||{};
        const before=Array.isArray(state.dailyContracts&&state.dailyContracts.claimed)?state.dailyContracts.claimed.includes(id):false;
        const result=originalClaim.apply(this,arguments);
        const afterState=window.OMNI_STATE||{};
        const after=Array.isArray(afterState.dailyContracts&&afterState.dailyContracts.claimed)&&afterState.dailyContracts.claimed.includes(id);
        if(!before&&after)recordContract();
        return result;
      };
      wrapped.__omniPeriodicWrapped=true;
      window.reclamerContratQuotidien=wrapped;
    }
    const originalSave=window.sauvegarderDonnees;
    if(typeof originalSave==="function"&&!originalSave.__omniPeriodicWrapped){
      const state=window.OMNI_STATE||{};
      lastObservedPizzaClicks=safeCount(state.pizzaClicks);
      const wrapped=function(){
        const result=originalSave.apply(this,arguments);
        if(result===true){
          const current=safeCount(window.OMNI_STATE&&window.OMNI_STATE.pizzaClicks);
          const delta=current>=lastObservedPizzaClicks?current-lastObservedPizzaClicks:0;
          lastObservedPizzaClicks=current;
          if(delta>0)recordPizzaClicks(delta);
        }
        return result;
      };
      wrapped.__omniPeriodicWrapped=true;
      window.sauvegarderDonnees=wrapped;
    }
  }
  function periodLabel(kind,id) {
    if(kind==="week"){
      const parts=id.split("-").map(Number);
      const date=new Date(parts[0],parts[1]-1,parts[2]);
      return "Semaine du "+date.toLocaleDateString("fr-FR",{day:"numeric",month:"long"});
    }
    const [year,month]=id.split("-").map(Number);
    return new Date(year,month-1,1).toLocaleDateString("fr-FR",{month:"long",year:"numeric"});
  }
  function element(tag,className,text) {
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text!==undefined)node.textContent=String(text);
    return node;
  }
  function renderPeriod(kind,period,host) {
    const goals=GOALS[kind];
    host.replaceChildren();
    goals.forEach(goal=>{
      const progress=getGoalProgress(goal,period);
      const complete=progress>=goal.target;
      const unlocked=period.unlocked.includes(goal.id);
      const card=element("article","omni-periodic-goal"+(complete?" is-complete":""));
      card.dataset.period=kind;
      card.dataset.goal=goal.id;
      const header=element("div","omni-periodic-goal-header");
      header.append(element("span","omni-periodic-goal-icon",goal.icon),element("strong","",goal.title));
      const reward=element("span","omni-periodic-goal-badge",unlocked?"🏅 Badge obtenu":"🏅 Badge à débloquer");
      card.append(header,element("p","omni-periodic-goal-description",goal.description));
      const progressCopy=element("div","omni-periodic-goal-progress-copy");
      progressCopy.append(element("span","","PROGRESSION"),element("strong","",Math.min(progress,goal.target)+" / "+goal.target));
      const track=element("div","omni-periodic-goal-track");
      track.setAttribute("role","progressbar");
      track.setAttribute("aria-label","Progression : "+goal.title);
      track.setAttribute("aria-valuemin","0");
      track.setAttribute("aria-valuemax",String(goal.target));
      track.setAttribute("aria-valuenow",String(Math.min(progress,goal.target)));
      const fill=element("span","");
      fill.style.width=Math.min(100,Math.round(progress/goal.target*100))+"%";
      track.append(fill);
      card.append(progressCopy,track,reward);
      if(unlocked)card.append(element("small","omni-periodic-goal-earned","Badge « "+goal.badge+" » conservé dans cet historique local."));
      host.append(card);
    });
  }
  function renderHistory(kind,history,host) {
    host.replaceChildren();
    const title=element("h4","omni-periodic-history-title",kind==="week"?"Semaines précédentes":"Mois précédents");
    host.append(title);
    if(!history.length){
      host.append(element("p","omni-periodic-empty","Aucune période précédente enregistrée sur cet appareil."));
      return;
    }
    [...history].reverse().slice(0,4).forEach(period=>{
      const earned=GOALS[kind].filter(goal=>period.unlocked.includes(goal.id));
      const item=element("article","omni-periodic-history-card");
      item.append(element("strong","",periodLabel(kind,period.id)));
      item.append(element("small","",earned.length+" / "+GOALS[kind].length+" badges • "+period.games.length+" jeux • "+period.pages.length+" rubriques"));
      if(earned.length)item.append(element("p","",earned.map(goal=>goal.badge).join(" • ")));
      host.append(item);
    });
  }
  function render() {
    if(!store)return;
    const weekTitle=document.getElementById("omni-weekly-period-label");
    const monthTitle=document.getElementById("omni-monthly-period-label");
    if(weekTitle)weekTitle.textContent=periodLabel("week",store.currentWeek.id);
    if(monthTitle)monthTitle.textContent=periodLabel("month",store.currentMonth.id);
    const weekGrid=document.getElementById("omni-weekly-goals");
    const monthGrid=document.getElementById("omni-monthly-goals");
    if(weekGrid)renderPeriod("week",store.currentWeek,weekGrid);
    if(monthGrid)renderPeriod("month",store.currentMonth,monthGrid);
    const weeklyHistory=document.getElementById("omni-weekly-history");
    const monthlyHistory=document.getElementById("omni-monthly-history");
    if(weeklyHistory)renderHistory("week",store.weeklyHistory,weeklyHistory);
    if(monthlyHistory)renderHistory("month",store.monthlyHistory,monthlyHistory);
    const badges=document.getElementById("omni-periodic-badge-count");
    if(badges)badges.textContent=String(store.currentWeek.unlocked.length+store.currentMonth.unlocked.length);
  }
  function initialize() {
    if(initialized)return;
    initialized=true;
    const root=document.getElementById("omni-periodic-missions");
    if(!root)return;
    statusNode=document.getElementById("omni-periodic-missions-status");
    store=normalizeStore(safeRead());
    if(!safeWrite())setStatus("Les objectifs restent visibles, mais leur progression ne peut pas être enregistrée sur cet appareil.");
    render();
    installHooks();
    setStatus("Objectifs personnels facultatifs. Les badges sont locaux et décoratifs ; aucun Point OMNI n’est gagné ou dépensé ici.");
  }

  window.OMNI_PERIODIC_MISSIONS_API=Object.freeze({
    version:1,storageKey:STORAGE_KEY,gameIds:GAME_IDS,pageIds:PAGE_IDS,
    goals:GOALS,getWeekId,getMonthId,normalizePeriod,normalizeStore,
    normalizeBadgeHistory,buildLegacyBadgeHistory,maxBadgeHistory:MAX_BADGE_HISTORY,
    getGoalProgress,periodHasActivity
  });
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initialize,{once:true});
  else initialize();
})();
