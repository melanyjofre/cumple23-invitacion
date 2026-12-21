{
const C = window.CFG;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CLAVE = 'invitacion23-' + C.id;

/* ---------- ostra ---------- */
const intro = $('#intro');
const revelar = () => { document.body.classList.add('revelada'); try{sessionStorage.setItem(CLAVE+'-abierta','1')}catch(e){} };
function abrir(){
  if (intro.classList.contains('abierta')) return;
  intro.classList.add('abierta');
  setTimeout(revelar, matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 2000);
}
$('#ostra').addEventListener('click', abrir);
$('#saltar').addEventListener('click', revelar);
try{ if (sessionStorage.getItem(CLAVE+'-abierta')) document.body.classList.add('revelada') }catch(e){}

/* ---------- datos fijos ---------- */
if (C.paleta && $('#paleta')) $('#paleta').innerHTML = C.paleta.map(p => `<li><span style="background:${p.c}"></span>${p.n}</li>`).join('');
function tick(){
  const d = new Date(C.fecha) - new Date();
  if (d <= 0) { $('#cuenta').innerHTML = '<div><b>¡Hoy!</b></div>'; return; }
  const v = [[Math.floor(d/864e5),'días'],[Math.floor(d/36e5)%24,'horas'],[Math.floor(d/6e4)%60,'minutos']];
  $('#cuenta').innerHTML = v.map(([n,l]) => `<div><b>${n}</b><span>${l}</span></div>`).join('');
}
tick(); setInterval(tick, 30000);

/* ---------- formulario ---------- */
const dietas = [['todo','Como de todo'],['vegetariano','Vegetariano/a'],['vegano','Vegano/a'],['sintacc','Sin TACC']];
const nombreDieta = Object.fromEntries(dietas);
const bebidas = ['Gin','Fernet','Vino','Cerveza','Vodka','Espumante','Ron','Whisky','Sin alcohol','Otra'];
const chips = (name, opts, def) => opts.map(([v,l]) =>
  `<label class="chip"><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${v===def?'checked':''}><span>${l}</span></label>`).join('');

$('#rsvp').innerHTML = `
<form id="form" novalidate>
  <div><label class="t" for="f-nombre">Tu nombre</label>
  <input type="text" id="f-nombre" autocomplete="name" placeholder="Como te conozco"></div>
  <fieldset><legend>¿Venís?</legend>
    <div class="chips">${chips('viene',[['si','¡Sí, voy!'],['no','No puedo 😢']])}</div>
  </fieldset>
  <div class="si-only">
    <fieldset><legend>¿Qué comés?</legend>
      <div class="chips">${chips('dieta',dietas,'todo')}</div>
      <input type="text" id="f-alergias" placeholder="Alergias u otra cosa que no puedas comer (opcional)">
    </fieldset>
    <fieldset><legend>Acompañante</legend>
      <label class="check"><input type="checkbox" id="f-acomp"><span>Voy con alguien</span></label>
      <div class="dos" id="acomp-datos" hidden>
        <input type="text" id="f-acomp-nombre" placeholder="Nombre de tu acompañante">
        <select id="f-acomp-dieta" aria-label="Qué come tu acompañante">${dietas.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select>
      </div>
    </fieldset>
    <fieldset><legend>¿Qué vas a tomar y traer?</legend>
      <div class="dos">
        <select id="f-bebida" aria-label="Bebida">${bebidas.map(b=>`<option>${b}</option>`).join('')}</select>
        <input type="text" id="f-bebida-otra" placeholder="¿Cuál?" hidden>
      </div>
      <label class="check"><input type="checkbox" id="f-conectar" checked><span>Si alguien más trae lo mismo, avisame y te paso su contacto para que se pongan de acuerdo (compartir botella, dividir gastos…)</span></label>
    </fieldset>
    <fieldset><legend>¿Por dónde te escribo?</legend>
      <div class="dos">
        <input type="tel" id="f-wa" autocomplete="tel" placeholder="WhatsApp (con código de área)">
        <input type="text" id="f-ig" placeholder="Usuario de Instagram">
      </div>
      <p class="nota">Solo lo veo yo, y lo comparto con quien traiga tu misma bebida si marcaste la opción de arriba.</p>
    </fieldset>
    ${C.spotify ? '' : `<div><label class="t" for="f-canciones">Canciones para la playlist</label>
    <textarea id="f-canciones" placeholder="Una por línea: tema – artista"></textarea></div>`}
  </div>
  <div class="no-only"></div>
  <p class="error" id="error" role="alert"></p>
  <button class="boton" type="submit">Enviar respuesta</button>
</form>
<div id="gracias" aria-live="polite"></div>`;

const form = $('#form');
const sel = n => form.querySelector(`input[name="${n}"]:checked`)?.value;
form.addEventListener('change', () => {
  form.classList.toggle('si', sel('viene') === 'si');
  $('#acomp-datos').hidden = !$('#f-acomp').checked;
  $('#f-bebida-otra').hidden = $('#f-bebida').value !== 'Otra';
});

const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || '[]') } catch(e) { return [] } };
const guardar = l => { try { localStorage.setItem(CLAVE, JSON.stringify(l)) } catch(e) {} };

