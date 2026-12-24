// CONFIGURA AQUÍ
const API='https://script.google.com/macros/s/AKfycbz12S2e2RMf3a3zYGNkxXxzApyTojVqvmVR6BtuDOiht_Ne5moUMz_29x7QIACoudXL8A/exec';  // URL /exec de Apps Script
const ESCUELA='ESC.SEC. GENERAL FELIPE CARRILLO PUERTO', PROFE='PROFA LUPITA';

const $=s=>document.querySelector(s), app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const hoy=()=>new Date().toLocaleDateString('sv');
let key='', db={alumnos:[],tareas:[],entregas:[]}, vista='entregas';

function toast(m){const t=$('#toast');t.textContent=m;t.className='on';setTimeout(()=>t.className='',2500)}
function ok(){navigator.vibrate?.(30);if(localStorage.sonido!=='0'){const a=new AudioContext(),o=a.createOscillator(),g=a.createGain();g.gain.value=.05;o.frequency.value=880;o.connect(g).connect(a.destination);o.start();o.stop(a.currentTime+.08);o.onended=()=>a.close()}}
async function api(a,d={}){
  if(!API)throw Error('Falta configurar API en app.js');
  const r=await(await fetch(API,{method:'POST',body:JSON.stringify({a,key,...d})})).json();
  if(r.error)throw Error(r.error);return r;
}
const run=async f=>{try{await f()}catch(e){toast(e.message)}};
const card=h=>`<section class="card">${h}</section>`;
const opts=(l,sel)=>l.map(([v,t])=>`<option value="${esc(v)}" ${v===sel?'selected':''}>${esc(t)}</option>`).join('');
const uniq=l=>[...new Set(l)].sort();

function login(){
  $('#nav').hidden=$('#salir').hidden=true;key='';
  app.innerHTML=card(`<h2>Soy docente</h2><input id="k" type="password" placeholder="Clave docente"><button id="bd">Entrar</button>`)+
  card(`<h2>Soy alumno</h2><input id="m" placeholder="Matrícula"><input id="p" type="password" inputmode="numeric" placeholder="PIN"><button id="ba">Ver mis tareas</button>`);
  $('#bd').onclick=()=>run(async()=>{key=$('#k').value;db=await api('all');$('#nav').hidden=$('#salir').hidden=false;render()});
  $('#ba').onclick=()=>run(async()=>{const d={matricula:$('#m').value.trim(),pin:$('#p').value};const c='al_'+d.matricula;let r;
    try{r=await api('student',d);localStorage[c]=JSON.stringify(r)}catch(e){if(navigator.onLine||!localStorage[c])throw e;r=JSON.parse(localStorage[c]);toast('Sin conexión: datos guardados')}
    $('#salir').hidden=false;resumen(r,false)});
}
$('#salir').onclick=login;
$('#nav').innerHTML=[['entregas','Entregas'],['tareas','Tareas'],['alumnos','Alumnos'],['reporte','Resumen']].map(([v,t])=>`<button class="sec" data-v="${v}">${t}</button>`).join('');
$('#nav').onclick=e=>{if(e.target.dataset.v){vista=e.target.dataset.v;render()}};

async function guardar(t,row){await api('save',{t,row});const l=db[t],i=l.findIndex(x=>x.id===row.id);i<0?l.push(row):l[i]=row;ok()}
async function borrar(t,id){if(!confirm('¿Eliminar definitivamente?'))return;await api('del',{t,id});db[t]=db[t].filter(x=>x.id!==id);render()}

