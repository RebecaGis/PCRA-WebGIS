const map = L.map('map',{maxZoom:19}).setView([-22.6,-44],12);
L.control.scale({imperial:false}).addTo(map);
const el = id => document.getElementById(id);
async function get(path){
  const r=await fetch(path); if(!r.ok)throw Error('Consulta falhou'); return r.json();
}
function popup(feature,layer){
  const {codigo,nome,grau}=feature.properties;
  const t=document.createElement('div'); t.textContent=[codigo,nome,grau].filter(Boolean).join(' · ');
  layer.bindPopup(t);
}
async function load(){
  try {
    const [r,a,c]=await Promise.all(['/api/setores-risco','/api/areas-prioritarias','/api/cruzamentos'].map(get));
    const risk=L.geoJSON(r,{style:f=>({color:{R3:'#a85000',R4:'#9c1941',R2:'#807200'}[f.properties.grau]||'#555',weight:2,fillOpacity:.25}),onEachFeature:popup}).addTo(map);
    const areas=L.geoJSON(a,{style:{color:'#095275',weight:3,dashArray:'6 4',fillOpacity:.07},onEachFeature:popup}).addTo(map);
    const bounds=L.featureGroup([risk,areas]).getBounds();
    if(bounds.isValid())map.fitBounds(bounds,{padding:[28,28],maxZoom:17});
    for(const [id,layer] of [['r',risk],['a',areas]])el(id).addEventListener('change',e=>e.target.checked?layer.addTo(map):layer.remove());
    const fmt=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2});
    for(const row of c){
      const tr=document.createElement('tr');
      for(const value of [row.area_codigo,row.setor_codigo,row.grau,fmt.format(Number(row.area_m2))]){
        const td=document.createElement('td'); td.textContent=value; tr.append(td);
      } el('rows').append(tr);
    }
    el('status').textContent=c.length+' cruzamentos com área positiva. Contato só pela borda não entra.';
  } catch(e){el('status').textContent='Não foi possível carregar o piloto. Confira o terminal.';console.error(e);}
}
load();
