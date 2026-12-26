// CONFIGURA AQUÍ
const API='https://script.google.com/macros/s/AKfycbz12S2e2RMf3a3zYGNkxXxzApyTojVqvmVR6BtuDOiht_Ne5moUMz_29x7QIACoudXL8A/exec';  // URL /exec de Apps Script
const ESCUELA='ESC.SEC. GENERAL FELIPE CARRILLO PUERTO', PROFE='PROFA LUPITA', ASIG='Desarrollo web';


const $=s=>document.querySelector(s), app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const hoy=()=>new Date().toLocaleDateString('sv');
let key='', db={alumnos:[],tareas:[],entregas:[]}, vista='entregas', gSel='', mSel=hoy().slice(0,7);

function toast(m){const t=$('#toast');t.textContent=m;t.className='on';setTimeout(()=>t.className='',2500)}
async function api(a,d={}){
  if(!API)throw Error('Falta configurar API en app.js');
  const r=await(await fetch(API,{method:'POST',body:JSON.stringify({a,key,...d})})).json();
  if(r.error)throw Error(r.error);return r;
}
const run=async f=>{try{await f()}catch(e){toast(e.message)}};
const card=h=>`<section class="card">${h}</section>`;
const opts=(l,sel)=>l.map(v=>`<option ${v===sel?'selected':''}>${esc(v)}</option>`).join('');
const grupos=()=>[...new Set(db.alumnos.map(a=>a.grupo))].sort();
const delGrupo=g=>db.alumnos.filter(a=>a.grupo===g).sort((a,b)=>a.nombre.localeCompare(b.nombre));
const delMes=(g,m)=>db.tareas.filter(t=>t.grupo===g&&t.fecha.startsWith(m)).sort((a,b)=>(a.num||0)-(b.num||0));
const hecha=(t,a)=>db.entregas.some(e=>e.id===t.id+'|'+a.id);
const nota=(h,t)=>t?(h/t*10).toFixed(1):'—';
const normG=s=>s.trim().toUpperCase().replace(/^(\d)\s*[°º]?\s*([A-Z])$/,'$1° $2');

function login(){
  $('#nav').hidden=$('#salir').hidden=true;key='';
  app.innerHTML=card(`<h2>Soy docente</h2><input id="k" type="password" placeholder="Clave docente"><button id="bd">Entrar</button>`)+
  card(`<h2>Soy alumno</h2><input id="p" type="password" inputmode="numeric" placeholder="Tu PIN"><button id="ba">Ver mis tareas</button>`);
  $('#bd').onclick=()=>run(async()=>{key=$('#k').value;db=await api('all');$('#nav').hidden=$('#salir').hidden=false;render()});
  $('#ba').onclick=()=>run(async()=>{const pin=$('#p').value.trim();let r;
    try{r=await api('student',{pin});localStorage.ult=JSON.stringify({pin,r})}catch(e){const u=JSON.parse(localStorage.ult||'null');if(navigator.onLine||u?.pin!==pin)throw e;r=u.r;toast('Sin conexión: datos guardados')}
    db={alumnos:[r.alumno],tareas:r.tareas,entregas:r.entregas};$('#salir').hidden=false;resumen(r.alumno)});
}
$('#salir').onclick=login;
$('#nav').innerHTML=[['entregas','Entregas'],['tareas','Tareas'],['alumnos','Alumnos'],['reporte','Resumen']].map(([v,t])=>`<button class="sec" data-v="${v}">${t}</button>`).join('');
$('#nav').onclick=e=>{if(e.target.dataset.v){vista=e.target.dataset.v;render()}};

async function guardar(t,row){await api('save',{t,row});const l=db[t],i=l.findIndex(x=>x.id===row.id);i<0?l.push(row):l[i]=row;navigator.vibrate?.(30)}
async function borrar(t,id){if(!confirm('¿Eliminar definitivamente?'))return;await api('del',{t,id});db[t]=db[t].filter(x=>x.id!==id);render()}
const eliminar=t=>app.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>run(()=>borrar(t,b.dataset.del)));
const boton=id=>`<button class="sec" data-del="${esc(id)}">Eliminar</button>`;

