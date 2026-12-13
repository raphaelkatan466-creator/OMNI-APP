(() => {
  "use strict";
  const MAX_REWARDS = 216;

  function parseObject(raw) {
    let source=raw;
    if(typeof source==="string"){try{source=JSON.parse(source);}catch{return null;}}
    return source&&typeof source==="object"&&!Array.isArray(source)?source:null;
  }
  function safeTimestamp(value) {
    const timestamp=typeof value==="string"?Date.parse(value):Number(value);
    return Number.isFinite(timestamp)&&timestamp>0?Math.floor(timestamp):0;
  }
  function normalizePointRewards(raw, ledgerApi) {
    const ledger=ledgerApi&&typeof ledgerApi.normalizeLedger==="function"
      ? ledgerApi.normalizeLedger(raw,0)
      : parseObject(raw);
    const entries=ledger&&Array.isArray(ledger.entries)?ledger.entries:[];
    return entries.map(entry=>{
      const hasNormalizer=ledgerApi&&typeof ledgerApi.normalizeTransaction==="function";
      const normalized=hasNormalizer?ledgerApi.normalizeTransaction(entry):entry;
      if(hasNormalizer&&!normalized)return null;
      const item=normalized;
      if(!item||item.type!=="gain"||!Number.isFinite(Number(item.amount))||Number(item.amount)<=0)return null;
      const date=safeTimestamp(item.createdAt);
      return {
        id:"points-"+String(item.id||"").slice(0,70),
        type:"points",title:"Gain de Points OMNI",
        detail:String(item.reason||"Gain de Points OMNI").slice(0,120),
        amount:Math.floor(Number(item.amount)),date,
        dateLabel:date?null:"Date non enregistrée",icon:"⭐"
      };
    }).filter(Boolean);
  }
  function normalizeTrophyRewards(raw, achievementApi) {
    if(!achievementApi||typeof achievementApi.normalizeUnlockedRecords!=="function")return [];
    const records=achievementApi.normalizeUnlockedRecords(raw);
    const definitions=Array.isArray(achievementApi.definitions)?achievementApi.definitions:[];
    const byId=new Map(definitions.map(item=>[item.id,item]));
    return records.map(record=>{
      const definition=byId.get(record.id);
      if(!definition)return null;
      const date=safeTimestamp(record.unlockedAt);
      return {
        id:"trophy-"+record.id,type:"trophy",
        title:definition.title,detail:definition.category+" • "+definition.description,
        amount:0,date,dateLabel:date?null:"Date non enregistrée",icon:"🏆"
      };
    }).filter(Boolean);
  }
  function normalizeBadgeRewards(raw, periodicApi) {
    const periodic=parseObject(raw)||{};
    if(!periodicApi||typeof periodicApi.normalizeBadgeHistory!=="function")return [];
    return periodicApi.normalizeBadgeHistory(periodic.badgeHistory).map(record=>{
      const date=safeTimestamp(record.unlockedAt);
      return {
        id:"badge-"+record.id,type:"badge",title:record.badge,
        detail:(record.kind==="week"?"Défi hebdomadaire":"Défi mensuel")+" • Période "+record.periodId,
        amount:0,date,dateLabel:date?null:"Date non enregistrée",icon:"🏅"
      };
    });
  }
  function buildRewardEntries({pointsRaw,trophiesRaw,periodicRaw,ledgerApi,achievementApi,periodicApi}={}) {
    const entries=[
      ...normalizePointRewards(pointsRaw,ledgerApi),
      ...normalizeTrophyRewards(trophiesRaw,achievementApi),
      ...normalizeBadgeRewards(periodicRaw,periodicApi)
    ];
    const seen=new Set();
    const unique=entries.filter(entry=>{
      if(!entry.id||seen.has(entry.id))return false;
      seen.add(entry.id);return true;
    });
    unique.sort((a,b)=>b.date-a.date||a.id.localeCompare(b.id));
    return unique.slice(0,MAX_REWARDS);
  }
  function summarizeRewardEntries(entries) {
    const list=Array.isArray(entries)?entries:[];
    return {
      total:list.length,
      points:list.filter(item=>item.type==="points").length,
      trophies:list.filter(item=>item.type==="trophy").length,
      badges:list.filter(item=>item.type==="badge").length,
      pointsAmount:list.filter(item=>item.type==="points").reduce((sum,item)=>sum+Math.max(0,Number(item.amount)||0),0)
    };
  }
  function formatRewardDate(timestamp) {
    const date=safeTimestamp(timestamp);
    return date?new Date(date).toLocaleString("fr-FR",{dateStyle:"medium",timeStyle:"short"}):"Date non enregistrée";
  }
  function safeRead(key) {
    try{return window.localStorage.getItem(key);}catch(error){
      console.warn("OMNI Récompenses : lecture locale indisponible.",error);return null;
    }
  }
  function element(tag,className,text) {
    const node=document.createElement(tag);if(className)node.className=className;
    if(text!==undefined)node.textContent=String(text);return node;
  }
  function init() {
    const panel=document.getElementById("omni-rewards-history");
    const list=document.getElementById("omni-rewards-list");
    const status=document.getElementById("omni-rewards-status");
    const filter=document.getElementById("omni-rewards-filter");
    const refresh=document.getElementById("omni-rewards-refresh");
    const count=document.getElementById("omni-rewards-count");
    const totalPoints=document.getElementById("omni-rewards-total-points");
    const summary=document.getElementById("omni-rewards-summary");
    if(!panel||!list||!status||!filter||!refresh||!count||!totalPoints||!summary)return;
    let currentEntries=[];
    function readEntries() {
      currentEntries=buildRewardEntries({
        pointsRaw:safeRead("omni_points_ledger_v1"),
        trophiesRaw:safeRead("omni_achievements_unlocked_v1"),
        periodicRaw:safeRead("omni_periodic_missions_v1"),
        ledgerApi:window.OMNI_POINTS_LEDGER_API,
        achievementApi:window.OMNI_ACHIEVEMENTS_API,
        periodicApi:window.OMNI_PERIODIC_MISSIONS_API
      });
    }
    function render() {
      readEntries();
      const totals=summarizeRewardEntries(currentEntries);
      count.textContent=totals.total+" récompense(s) enregistrée(s)";
      totalPoints.textContent=totals.pointsAmount.toLocaleString("fr-FR")+" ⭐";
      summary.replaceChildren();
      [
        ["⭐ Gains",totals.points],
        ["🏆 Trophées",totals.trophies],
        ["🏅 Badges",totals.badges]
      ].forEach(([label,value])=>summary.append(element("span","omni-rewards-summary-item",label+" : "+value)));
      list.replaceChildren();
      const selected=["all","points","trophies","badges"].includes(filter.value)?filter.value:"all";
      const visible=currentEntries.filter(item=>selected==="all"||item.type===selected);
      if(!visible.length) {
        list.append(element("p","omni-rewards-empty",selected==="all"
          ?"Aucune récompense enregistrée pour le moment. Les nouveaux gains, trophées et badges confirmés apparaîtront ici."
          :"Aucune récompense de cette catégorie n’est enregistrée."));
        return;
      }
      visible.forEach(item=>{
        const row=element("article","omni-reward-entry omni-reward-"+item.type);
        const icon=element("span","omni-reward-entry-icon",item.icon);
        icon.setAttribute("aria-hidden","true");
        const copy=element("div","omni-reward-entry-copy");
        copy.append(element("strong","",item.title),element("small","",item.detail),element("small","omni-reward-entry-date",formatRewardDate(item.date)));
        const amount=item.type==="points"
          ?element("strong","omni-reward-entry-amount","+"+item.amount.toLocaleString("fr-FR")+" ⭐")
          :element("span","omni-reward-entry-kind",item.type==="trophy"?"Trophée":"Badge");
        row.append(icon,copy,amount);list.append(row);
      });
    }
    filter.addEventListener("change",render);
    refresh.addEventListener("click",()=>{
      render();status.textContent="Historique actualisé depuis les enregistrements locaux.";
    });
    ["omni:achievement-unlocked","omni:mission-badge-unlocked","omni:points-transaction"].forEach(eventName=>document.addEventListener(eventName,render));
    window.addEventListener("storage",event=>{
      if(["omni_points_ledger_v1","omni_achievements_unlocked_v1","omni_periodic_missions_v1"].includes(event.key))render();
    });
    const originalSave=window.sauvegarderDonnees;
    if(typeof originalSave==="function"&&!originalSave.__omniRewardsHistoryWrapped) {
      const wrapped=function(){
        const result=originalSave.apply(this,arguments);
        if(result===true)render();
        return result;
      };
      wrapped.__omniRewardsHistoryWrapped=true;window.sauvegarderDonnees=wrapped;
    }
    render();
  }
  window.OMNI_REWARDS_HISTORY_API=Object.freeze({
    version:1,maxRewards:MAX_REWARDS,
    normalizePointRewards,normalizeTrophyRewards,normalizeBadgeRewards,
    buildRewardEntries,summarizeRewardEntries,formatRewardDate
  });
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();
