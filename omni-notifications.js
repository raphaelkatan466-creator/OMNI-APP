(() => {
  "use strict";
  const STORAGE_KEY = "omni_notifications_v1";
  const PREFERENCES_KEY = "omni_notification_preferences_v1";
  const MAX_NOTIFICATIONS = 100;
  const CATEGORIES = Object.freeze({
    achievement: "Trophées",
    reward: "Récompenses",
    shop: "Boutique",
    event: "Événements",
    system: "Application"
  });
  const DEFAULT_PREFERENCES = Object.freeze({
    achievement: true,
    reward: true,
    shop: true,
    event: true,
    system: true,
    quietMode: false,
    quietHoursEnabled: false,
    quietStart: "22:00",
    quietEnd: "08:00"
  });
  let notifications = [];
  let preferences = { ...DEFAULT_PREFERENCES };
  let filter = "all";
  let initialized = false;
  let pendingNotifications = [];
  let notifiedWheel = false;
  let listNode = null;
  let badgeNode = null;
  let countNode = null;
  let statusNode = null;
  let filterNode = null;

  function cleanText(value, fallback, limit=120) {
    const text=String(value||"").replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,limit);
    return text||fallback;
  }
  function normalizePreferences(raw) {
    let source=raw;
    if(typeof source==="string"){try{source=JSON.parse(source);}catch{source=null;}}
    if(!source||typeof source!=="object"||Array.isArray(source))source={};
    const result={};
    Object.keys(CATEGORIES).forEach(key=>{
      result[key]=source[key]===undefined?DEFAULT_PREFERENCES[key]:source[key]===true;
    });
    result.quietMode=source.quietMode===true;
    result.quietHoursEnabled=source.quietHoursEnabled===true;
    result.quietStart=normalizeClock(source.quietStart,DEFAULT_PREFERENCES.quietStart);
    result.quietEnd=normalizeClock(source.quietEnd,DEFAULT_PREFERENCES.quietEnd);
    return result;
  }
  function normalizeClock(value,fallback) {
    const clock=String(value||"");
    return /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(clock)?clock:fallback;
  }
  function clockMinutes(value) {
    const parts=String(value).split(":").map(Number);
    return parts.length===2&&Number.isInteger(parts[0])&&Number.isInteger(parts[1])
      ? parts[0]*60+parts[1]
      : null;
  }
  function isQuietNow(raw,nowValue=new Date()) {
    const prefs=normalizePreferences(raw);
    if(prefs.quietMode)return true;
    if(!prefs.quietHoursEnabled)return false;
    const start=clockMinutes(prefs.quietStart);
    const end=clockMinutes(prefs.quietEnd);
    if(start===null||end===null||start===end)return false;
    const now=nowValue&&typeof nowValue.getTime==="function"&&Number.isFinite(nowValue.getTime())?nowValue:new Date();
    const current=now.getHours()*60+now.getMinutes();
    return start<end
      ? current>=start&&current<end
      : current>=start||current<end;
  }
  function createNotification(entry) {
    if(!entry||typeof entry!=="object"||Array.isArray(entry))return null;
    const category=String(entry.category||"");
    const id=String(entry.id||"").trim();
    const createdAt=Number(entry.createdAt);
    if(!Object.prototype.hasOwnProperty.call(CATEGORIES,category)||!/^[a-z0-9-]{1,80}$/i.test(id))return null;
    return {
      id,
      category,
      title:cleanText(entry.title,"Notification OMNI",80),
      message:cleanText(entry.message,"Une activité vient d'être enregistrée.",240),
      createdAt:Number.isFinite(createdAt)&&createdAt>0?Math.floor(createdAt):0,
      readAt:Number.isFinite(Number(entry.readAt))&&Number(entry.readAt)>0?Math.floor(Number(entry.readAt)):0
    };
  }
  function normalizeNotifications(raw) {
    let source=raw;
    if(typeof source==="string"){try{source=JSON.parse(source);}catch{source=[];}}
    if(!Array.isArray(source))return [];
    const seen=new Set();
    return source.map(createNotification).filter(item=>{
      if(!item||seen.has(item.id))return false;
      seen.add(item.id);
      return true;
    }).slice(0,MAX_NOTIFICATIONS);
  }
  function safeRead(key) {
    try{return window.localStorage.getItem(key);}
    catch(error){console.warn("OMNI Notifications : stockage local indisponible.",error);return null;}
  }
  function safeWrite(key,value) {
    try{window.localStorage.setItem(key,JSON.stringify(value));return true;}
    catch(error){console.warn("OMNI Notifications : écriture locale impossible.",error);return false;}
  }
  function unreadCount() {
    return notifications.filter(item=>!item.readAt).length;
  }
  function updateBadge() {
    const unread=unreadCount();
    const quiet=isQuietNow(preferences,new Date());
    if(badgeNode){
      badgeNode.textContent=unread>99?"99+":String(unread);
      badgeNode.hidden=unread===0||quiet;
    }
    const button=document.getElementById("omni-notifications-button");
    if(button){
      const quietLabel=quiet?" • affichage discret actif":"";
      button.setAttribute("aria-label",unread+" notification"+(unread>1?"s":"")+" non lue"+(unread>1?"s":"")+quietLabel);
    }
    if(countNode)countNode.textContent=notifications.length+" / "+MAX_NOTIFICATIONS+" notifications";
  }
  function saveNotifications() {
    return safeWrite(STORAGE_KEY,notifications);
  }
  function setStatus(message) {
    if(statusNode)statusNode.textContent=message;
  }
  function notify(entry) {
    const candidate=createNotification({
      ...entry,
      id:entry&&entry.id||("notif-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7)),
      createdAt:entry&&entry.createdAt||Date.now(),
      readAt:0
    });
    if(!candidate)return false;
    if(!initialized){
      if(pendingNotifications.some(item=>item.id===candidate.id))return false;
      pendingNotifications.push(candidate);
      return true;
    }
    if(preferences[candidate.category]===false)return false;
    if(notifications.some(item=>item.id===candidate.id))return false;
    notifications=[candidate,...notifications].slice(0,MAX_NOTIFICATIONS);
    const saved=saveNotifications();
    render();
    updateBadge();
    if(!saved)setStatus("Notification affichée, mais impossible d'enregistrer l'historique sur cet appareil.");
    return saved;
  }
  function markRead(id) {
    const item=notifications.find(entry=>entry.id===id);
    if(!item||item.readAt)return false;
    item.readAt=Date.now();
    saveNotifications();
    render();
    return true;
  }
  function markAllRead() {
    const now=Date.now();
    notifications.forEach(item=>{if(!item.readAt)item.readAt=now;});
    saveNotifications();
    render();
    setStatus("Toutes les notifications sont marquées comme lues.");
  }
  function formatDate(value) {
    if(!Number(value))return "Date inconnue";
    return new Date(value).toLocaleString("fr-FR",{dateStyle:"medium",timeStyle:"short"});
  }
  function element(tag,className,text) {
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text!==undefined)node.textContent=String(text);
    return node;
  }
  function render() {
    if(!listNode)return;
    const visible=notifications.filter(item=>
      filter==="all"||
      (filter==="unread"&&!item.readAt)||
      item.category===filter
    );
    listNode.replaceChildren();
    if(!visible.length) {
      listNode.append(element("p","omni-notifications-empty",
        filter==="unread"?"Tu n'as aucune notification non lue.":"Aucune notification dans cette catégorie pour le moment."));
    }
    visible.forEach(item=>{
      const card=element("article","omni-notification-card"+(item.readAt?" is-read":" is-unread"));
      const symbol=element("span","omni-notification-icon",({
        achievement:"🏆",reward:"🎁",shop:"🛍️",event:"📅",system:"✨"
      })[item.category]);
      symbol.setAttribute("aria-hidden","true");
      const copy=element("div","omni-notification-copy");
      const heading=element("strong","",item.title);
      const category=element("small","omni-notification-category",CATEGORIES[item.category]);
      const message=element("p","",item.message);
      const date=element("time","",formatDate(item.createdAt));
      if(item.createdAt)date.dateTime=new Date(item.createdAt).toISOString();
      copy.append(category,heading,message,date);
      const actions=element("div","omni-notification-actions");
      if(!item.readAt) {
        const readButton=element("button","omni-notification-read","Marquer comme lue");
        readButton.type="button";
        readButton.addEventListener("click",()=>markRead(item.id));
        actions.append(readButton);
      } else {
        actions.append(element("span","omni-notification-read-label","Lue"));
      }
      card.append(symbol,copy,actions);
      listNode.append(card);
    });
    updateBadge();
  }
  function persistPreferences() {
    if(!safeWrite(PREFERENCES_KEY,preferences)) {
      setStatus("Les préférences sont appliquées jusqu'à la fermeture, mais n'ont pas pu être enregistrées localement.");
      return false;
    }
    setStatus("Préférences de notifications enregistrées sur cet appareil.");
    return true;
  }
  function bindPreference(id,key) {
    const checkbox=document.getElementById(id);
    if(!checkbox)return;
    checkbox.checked=preferences[key]!==false;
    checkbox.addEventListener("change",()=>{
      preferences[key]=checkbox.checked;
      persistPreferences();
    });
  }
  function bindQuietPreferences() {
    const quietMode=document.getElementById("omni-notifications-quiet-mode");
    const quietHoursEnabled=document.getElementById("omni-notifications-quiet-hours-enabled");
    const quietStart=document.getElementById("omni-notifications-quiet-start");
    const quietEnd=document.getElementById("omni-notifications-quiet-end");
    if(!quietMode||!quietHoursEnabled||!quietStart||!quietEnd)return;

    function syncControls() {
      quietMode.checked=preferences.quietMode;
      quietHoursEnabled.checked=preferences.quietHoursEnabled;
      quietStart.value=preferences.quietStart;
      quietEnd.value=preferences.quietEnd;
      quietStart.disabled=!preferences.quietHoursEnabled;
      quietEnd.disabled=!preferences.quietHoursEnabled;
    }
    function saveQuietControls() {
      preferences=normalizePreferences({
        ...preferences,
        quietMode:quietMode.checked,
        quietHoursEnabled:quietHoursEnabled.checked,
        quietStart:quietStart.value,
        quietEnd:quietEnd.value
      });
      syncControls();
      persistPreferences();
      updateBadge();
    }
    [quietMode,quietHoursEnabled,quietStart,quietEnd].forEach(control=>{
      control.addEventListener("change",saveQuietControls);
    });
    syncControls();
  }
  function wrapPurchase() {
    const original=window.acheterCosmetique;
    if(typeof original!=="function"||original.__omniNotificationsWrapped)return;
    const wrapped=function(category,id) {
      const keys={skins:"unlockedSkins",effects:"unlockedEffects",themes:"unlockedThemes",avatars:"unlockedAvatars",gallery:"unlockedProfileSlots"};
      const key=keys[category];
      const state=window.OMNI_STATE||{};
      const before=key&&Array.isArray(state[key])?state[key].includes(id):true;
      const result=original.apply(this,arguments);
      const afterState=window.OMNI_STATE||{};
      const after=key&&Array.isArray(afterState[key])?afterState[key].includes(id):before;
      if(result===true&&!before&&after) {
        const cards=[...document.querySelectorAll("#page-shop .omni-shop-cosmetic")];
        const card=cards.find(node=>node.dataset.omniShopCategory===category&&node.dataset.omniShopItemId===id);
        const title=card&&card.querySelector("h4");
        notify({
          category:"shop",
          title:"Objet débloqué",
          message:(title?title.textContent.trim():String(id))+" a été ajouté à ton inventaire."
        });
      }
      return result;
    };
    wrapped.__omniNotificationsWrapped=true;
    window.acheterCosmetique=wrapped;
  }
  function wrapDailyContracts() {
    const original=window.reclamerContratQuotidien;
    if(typeof original!=="function"||original.__omniNotificationsWrapped)return;
    const wrapped=function(id) {
      const state=window.OMNI_STATE||{};
      const before=Array.isArray(state.dailyContracts&&state.dailyContracts.claimed)?[...state.dailyContracts.claimed]:[];
      const result=original.apply(this,arguments);
      const afterState=window.OMNI_STATE||{};
      const after=Array.isArray(afterState.dailyContracts&&afterState.dailyContracts.claimed)?afterState.dailyContracts.claimed:[];
      if(!before.includes(id)&&after.includes(id)) {
        notify({
          category:"reward",
          title:"Contrat quotidien réclamé",
          message:"Le contrat « "+cleanText(id,"mission",50)+" » est enregistré dans ta progression."
        });
      }
      return result;
    };
    wrapped.__omniNotificationsWrapped=true;
    window.reclamerContratQuotidien=wrapped;
  }
  function observeWheel() {
    const wheel=document.getElementById("wheel-result");
    if(!wheel||typeof window.MutationObserver!=="function")return;
    const observer=new window.MutationObserver(()=>{
      const visible=wheel.classList.contains("is-visible");
      if(visible&&!notifiedWheel) {
        notifiedWheel=true;
        const detail=cleanText(wheel.textContent,"Ta récompense quotidienne est affichée.",200);
        notify({category:"reward",title:"Roue OMNI terminée",message:detail});
      } else if(!visible) {
        notifiedWheel=false;
      }
    });
    observer.observe(wheel,{attributes:true,attributeFilter:["class"],childList:true,subtree:true});
  }
  function initialize() {
    if(initialized)return;
    notifications=normalizeNotifications(safeRead(STORAGE_KEY));
    preferences=normalizePreferences(safeRead(PREFERENCES_KEY));
    listNode=document.getElementById("omni-local-notifications-list");
    badgeNode=document.getElementById("omni-notifications-badge");
    countNode=document.getElementById("omni-notifications-count");
    statusNode=document.getElementById("omni-notifications-status");
    filterNode=document.getElementById("omni-notifications-filter");
    const openButton=document.getElementById("omni-notifications-button");
    if(openButton)openButton.addEventListener("click",()=>window.switchTab&&window.switchTab("notifications"));
    const markPageOpen=window.switchTab;
    if(typeof markPageOpen==="function"&&!markPageOpen.__omniNotificationsWrapped){
      const wrapped=function(tabId){
        const result=markPageOpen.apply(this,arguments);
        if(tabId==="notifications")render();
        return result;
      };
      wrapped.__omniNotificationsWrapped=true;
      window.switchTab=wrapped;
    }
    wrapPurchase();
    wrapDailyContracts();
    observeWheel();
    window.addEventListener("focus",updateBadge);
    document.addEventListener("visibilitychange",()=>{
      if(!document.hidden)updateBadge();
    });
    initialized=true;
    const queued=pendingNotifications;
    pendingNotifications=[];
    queued.forEach(notify);
    if(!listNode||!filterNode){
      updateBadge();
      return;
    }
    filterNode.addEventListener("change",()=>{
      filter=["all","unread","achievement","reward","shop","event","system"].includes(filterNode.value)?filterNode.value:"all";
      render();
    });
    const markAll=document.getElementById("omni-notifications-mark-all");
    if(markAll)markAll.addEventListener("click",markAllRead);
    const clear=document.getElementById("omni-notifications-clear");
    if(clear)clear.addEventListener("click",()=>{
      notifications=[];
      if(saveNotifications())setStatus("Historique des notifications effacé. Les achats, les trophées et les sauvegardes n'ont pas été modifiés.");
      render();
    });
    bindPreference("omni-notifications-pref-achievement","achievement");
    bindPreference("omni-notifications-pref-reward","reward");
    bindPreference("omni-notifications-pref-shop","shop");
    bindPreference("omni-notifications-pref-event","event");
    bindPreference("omni-notifications-pref-system","system");
    bindQuietPreferences();
    render();
    setStatus("Notifications locales : trophées, contrats, achats et roue. Le mode discret masque le badge sans supprimer l’historique ; aucun son automatique.");
  }

  // Achievement events are observed immediately, before the DOM-ready initializers run.
  document.addEventListener("omni:achievement-unlocked",event=>{
    const detail=event&&event.detail||{};
    notify({
      category:"achievement",
      id:"achievement-"+cleanText(detail.id,"unlock",55),
      title:"Nouveau trophée débloqué",
      message:cleanText(detail.title,"Une nouvelle réussite est disponible.",100)
    });
  });

  window.OMNI_NOTIFICATIONS_API=Object.freeze({
    version:2,
    storageKey:STORAGE_KEY,
    preferencesKey:PREFERENCES_KEY,
    maxNotifications:MAX_NOTIFICATIONS,
    categories:CATEGORIES,
    createNotification,
    normalizeNotifications,
    normalizePreferences,
    normalizeClock,
    isQuietNow,
    unreadCount,
    notify,
    markRead,
    markAllRead
  });
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initialize,{once:true});
  else initialize();
})();
