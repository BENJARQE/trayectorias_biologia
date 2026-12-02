// Biología adaptation of Music's shared SVG charts, chips and interactive rankings.
(async function(){
'use strict';
const $=id=>document.getElementById(id),page=document.body.dataset.page;
const config={sectores:[['economic','Sector económico'],['area','Área profesional'],['titles','Grupos funcionales de cargos']],trayectorias:[['sector','Evolución del sector'],['area','Evolución del área'],['size','Tamaño del empleador'],['firstlast','Primera y última'],['duration','Duración'],['counts','Número de experiencias'],['geo','Geografía'],['coverage','Cobertura documental']],formacion:[['entities','Entidades de prácticas'],['practicegeo','Geografía de prácticas'],['continuity','Continuidad laboral'],['m0','Momento Cero'],['sensitivity','Sensibilidad a posgrados']]};
const state={co:'todas',unit:'exp',com:0,pg:0,other:0,nd:1,low:0,fixed:0,sample:'all',dimension:'economic_sector',tab:config[page][0][0],selected:null,order:'desc'};
let D;
try{const response=await fetch('datos/biologia_datos.json');if(!response.ok)throw Error('HTTP '+response.status);D=await response.json();}catch(e){$('content').textContent='No fue posible cargar los agregados. Abre la web mediante el servidor de vista previa.';$('summary').textContent='Datos no disponibles';console.error(e);return;}
const esc=TM.esc,fmt=value=>value==null?'Reservado':Number(value).toLocaleString('es-CO',{maximumFractionDigits:2});
const n=(c,u=state.unit)=>c?c[u]:null;
const pct=(a,b)=>a==null||b==null||!b?'—':TM.pct(a,b);
const labels={'All entities':'Total','Other entities':'Otras entidades','EAFIT':'EAFIT','Yes':'Sí','No':'No','Missing':'Sin respuesta comparable','Not applicable':'No aplica','Other response':'Otra respuesta','National':'Colombia','International':'Internacional','Unknown':'No determinado','Before graduation':'Antes del grado','After graduation':'Después del grado','Same day':'El día del grado','Both sources':'LinkedIn y Comfama','LinkedIn only':'Solo LinkedIn','Comfama only':'Solo Comfama','Neither source':'Sin evidencia en estas fuentes'};
const label=s=>labels[s]||s;
function color(s){const pair=D.colors[s]||D.colors['Otros grupos agrupados'];return pair[TM.esOscuro()?1:0];}
function compatible(){
const t=state.tab;
if(page==='sectores')return {unit:1,com:t!=='titles',pg:1,other:1,nd:1,fixed:1};
if(page==='trayectorias'){
 if(['counts','coverage'].includes(t))return {};
 return {unit:['geo','firstlast','duration'].includes(t),com:t==='geo',pg:1,other:1,nd:t!=='size',low:t==='size',fixed:['sector','area','size'].includes(t),sample:t==='firstlast'};
}
if(t==='continuity')return {pg:1};
if(t==='sensitivity')return {com:1,other:1,nd:1,unit:1,fixed:1,dimension:1};
return {};
}
function effective(){const c=compatible();return {co:state.co,com:c.com?state.com:0,pg:c.pg?state.pg:0,other:c.other?state.other:0,nd:c.nd?state.nd:1};}
function view(overrides={}){const e={...effective(),...overrides};return D.views[[e.co,e.com,e.pg,e.other,e.nd].join('|')];}
function element(tag,cls,text,parent){return TM.el(tag,{className:cls||'',...(text==null?{}:{textContent:text})},parent);}
function card(parent,title,subtitle){const el=element('section','tarjeta-g',null,parent);element('h2','',title,el);if(subtitle)element('p','sub',subtitle,el);return el;}
function note(parent,text){return element('p','nota',text,parent);}
function empty(parent,privacy=true){element('div','vacio',privacy?'Información reservada para esta combinación de filtros. Selecciona una vista de referencia o una cohorte más amplia.':'Sin observaciones compatibles con esta selección.',parent);}
function table(parent,heads,rows){const wrap=element('div','table-wrap',null,parent),t=element('table','',null,wrap);const hr=element('tr','',null,element('thead','',null,t));heads.forEach(h=>element('th','',h,hr));const body=element('tbody','',null,t);rows.forEach(r=>{const tr=element('tr',r[0]==='Total'?'total-row':'',null,body);r.forEach((v,i)=>element('td',i?'num':'',v,tr));});return t;}
function bars(parent,items,u=state.unit,denominator=null){
 const rows=items.filter(i=>i.value&&i.value[u]>0).map(i=>({nombre:label(i.label),id:i.label,valor:i.value[u],color:color(i.label),tip:`<strong>${esc(label(i.label))}</strong><br>${fmt(i.value.exp)} observaciones · ${fmt(i.value.grad)} graduados${u==='grad'&&denominator!=null?'<br>'+pct(i.value.grad,denominator)+' de '+fmt(denominator)+' personas distintas':''}`}));
 if(!rows.length)return empty(parent,items.some(i=>i.value===null));
 rows.sort((a,b)=>state.order==='alfa'?a.nombre.localeCompare(b.nombre,'es'):state.order==='asc'?a.valor-b.valor:b.valor-a.valor);
 TM.barras(parent,rows,'var(--acento)');
 parent.querySelectorAll('.fila-barra').forEach((row,index)=>{row.dataset.category=rows[index].id;if(u==='grad'&&denominator!=null)row.querySelector('.num').textContent=fmt(rows[index].valor)+'\n'+pct(rows[index].valor,denominator);});
}
function searchableBars(parent,items,unit,denominator,name){
 const controls=element('div','actions',null,parent),search=element('input','',null,controls),order=element('select','',null,controls);
 search.type='search';search.placeholder=name;search.setAttribute('aria-label',name);order.setAttribute('aria-label','Orden del ranking');
 for(const [id,title] of [['desc','Mayor a menor'],['asc','Menor a mayor'],['alfa','Alfabético']]){const o=element('option','',title,order);o.value=id;}
 order.value=state.order;const list=element('div','lista-scroll',null,parent);
 function paint(){list.replaceChildren();const needle=search.value.toLocaleLowerCase('es');bars(list,items.filter(item=>label(item.label).toLocaleLowerCase('es').includes(needle)),unit,denominator);}
 search.addEventListener('input',paint);order.addEventListener('change',()=>{state.order=order.value;paint();});paint();
}
function mapPanel(root,items,unit,denominator){
 const panel=card(root,'Mapa mundial'),selected=element('p','nota',null,panel);selected.setAttribute('aria-live','polite');
 TM.worldMap(panel,items,unit,item=>{const count=n(item.value,unit);selected.textContent=`${item.label}: ${fmt(count)}${denominator&&unit==='grad'?' · '+pct(count,denominator):''}`;});
}
function metrics(parent,items){const wrap=element('div','metricas',null,parent);items.forEach(([title,value])=>{const m=element('div','metrica',null,wrap);element('strong','',value,m);element('span','',title,m);});}
function controls(){
const c=compatible(),cont=$('controls');cont.replaceChildren();const cg=element('div','grupo-ctrl',null,cont);element('span','rotulo','Cohorte',cg);TM.chips(cg,D.cohorts.map(co=>({id:co,label:co==='todas'?'Todas':co==='2026 provisional'?'2026 provisional':co})),state.co,id=>{state.co=id;state.selected=null;render();});
const ug=element('div','grupo-ctrl',null,cont);element('span','rotulo','Unidad',ug);TM.chips(ug,[{id:'exp',label:'Experiencias'},{id:'grad',label:'Graduados únicos'}],state.unit,id=>{state.unit=id;render();});ug.hidden=!c.unit;
const sw=$('switches');sw.replaceChildren();[['com','Incluir información de Comfama'],['pg','Excluir experiencias marcadas de posgrado'],['other','Excluir área profesional Otros'],['nd','Mostrar indeterminados'],['low','Excluir tamaños de baja confianza'],['fixed','Muestra fija: cinco o seis experiencias originales']].forEach(([key,title])=>{if(!c[key])return;const l=element('label','check',null,sw),input=element('input','',null,l);input.type='checkbox';input.id='filter-'+key;input.checked=!!state[key];input.disabled=!c[key];input.addEventListener('change',()=>{state[key]=+input.checked;state.selected=null;render();});element('span','',title,l);});
function selectControl(title,options,current,change){const l=element('label','check',title,cont),s=element('select','',null,l);for(const [value,label] of options){const o=element('option','',label,s);o.value=value;}s.value=current;s.addEventListener('change',()=>{change(s.value);render();});}
if(c.sample)selectControl('Muestra',[['all','Todos los graduados'],['two','Dos o más experiencias'],['fixed','Cinco o seis experiencias']],state.sample,v=>{state.sample=v;});
if(c.dimension)selectControl('Distribución',[['economic_sector','Sector económico'],['professional_area','Área profesional']],state.dimension,v=>{state.dimension=v;});
const tabs=$('tabs');tabs.replaceChildren();config[page].forEach(([id,title])=>{const b=element('button','tab'+(state.tab===id?' activo':''),title,tabs);b.type='button';b.id='tab-'+id;b.role='tab';b.setAttribute('aria-selected',String(state.tab===id));b.setAttribute('aria-controls','content');b.addEventListener('click',()=>{state.tab=id;state.selected=null;state.unit='exp';render();});});
const v=view();$('summary').textContent=`Base cerrada: 323 experiencias LinkedIn de 114 graduados; con la información adicional de Comfama, 380 observaciones de 144 graduados. Vista compatible: ${fmt(n(v.total,'exp'))} observaciones y ${fmt(n(v.total,'grad'))} personas.`;
$('compatibility').textContent=page==='formacion'?(state.tab==='continuity'?'Continuidad: cohorte y exclusión de experiencias de posgrado. No se alteran las prácticas ni se excluyen graduados completos.':state.tab==='sensitivity'?'Compara las experiencias marcadas, manteniendo las demás selecciones compatibles. No es una comparación causal.':'Esta vista utiliza únicamente la cohorte. Los filtros laborales permanecen desactivados.'):(['sector','area','size'].includes(state.tab)&&page==='trayectorias'?'Las posiciones y la muestra fija se definen antes de filtrar. Comfama y la unidad de recuento no modifican la secuencia. El filtro de confianza afecta únicamente tamaños.':state.tab==='counts'?'Distribución de graduados por número original de experiencias seleccionadas; solo se aplica cohorte.':state.tab==='coverage'?'Cobertura documental original por cohorte; los filtros de experiencias no representan cambios en cobertura.':'Solo actúan los filtros habilitados. Comfama aporta observaciones administrativas: no se inventan cargos ni lugares de trabajo.');
}
function distributionPanel(parent,title,items,total,u=state.unit,click){
 const denominator=n(total,u),p=card(parent,title,u==='grad'?'Porcentaje sobre personas distintas representadas. Las categorías pueden solaparse.':'Distribución de observaciones, incluyendo los grupos agregados.');
 if(u==='grad'){metrics(p,[['personas distintas representadas',fmt(denominator)]]);bars(p,items,'grad',denominator);if(click)p.querySelectorAll('.fila-barra').forEach(row=>{row.classList.add('btn');row.role='button';row.tabIndex=0;row.addEventListener('click',()=>click(row.dataset.category));row.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();click(row.dataset.category);}});});note(p,'Una persona puede figurar en varias categorías. Sus porcentajes no se suman para obtener personas únicas.');return p;}
 const shown=items.filter(i=>i.value&&i.value.exp>0),sum=shown.reduce((s,i)=>s+i.value.exp,0);
 if(!shown.length){empty(p,items.some(i=>i.value===null));return p;}
 const box=element('div','donut-caja',null,p);
 TM.donut(box,shown.map(i=>({id:i.label,valor:i.value.exp,etiqueta:label(i.label),color:color(i.label)})),{tam:300,interior:.58,seleccionado:state.selected,centro:[fmt(sum),'observaciones'],aria:title,alClic:click,tip:(it,t)=>`<strong>${esc(label(it.etiqueta))}</strong><br>${fmt(it.valor)} · ${pct(it.valor,t)} de las observaciones mostradas`});
 const legend=element('ul','leyenda',null,box);
 shown.forEach(i=>{const li=element('li','',null,legend),b=element('button',state.selected===i.label?'sel':'',null,li);b.type='button';b.dataset.category=i.label;b.innerHTML=`<span class="punto" style="background:${color(i.label)}"></span><span>${esc(label(i.label))}</span><span class="val">${fmt(i.value.exp)} · ${pct(i.value.exp,sum)}</span>`;if(click)b.addEventListener('click',()=>click(i.label));});
 note(p,`Denominador compatible: ${fmt(denominator)} observaciones.${denominator!=null&&sum!==denominator?' El gráfico muestra '+fmt(sum)+'. Los porcentajes corresponden a las observaciones visibles.':''} ${items.some(item=>item.value===null)?'Algunas categorías se reservan por privacidad. ':''}Los grupos agregados conservan las observaciones de categorías pequeñas.`);
 return p;
}
function functionalCards(root,v){
 const grid=element('div','functional-grid',null,root);
 for(const area of v.functional_roles||[]){
  const p=card(grid,area.area,'Grupos por función expresada en el cargo. Las áreas profesionales y el sector económico son independientes.');p.dataset.area=area.area;
  metrics(p,[['cargos observados',fmt(n(area.total,'exp'))],['graduados distintos',fmt(n(area.total,'grad'))]]);
  const shown=area.groups.filter(i=>i.value&&i.value[state.unit]>0);
  if(!shown.length){empty(p,area.groups.some(i=>i.value===null));continue;}
  function choose(group){state.functionalSelection={area:area.area,group};render();}
  if(state.unit==='exp'){
   const slices=shown.map(i=>({id:i.label,valor:i.value.exp,etiqueta:i.label,color:color(i.label)})),visible=shown.reduce((sum,i)=>sum+i.value.exp,0),denominator=n(area.total,'exp');
   if(denominator!=null&&denominator>visible)slices.push({id:'Información reservada',valor:denominator-visible,etiqueta:'Información reservada',color:TM.esOscuro()?'#98A6BB':'#657081'});
   TM.donut(p,slices,{tam:280,interior:0,aria:area.area,alClic:choose,tip:(i,t)=>`${esc(i.etiqueta)}: ${fmt(i.valor)} · ${pct(i.valor,t)}`});
   if(area.groups.some(i=>i.value===null))note(p,'Las funciones reservadas se conservan juntas en el segmento gris. El total del área mantiene su denominador.');
  }else note(p,'Porcentajes sobre graduados distintos representados en el área. Las funciones pueden solaparse por persona.');
  const list=element('div','',null,p);
  searchableBars(list,area.groups,state.unit,n(area.total,state.unit),'Buscar grupo funcional');
  const accessible=()=>list.querySelectorAll('.fila-barra').forEach(row=>{row.tabIndex=0;row.role='button';});accessible();list.addEventListener('input',accessible);
  list.addEventListener('click',e=>{const row=e.target.closest('.fila-barra');if(row)choose(row.dataset.category);});
  list.addEventListener('keydown',e=>{const row=e.target.closest('.fila-barra');if(row&&(e.key==='Enter'||e.key===' ')){e.preventDefault();choose(row.dataset.category);}});
 }
 const selected=state.functionalSelection;
 if(selected){
  const area=(v.functional_roles||[]).find(a=>a.area===selected.area);
  const detail=area?.details[selected.group];
  if(area){const p=card(root,selected.area+' · '+selected.group,'Cargos específicos normalizados y empleadores institucionales publicables.');
   if(detail){const split=element('div','rejilla-2',null,p),a=card(split,'Cargos específicos'),b=card(split,'Empleadores');searchableBars(a,detail.titles,state.unit,null,'Buscar cargo');searchableBars(b,detail.employers,state.unit,null,'Buscar empleador');}
   else note(p,'Este grupo conserva las observaciones de casos pequeños; su desglose se reserva.');
  }
 }
 note(root,'Las categorías, cargos y empleadores requieren al menos dos graduados distintos. Los casos restantes se conservan agrupados. La consulta individual permanece en el entorno interno.');
}
function sectorPage(root){
 const base=view(),v=state.fixed?base.fixed_overview:base,dim=state.tab==='area'?'professional_area':'economic_sector';
 if(state.tab==='titles')return functionalCards(root,v);
 const grid=element('div','rejilla-2',null,root);
 distributionPanel(grid,dim==='professional_area'?'Área de desempeño profesional':'Sector económico del empleador',v[dim],v.total,state.unit,id=>{state.selected=state.selected===id?null:id;render();});
 const panel=card(grid,state.selected?'Empleadores · '+state.selected:'Ranking de empleadores','Empleadores institucionales con al menos dos graduados distintos; sin límite en el número de filas.');
 const actions=element('div','actions',null,panel);
 if(state.selected){const b=element('button','chip','Ver todos',actions);b.addEventListener('click',()=>{state.selected=null;render();});}
 const detail=state.selected?v.details[dim][state.selected]:null,selectedItem=state.selected?v[dim].find(i=>i.label===state.selected):null;
 searchableBars(panel,state.selected?(detail?.employers||[]):v.employers,state.unit,n(selectedItem?.value||v.total,'grad'),'Buscar empleador');
 note(panel,'Los casos pequeños, independientes y empleadores que sean personas naturales se conservan agrupados, sin publicar sus nombres.');
 if(detail){const p=card(root,'Cargos específicos de la categoría','Cargos documentados de LinkedIn, normalizados para su presentación.');bars(p,detail.titles,state.unit,n(detail.linkedin_total,'grad'));}
 if(dim==='economic_sector')searchableBars(card(root,'Subcategorías económicas originales'),v.economic_subcategories,state.unit,n(v.total,'grad'),'Buscar subcategoría');
 if(effective().com)note(root,'En Comfama se conserva la clasificación profesional basada en actividad del empleador. Es un proxy, no una función individual observada.');
}
function sequence(){return view().longitudinal[[state.fixed,state.low].join('|')];}
function longitudinal(root,field){
 const seq=sequence(),p=card(root,field==='sectors'?'Sector económico por posición seleccionada':'Área profesional por posición seleccionada',state.fixed?'Muestra fija definida antes de filtrar: cinco o seis experiencias originales. La sexta posición solo incluye a quienes tienen una sexta experiencia.':'Todos los graduados disponibles en cada posición original; la composición puede cambiar entre posiciones.');
 const categories=new Set();
 seq.forEach(row=>{const box=element('div','long-row',null,p),h=element('div','long-title',null,box);element('strong','',`Posición ${row.position}`,h);element('span','',`Total: ${fmt(n(row.retained,'grad'))}`,h);const stack=element('div','stack',null,box),items=row[field].filter(i=>i.value&&i.value.exp>0),sum=items.reduce((s,i)=>s+i.value.exp,0);if(!sum)note(box,row[field].some(i=>i.value===null)?'Distribución reservada por privacidad.':'Sin observaciones compatibles.');items.forEach(i=>{categories.add(i.label);const el=element('span','',null,stack);el.dataset.category=i.label;el.style.width=100*i.value.exp/sum+'%';el.style.background=color(i.label);el.textContent=i.value.exp/sum>=.065?String(i.value.exp):'';el.tabIndex=0;el.title=`${label(i.label)}: ${fmt(i.value.exp)} observaciones; ${pct(i.value.exp,sum)} de la posición mostrada`;el.setAttribute('aria-label',el.title);});});
 const legend=element('div','stack-legend',null,p);categories.forEach(s=>{const l=element('span','',null,legend);l.dataset.category=s;l.innerHTML=`<i class="punto" style="background:${color(s)}"></i>${esc(label(s))}`;});
 seq.forEach(row=>{const outside=element('p','nota',null,p);outside.textContent=`Posición ${row.position}: `+row[field].filter(item=>item.value?.exp).map(item=>`${label(item.label)} ${item.value.exp}`).join(' · ');});
 note(p,'Las categorías pequeñas se agrupan sin perder observaciones. Las posiciones no se rellenan ni se desplazan. «Reservado» indica supresión por privacidad; no equivale a ausencia de información ni a exclusión por filtros. Los cambios de composición no prueban movilidad individual.');
}
function sizes(root){
 const seq=sequence(),p=card(root,'Promedio del tamaño estimado del empleador','Una experiencia seleccionada por graduado en cada posición original. Los tamaños faltantes se excluyen del promedio, conservando el denominador elegible.');
 element('p','warning','Estimación preliminar de referencias de distintos años y alcances. No representa la plantilla histórica observada en el momento de contratación.',p);
 const meanText=r=>r.mean!=null?fmt(r.mean):r.mean_status==='suppressed'?'Reservado por privacidad':n(r.eligible,'grad')===0?'Sin posición seleccionada':n(r.retained,'grad')===0?'Sin observaciones tras filtros':n(r.excluded_low_size,'grad')>0?'Sin tamaño utilizable tras filtros':'Sin información de tamaño';
 const valid=seq.map(r=>r.mean).filter(x=>x!=null),stroke=color('Promedio del tamaño empresarial');
 if(valid.length){
  const w=760,h=270,left=65,right=25,top=25,bottom=45,max=Math.max(...valid,1)*1.1,x=i=>left+(w-left-right)*i/5,y=v=>h-bottom-(h-top-bottom)*v/max;
  const svg=TM.svg('svg',{viewBox:`0 0 ${w} ${h}`,class:'line-chart',role:'img','aria-label':'Promedio del tamaño empresarial por posición'},p);
  [0,.5,1].forEach(fr=>{const yy=y(max*fr);TM.svg('line',{x1:left,x2:w-right,y1:yy,y2:yy,class:'axis'},svg);TM.svg('text',{x:left-8,y:yy+4,'text-anchor':'end'},svg).textContent=fmt(max*fr);});
  seq.forEach((r,i)=>{TM.svg('text',{x:x(i),y:h-16,'text-anchor':'middle'},svg).textContent='Pos. '+r.position;if(r.mean==null)return;if(i&&seq[i-1].mean!=null)TM.svg('line',{x1:x(i-1),y1:y(seq[i-1].mean),x2:x(i),y2:y(r.mean),stroke,'stroke-width':2},svg);
   TM.svg('text',{x:x(i),y:y(r.mean)-13,'text-anchor':'middle'},svg).textContent=`${fmt(r.mean)} · n=${fmt(n(r.usable,'grad'))}`;
   const c=TM.svg('circle',{cx:x(i),cy:y(r.mean),r:5,fill:stroke,tabindex:0,'data-position':r.position,'data-value':r.mean,'data-series':'mean'},svg),tip=`<strong>Posición ${r.position}: ${fmt(r.mean)} empleados</strong><br>Elegibles: ${fmt(n(r.eligible,'grad'))}<br>Retenidos: ${fmt(n(r.retained,'grad'))}<br>Tamaño utilizable: ${fmt(n(r.usable,'grad'))}<br>Cobertura: ${pct(n(r.usable,'grad'),n(r.eligible,'grad'))}`;
   TM.svg('title',{},c).textContent=`Promedio ${fmt(r.mean)}; elegibles ${fmt(n(r.eligible,'grad'))}; con tamaño ${fmt(n(r.usable,'grad'))}`;
   c.addEventListener('mousemove',e=>TM.mostrarTip(tip,e));c.addEventListener('mouseleave',TM.ocultarTip);c.addEventListener('focus',()=>{const box=c.getBoundingClientRect();TM.mostrarTip(tip,{clientX:box.x,clientY:box.y});});c.addEventListener('blur',TM.ocultarTip);
  });
  note(p,'Promedio del tamaño empresarial. Las interrupciones distinguen valores no disponibles o reservados; consulta el estado de cada posición en la tabla.');
 }else empty(p,seq.some(r=>r.mean_status==='suppressed'));
 table(p,['Posición','Elegibles originales','Retenidos','Excluidos por filtros','Sin información de tamaño','Excluidos por confianza','Con tamaño utilizable','Cobertura / elegibles','Promedio'],seq.map(r=>[String(r.position),fmt(n(r.eligible,'grad')),fmt(n(r.retained,'grad')),fmt(n(r.excluded_by_filters,'grad')),fmt(n(r.missing_size,'grad')),fmt(n(r.excluded_low_size,'grad')),fmt(n(r.usable,'grad')),pct(n(r.usable,'grad'),n(r.eligible,'grad')),meanText(r)]));
 note(p,'Promedios presentados con hasta dos decimales. Cero, ausencia de información, exclusión por filtros y reserva por privacidad son estados distintos.');
}
function trajectoryPage(root){
const v=view(),t=state.tab;
if(t==='sector'||t==='area')return longitudinal(root,t==='sector'?'sectors':'areas');
if(t==='size')return sizes(root);
if(t==='firstlast'){const pair=v.first_last_samples[state.sample];const grid=element('div','rejilla-2',null,root);distributionPanel(grid,'Primera experiencia seleccionada · área',pair.first.areas,pair.first.total);distributionPanel(grid,'Última experiencia seleccionada · área',pair.last.areas,pair.last.total);const grid2=element('div','rejilla-2',null,root);distributionPanel(grid2,'Primera experiencia · sector económico',pair.first.sectors,pair.first.total);distributionPanel(grid2,'Última experiencia · sector económico',pair.last.sectors,pair.last.total);note(root,'Se conserva la primera y última posición originales. Una experiencia excluida no se sustituye por otra. «Última» significa última seleccionada, no empleo actual confirmado.');return;}
if(t==='duration'){const p=card(root,'Duración documental por experiencia','Intervalo entre inicio mínimo y fin máximo guardados. Las fechas anuales conservan su incertidumbre; «actualidad» termina en la fecha de observación disponible.');bars(p,v.duration,state.unit,n(v.linkedin,'grad'));note(p,'Los intervalos no son años de empleo continuo de una persona; experiencias simultáneas pueden solaparse.');return;}
if(t==='counts'){const p=card(root,'Número original de experiencias seleccionadas','Graduados únicos por número de posiciones, antes de aplicar filtros de experiencias.');bars(p,v.experience_counts,'grad',n(v.linkedin,'grad'));note(p,'El máximo es seis. La selección combina las cinco primeras experiencias y la última activa, según la regla cerrada. Las celdas pequeñas y sus complementos se reservan.');return;}
if(t==='coverage'){
 const c=D.coverage[state.co],p=card(root,'Cobertura documental','Cuatro combinaciones de disponibilidad de información. La falta de experiencias seleccionadas no demuestra desempleo.');
 bars(p,c.combinations,'grad',n(c.total,'grad'));note(p,`Denominador institucional compatible: ${fmt(n(c.total,'grad'))} graduados. Una identidad aprobada no implica una experiencia laboral elegible.`);
 const reasons=card(root,'Motivos de ausencia de experiencias seleccionadas en LinkedIn','Motivos documentales de quienes no tienen una experiencia LinkedIn seleccionada; no son estados de empleo.');bars(reasons,c.absence,'grad',n(c.absence_total,'grad'));note(reasons,`Denominador de esta distribución: ${fmt(n(c.absence_total,'grad'))} graduados sin experiencias LinkedIn seleccionadas.`);return;
}
if(t==='geo'){mapPanel(root,v.countries,state.unit,n(v.total,'grad'));const p=card(root,'Internacionalización documentada','Ubicación explícita de la experiencia, cuando está disponible; no se infiere del domicilio del empleador.');metrics(p,[['con país conocido',fmt(n(v.international.known))],['observaciones o personas internacionales',fmt(n(v.international.foreign))],['sin país documentado',fmt(n(v.international.unknown))],['internacionales / país conocido',pct(n(v.international.foreign),n(v.international.known))]]);if(state.unit==='grad')note(p,'Una persona puede registrar experiencias en Colombia y en el exterior; el numerador cuenta personas con al menos una experiencia internacional y el denominador personas con país conocido.');const grid=element('div','rejilla-2',null,root);bars(card(grid,'Países','Celdas visibles, con supresión de países poco representados.'),v.countries,state.unit,n(v.total,'grad'));bars(card(grid,'Ciudades','Ubicación guardada de LinkedIn; Comfama no aporta ciudad de trabajo.'),v.cities,state.unit,n(v.total,'grad'));}
}
function formationPage(root){
const f=D.formation[[state.co,state.tab==='continuity'?state.pg:0].join('|')],t=state.tab;
if(t==='entities'){const p=card(root,'Entidades de prácticas','211 prácticas retenidas en el cierre institucional. Se distinguen eventos de práctica y graduados.');metrics(p,[['prácticas compatibles',fmt(n(f.total,'exp'))],['graduados vinculados a estas prácticas',fmt(n(f.total,'grad'))]]);searchableBars(p,f.entities,'exp',null,'Buscar entidad');note(p,'Una persona puede tener más de una práctica. Las entidades se agrupan por los vínculos ya validados; no se reconstruyen identidades.');return;}
if(t==='practicegeo'){mapPanel(root,f.countries,'exp',null);const grid=element('div','rejilla-2',null,root);bars(card(grid,'Geografía de prácticas','Conteo de prácticas, con revisión humana de las ubicaciones cerradas.'),f.geography,'exp');bars(card(grid,'Países de práctica','Las ubicaciones originales se conservan en el archivo privado.'),f.countries,'exp');bars(card(root,'Ciudades de práctica','Solo se publican localidades con soporte suficiente.'),f.cities,'exp');return;}
if(t==='continuity'){const p=card(root,'Continuidad entre práctica y empleo documentado','Cruces humanos ya aceptados. La exclusión de posgrados afecta registros laborales, nunca a graduados completos.');table(p,['Entidad','Graduados con práctica vinculada','Observados en práctica y Final','Graduados con continuidad','Registros laborales vinculados','Continuidad / prácticas vinculadas','Continuidad / observados en ambas'],f.continuity.map(r=>[label(r.scope),fmt(n(r.practice_graduates,'grad')),fmt(n(r.jointly_observed,'grad')),fmt(n(r.graduates,'grad')),fmt(n(r.matches,'exp')),pct(n(r.graduates,'grad'),n(r.practice_graduates,'grad')),pct(n(r.graduates,'grad'),n(r.jointly_observed,'grad'))]));note(p,'Los resultados publicables se muestran exactamente. Las combinaciones que podrían aislar a una persona se reservan. La continuidad documental no prueba retención causal ni una oferta de empleo.');return;}
if(t==='m0'){const p=card(root,'Momento Cero','Última respuesta vinculada por graduado. El momento de la respuesta puede preceder al grado.');metrics(p,[['respondientes compatibles',fmt(n(f.m0.respondents,'grad'))]]);const grid=element('div','rejilla-2',null,root);[['paid','Trabajo remunerado declarado'],['offer','Oferta en entidad de práctica'],['accepted','Aceptación de la oferta'],['working','Trabajo en entidad de práctica']].forEach(([key,title])=>{const c=card(grid,title,'Graduados únicos; se conserva la estructura de saltos del formulario.');bars(c,f.m0[key],'grad',n(f.m0.respondents,'grad'));const valid=f.m0[key].filter(i=>['Yes','No'].includes(i.label)&&i.value),yes=valid.find(i=>i.label==='Yes')?.value.grad,den=valid.length===2?valid.reduce((s,i)=>s+i.value.grad,0):null;note(c,`Sí / respuestas válidas Sí-No: ${pct(yes,den)}. Denominador válido visible: ${fmt(den)}. Si alguna celda Sí-No está reservada, no se calcula la tasa.`);});note(root,'La comparabilidad del ítem de oferta no está establecida para 2017–2019: se conserva como sin respuesta comparable. No aplica y faltantes no se convierten en No. No se interpreta Momento Cero como un estado laboral posterior uniforme.');return;}
if(t==='sensitivity'){const all=view({pg:0}),filtered=view({pg:1}),a=state.fixed?all.fixed_overview:all,b=state.fixed?filtered.fixed_overview:filtered,grid=element('div','rejilla-2',null,root);distributionPanel(grid,'Incluyendo experiencias marcadas de posgrado',a[state.dimension],a.total);distributionPanel(grid,'Excluyendo experiencias marcadas de posgrado',b[state.dimension],b.total);note(root,'19 marcas en Final, aplicadas a experiencias específicas. Se conserva el resto de la trayectoria de cada graduado. Las combinaciones que podrían aislar a una persona se reservan.');}
}
function render(){controls();const root=$('content');root.replaceChildren();root.role='tabpanel';root.setAttribute('aria-labelledby','tab-'+state.tab);element('p','warning','Conteos exactos. Los casos pequeños se conservan agrupados; «Reservado» señala una restricción por privacidad.',root);if(page==='sectores')sectorPage(root);else if(page==='trayectorias')trajectoryPage(root);else formationPage(root);}
TM.redibujar=render;render();
})();
