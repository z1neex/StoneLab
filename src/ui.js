const KEY='stonelab-guest-v2';
if(!localStorage.getItem(KEY)){try{const previous=localStorage.getItem('stonelab-demo-v1');if(previous)localStorage.setItem(KEY,previous);}catch{}}
const skins=[
 {id:'starter',name:'Путешественник',rarity:'Обычный',price:0,main:'#33415f',trim:'#d8a46a',skin:'#bd8059',desc:'Твой первый образ в мире StoneLab.'},
 {id:'builder',name:'Строитель',rarity:'Обычный',price:30,main:'#b66b31',trim:'#f3c65e',skin:'#d69b70',desc:'Для тех, кто создаёт большие миры.'},
 {id:'explorer',name:'Исследователь',rarity:'Обычный',price:30,main:'#367e69',trim:'#e0d3a0',skin:'#b97954',desc:'Готов к новым приключениям.'},
 {id:'forest',name:'Лесной',rarity:'Обычный',price:30,main:'#3d7d39',trim:'#b9d36a',skin:'#e1b18a',desc:'Зелёный стиль для любителей природы.'},
 {id:'royal',name:'Королевский',rarity:'Редкий',price:100,main:'#8b4bb0',trim:'#f5c85e',skin:'#d79a70',desc:'Редкий образ с королевским настроением.'},
 {id:'shadow',name:'Теневой',rarity:'Редкий',price:100,main:'#262b39',trim:'#9b6cff',skin:'#9c674f',desc:'Тёмный редкий образ.'},
 {id:'ember',name:'Огненный',rarity:'Редкий',price:100,main:'#a83228',trim:'#ffb13b',skin:'#c98a66',desc:'Яркий редкий персонаж.'},
 {id:'frost',name:'Ледяной',rarity:'Редкий',price:100,main:'#4b8fae',trim:'#d6f4ff',skin:'#e3b99b',desc:'Холодный стиль для смелых.'}
];
let data;try{data=JSON.parse(localStorage.getItem(KEY))||{};}catch{data={};}
data.balance=Number.isFinite(data.balance)?data.balance:0;
data.owned=Array.isArray(data.owned)?data.owned:['starter'];
data.selected=data.selected||'starter';
const save=()=>localStorage.setItem(KEY,JSON.stringify(data));
const $=s=>document.querySelector(s);
function updateBalance(){ $('#stone-balance').textContent=data.balance;document.querySelectorAll('.balance-value').forEach(e=>e.textContent=data.balance);}
function showScreen(name){$('#characters-screen').classList.toggle('hidden',name!=='characters');$('#daily-screen').classList.toggle('hidden',name!=='daily');$('#intro').classList.toggle('hidden',!!name);}
function avatarMarkup(s,small=false){return `<div class="skin-model ${small?'mini':''}" style="--skin-main:${s.main};--skin-trim:${s.trim};--skin-tone:${s.skin}"><i class="skin-backpack"></i><i class="skin-head"><b></b><em></em><span class="skin-hair"></span></i><i class="skin-body"><span class="skin-badge"></span><span class="skin-belt"></span></i><i class="skin-arm a"></i><i class="skin-arm b"></i><i class="skin-leg a"></i><i class="skin-leg b"></i><i class="skin-boot a"></i><i class="skin-boot b"></i></div>`;}
function card(s){const owned=data.owned.includes(s.id);return `<button class="skin-card ${data.selected===s.id?'active':''}" data-skin="${s.id}"><div class="skin-art">${avatarMarkup(s,true)}</div><b>${s.name}</b><small>${owned?(data.selected===s.id?'ВЫБРАН':'ЕСТЬ У ТЕБЯ'):(s.price+' ◆')}</small></button>`;}
function toast(t){const el=$('#toast');el.textContent=t;el.classList.remove('hidden');setTimeout(()=>el.classList.add('hidden'),1700);}
function buyOrSelect(s){if(data.owned.includes(s.id)){data.selected=s.id;save();renderCharacters();toast('Персонаж выбран');return;}if(data.balance<s.price){toast('Не хватает стоунов');return;}data.balance-=s.price;data.owned.push(s.id);data.selected=s.id;save();updateBalance();renderCharacters();toast('Скин куплен!');}
function renderCharacters(){const current=skins.find(s=>s.id===data.selected)||skins[0];$('#selected-skin-name').textContent=current.name;$('#selected-rarity').textContent=current.rarity.toUpperCase();$('#selected-skin-desc').textContent=current.desc;$('#character-preview').innerHTML=avatarMarkup(current);$('#character-grid').innerHTML=skins.map(card).join('');$('#character-grid').querySelectorAll('[data-skin]').forEach(b=>b.onclick=()=>{const s=skins.find(x=>x.id===b.dataset.skin);if(data.owned.includes(s.id)){data.selected=s.id;save();renderCharacters();}else buyOrSelect(s);});$('#skin-action').textContent=data.owned.includes(current.id)?'ВЫБРАТЬ':'КУПИТЬ ЗА '+current.price+' ◆';$('#skin-action').onclick=()=>buyOrSelect(current);updateBalance();}
function dateKey(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function renderDaily(){const today=dateKey();const claimed=data.lastClaim===today;const streak=Math.min(7,Number(data.streak)||0);$('#daily-streak').innerHTML=Array.from({length:7},(_,i)=>`<div class="streak-day ${i<streak?'claimed':''}">ДЕНЬ ${i+1}<b>+10</b></div>`).join('');$('#claim-daily').disabled=claimed;$('#claim-daily').style.opacity=claimed?'.5':'1';$('#claim-daily').textContent=claimed?'УЖЕ ПОЛУЧЕНО СЕГОДНЯ':'ЗАБРАТЬ +10 СТОУНОВ';$('#daily-status').textContent=claimed?'Возвращайся завтра за новой наградой.':'Награда доступна сегодня.';$('#claim-daily').onclick=()=>{if(data.lastClaim===today)return;const yesterday=new Date(Date.now()-86400000);const y=yesterday.getFullYear()+'-'+String(yesterday.getMonth()+1).padStart(2,'0')+'-'+String(yesterday.getDate()).padStart(2,'0');data.streak=data.lastClaim===y?((data.streak||0)%7)+1:1;data.lastClaim=today;data.balance+=10;save();renderDaily();updateBalance();};updateBalance();}
document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>{const n=b.dataset.open;showScreen(n);if(n==='characters')renderCharacters();if(n==='daily')renderDaily();}));
document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',()=>showScreen(null)));
updateBalance();