/* Public build of the reviewed 8771 dashboard. Protected aggregates only. */
(async function(){
  const content=document.querySelector('#content');
  const page=document.body.dataset.page;
  const response=await fetch('datos/biologia_datos.json');
  if(!response.ok)throw Error('Agregados no disponibles');
  const data=await response.json();
  const colors=data.colors;
  const config={sectores:[['economic','Sector del empleador'],['area','Campo funcional'],['titles','Grupos funcionales de cargos']],trayectorias:[['area','Evolución del campo funcional'],['sector','Evolución del sector del empleador'],['firstlast','Primera y última experiencia'],['duration','Duración'],['size','Tamaño del empleador'],['geo','Geografía'],['coverage','Cobertura documental']],formacion:[['graduates','Graduados por semestre y sexo'],['entities','Entidades de prácticas'],['practicegeo','Geografía de prácticas'],['continuity','Continuidad laboral'],['m0','Momento Cero'],['sensitivity','Sensibilidad a posgrados'],['salary','Salarios Comfama']]};
  const labels={'Both sources':'LinkedIn y Comfama','LinkedIn only':'Solo LinkedIn','Comfama only':'Solo Comfama','Neither source':'Sin evidencia en estas fuentes',Yes:'Sí',No:'No',Missing:'Sin respuesta','Not applicable':'No aplica','Other response':'Otra respuesta'};
  Object.assign(labels,{National:'Nacional',International:'Internacional',Unknown:'No determinado'});
  const unknown='No determinado';
  const state={tab:config[page][0][0],co:'Todas',unit:'exp',com:false,pg:false,other:false,nd:true,low:false,sample:'all',geography:'Todas',dimension:'economic_sector_consolidated'};
  const functionalPalette={
    'Prácticas, estudiantes y becarios':['#277DA8','#62B8E2'],
    'Docencia y educación':['#7654A3','#B497D9'],
    'Coordinación y liderazgo':['#C06428','#F0A16B'],
    'Asistentes y auxiliares':['#23865B','#61CA99'],
    'Consultoría y asesoría':['#B34272','#EF8BB5'],
    'Ingeniería':['#85711D','#D8C355'],
    'Análisis':['#2754BA','#88A8F4'],
    'Desarrollo y programación':['#9B482E','#E59A7F'],
    'Investigación y ciencia':['#9A35AA','#DE8AE9'],
    'Bioinformática y biología computacional':['#177B85','#67CED5'],
    'Biología y gestión ambiental':['#607D27','#ACC96A'],
    'Funciones técnicas y de laboratorio':['#B53B34','#ED918B'],
    'Administración, operaciones y atención':['#625B4F','#BDB4A6'],
    'Otros cargos':['#49546B','#A0ADC9'],
    'Hombres':['#2E66AD','#81B5F3'],'Mujeres':['#963B7B','#D991C5'],
    '1':['#153E75','#7C9DC9'],'2':['#0074B8','#56B3E9'],'3':['#29A5B8','#7ED9E7'],
    '4':['#7654A3','#B99CDF'],'5':['#B7791B','#E6BC74'],'6':['#B74457','#EF91A2'],
  };
  Object.assign(colors,functionalPalette);
  function color(label){return colors[label]?.[TM.esOscuro()?1:0] ?? 'var(--acento)';}
  const fmt=n=>Number(n).toLocaleString('es-CO',{maximumFractionDigits:2});
  const pct=(a,b)=>b?TM.pct(a,b):'—';
  const display=x=>labels[x]??x;
  const clean=x=>String(x??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
  const descending=(items,frequency,label)=>TM.ordenar(items,'desc',frequency,label);
  const $=id=>document.getElementById(id);
  function el(tag,text,parent,className=''){
    return TM.el(tag,{className,textContent:text??''},parent);
  }
  function button(parent,text,action,className='chip'){
    const b=el('button',text,parent,className);b.type='button';b.addEventListener('click',action);return b;
  }
  function card(parent,title,description){
    const box=el('section',null,parent,'tarjeta-g');el('h2',title,box);if(description)el('p',description,box,'sub');return box;
  }
  function dataTable(parent,heads,records){
    const wrap=el('div',null,parent,'table-wrap'), table=el('table',null,wrap);
    const header=el('tr',null,el('thead',null,table));heads.forEach(h=>el('th',h,header));
    const body=el('tbody',null,table);
    for(const cells of records){const tr=el('tr',null,body);for(const cell of cells){const td=el('td',null,tr);if(cell instanceof Node)td.append(cell);else td.textContent=cell??'—';}}
    return body;
  }
  function choice(parent,label,options,initial,onChange){
    const wrapper=el('label',label+' ',parent,'check');const select=el('select',null,wrapper);select.setAttribute('aria-label',label);
    for(const [value,text] of options){const option=el('option',text,select);option.value=value;}
    select.value=initial;select.addEventListener('change',()=>onChange(select.value));return select;
  }
  function attachExports(){
    for(const svg of content.querySelectorAll('svg')){
      const box=svg.closest('.tarjeta-g');if(!box||box.querySelector(':scope > .chart-exports'))continue;
      const actions=el('div',null,box,'actions chart-exports');
      for(const format of ['SVG','PNG'])button(actions,`Exportar ${format}`,()=>exportChart(svg,box,format));
    }
    for(const list of content.querySelectorAll('.ranking-list')){
      const box=list.closest('.tarjeta-g');
      if(!box||box.querySelector(':scope > .chart-exports')||!list.querySelector('.fila-barra'))continue;
      const actions=el('div',null,box,'actions chart-exports');
      for(const format of ['SVG','PNG'])button(actions,'Exportar '+format,async()=>{
        const rows=[...list.querySelectorAll('.fila-barra')];
        const svg=TM.svg('svg',{viewBox:`0 0 1000 ${rows.length*28+10}`,style:'position:absolute;left:-20000px;width:1000px'},box);
        rows.forEach((row,i)=>{
          const y=i*28+18,bar=row.querySelector('.relleno'),name=row.querySelector('.nom').textContent;
          TM.svg('text',{x:5,y,fill:'var(--texto)','font-size':13},svg).textContent=name.length>78?name.slice(0,75)+'…':name;
          TM.svg('rect',{x:560,y:y-12,width:330*parseFloat(bar.style.width)/100,height:14,fill:color(row.dataset.category)},svg);
          TM.svg('text',{x:902,y,fill:'var(--texto)','font-size':13},svg).textContent=row.querySelector('.num').textContent.trim().replace(/\s+/g,' ');
        });
        try{await exportChart(svg,box,format);}finally{svg.remove();}
      });
    }
  }
  async function exportChart(svg,box,format){
    const clone=svg.cloneNode(true),view=svg.viewBox.baseVal,w=view.width||svg.width.baseVal.value||800,h=view.height||svg.height.baseVal.value||500;
    clone.removeAttribute('style');
    const heading=box.querySelector('h2').textContent+(box.dataset.cohort?' · '+box.dataset.cohort:''),legend=[...box.querySelectorAll(':scope > .leyenda li, :scope > .stack-legend .chip, :scope > .tarjeta-g .fila-barra')].map(n=>{
      const key=n.dataset.category||n.querySelector('[data-category]')?.dataset.category||n.textContent.split(':')[0].replace('Posición ','');
      const marker=n.querySelector('.punto,.relleno');
      return {label:n.classList.contains('fila-barra')?[...n.children].filter(c=>!c.classList.contains('pista')).map(c=>c.textContent).join(' · ').replace(/\s+/g,' ').trim():n.textContent.replace(/\s+/g,' ').trim(),color:colors[key]?color(key):marker?getComputedStyle(marker).backgroundColor:getComputedStyle(n.querySelector('button')||n).borderTopColor};
    });
    const exportW=Math.max(w,1000),plotW=w<700?640:w,plotH=h*plotW/w,exportH=plotH+130+legend.length*25;
    const expanded=document.createElementNS('http://www.w3.org/2000/svg','svg');expanded.setAttribute('xmlns','http://www.w3.org/2000/svg');expanded.setAttribute('viewBox',`0 0 ${exportW} ${exportH}`);expanded.setAttribute('width',exportW);expanded.setAttribute('height',exportH);
    const bg=TM.svg('rect',{width:'100%',height:'100%',fill:getComputedStyle(box).backgroundColor},expanded);
    clone.setAttribute('x',(exportW-plotW)/2);clone.setAttribute('y','90');clone.setAttribute('width',plotW);clone.setAttribute('height',plotH);
    const originals=[svg,...svg.querySelectorAll('*')],copies=[clone,...clone.querySelectorAll('*')];
    copies.forEach((node,i)=>{const style=getComputedStyle(originals[i]);for(const p of ['fill','stroke','stroke-width','paint-order','font-family','font-size','font-weight']){const val=style.getPropertyValue(p);node.style.setProperty(p,val);if(p==='fill'||p==='stroke')node.setAttribute(p,val);}node.removeAttribute('data-uids');node.removeAttribute('tabindex');});
    expanded.append(clone);const textColor=getComputedStyle(box).color;
    TM.svg('text',{x:12,y:25,fill:textColor,'font-size':18,'font-family':'Arial'},expanded).textContent=heading;
    TM.svg('text',{x:12,y:49,fill:textColor,'font-size':13,'font-family':'Arial'},expanded).textContent=`Cohorte ${box.dataset.cohort||state.co} · ${state.geography} · muestra ${state.sample==='all'?'todos los graduados':state.sample==='fixed'?'cinco o seis experiencias':'dos o más experiencias'} · ${state.unit==='exp'?'observaciones':'graduados únicos'}${svg.dataset.denominator?' · n='+svg.dataset.denominator:''}`;
    TM.svg('text',{x:12,y:70,fill:textColor,'font-size':12,'font-family':'Arial'},expanded).textContent=`Comfama ${state.com?'sí':'no'} · excluir posgrado ${state.pg?'sí':'no'} · excluir Otros ${state.other?'sí':'no'} · mostrar indeterminados ${state.nd?'sí':'no'}`;
    legend.forEach((item,i)=>{TM.svg('rect',{x:12,y:plotH+102+i*25,width:14,height:14,fill:item.color},expanded);TM.svg('text',{x:36,y:plotH+115+i*25,fill:textColor,'font-size':16,'font-family':'Arial'},expanded).textContent=item.label;});
    const source=new XMLSerializer().serializeToString(expanded),url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(source);
    const a=document.createElement('a');a.download=heading.replace(/[^\p{L}\p{N}]+/gu,'_')+'.'+format.toLowerCase();
    if(format==='SVG')a.href=url;
    else{const image=new Image();image.src=url;await image.decode();const canvas=document.createElement('canvas');const scale=Math.min(4,16000/exportH,16000/exportW);canvas.width=exportW*scale;canvas.height=exportH*scale;const ctx=canvas.getContext('2d');ctx.scale(scale,scale);ctx.drawImage(image,0,0);a.href=canvas.toDataURL('image/png');}
    a.click();
  }
  function controls(){
    const primary=$('controls'), switches=$('switches'),tabs=$('tabs');[primary,switches,tabs].forEach(n=>n.replaceChildren());
    const flags=page==='trayectorias'&&state.tab==='area'?['pg','other','nd','sample','geography']:{economic:['com','pg','other','nd','sample','unit'],area:['com','pg','other','nd','sample','unit'],titles:['pg','other','nd','sample','unit'],sector:['pg','other','nd','sample','geography'],comparison:['com','pg','other','nd','sample','geography'],size:['pg','other','sample','geography'],firstlast:['pg','other','nd','sample','unit'],duration:['pg','other','sample','geography'],geo:['com','pg','other','nd','unit'],entities:['unit'],practicegeo:['unit'],continuity:['pg'],sensitivity:['com','other','nd','sample','unit','dimension']}[state.tab]||[];
    const bind=key=>newValue=>{state[key]=newValue;render();};
    choice(primary,'Cohorte',['Todas','2017–2019','2020–2021','2022–2023','2024–2025','2026 provisional'].map(s=>[s,s]),state.co,bind('co'));
    if(flags.includes('geography'))choice(primary,'Geografía',['Todas','Colombia','Internacional'].map(s=>[s,s]),state.geography,bind('geography'));
    if(flags.includes('unit'))choice(primary,'Unidad',[['exp',page==='formacion'&&state.tab!=='sensitivity'?'Registros de práctica':'Observaciones'],['grad','Graduados únicos']],state.unit,bind('unit'));
    if(flags.includes('sample')){
      const options=[['all','Todos los graduados'],['fixed','Cinco o seis experiencias']];
      if(state.tab==='firstlast')options.splice(1,0,['two','Dos o más experiencias']);
      choice(primary,'Muestra',options,state.sample,bind('sample'));
    }
    if(flags.includes('dimension'))choice(primary,'Distribución',[['economic_sector_consolidated','Sector del empleador'],['professional_area','Campo funcional']],state.dimension,bind('dimension'));
    for(const [key,label] of Object.entries({com:'Incluir información de Comfama',pg:'Excluir experiencias marcadas de posgrado',other:'Excluir campo funcional Otros',nd:'Mostrar indeterminados',low:'Excluir tamaños de baja confianza'})){
      if(!flags.includes(key))continue;
      const wrapper=el('label',null,switches,'check'),input=el('input',null,wrapper);input.type='checkbox';input.checked=state[key];input.id='filter-'+key;
      input.addEventListener('change',()=>bind(key)(input.checked));el('span',label,wrapper);
    }
    for(const [id,title] of config[page]){
      const tab=button(tabs,title,()=>{state.tab=id;state.sample='all';state.unit='exp';state.pg=state.other=state.low=state.com=false;state.nd=true;state.geography='Todas';render();},`tab${state.tab===id?' activo':''}`);
      tab.id='tab-'+id;tab.role='tab';tab.setAttribute('aria-selected',String(state.tab===id));tab.setAttribute('aria-controls','content');
    }
  }
  function publicSalary(){
      const box=card(content,'Categorías salariales de Comfama','Distribución institucional existente. 85 personas por extremo. Intervalos en salarios mínimos mensuales.');
      for(const period of ['Primer mes','Último mes']){
        const panel=card(box,period),svg=TM.svg('svg',{viewBox:'0 0 700 180'},panel);
        for(const [i,r] of data.salary.entries()){
          const bar=TM.svg('rect',{x:210,y:i*50+15,width:450*r[period+' %'],height:24,fill:color(String(i+1))},svg);
          TM.svg('text',{x:5,y:i*50+32,fill:'var(--texto)'},svg).textContent=r['Intervalo SMMLV'];
          TM.svg('text',{x:215+450*r[period+' %'],y:i*50+32,fill:'var(--texto)'},svg).textContent=r[period+' n']+' · '+pct(r[period+' n'],85);
        }
      }
      dataTable(box,['Categoría','Intervalo','Primer mes','Último mes'],data.salary.map(r=>[r['Categoría'],r['Intervalo SMMLV'],r['Primer mes n'],r['Último mes n']]));
      return;
    }
  // Public rendering consumes released cells only. No individual records are loaded.
  const count=(cell,unit=state.unit)=>cell?.[unit]??null;
  const amount=n=>n===null?'Reservado':fmt(n);
  function view(co=state.co,pg=state.pg){
    return data.views[[co==='Todas'?'todas':co,+state.com,+pg,+state.other,+state.nd].join('|')];
  }
  function overview(v){return state.sample==='fixed'?v.fixed_overview:v;}
  function aggregateRanking(parent,title,items,unit=state.unit,total=null,searchable=false){
    const panel=card(parent,title);
    const list=el('div',null,panel,searchable?'lista-scroll ranking-list':'ranking-list');
    let input,order;
    function paint(){
      list.replaceChildren();
      const rows=TM.ordenar(items.filter(i=>i.value?.[unit]>0&&clean(display(i.label)).includes(clean(input?.value))),order?.value||'desc',i=>i.value[unit],i=>display(i.label));
      if(!rows.length)el('p',items.some(i=>!i.value)?'Información reservada':'Sin observaciones',list,'nota');
      TM.barras(list,rows.map(i=>({nombre:display(i.label),valor:i.value[unit],color:color(i.label),tip:TM.esc(display(i.label))+': '+fmt(i.value[unit])})));
      [...list.children].filter(n=>n.matches('.fila-barra')).forEach((row,i)=>{
        row.dataset.category=rows[i].label;
        if(total!=null)row.querySelector('.num').textContent+=' · '+pct(rows[i].value[unit],total);
      });
    }
    if(searchable){
      const actions=el('div',null,panel,'actions');panel.insertBefore(actions,list);
      input=el('input',null,actions);input.type='search';input.placeholder='Buscar…';input.setAttribute('aria-label','Buscar en '+title);
      order=choice(actions,'Orden',[['desc','Mayor a menor'],['asc','Menor a mayor'],['alfa','Alfabético']],'desc',paint);
      input.addEventListener('input',paint);
    }
    paint();return panel;
  }
  function aggregatePie(panel,title,items,total,hole=0){
    const visible=items.filter(i=>i.value?.exp>0),slices=visible.map(i=>({id:i.label,valor:i.value.exp,etiqueta:display(i.label),color:color(i.label)}));
    const sum=slices.reduce((n,i)=>n+i.valor,0);
    if(total!=null&&total>sum)slices.push({id:'Reservado',valor:total-sum,etiqueta:'Reservado',color:'#657081'});
    if(!slices.length){el('p',total===0?'Sin observaciones':'Información reservada',panel,'nota');return;}
    const plot=el('div',null,panel,'donut-caja');
    const ordered=descending(slices,s=>s.valor,s=>s.etiqueta);
    TM.donut(plot,ordered,{tam:285,interior:hole||.000001,centro:hole?[amount(total),'observaciones']:undefined,aria:title});
    const legend=el('ul',null,panel,'leyenda compact-legend');
    for(const s of ordered){
      const key=el('span',s.etiqueta+': '+fmt(s.valor)+' · '+pct(s.valor,total??sum),el('li',null,legend),'chip');
      key.style.borderColor=s.color;key.dataset.category=s.id;key.dataset.count=s.valor;
    }
  }
  function distributionPublic(parent,title,items,total,unit=state.unit){
    if(unit==='grad')return aggregateRanking(parent,title,items,unit,count(total,unit));
    const panel=card(parent,title);
    el('p','Total de observaciones: '+amount(count(total,'exp')),panel,'nota');
    aggregatePie(panel,title,items,count(total,'exp'),.58);
    return panel;
  }
  const geoKey=()=>Number(state.sample==='fixed')+'|'+state.geography;
  function publicEvolution(dimension){
    const field=dimension==='professional_area'?'areas':'sectors';
    const heading=dimension==='professional_area'?'Campos funcionales':'Sectores del empleador';
    const section=card(content,heading,'Ámbito: '+state.geography+'. Los filtros conservan las seis posiciones originales.');
    const legend=el('div',null,section,'stack-legend');
    const categories=view().geographic_comparison[geoKey()][dimension].items.filter(i=>i.value?.exp>0);
    for(const item of descending(categories,i=>i.value.exp,i=>display(i.label)))el('span',display(item.label),legend,'chip').style.borderColor=color(item.label);
    const grid=el('div',null,section,'position-pies');
    for(const row of view().geographic_sequences[geoKey()]){
      const panel=card(grid,'Posición '+row.position,'Experiencias retenidas: '+amount(count(row.retained,'exp')));
      aggregatePie(panel,'Posición '+row.position,row[field],state.nd||dimension==='professional_area'?count(row.retained,'exp'):null);
    }
    const columns=[state.co,...(state.co==='Todas'?data.cohorts.slice(1):[])].map(co=>view(co).geographic_comparison[geoKey()][dimension]);
    const names=['Total',...(state.co==='Todas'?data.cohorts.slice(1):[])];
    for(const [unit,title] of [['exp','Composición porcentual de experiencias'],['grad','Proporción de graduados únicos observados']]){
      const panel=card(content,title);
      const heads=['Categoría',...columns.map((c,i)=>names[i]+' · '+amount(count(c.total,unit))+(unit==='exp'?' experiencias':' graduados'))];
      const groups=[...new Set(columns.flatMap(c=>c.items.map(i=>i.label)))];
      const ordered=descending(groups,group=>count(columns[0].items.find(i=>i.label===group)?.value,unit)??-1,display);
      dataTable(panel,heads,ordered.map(group=>[display(group),...columns.map(c=>{
        const cell=count(c.items.find(i=>i.label===group)?.value,unit);
        return cell===null?'—':pct(cell,count(c.total,unit));
      })]));
    }
  }
  function publicMeans(field){
    const isSize=field==='size_estimate';
    const title=isSize?'Tamaño promedio del empleador por posición y cohorte':'Duración promedio documental por posición y cohorte';
    const panel=card(content,title,isSize?'Número de empleados. Promedio con tamaño disponible después de filtros.':'Meses del intervalo documental hasta el último fin observado.');
    const cohorts=state.co==='Todas'?data.cohorts.slice(1):[state.co];
    const entries=cohorts.flatMap(co=>view(co).geographic_sequences[geoKey()].map(row=>({co,pos:row.position,...row[field]})));
    const h=cohorts.length*154+85;
    const svg=TM.svg('svg',{viewBox:`0 0 1150 ${h}`,class:'grouped-mean',role:'img','aria-label':title},panel);
    const max=Math.max(1,...entries.map(r=>r.mean||0))*1.2;
    for(let i=0;i<=5;i++){
      const x=175+i*155;TM.svg('line',{x1:x,x2:x,y1:35,y2:h-40,stroke:'var(--borde)'},svg);
      TM.svg('text',{x,y:h-15,'text-anchor':'middle',fill:'var(--tenue)'},svg).textContent=fmt(max*i/5);
    }
    for(const [i,r] of entries.entries()){
      const y=42+Math.floor(i/6)*154+(i%6)*21;
      if(r.pos===1)TM.svg('text',{x:160,y:y+58,'text-anchor':'end',fill:'var(--texto)'},svg).textContent=r.co;
      const width=r.mean==null?0:Math.max(1,775*r.mean/max);
      TM.svg('rect',{x:175,y,width,height:16,fill:color(String(r.pos))},svg);
      TM.svg('text',{x:183+width,y:y+13,fill:'var(--texto)'},svg).textContent=r.mean==null?'—':fmt(r.mean)+' · n='+amount(count(r.usable,'exp'));
    }
    const legend=el('div',null,panel,'stack-legend');
    for(let pos=1;pos<=6;pos++)el('span','Posición '+pos,legend,'chip').style.borderColor=color(String(pos));
    dataTable(panel,['Cohorte','Posición','Observaciones con dato','Promedio'],entries.map(r=>[r.co,r.pos,amount(count(r.usable,'exp')),r.mean==null?'—':fmt(r.mean)]));
  }
  function publicGeo(v){
    const panel=card(content,'Mapa mundial'),selected=el('p',null,panel,'nota');
    TM.worldMap(panel,v.countries,state.unit,item=>{selected.textContent=display(item.label)+': '+amount(count(item.value));});
    const grid=el('div',null,content,'rejilla-2');
    aggregateRanking(grid,'Países',v.countries,state.unit,count(v.total),true);
    aggregateRanking(grid,'Ciudades',v.cities,state.unit,count(v.total),true);
  }
  function publicGraduates(){
    for(const [field,title] of [['graduation_semester','Graduados por semestre y sexo'],['cohort','Graduados por cohorte y sexo']]){
      const panel=card(content,title);
      const scopes=Object.entries(data.demographics[field]).filter(([period])=>state.co==='Todas'||(field==='cohort'?period===state.co:period.slice(0,4)>=state.co.slice(0,4)&&period.slice(0,4)<=(state.co.split('–')[1]||state.co.slice(0,4))));
      const width=Math.max(800,scopes.length*65+70);
      const svg=TM.svg('svg',{viewBox:`0 0 ${width} 410`,class:'graduate-columns',role:'img','aria-label':title},panel);
      const maximum=Math.max(1,...scopes.map(([,items])=>items.reduce((n,i)=>n+(i.value?.grad||0),0)));
      const sexTotals=new Map();
      for(const [,items] of scopes)for(const item of items)sexTotals.set(item.label,(sexTotals.get(item.label)||0)+(item.value?.grad||0));
      for(const [index,[scope,items]] of scopes.entries()){
        let bottom=320;const step=(width-70)/Math.max(1,scopes.length),x=35+index*step;
        for(const item of descending(items,i=>sexTotals.get(i.label),i=>display(i.label))){
          if(!item.value?.grad)continue;
          const h=item.value.grad/maximum*260;bottom-=h;
          TM.svg('rect',{x,y:bottom,width:step*.62,height:h,fill:color(item.label)},svg);
          TM.svg('text',{x:x+step*.31,y:bottom+h/2+4,fill:'#fff','text-anchor':'middle',class:'pie-value'},svg).textContent=item.value.grad;
        }
        TM.svg('text',{x,y:350,transform:`rotate(30 ${x} 350)`,fill:'var(--texto)'},svg).textContent=scope;
      }
      const legend=el('div',null,panel,'stack-legend');
      for(const label of descending([...sexTotals.keys()],label=>sexTotals.get(label),display)){
        el('span',display(label),legend,'chip').style.borderColor=color(label);
      }
    }
  }
  function render(){
    controls();content.replaceChildren();
    const v=view(),t=state.tab,f=data.formation[(state.co==='Todas'?'todas':state.co)+'|'+Number(t==='continuity'&&state.pg)];
    $('summary').textContent='Consulta pública de agregados · las celdas de baja frecuencia se agrupan o se reservan.';
    $('compatibility').textContent=state.unit==='grad'?'Una persona puede aparecer en más de una categoría.':'';
    if(page==='sectores'){
      const base=overview(v);
      if(t==='titles'){
        const grid=el('div',null,content,'functional-grid');
        for(const a of base.functional_roles){
          if(state.other&&a.area==='Otros')continue;
          const panel=card(grid,a.area,amount(count(a.total,'exp'))+' cargos observados · '+amount(count(a.total,'grad'))+' graduados distintos');
          if(state.unit==='exp')aggregatePie(panel,a.area,a.groups,count(a.total,'exp'));
          else aggregateRanking(panel,'Grupos funcionales',a.groups,state.unit,count(a.total));
        }
      }else{
        const grid=el('div',null,content,'rejilla-2');
        distributionPublic(grid,t==='area'?'Campo funcional':'Sector del empleador',base[t==='area'?'professional_area':'economic_sector'],base.total);
        aggregateRanking(grid,'Empleadores',base.employers,state.unit,count(base.total),true);
      }
    }else if(page==='trayectorias'){
      if(t==='area'||t==='sector')publicEvolution(t==='area'?'professional_area':'economic_sector');
      if(t==='duration'||t==='size')publicMeans(t==='duration'?'duration_months':'size_estimate');
      if(t==='firstlast'){
        el('p','Este análisis considera únicamente graduados con al menos dos experiencias elegibles después de aplicar los filtros.',content,'nota');
        const grid=el('div',null,content,'rejilla-2'),pair=v.first_last_samples[state.sample];
        for(const [dim,label] of [['areas','campo funcional'],['sectors','Sector del empleador']]){
          distributionPublic(grid,'Primera experiencia · '+label,pair.first[dim],pair.first.total);
          distributionPublic(grid,'Última experiencia · '+label,pair.last[dim],pair.last.total);
        }
      }
      if(t==='geo')publicGeo(v);
      if(t==='coverage'){
        const c=data.coverage[state.co==='Todas'?'todas':state.co];
        aggregateRanking(content,'Cobertura documental',c.combinations,'grad',count(c.total,'grad'));
        aggregateRanking(content,'Motivos de ausencia de experiencias seleccionadas en LinkedIn',c.absence,'grad',count(c.absence_total,'grad'));
      }
    }else{
      if(t==='graduates')publicGraduates();
      if(t==='entities'){
        card(content,'Prácticas registradas',amount(count(f.total,'exp'))+' registros · '+amount(count(f.total,'grad'))+' graduados vinculados');
        aggregateRanking(content,'Entidades de prácticas',f.entities,state.unit,count(f.total),true);
      }
      if(t==='practicegeo'){
        const panel=card(content,'Prácticas nacionales e internacionales');
        aggregatePie(panel,'Ámbito de prácticas',f.geography,count(f.total,'exp'));publicGeo(f);
      }
      if(t==='continuity'){
        const panel=card(content,'Continuidad entre práctica y empleo documentado');
        dataTable(panel,['Entidad','Graduados vinculados','Práctica y Final','Graduados con continuidad','Registros laborales','Continuidad / vinculados','Continuidad / práctica y Final'],f.continuity.map(r=>[
          ({'All entities':'Total','Other entities':'Otras entidades'})[r.scope]||r.scope,
          amount(count(r.practice_graduates,'grad')),amount(count(r.jointly_observed,'grad')),amount(count(r.graduates,'grad')),amount(count(r.matches,'exp')),
          pct(count(r.graduates,'grad'),count(r.practice_graduates,'grad')),pct(count(r.graduates,'grad'),count(r.jointly_observed,'grad'))
        ]));
      }
      if(t==='m0'){
        card(content,'Momento Cero',amount(count(f.m0.respondents,'grad'))+' respondientes');
        const grid=el('div',null,content,'rejilla-2');
        for(const [key,title] of [['paid','Trabajo remunerado declarado'],['offer','Oferta en entidad de práctica'],['accepted','Aceptación de la oferta'],['working','Trabajo en entidad de práctica']]){
          const panel=aggregateRanking(grid,title,f.m0[key],'grad',count(f.m0.respondents,'grad'));
          const yes=count(f.m0[key].find(i=>i.label==='Yes')?.value,'grad'),no=count(f.m0[key].find(i=>i.label==='No')?.value,'grad');
          el('p','Sí / respuestas válidas: '+(yes===null||no===null?'—':pct(yes,yes+no)),panel,'nota');
        }
      }
      if(t==='sensitivity'){
        const dimension=state.dimension==='professional_area'?'professional_area':'economic_sector';
        const grid=el('div',null,content,'rejilla-2');
        for(const [pg,title] of [[false,'Incluyendo experiencias marcadas de posgrado'],[true,'Excluyendo experiencias marcadas de posgrado']]){
          const rows=overview(view(state.co,pg));distributionPublic(grid,title,rows[dimension],rows.total);
        }
      }
      if(t==='salary')publicSalary();
    }
    attachExports();
  }

  TM.redibujar=render;render();
})().catch(error=>{console.error(error);document.querySelector('#content').textContent='No se pudieron cargar los agregados.';});
