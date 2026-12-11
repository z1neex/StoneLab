const KEY="stone_lab_save_v1";
export function saveGame(data){try{localStorage.setItem(KEY,JSON.stringify(data));return true;}catch(e){console.error(e);return false;}}
export function loadGame(){try{const s=localStorage.getItem(KEY);return s?JSON.parse(s):null;}catch{return null;}}