const MIID = CLAVE + '-miid';
const miId = () => { try { let i = localStorage.getItem(MIID); if (!i) { i = Date.now().toString(36) + Math.random().toString(36).slice(2,6); localStorage.setItem(MIID, i); } return i; } catch(e) { return Date.now().toString(36); } };

form.addEventListener('submit', async e => {
  e.preventDefault();
  const nombre = $('#f-nombre').value.trim(), viene = sel('viene');
  if (!nombre) return $('#error').textContent = 'Contame tu nombre 🙂';
  if (!viene) return $('#error').textContent = 'Marcá si venís o no.';
  if (C.requiereApi && !C.api) return $('#error').textContent = 'Las confirmaciones se habilitan muy pronto. ¡Volvé en un ratito!';
  $('#error').textContent = '';
  const r = { id: miId(), nombre, viene, ts: new Date().toISOString() };
  if (viene === 'si') Object.assign(r, {
    dieta: sel('dieta') || 'todo', alergias: $('#f-alergias').value.trim(),
    acomp: $('#f-acomp').checked ? ($('#f-acomp-nombre').value.trim() || 'Acompañante') : '',
    acompDieta: $('#f-acomp-dieta').value,
    bebida: $('#f-bebida').value === 'Otra' ? ($('#f-bebida-otra').value.trim() || 'Otra') : $('#f-bebida').value,
    conectar: $('#f-conectar').checked, wa: $('#f-wa').value.trim(), ig: $('#f-ig').value.trim().replace(/^@/, ''),
    canciones: $('#f-canciones') ? $('#f-canciones').value.split('\n').map(s => s.trim()).filter(Boolean) : []
  });
  let direccion = C.direccion;
  if (C.api) {
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Enviando…';
    try {
      // text/plain evita la verificación previa (CORS) de Google Apps Script
      const res = await fetch(C.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(r) });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error || 'error');
      direccion = j.direccion || '';
    } catch(err) {
      $('#error').textContent = 'No se pudo enviar. Revisá tu conexión y probá de nuevo.';
      return;
    } finally { btn.disabled = false; btn.textContent = 'Enviar respuesta'; }
  } else {
    guardar([...leer().filter(x => x.nombre.toLowerCase() !== nombre.toLowerCase()), r]);
  }
  mostrarGracias(r, direccion);
  form.reset(); form.classList.remove('si');
  $('#acomp-datos').hidden = true; $('#f-bebida-otra').hidden = true;
});

