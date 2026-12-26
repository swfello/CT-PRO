// Pega esto en Extensiones > Apps Script de una hoja de Google.
// Propiedades del script: CLAVE = tu clave docente (larga)
const T=['alumnos','tareas','entregas'];
function hoja(n){const s=SpreadsheetApp.getActive();return s.getSheetByName(n)||s.insertSheet(n)}
function leer(n){const h=hoja(n);return h.getLastRow()?h.getDataRange().getValues().map(r=>JSON.parse(r[1])):[]}
function doPost(e){
  const lock=LockService.getScriptLock();
  try{lock.waitLock(20000);return out(api(JSON.parse(e.postData.contents)))}
  catch(x){return out({error:x.message})}finally{lock.releaseLock()}
}
function out(o){return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON)}
function api(d){
  if(d.a==='student'){
    const c=CacheService.getScriptCache(),n=Number(c.get('fallos')||0);
    if(n>=30)throw Error('Demasiados intentos. Espera 10 minutos');
    const al=leer('alumnos').find(a=>a.pin===String(d.pin));
    if(!al){c.put('fallos',String(n+1),600);throw Error('PIN incorrecto')}
    return{alumno:al,tareas:leer('tareas').filter(t=>t.grupo===al.grupo),entregas:leer('entregas').filter(x=>x.id.split('|')[1]===al.id)};
  }
  const clave=PropertiesService.getScriptProperties().getProperty('CLAVE');
  if(!clave||d.key!==clave)throw Error('Clave incorrecta');
  if(d.a==='all')return{alumnos:leer('alumnos'),tareas:leer('tareas'),entregas:leer('entregas')};
  if(!T.includes(d.t))throw Error('Tabla no válida');
  const h=hoja(d.t),id=String(d.a==='save'?d.row.id:d.id);
  const ids=h.getLastRow()?h.getRange(1,1,h.getLastRow(),1).getDisplayValues().map(r=>r[0]):[];
  const i=ids.indexOf(id);
  if(d.a==='save'){const r=h.getRange(i<0?ids.length+1:i+1,1,1,2);r.setNumberFormat('@');r.setValues([[id,JSON.stringify(d.row)]])}
  else if(d.a==='del'&&i>=0)h.deleteRow(i+1);
  return{ok:true};
}
