(() => {
  "use strict";
  const STORAGE_KEY = "omni_periodic_missions_v1";
  const GAME_IDS = Object.freeze(["simon","snake","memory","reflex","pong","2048","morpion","space","quiz","word","maze","math","logic","slide","memory-pro","minesweeper"]);
  const PAGE_IDS = Object.freeze(["home","clicker","cards","arcade","pets","sandbox","dilemme","capsule","secrets","vent","shop","codex","wheel","points","universe","notifications","profile","progression"]);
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
  let calendarRoot = null;
  let calendarGrid = null;
  let calendarMonthLabel = null;
  let calendarWeeklySummary = null;
  let calendarMonthlySummary = null;
  let calendarResetSummary = null;
  let calendarPreviousButton = null;
  let calendarNextButton = null;
  let calendarYear = null;
  let calendarMonth = null;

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
    const byId = new Map();
    raw.forEach(entry => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return;
      const kind = entry.kind;
      if (kind !== "week" && kind !== "month") return;
      const periodId = typeof entry.periodId === "string" ? entry.periodId : "";
      const validPeriod = kind === "week"
        ? /^\d{4}-\d{2}-\d{2}$/.test(periodId)
        : /^\d{4}-\d{2}$/.test(periodId);
      if (!validPeriod || typeof entry.goalId !== "string") return;
      const goal = GOALS[kind].find(item => item.id === entry.goalId);
      if (!goal) return;
      const id = kind + "-" + periodId.replace(/-/g, "") + "-" + goal.id;
      const unlockedAt = typeof entry.unlockedAt === "string" && Number.isFinite(Date.parse(entry.unlockedAt))
        ? new Date(entry.unlockedAt).toISOString()
        : null;
      const badge = typeof entry.badge === "string" && entry.badge.trim()
        ? entry.badge.trim().slice(0, 60)
        : goal.badge;
      const existing = byId.get(id);
      if (!existing || (!existing.unlockedAt && unlockedAt)) {
        byId.set(id, { id, kind, periodId, goalId: goal.id, badge, unlockedAt });
      }
    });
    const records = [...byId.values()];
    records.sort((a, b) => {
      const left = a.unlockedAt ? Date.parse(a.unlockedAt) : 0;
      const right = b.unlockedAt ? Date.parse(b.unlockedAt) : 0;
      return right - left || b.id.localeCompare(a.id);
    });
    return records.slice(0, MAX_BADGE_HISTORY);
  }

  function buildLegacyBadgeHistory(weeklyHistory, monthlyHistory, currentWeek, currentMonth) {
    const periods = [
      ...(weeklyHistory || []).map(period => ({ kind: "week", period })),
      ...(monthlyHistory || []).map(period => ({ kind: "month", period })),
      { kind: "week", period: currentWeek },
      { kind: "month", period: currentMonth }
    ];
    return periods.flatMap(({ kind, period }) =>
      (period && Array.isArray(period.unlocked) ? period.unlocked : []).map(goalId => {
        const goal = GOALS[kind].find(item => item.id === goalId);
        return goal ? {
          kind, periodId: period.id, goalId: goal.id, badge: goal.badge, unlockedAt: null
        } : null;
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
    const legacyBadgeHistory = buildLegacyBadgeHistory(weeklyHistory, monthlyHistory, currentWeek, currentMonth);
    const badgeHistory = normalizeBadgeHistory([
      ...(Array.isArray(source.badgeHistory) ? source.badgeHistory : []),
      ...legacyBadgeHistory
    ]);
    return {version:1,currentWeek,currentMonth,weeklyHistory,monthlyHistory,lifetimeBadges,badgeHistory};
  }
  function createCalendarSnapshot(raw, yearValue, monthValue, nowValue = new Date()) {
    const now = nowValue instanceof Date && Number.isFinite(nowValue.getTime())
      ? new Date(nowValue.getTime())
      : new Date();
    const normalized = normalizeStore(raw, now);
    const numericYear = Number(yearValue);
    const numericMonth = Number(monthValue);
    const requestedYear = Number.isSafeInteger(numericYear) ? numericYear : now.getFullYear();
    const requestedMonth = Number.isSafeInteger(numericMonth) ? Math.max(0, Math.min(11, numericMonth)) : now.getMonth();
    const minimumMonth = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const maximumMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    let selectedMonth = new Date(requestedYear, requestedMonth, 1);
    if (selectedMonth < minimumMonth) selectedMonth = minimumMonth;
    if (selectedMonth > maximumMonth) selectedMonth = maximumMonth;

    const year = selectedMonth.getFullYear();
    const month = selectedMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const mondayOffset = (firstDay.getDay() + 6) % 7;
    const cellCount = Math.ceil((mondayOffset + daysInMonth) / 7) * 7;
    const todayId = formatDate(now);
    const activeWeekId = getWeekId(now);
    const activeMonthId = getMonthId(now);
    const weeklyPeriods = new Map([
      ...normalized.weeklyHistory.map(period => [period.id, period]),
      [normalized.currentWeek.id, normalized.currentWeek]
    ]);
    const cells = Array.from({ length: cellCount }, (_, index) => {
      const date = new Date(year, month, index - mondayOffset + 1);
      const dateId = formatDate(date);
      const weekId = getWeekId(date);
      const weekPeriod = weeklyPeriods.get(weekId) || null;
      return {
        date: dateId,
        day: date.getDate(),
        inMonth: date.getMonth() === month,
        isToday: dateId === todayId,
        isCurrentWeek: weekId === activeWeekId,
        isWeekStart: (date.getDay() + 6) % 7 === 0,
        hasWeekActivity: periodHasActivity(weekPeriod),
        weekBadgeCount: weekPeriod ? weekPeriod.unlocked.length : 0
      };
    });

    const selectedMonthId = getMonthId(firstDay);
    const selectedMonthPeriod = selectedMonthId === normalized.currentMonth.id
      ? normalized.currentMonth
      : normalized.monthlyHistory.find(period => period.id === selectedMonthId) || null;
    const todayDayIndex = (now.getDay() + 6) % 7;
    const daysToWeekReset = 7 - todayDayIndex;
    const nextWeekReset = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysToWeekReset);
    const nextMonthReset = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const daysToMonthReset = Math.max(0, Math.round(
      (new Date(nextMonthReset.getFullYear(), nextMonthReset.getMonth(), nextMonthReset.getDate()) -
       new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000
    ));

    return {
      year,
      month,
      monthId: selectedMonthId,
      monthLabel: firstDay.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }),
      cells,
      currentWeekId: activeWeekId,
      currentMonthId: activeMonthId,
      currentWeekBadges: normalized.currentWeek.unlocked.length,
      weeklyGoalCount: GOALS.week.length,
      currentMonthBadges: normalized.currentMonth.unlocked.length,
      monthlyGoalCount: GOALS.month.length,
      selectedMonthBadges: selectedMonthPeriod ? selectedMonthPeriod.unlocked.length : 0,
      selectedMonthHasActivity: periodHasActivity(selectedMonthPeriod),
      nextWeekResetDate: formatDate(nextWeekReset),
      nextMonthResetDate: formatDate(nextMonthReset),
      daysToWeekReset,
      daysToMonthReset,
      canGoPrevious: selectedMonth > minimumMonth,
      canGoNext: selectedMonth < maximumMonth
    };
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
      const unlockedAt = new Date().toISOString();
      const newBadgeRecords = newlyUnlocked.map(item => ({
        kind: item.kind, periodId: item.periodId, goalId: item.goal.id,
        badge: item.goal.badge, unlockedAt
      }));
      store.badgeHistory = normalizeBadgeHistory([...(store.badgeHistory || []), ...newBadgeRecords]);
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
        if(PAGE_IDS.includes(tabId))recordPage(tabId);
        return result;
      };
      wrapped.__omniPeriodicWrapped=true;
      window.switchTab=wrapped;
    }
    const originalPageOpen=window.ouvrirPageOMNI;
    if(typeof originalPageOpen==="function"&&!originalPageOpen.__omniPeriodicWrapped){
      const wrappedPageOpen=function(tabId){
        const result=originalPageOpen.apply(this,arguments);
        if(result&&PAGE_IDS.includes(tabId))recordPage(tabId);
        return result;
      };
      wrappedPageOpen.__omniPeriodicWrapped=true;
      window.ouvrirPageOMNI=wrappedPageOpen;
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
      let pizzaClicksBaselineReady=false;
      const establishPizzaClicksBaseline=()=>{
        lastObservedPizzaClicks=safeCount(window.OMNI_STATE&&window.OMNI_STATE.pizzaClicks);
        pizzaClicksBaselineReady=true;
      };
      if(document.readyState==="complete")establishPizzaClicksBaseline();
      else window.addEventListener("load",establishPizzaClicksBaseline,{once:true});
      const wrapped=function(){
        const result=originalSave.apply(this,arguments);
        if(result===true){
          const current=safeCount(window.OMNI_STATE&&window.OMNI_STATE.pizzaClicks);
          if(!pizzaClicksBaselineReady){
            lastObservedPizzaClicks=current;
            return result;
          }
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
  function buildCalendarUI(root) {
    if (!root || calendarRoot) return;
    const now = new Date();
    calendarYear = now.getFullYear();
    calendarMonth = now.getMonth();

    const section = element("section", "omni-challenge-calendar");
    section.id = "omni-challenge-calendar";
    section.setAttribute("aria-labelledby", "omni-challenge-calendar-title");
    const heading = element("div", "omni-challenge-calendar-heading");
    const headingCopy = element("div", "omni-challenge-calendar-heading-copy");
    headingCopy.append(
      element("span", "omni-eyebrow", "OMNI • CALENDRIER DES DÉFIS"),
      element("h3", "", "Calendrier des périodes")
    );
    const controls = element("div", "omni-challenge-calendar-controls");
    calendarPreviousButton = element("button", "omni-challenge-calendar-nav", "←");
    calendarPreviousButton.type = "button";
    calendarPreviousButton.setAttribute("aria-label", "Afficher le mois précédent");
    calendarMonthLabel = element("strong", "omni-challenge-calendar-month", "");
    calendarMonthLabel.id = "omni-challenge-calendar-title";
    calendarNextButton = element("button", "omni-challenge-calendar-nav", "→");
    calendarNextButton.type = "button";
    calendarNextButton.setAttribute("aria-label", "Afficher le mois suivant");
    controls.append(calendarPreviousButton, calendarMonthLabel, calendarNextButton);
    heading.append(headingCopy, controls);

    const summary = element("div", "omni-challenge-calendar-summary");
    calendarWeeklySummary = element("p", "omni-challenge-calendar-summary-item", "");
    calendarMonthlySummary = element("p", "omni-challenge-calendar-summary-item", "");
    calendarResetSummary = element("p", "omni-challenge-calendar-reset", "");
    summary.append(calendarWeeklySummary, calendarMonthlySummary, calendarResetSummary);

    const weekdayRow = element("div", "omni-challenge-calendar-weekdays");
    ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].forEach(day => {
      weekdayRow.append(element("span", "", day));
    });
    calendarGrid = element("div", "omni-challenge-calendar-grid");
    calendarGrid.id = "omni-challenge-calendar-grid";
    calendarGrid.setAttribute("aria-label", "Calendrier des défis OMNI");
    const legend = element("div", "omni-challenge-calendar-legend");
    legend.append(
      element("span", "omni-challenge-calendar-legend-current", "Semaine actuelle"),
      element("span", "omni-challenge-calendar-legend-activity", "Période avec activité enregistrée"),
      element("span", "omni-challenge-calendar-legend-today", "Aujourd’hui")
    );
    const note = element("p", "omni-challenge-calendar-note",
      "Les marqueurs proviennent uniquement de ta progression locale. Les périodes archivées n’ajoutent aucun badge ni Point OMNI.");
    section.append(heading, summary, weekdayRow, calendarGrid, legend, note);
    root.append(section);

    calendarPreviousButton.addEventListener("click", () => {
      const previous = new Date(calendarYear, calendarMonth - 1, 1);
      calendarYear = previous.getFullYear();
      calendarMonth = previous.getMonth();
      renderCalendar();
    });
    calendarNextButton.addEventListener("click", () => {
      const next = new Date(calendarYear, calendarMonth + 1, 1);
      calendarYear = next.getFullYear();
      calendarMonth = next.getMonth();
      renderCalendar();
    });
    calendarRoot = section;
  }

  function renderCalendar() {
    if (!calendarRoot || !store || !calendarGrid) return;
    const snapshot = createCalendarSnapshot(store, calendarYear, calendarMonth, new Date());
    calendarYear = snapshot.year;
    calendarMonth = snapshot.month;
    calendarMonthLabel.textContent = snapshot.monthLabel.charAt(0).toLocaleUpperCase("fr-FR") + snapshot.monthLabel.slice(1);
    calendarPreviousButton.disabled = !snapshot.canGoPrevious;
    calendarNextButton.disabled = !snapshot.canGoNext;
    calendarWeeklySummary.textContent = "Semaine actuelle : " +
      snapshot.currentWeekBadges + " / " + snapshot.weeklyGoalCount + " badges";
    calendarMonthlySummary.textContent = "Mois sélectionné : " +
      snapshot.selectedMonthBadges + " badge(s) • " +
      (snapshot.selectedMonthHasActivity ? "activité enregistrée" : "aucune activité archivée");
    calendarResetSummary.textContent = "Renouvellement hebdomadaire : " +
      new Date(snapshot.nextWeekResetDate + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) +
      " • mensuel : " +
      new Date(snapshot.nextMonthResetDate + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) +
      " (" + snapshot.daysToWeekReset + " j / " + snapshot.daysToMonthReset + " j)";

    calendarGrid.replaceChildren();
    snapshot.cells.forEach(cell => {
      const day = element("div", "omni-challenge-calendar-day");
      if (!cell.inMonth) day.classList.add("is-outside-month");
      if (cell.isToday) day.classList.add("is-today");
      if (cell.isCurrentWeek) day.classList.add("is-current-week");
      if (cell.hasWeekActivity) day.classList.add("has-activity");
      if (cell.isWeekStart && cell.weekBadgeCount) day.classList.add("has-badges");
      day.append(element("strong", "omni-challenge-calendar-day-number", String(cell.day)));
      if (cell.isWeekStart && cell.weekBadgeCount) {
        day.append(element("small", "omni-challenge-calendar-day-badges", "🏅 " + cell.weekBadgeCount));
      } else if (cell.isWeekStart && cell.hasWeekActivity) {
        day.append(element("small", "omni-challenge-calendar-day-activity", "• Activité"));
      }
      const dateParts = cell.date.split("-").map(Number);
      const localDate = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);
      let description = localDate.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
      if (cell.isToday) description += " — aujourd’hui";
      if (cell.isCurrentWeek) description += " — semaine actuelle";
      if (cell.weekBadgeCount) description += " — " + cell.weekBadgeCount + " badge(s) sur la semaine";
      else if (cell.hasWeekActivity) description += " — activité locale enregistrée cette semaine";
      day.setAttribute("aria-label", description);
      calendarGrid.append(day);
    });

    const motion = window.OMNI_MOTION_API;
    if (motion && typeof motion.decorate === "function") motion.decorate(calendarGrid);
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
    renderCalendar();
  }
  function initialize() {
    if(initialized)return;
    initialized=true;
    const root=document.getElementById("omni-periodic-missions");
    statusNode=document.getElementById("omni-periodic-missions-status");
    store=normalizeStore(safeRead());
    if(!safeWrite())setStatus("Les objectifs restent visibles, mais leur progression ne peut pas être enregistrée sur cet appareil.");
    installHooks();
    const activePage=document.querySelector("main.content .page.active");
    const activeTab=activePage&&activePage.id.startsWith("page-")?activePage.id.slice(5):"";
    if(PAGE_IDS.includes(activeTab))recordPage(activeTab);
    if(!root)return;
    buildCalendarUI(root);
    render();
    setStatus("Objectifs personnels facultatifs. Les badges sont locaux et décoratifs ; aucun Point OMNI n’est gagné ou dépensé ici.");
  }

  window.OMNI_PERIODIC_MISSIONS_API=Object.freeze({
    version:2,storageKey:STORAGE_KEY,gameIds:GAME_IDS,pageIds:PAGE_IDS,
    goals:GOALS,getWeekId,getMonthId,normalizePeriod,normalizeStore,
    normalizeBadgeHistory,buildLegacyBadgeHistory,maxBadgeHistory:MAX_BADGE_HISTORY,
    getGoalProgress,periodHasActivity,createCalendarSnapshot
  });
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initialize,{once:true});
  else initialize();
})();