function mostrarGracias(r, direccion){
  const g = $('#gracias');
  const cal = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(C.tituloCal)
    + '&dates=' + C.calFechas + '&location=' + encodeURIComponent(direccion);
  g.innerHTML = r.viene === 'si' ? `
    <h3>${C.graciasSi.replace('{n}', esc(r.nombre))}</h3>
    <p>La dirección:</p>
    <p class="direccion">${esc(direccion)}</p>
    ${C.direccionNota ? `<p class="nota">${esc(C.direccionNota)}</p>` : ''}
    <p>${esc(C.recordatorio || 'Acordate: el turquesa es mío. Vos elegí una prenda de la paleta 💫')}</p>
    ${C.spotify ? `<div class="playlist-ok"><p><b>¡Armemos la playlist juntos!</b> Sumá las canciones que querés escuchar esa noche en “${esc(C.spotifyNombre || 'la playlist')}”.</p>
    <a class="boton" href="${esc(C.spotify)}" target="_blank" rel="noopener">Sumar canciones en Spotify</a></div>` : ''}
    <div class="acciones"><a class="boton${C.spotify ? ' sec' : ''}" href="${cal}" target="_blank" rel="noopener">Agendar en Google Calendar</a>
    <button class="boton sec" type="button" id="otra">Cambiar mi respuesta</button></div>`
  : `<h3>${C.graciasNo.replace('{n}', esc(r.nombre))}</h3><p>Gracias por avisarme. ¡Te voy a extrañar!</p>
    <div class="acciones"><button class="boton sec" type="button" id="otra">Cambiar mi respuesta</button></div>`;
  if (C.firma) g.insertAdjacentHTML('beforeend', `<p class="firma">${esc(C.firma)}</p>`);
  form.hidden = true; g.classList.add('ver');
  $('#otra').addEventListener('click', () => { form.hidden = false; g.classList.remove('ver'); $('#f-nombre').value = r.nombre; });
  g.scrollIntoView({ block: 'center' });
}

/* ---------- panel de la anfitriona ---------- */
const EJEMPLO = [
  {nombre:'Juan', viene:'si', dieta:'todo', bebida:'Gin', conectar:true, wa:'5491155550101', ig:'juan.ok', canciones:['Tusa – Karol G']},
  {nombre:'Cecilia', viene:'si', dieta:'vegetariano', acomp:'Nico', acompDieta:'todo', bebida:'Gin', conectar:true, ig:'ceci.lia', canciones:['Flowers – Miley Cyrus','Despechá – Rosalía']},
  {nombre:'Lucía', viene:'si', dieta:'vegano', alergias:'Frutos secos', bebida:'Vino', conectar:true, wa:'5491155550102', canciones:['La Bachata – Manuel Turizo']},
  {nombre:'Tomás', viene:'si', dieta:'todo', bebida:'Fernet', conectar:true, wa:'5491155550103', canciones:['Quevedo: Bzrp Music Sessions #52']},
  {nombre:'Sofi', viene:'si', dieta:'sintacc', bebida:'Fernet', conectar:true, ig:'sofi.m', canciones:[]},
  {nombre:'Agus', viene:'si', dieta:'todo', bebida:'Fernet', conectar:false, wa:'5491155550104', canciones:['Ojitos lindos – Bad Bunny']},
  {nombre:'Martina', viene:'si', dieta:'todo', bebida:'Espumante', conectar:true, ig:'marti', canciones:['Die With A Smile – Lady Gaga, Bruno Mars']},
  {nombre:'Pedro', viene:'no'},
  {nombre:'Valen', viene:'no'}
].map((r,i) => ({id:'ej'+i, ejemplo:true, ...r}));

const nombres = l => l.length < 2 ? (l[0] || '') : l.slice(0,-1).join(', ') + ' y ' + l.at(-1);
function mensaje(p, otros, bebida){
  const contactos = otros.map(o => o.nombre + (o.ig ? ` (IG @${o.ig})` : o.wa ? ` (WhatsApp ${o.wa})` : '')).join(', ');
  return `¡Hola ${p.nombre}! ${C.firmaMsg} Te cuento que ${nombres(otros.map(o=>o.nombre))} también ${otros.length>1?'van':'va'} a llevar ${bebida.toLowerCase()} al cumple 🥂 ¿Se arreglan para comprar juntos y dividir? Te paso ${otros.length>1?'sus contactos':'su contacto'}: ${contactos}`;
}

