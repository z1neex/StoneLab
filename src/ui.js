const KEY='stonelab-demo-v1';
const skins=[
 {id:'starter',name:'Путешественник',rarity:'Обычный',price:0,icon:'🧑🏻‍🚀',desc:'Твой первый образ в мире StoneLab.'},
 {id:'builder',name:'Строитель',rarity:'Обычный',price:30,icon:'👷',desc:'Для тех, кто создаёт большие миры.'},
 {id:'explorer',name:'Исследователь',rarity:'Обычный',price:30,icon:'🧭',desc:'Готов к новым приключениям.'},
 {id:'forest',name:'Лесной',rarity:'Обычный',price:30,icon:'🟩',desc:'Зелёный стиль для любителей природы.'},
 {id:'royal',name:'Королевский',rarity:'Редкий',price:100,icon:'👑',desc:'Редкий образ с королевским настроением.'},
 {id:'shadow',name:'Теневой',rarity:'Редкий',price:100,icon:'🌑',desc:'Тёмный редкий образ.'},
 {id:'ember',name:'Огненный',rarity:'Редкий',price:100,icon:'🔥',desc:'Яркий редкий персонаж.'},
 {id:'frost',name:'Ледяной',rarity:'Редкий',price:100,icon:'❄️',desc:'Холодный стиль для смелых.'}
];
let data;try{data=JSON.parse(localStorage.getItem(KEY))||{};}catch{data={};}
data.balance=Number.isFinite(data.balance)?data.balance:0;
data.owned=Array.isArray(data.owned)?data.owned:['starter'];
data.selected=data.selected||'starter';
const save=()=>localStorage.setItem(KEY,JSON.stringify(data));
const $=s=>document.querySelector(s);
const screens=['characters','shop','daily'];
function updateBalance(){ $('#stone-balance').textContent=data.balance;document.querySelectorAll('.balance-value').forEach(e=>e.textContent=data.balance);}
function showScreen(name){screens.forEach(s=>$('#'+s+'-screen').classList.toggle('hidden',s!==name));$('#intro').classList.toggle('hidden',!!name);}
function skinCard(s,shop=false){const owned=data.owned.includes(s.id);return `<button class="skin-card ${data.selected===s.id?'active':''}" data-skin="${s.id}"><div class="skin-art">${s.icon}</div><b>${s.name}</b><small>${owned?(data.selected===s.id?'ВЫБРАН':'ЕСТЬ У ТЕБЯ'):(s.price+' ◆')}</small></button>`;}
function renderCharacters(){const current=skins.find(s=>s.id===data.selected)||skins[0];$('#selected-skin-name').textContent=current.name;$('#selected-rarity').textContent=current.rarity.toUpperCase();$('#selected-skin-desc').textContent=current.desc;$('#character-grid').innerHTML=skins.map(s=>skinCard(s)).join('');$('#skin-action').textContent=data.owned.includes(current.id)?'ВЫБРАТЬ':'КУПИТЬ ЗА '+current.price+' ◆';$('#character-grid').querySelectorAll('[data-skin]').forEach(b=>b.onclick=()=>{data.selected=b.dataset.skin;renderCharacters();});$('#skin-action').onclick=()=>buyOrSelect(current);updateBalance();}
function renderShop(){ $('#shop-grid').innerHTML=skins.filter(s=>s.price>0).map(s=>skinCard(s,true)).join('');$('#shop-grid').querySelectorAll('[data-skin]').forEach(b=>b.onclick=()=>{const s=skins.find(x=>x.id===b.dataset.skin);buyOrSelect(s);renderShop();});updateBalance();}
function buyOrSelect(s){if(data.owned.includes(s.id)){data.selected=s.id;save();renderCharacters();toast('Персонаж выбран');return;}if(data.balance<s.price){toast('Не хватает стоунов');return;}data.balance-=s.price;data.owned.push(s.id);data.selected=s.id;save();updateBalance();renderCharacters();toast('Скин куплен!');}
function toast(t){const el=$('#toast');el.textContent=t;el.classList.remove('hidden');setTimeout(()=>el.classList.add('hidden'),1700);}
function dateKey(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function renderDaily(){const today=dateKey();const claimed=data.lastClaim===today;const streak=Math.min(7,Number(data.streak)||0);$('#daily-streak').innerHTML=Array.from({length:7},(_,i)=>`<div class="streak-day ${i<streak?'claimed':''}">ДЕНЬ ${i+1}<b>+10</b></div>`).join('');$('#claim-daily').disabled=claimed;$('#claim-daily').style.opacity=claimed?'.5':'1';$('#claim-daily').textContent=claimed?'УЖЕ ПОЛУЧЕНО СЕГОДНЯ':'ЗАБРАТЬ +10 СТОУНОВ';$('#daily-status').textContent=claimed?'Возвращайся завтра за новой наградой.':'Награда доступна сегодня.';$('#claim-daily').onclick=()=>{if(data.lastClaim===today)return;const yesterday=new Date(Date.now()-86400000);const y=yesterday.getFullYear()+'-'+String(yesterday.getMonth()+1).padStart(2,'0')+'-'+String(yesterday.getDate()).padStart(2,'0');data.streak=data.lastClaim===y?((data.streak||0)%7)+1:1;data.lastClaim=today;data.balance+=10;save();renderDaily();updateBalance();};updateBalance();}
document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>{const n=b.dataset.open;showScreen(n);if(n==='characters')renderCharacters();if(n==='shop')renderShop();if(n==='daily')renderDaily();}));
document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',()=>showScreen(null)));
updateBalance();
