/* Country geometry: Natural Earth Admin 0, 1:110m, v5.1.1 (public domain). */
(function () {
  const normalize = value => String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  const aliases = { inglaterra: 'reino unido', 'estados unidos de america': 'estados unidos', 'republica checa': 'chequia' };
  TM.countryKey = label => aliases[normalize(label)] || normalize(label);
  let boundaryRequest;
  TM.worldMap = async function (parent, items, unit, activate) {
    const status = TM.el('p', {className:'nota',textContent:'Cargando mapa…'}, parent);
    try {
      boundaryRequest ??= fetch('datos/world.json').then(response => {
        if (!response.ok) throw new Error('World geometry unavailable');
        return response.json();
      });
      const boundaries = await boundaryRequest;
      if (!parent.isConnected) return;
      status.textContent = 'Selecciona un país resaltado. Las ubicaciones sin país se consultan en el ranking. Cartografía: Natural Earth.';
      const byCountry = new Map(items.filter(item => item.value).map(item => [TM.countryKey(item.label),item]));
      const svg = TM.svg('svg',{viewBox:'0 0 720 325',class:'world-map',role:'group','aria-label':'Mapa mundial por país'},parent);
      const displayed = new Set();
      for (const feature of boundaries) {
        const item = feature.names.map(name => byCountry.get(TM.countryKey(name))).find(Boolean);
        const value = item?.value[unit] ?? 0;
        if (value) displayed.add(item.label);
        const path = TM.svg('path',{d:feature.path, class:value?'country country-active':'country', 'fill-rule':'evenodd'},svg);
        TM.svg('title',{},path).textContent = `${item?.label ?? feature.names[0]}${value ? `: ${TM.fmt(value)}` : ''}`;
        if (value && activate) {
          path.setAttribute('tabindex',0);
          path.setAttribute('role','button');
          path.setAttribute('aria-label',`${item.label}: ${value}`);
          path.addEventListener('click',()=>activate(item));
          path.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();activate(item);}});
        }
      }
      const omitted = items.filter(item => item.value?.[unit] && !displayed.has(item.label) && TM.countryKey(item.label)!=='no determinado');
      if (omitted.length) status.textContent += ` También disponibles en el ranking: ${omitted.map(item=>item.label).join(', ')}.`;
    } catch (error) {
      boundaryRequest = undefined;
      status.textContent = 'El mapa no está disponible. Consulta el ranking de países.';
      console.error(error);
    }
  };
})();