function foto(file){return new Promise(res=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas'),s=Math.min(i.width,i.height);c.width=c.height=360;c.getContext('2d').drawImage(i,(i.width-s)/2,(i.height-s)/2,s,s,0,0,360,360);URL.revokeObjectURL(i.src);res(c.toDataURL('image/jpeg',.75))};i.src=URL.createObjectURL(file)})}

function render(){
  const grupos=uniq(db.alumnos.map(a=>a.grupo)).map(g=>[g,g]);
  if(vista==='alumnos'){
    app.innerHTML=card(`<h2>Registrar alumno</h2><input id="n" placeholder="Nombre completo"><input id="m" placeholder="Matrícula"><input id="gr" placeholder="Grado (ej. 5°)"><input id="g" placeholder="Grupo (ej. 510)"><label>Foto (cámara o galería)<input id="f" type="file" accept="image/*"></label><button id="b">Guardar alumno</button>`)+
    card(db.alumnos.map(a=>`<div class="row"><span>${esc(a.nombre)}<br><small>${esc(a.grupo)}, matrícula ${esc(a.id)}, PIN ${esc(a.pin)}</small></span><button class="sec" data-id="${esc(a.id)}">Eliminar</button></div>`).join('')||'Registra tu primer alumno.');
    $('#b').onclick=()=>run(async()=>{const id=$('#m').value.trim(),nombre=$('#n').value.trim(),grupo=$('#g').value.trim();if(!id||!nombre||!grupo)throw Error('Faltan nombre, matrícula o grupo');
      const v=db.alumnos.find(a=>a.id===id),f=$('#f').files[0];
      await guardar('alumnos',{id,nombre,grupo,grado:$('#gr').value.trim(),pin:v?.pin||String(1000+crypto.getRandomValues(new Uint32Array(1))[0]%9000),foto:f?await foto(f):v?.foto||''});render()});
    app.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>run(()=>borrar('alumnos',b.dataset.id)));
  }else if(vista==='tareas'){
    app.innerHTML=card(`<h2>Nueva tarea</h2><select id="g">${opts(grupos)}</select><input id="s" placeholder="Asignatura"><input id="t" placeholder="Título de la tarea"><input id="d" type="date" value="${hoy()}"><button id="b">Guardar tarea</button>`)+
    card([...db.tareas].sort((a,b)=>b.fecha.localeCompare(a.fecha)).map(t=>`<div class="row"><span>${esc(t.titulo)}<br><small>${esc(t.grupo)}, ${esc(t.asig)}, ${esc(t.fecha)}</small></span><button class="sec" data-id="${t.id}">Eliminar</button></div>`).join('')||'Aún no hay tareas.');
    $('#b').onclick=()=>run(async()=>{const r={id:uid(),grupo:$('#g').value,asig:$('#s').value.trim(),titulo:$('#t').value.trim(),fecha:$('#d').value};if(!r.grupo||!r.asig||!r.titulo||!r.fecha)throw Error('Completa todos los campos');await guardar('tareas',r);render()});
    app.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>run(()=>borrar('tareas',b.dataset.id)));
  }else if(vista==='entregas'){
    app.innerHTML=card(`<h2>Registrar entregas</h2><select id="t">${opts(db.tareas.map(t=>[t.id,`${t.grupo}: ${t.titulo} (${t.fecha})`]).reverse())}</select>`)+card('<div id="l">Primero registra alumnos y una tarea.</div>');
    const lista=()=>{const t=db.tareas.find(x=>x.id===$('#t').value);if(!t)return;
      $('#l').innerHTML=db.alumnos.filter(a=>a.grupo===t.grupo).map(a=>`<label class="row">${esc(a.nombre)}<input type="checkbox" data-id="${esc(a.id)}" ${db.entregas.some(e=>e.id===t.id+'|'+a.id)?'checked':''}></label>`).join('');
      $('#l').querySelectorAll('input').forEach(c=>c.onchange=async()=>{const id=t.id+'|'+c.dataset.id;c.disabled=true;
        try{if(c.checked)await guardar('entregas',{id});else{await api('del',{t:'entregas',id});db.entregas=db.entregas.filter(e=>e.id!==id)}toast('Guardado')}catch(e){c.checked=!c.checked;toast(e.message)}c.disabled=false})};
    $('#t').onchange=lista;lista();
  }else{
    app.innerHTML=card(`<h2>Resumen de alumno</h2><select id="a">${opts(db.alumnos.map(a=>[a.id,a.grupo+': '+a.nombre]))}</select><button id="b">Ver resumen</button><button class="sec" id="snd">Sonido: activar o silenciar</button>`);
    $('#snd').onclick=()=>{localStorage.sonido=localStorage.sonido==='0'?'1':'0';toast(localStorage.sonido==='0'?'Sonido apagado':'Sonido activado')};
    $('#b').onclick=()=>{const a=db.alumnos.find(x=>x.id===$('#a').value);if(a)resumen({alumno:a,tareas:db.tareas.filter(t=>t.grupo===a.grupo),entregas:db.entregas.filter(e=>e.id.split('|')[1]===a.id)},true)};
  }
}

