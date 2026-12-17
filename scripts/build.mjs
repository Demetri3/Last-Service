// Build the standalone offline release using Node's standard library.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const file=name=>new URL('../'+name,import.meta.url);
const read=name=>readFileSync(file(name),'utf8').replaceAll('\r','');
let page=read('index.html');
function embed(token,replacement){
  if(page.split(token).length!==2)throw Error('Expected one '+token);
  page=page.replace(token,()=>replacement);
}
for(const css of ['style.css','settings.css'])embed('<link rel="stylesheet" href="'+css+'">','<style>'+read(css)+'</style>');
for(const js of ['score.js','settings.js','viewmodels.js','districts.js','route.js','game.js'])embed('<script src="'+js+'"></script>','<script>'+read(js)+'</script>');
for(const img of ['depot.png','surfaces.webp','infected.webp']){
  const src='assets/'+img;
  embed(src,'data:image/'+img.split('.')[1]+';base64,'+readFileSync(file(src)).toString('base64'));
}
mkdirSync(file('build/'),{recursive:true});
const out='build/Last-Service-06.html';
writeFileSync(file(out),page);
console.log(createHash('sha256').update(page).digest('hex'),out);
