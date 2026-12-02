import { PGlite } from '@electric-sql/pglite';
import { postgis } from '@electric-sql/pglite-postgis';
import { readFile, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
const root = new URL('./', import.meta.url);
const runSql = async (db, name) => db.exec(await readFile(new URL('sql/' + name, root), 'utf8'));
const mode = process.argv[2] || 'start';
if (!['start','test'].includes(mode)) throw new Error('Modo inválido.');
if (mode === 'start') await mkdir(new URL('.dados/', root), {recursive:true});
const db = new PGlite(mode === 'test' ? 'memory://' : fileURLToPath(new URL('.dados/', root)), { extensions: { postgis } });
await runSql(db, '01_estrutura.sql');
await runSql(db, '02_amostra_ficticia.sql');
const endpoints = new Map([
  ['/api/setores-risco','setores_risco'],
  ['/api/areas-prioritarias','areas_prioritarias'],
]);
const files = new Map([
  ['/',['web/index.html','text/html; charset=utf-8']],
  ['/app.js',['web/app.js','text/javascript; charset=utf-8']],
  ['/leaflet.js',['node_modules/leaflet/dist/leaflet.js','text/javascript; charset=utf-8']],
  ['/leaflet.css',['node_modules/leaflet/dist/leaflet.css','text/css; charset=utf-8']]
]);
function respond(res,status,type,body){
  res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}); res.end(body);
}
const json = (res,status,body) => respond(res,status,'application/json; charset=utf-8',JSON.stringify(body));
async function featureCollection(table) {
  const {rows} = await db.query(`SELECT codigo,nome,fonte,data_referencia,
    ${table === 'setores_risco' ? 'grau,' : ''}
    ST_AsGeoJSON(ST_ForcePolygonCCW(ST_Transform(geom,4326)),8)::json AS geometry
    FROM piloto.${table} ORDER BY codigo`);
  return {type:'FeatureCollection',features:rows.map(({geometry,...properties})=>({type:'Feature',id:properties.codigo,geometry,properties}))};
}
const server = createServer(async (req,res)=>{
  try {
    if (req.method !== 'GET') return json(res,405,{erro:'Somente leitura'});
    const path = new URL(req.url,'http://localhost').pathname;
    if (endpoints.has(path)) return json(res,200,await featureCollection(endpoints.get(path)));
    if (path === '/api/cruzamentos') {
      const {rows}=await db.query('SELECT * FROM piloto.cruzamentos ORDER BY area_codigo,setor_codigo');
      return json(res,200,rows);
    }
    const file=files.get(path);
    if (!file) return json(res,404,{erro:'Rota não encontrada'});
    respond(res,200,file[1],await readFile(new URL(file[0],root)));
  } catch(e) {console.error(e);json(res,500,{erro:'Falha ao consultar o piloto'});}
});
const listen=(port)=>new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,'127.0.0.1',ok);});
if (mode === 'test') {
  const assert=(await import('node:assert/strict')).default;
  try {
    await runSql(db,'03_verificar.sql');
    await assert.rejects(db.exec(`INSERT INTO piloto.areas_prioritarias VALUES ('VAZIO','Inválida','Teste',CURRENT_DATE,ST_GeomFromText('MULTIPOLYGON EMPTY',31983))`));
    await listen(0);
    const origin='http://127.0.0.1:'+server.address().port;
    const get=async (path)=>{const r=await fetch(origin+path);assert.equal(r.status,200,path);return r;};
    for(const path of endpoints.keys()){
      const layer=await (await get(path)).json(); assert.equal(layer.features.length,3);
      for(const f of layer.features){
        assert.equal(f.geometry.type,'MultiPolygon');
        const [lon,lat]=f.geometry.coordinates[0][0][0];
        assert.ok(lon>-46&&lon<-43&&lat>-24&&lat<-21,'coordenadas de saída em graus');
      }
    }
    const cross=await (await get('/api/cruzamentos')).json();
    assert.deepEqual(cross.map(x=>[x.area_codigo,x.setor_codigo,Number(x.area_m2)]),[['AP-01','R3-01',3000],['AP-01','R4-01',3000]]);
    for(const url of ['/','/app.js','/leaflet.js','/leaflet.css']) await get(url);
    assert.equal((await fetch(origin+'/api/cruzamentos',{method:'POST'})).status,405);
    assert.equal((await fetch(origin+'/.dados/PG_VERSION')).status,404);
    console.log('OK: PostGIS, validação, 2 × 3000 m², borda/R2 excluídos, GeoJSON EPSG:4326 e API somente leitura.');
  } finally {
    if(server.listening) await new Promise(resolve=>server.close(resolve));
    await db.close();
  }
} else {
  const port=Number(process.env.PORT||8787);
  await listen(port);
  console.log('Piloto local: http://127.0.0.1:'+server.address().port+'  |  Ctrl+C para parar');
  for(const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>{
    server.close(async()=>{await db.close();process.exitCode=0;});
  });
}