function render(){
  const gs=grupos();if(!gs.includes(gSel))gSel=gs[0]||'';
  if(vista==='alumnos'){
    app.innerHTML=card(`<h2>Registrar alumno</h2><input id="n" placeholder="Nombre completo"><input id="g" list="lg" placeholder="Grupo (ej. 1° A)" value="${esc(gSel)}"><datalist id="lg">${opts(gs)}</datalist><button id="b">Guardar alumno</button>`)+
    gs.map(g=>card(`<h2>${esc(g)} (${delGrupo(g).length})</h2>`+delGrupo(g).map(a=>`<div class="row"><span>${esc(a.nombre)}<br><small>PIN ${esc(a.pin)}</small></span>${boton(a.id)}</div>`).join(''))).join('');
    $('#b').onclick=()=>run(async()=>{const nombre=$('#n').value.trim(),grupo=normG($('#g').value);if(!nombre||!grupo)throw Error('Faltan nombre o grupo');
      let pin;do pin=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);while(db.alumnos.some(a=>a.pin===pin));
      $('#b').disabled=true;try{await guardar('alumnos',{id:uid(),nombre,grupo,pin});gSel=grupo;render();$('#n').focus()}finally{if($('#b'))$('#b').disabled=false}});
    eliminar('alumnos');return;
  }
  if(!gs.length){app.innerHTML=card('Primero registra alumnos.');return}
  app.innerHTML=card(`<select id="g">${opts(gs,gSel)}</select>${vista==='tareas'?`<input id="d" type="date" value="${hoy()}"><button id="b">Agregar tarea</button>`:`<input id="mes" type="month" value="${mSel}">`}`)+'<div id="l"></div>';
  const pintar=()=>{gSel=$('#g').value;if($('#mes'))mSel=$('#mes').value;const l=$('#l');
    if(vista==='tareas'){
      l.innerHTML=card(db.tareas.filter(t=>t.grupo===gSel).sort((a,b)=>(b.num||0)-(a.num||0)).map(t=>`<div class="row"><span>Tarea ${t.num||'s/n'}<br><small>${esc(t.fecha)}</small></span>${boton(t.id)}</div>`).join('')||'Este grupo aún no tiene tareas.');eliminar('tareas');return}
    const ts=delMes(gSel,mSel),as=delGrupo(gSel);
    if(!ts.length){l.innerHTML=card('No hay tareas en ese mes.');return}
    if(vista==='entregas'){
      l.innerHTML=card(`<div class="grid"><table><tr><th>Alumno</th>${ts.map(t=>`<th>${t.num||'s/n'}</th>`).join('')}</tr>${as.map(a=>`<tr><th>${esc(a.nombre)}</th>${ts.map(t=>`<td><input type="checkbox" aria-label="Tarea ${t.num}" data-id="${t.id}|${esc(a.id)}" ${hecha(t,a)?'checked':''}></td>`).join('')}</tr>`).join('')}</table></div>`);
      l.querySelectorAll('input').forEach(c=>c.onchange=async()=>{const id=c.dataset.id;c.disabled=true;
        try{if(c.checked)await guardar('entregas',{id});else{await api('del',{t:'entregas',id});db.entregas=db.entregas.filter(e=>e.id!==id)}}catch(e){c.checked=!c.checked;toast(e.message)}c.disabled=false});
    }else{
      l.innerHTML=card(as.map(a=>{const h=ts.filter(t=>hecha(t,a)).length;return`<div class="row"><span>${esc(a.nombre)}<br><small>${h} de ${ts.length}, calificación ${nota(h,ts.length)}</small></span><button class="sec" data-ver="${esc(a.id)}">Póster</button></div>`}).join(''));
      l.querySelectorAll('[data-ver]').forEach(b=>b.onclick=()=>resumen(db.alumnos.find(a=>a.id===b.dataset.ver)));
    }
  };
  $('#g').onchange=pintar;if($('#mes'))$('#mes').onchange=pintar;
  if($('#b'))$('#b').onclick=()=>run(async()=>{const fecha=$('#d').value;if(!fecha)throw Error('Elige la fecha');$('#b').disabled=true;
    try{const num=Math.max(0,...db.tareas.filter(t=>t.grupo===gSel).map(t=>t.num||0))+1;await guardar('tareas',{id:uid(),grupo:gSel,num,fecha});toast('Tarea '+num+' agregada');pintar()}finally{$('#b').disabled=false}});
  pintar();
}

function resumen(a){
  app.innerHTML=card(`<h2>${esc(a.nombre)}</h2><input id="mes" type="month" value="${mSel}">`)+
  `<section class="card" id="pw"><canvas width="1080" height="1920"></canvas><button id="sh">Compartir póster</button><button class="sec" id="dl">Descargar imagen</button><button class="sec" id="pdf">Exportar PDF</button></section>`;
  const cv=app.querySelector('canvas');
  const pintar=async()=>{const mes=$('#mes').value,l=delMes(a.grupo,mes),h=l.filter(t=>hecha(t,a));
    await document.fonts.load('700 60px "Barlow Condensed"');
    const c=cv.getContext('2d'),g=c.createLinearGradient(0,0,0,1920);g.addColorStop(0,'#15306b');g.addColorStop(.6,'#050914');c.fillStyle=g;c.fillRect(0,0,1080,1920);
    c.strokeStyle='#d4af52';c.lineWidth=6;c.strokeRect(30,30,1020,1860);c.textAlign='center';
    const tx=(s,y,z=44,col='#fff',x=540)=>{c.fillStyle=col;c.font=`700 ${z}px "Barlow Condensed",sans-serif`;c.fillText(s,x,y,940)};
    const oro='#d4af52';
    tx(ESCUELA,150,64,oro);tx('Resumen de tareas, '+mes,220);
    tx(a.nombre,380,88);tx('Grupo '+a.grupo,460,52);tx(ASIG,530,52,oro);
    tx('Calificación',690,56);tx(nota(h.length,l.length),990,320,oro);
    tx(`Entregadas ${h.length} de ${l.length}`,1100,56);
    l.slice(0,40).forEach((t,i)=>{const ok=h.includes(t),x=190+i%5*175,y=1210+Math.floor(i/5)*75;tx((ok?'✓ ':'✗ ')+(t.num||'s/n'),y,48,ok?oro:'#ffffff66',x)});
    if(l.length>40)tx(`y ${l.length-40} más`,1810,36);
    tx('Docente: '+PROFE,1855,40,oro)};
  $('#mes').onchange=()=>{mSel=$('#mes').value;pintar()};pintar();
  const blob=()=>new Promise(r=>cv.toBlob(r,'image/png'));
  const bajar=async()=>{const x=document.createElement('a');x.href=URL.createObjectURL(await blob());x.download='resumen.png';x.click()};
  $('#dl').onclick=bajar;$('#pdf').onclick=()=>print();
  $('#sh').onclick=async()=>{const file=new File([await blob()],'resumen.png',{type:'image/png'});
    if(navigator.canShare?.({files:[file]}))navigator.share({files:[file]}).catch(()=>{});else{await bajar();toast('Imagen descargada: adjúntala en WhatsApp')}};
}
if('serviceWorker'in navigator)navigator.serviceWorker.register('service-worker.js');
login();