function panel(todos){
  const si = todos.filter(r => r.viene === 'si'), no = todos.filter(r => r.viene === 'no');
  const personas = si.flatMap(r => [{dieta:r.dieta}, ...(r.acomp ? [{dieta:r.acompDieta||'todo'}] : [])]);
  const cuenta = d => personas.filter(p => p.dieta === d).length;
  const alergias = si.filter(r => r.alergias);
  $('#cifras').innerHTML = [[personas.length,'personas confirmadas'],[no.length,'no pueden venir'],[cuenta('vegetariano')+cuenta('vegano'),'vegetarianos o veganos'],[alergias.length,'con alergias']]
    .map(([n,l]) => `<div class="cifra"><b>${n}</b><span>${l}</span></div>`).join('');
  const max = Math.max(1, ...dietas.map(([d]) => cuenta(d)));
  $('#comida').innerHTML = dietas.map(([d,l]) => `<div class="barra"><span>${l}</span><div><i style="width:${cuenta(d)/max*100}%"></i></div><b>${cuenta(d)}</b></div>`).join('')
    + (alergias.length ? `<p style="margin-top:16px"><b>Alergias:</b> ${alergias.map(r => esc(r.nombre)+': '+esc(r.alergias)).join(' · ')}</p>` : '');

  const grupos = {};
  si.forEach(r => { const k = (r.bebida||'').trim().toLowerCase(); if (k) (grupos[k] ??= []).push(r); });
  const orden = Object.values(grupos).sort((a,b) => b.length - a.length);
  window._msgs = [];
  $('#bebidas').innerHTML = orden.map(g => {
    const bebida = g[0].bebida, conectan = g.filter(r => r.conectar);
    const filas = g.length < 2 ? `<p class="solo">Solo ${esc(g[0].nombre)} por ahora.</p>` : g.map(p => {
      if (!p.conectar) return `<div class="persona"><strong>${esc(p.nombre)}</strong><span class="solo">Prefirió no ser conectado/a</span></div>`;
      const otros = conectan.filter(o => o !== p);
      if (!otros.length) return `<div class="persona"><strong>${esc(p.nombre)}</strong><span class="solo">Nadie más quiere conectarse</span></div>`;
      const t = mensaje(p, otros, bebida), i = window._msgs.push(t) - 1;
      const wa = p.wa ? `<a href="https://wa.me/${p.wa.replace(/\D/g,'')}?text=${encodeURIComponent(t)}" target="_blank" rel="noopener">WhatsApp</a>` : '';
      const ig = p.ig ? `<a href="https://ig.me/m/${encodeURIComponent(p.ig)}" target="_blank" rel="noopener" data-copia="${i}">Instagram</a>` : '';
      return `<div class="persona"><strong>${esc(p.nombre)}</strong>${wa}${ig}<button type="button" data-copia="${i}">Copiar mensaje</button><p class="msg">${esc(t)}</p></div>`;
    }).join('');
    return `<div class="grupo"><h3>${esc(bebida)} · ${g.length}</h3>${filas}</div>`;
  }).join('');

  if (C.spotify) { $('#playlist').innerHTML = `<li style="list-style:none;margin-left:-1.4em">Las canciones se suman directo en Spotify: <a href="${esc(C.spotify)}" target="_blank" rel="noopener">abrir “${esc(C.spotifyNombre || 'la playlist')}”</a>.</li>`; } else {
  const temas = si.flatMap(r => (r.canciones||[]).map(c => [c, r.nombre]));
  $('#playlist').innerHTML = temas.length ? temas.map(([c,n]) => `<li>${esc(c)} <span class="muted">· ${esc(n)}</span></li>`).join('') : '<li class="muted">Todavía nadie sumó canciones.</li>'; }

  $('#lista').innerHTML = todos.map(r => `<tr><td data-l="Nombre">${esc(r.nombre)}${r.ejemplo?' <span class="muted">(ejemplo)</span>':''}</td><td data-l="Estado">${r.viene==='si'?'Viene':'No viene'}</td>
    <td data-l="Comida">${r.viene==='si'?esc(nombreDieta[r.dieta]||''):''}${r.alergias?' · '+esc(r.alergias):''}</td><td data-l="Acompañante">${esc(r.acomp||'')}${r.acomp?' ('+esc(nombreDieta[r.acompDieta]||'')+')':''}</td>
    <td data-l="Bebida">${esc(r.bebida||'')}</td><td data-l="Contacto">${r.wa?'WA '+esc(r.wa):''}${r.wa&&r.ig?' · ':''}${r.ig?'@'+esc(r.ig):''}</td></tr>`).join('');
}