function resumen({alumno:a,tareas,entregas},docente){
  const asigs=uniq(tareas.map(t=>t.asig));
  app.innerHTML=card(`<h2>${esc(a.nombre)}</h2><input id="mes" type="month" value="${hoy().slice(0,7)}"><select id="as">${opts(asigs.map(x=>[x,x]))}</select><div id="det"></div>`)+
  `<section class="card" id="pw"><canvas width="1080" height="1920"></canvas><button id="sh">Compartir póster (WhatsApp y redes)</button><button class="sec" id="dl">Descargar imagen</button><button class="sec" id="pdf">Exportar PDF</button></section>`;
  const cv=app.querySelector('canvas');
  const pintar=async()=>{const mes=$('#mes').value,asig=$('#as').value;
    const l=tareas.filter(t=>t.asig===asig&&t.fecha.startsWith(mes)).sort((x,y)=>x.fecha.localeCompare(y.fecha));
    const hechas=l.filter(t=>entregas.some(e=>e.id===t.id+'|'+a.id)),pct=l.length?Math.round(hechas.length/l.length*100):0;
    $('#det').innerHTML=`<p>Entregadas ${hechas.length} de ${l.length} (${pct}%)</p>`+l.map(t=>`<div class="row"><span>${esc(t.titulo)}</span><span>${hechas.includes(t)?'✅':'Pendiente'}</span></div>`).join('');
    const img=new Image();if(a.foto){img.src=a.foto;await img.decode().catch(()=>{})}
    await document.fonts.load('700 60px "Barlow Condensed"');
    const c=cv.getContext('2d'),g=c.createLinearGradient(0,0,0,1920);g.addColorStop(0,'#15306b');g.addColorStop(.6,'#050914');c.fillStyle=g;c.fillRect(0,0,1080,1920);
    c.strokeStyle='#d4af52';c.lineWidth=6;c.strokeRect(30,30,1020,1860);c.textAlign='center';
    const tx=(s,y,z=44,col='#fff')=>{c.fillStyle=col;c.font=`700 ${z}px "Barlow Condensed",sans-serif`;c.fillText(s,540,y,940)};
    tx(ESCUELA,120,56,'#d4af52');tx('Resumen de tareas, '+mes,180);
    c.save();c.shadowColor='#d4af52';c.shadowBlur=50;c.beginPath();c.arc(540,450,220,0,7);c.fillStyle='#10214a';c.fill();c.stroke();c.clip();if(img.width)c.drawImage(img,320,230,440,440);c.restore();
    tx(a.nombre,770,80);tx(`Grado ${a.grado}   Grupo ${a.grupo}`,835);tx(asig,895,52,'#d4af52');
    tx(`${hechas.length} / ${l.length}`,1080,170,'#d4af52');tx(`Tareas entregadas (${pct}%)`,1140);
    hechas.slice(0,11).forEach((t,i)=>tx('✓ '+t.titulo,1240+i*48,38));
    if(hechas.length>11)tx(`y ${hechas.length-11} más`,1768,36);
    tx('Docente: '+PROFE,1850,38,'#d4af52')};
  $('#mes').onchange=$('#as').onchange=pintar;pintar();
  const blob=()=>new Promise(r=>cv.toBlob(r,'image/png'));
  const bajar=async()=>{const x=document.createElement('a');x.href=URL.createObjectURL(await blob());x.download='resumen.png';x.click()};
  $('#dl').onclick=bajar;$('#pdf').onclick=()=>print();
  $('#sh').onclick=async()=>{const file=new File([await blob()],'resumen.png',{type:'image/png'});
    if(navigator.canShare?.({files:[file]}))navigator.share({files:[file],text:'Mi resumen de tareas'}).catch(()=>{});else{await bajar();toast('Imagen descargada: adjúntala en WhatsApp')}};
}
if('serviceWorker'in navigator)navigator.serviceWorker.register('service-worker.js');
login();