$('#panel').addEventListener('click', async e => {
  const b = e.target.closest('[data-copia]'); if (!b) return;
  try { await navigator.clipboard.writeText(window._msgs[+b.dataset.copia]);
    if (b.tagName === 'BUTTON') { b.textContent = '¡Copiado!'; setTimeout(() => b.textContent = 'Copiar mensaje', 1800); }
  } catch(err) { if (b.tagName === 'BUTTON') b.textContent = 'Seleccioná el texto y copialo'; }
});
const CLAVEPANEL = CLAVE + '-panel';
async function cargarPanel(){
  if (!C.api) { panel([...EJEMPLO, ...leer()]); return; }
  const aviso = $('#panel .aviso');
  let clave = ''; try { clave = localStorage.getItem(CLAVEPANEL) || '' } catch(e) {}
  if (!clave) {
    aviso.innerHTML = `<form id="acceso" class="dos" style="gap:10px;align-items:center"><input type="text" id="p-clave" placeholder="Clave del panel" autocomplete="off"><button class="boton" type="submit">Entrar</button></form>`;
    $('#acceso').addEventListener('submit', ev => { ev.preventDefault(); try { localStorage.setItem(CLAVEPANEL, $('#p-clave').value.trim()) } catch(e) {} cargarPanel(); });
    return;
  }
  aviso.textContent = 'Cargando respuestas…';
  try {
    const j = await (await fetch(C.api + '?clave=' + encodeURIComponent(clave))).json();
    if (j.error) { try { localStorage.removeItem(CLAVEPANEL) } catch(e) {} aviso.textContent = 'Clave incorrecta.'; setTimeout(cargarPanel, 1500); return; }
    const filas = j.filas.map(r => ({ ...r, conectar: r.conectar === true || r.conectar === 'sí',
      canciones: String(r.canciones || '').split(' | ').filter(Boolean), wa: String(r.wa || ''), ig: String(r.ig || '') }));
    aviso.innerHTML = `${filas.length} respuestas, actualizado recién. <button type="button" id="refrescar" class="boton sec" style="min-height:36px;padding:4px 14px;font-size:14px">Actualizar</button>`;
    $('#refrescar').addEventListener('click', cargarPanel);
    panel(filas);
  } catch(e) { aviso.textContent = 'No se pudieron cargar las respuestas. Probá de nuevo en un rato.'; }
}
$('#borrar').addEventListener('click', () => { guardar([]); cargarPanel(); });

function ruta(){
  const p = location.hash === '#panel';
  document.body.classList.toggle('vpanel', p);
  if (p) { cargarPanel(); scrollTo(0,0); }
}
addEventListener('hashchange', ruta); ruta();

/* partículas decorativas, si el tema las usa */
const part = $('#particulas');
if (part) part.innerHTML = Array.from({length:46}, () => {
  const s = 2 + Math.random()*5;
  return `<i style="left:${Math.random()*100}%;top:${Math.random()*100}%;width:${s}px;height:${s}px;animation-delay:${(-Math.random()*12).toFixed(1)}s;animation-duration:${(8+Math.random()*10).toFixed(1)}s"></i>`;
}).join('');
}
