// The layout API exists only in this loopback preview, never in the static build.
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const file=path.join(root,'assets/site/layout.js');
const port=Number(process.argv[2]||4186), host='127.0.0.1:'+port;
const ids=new Set('plant lamp speaker deck album cup book pen letter laptop phone robot0 robot1 photo0 photo1 photo2'.split(' '));
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',svg:'image/svg+xml',webp:'image/webp',mp3:'audio/mpeg'};
const version=data=>createHash('sha256').update(data).digest('hex');
function valid(data){
  return data && typeof data==='object' && !Array.isArray(data) &&
    Object.keys(data).length===ids.size && Object.entries(data).every(([key,p])=>
      ids.has(key)&&Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&
      p[0]>=-10&&p[0]<=14&&p[1]>=-2.6&&p[1]<=5.5&&Math.abs(p[2])<=180);
}
http.createServer(async(req,res)=>{
  const send=(code,value='')=>{res.writeHead(code);res.end(value)};
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('Content-Security-Policy',"connect-src 'self'; frame-ancestors 'none'; form-action 'none'");
  if(req.headers.host!==host)return send(403);
  try{
    if(req.method==='POST'&&req.url==='/layout'){
      if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return send(403);
      let body='';
      req.setEncoding('utf8');
      for await(const chunk of req){
        body+=chunk;
        if(body.length>4096)return send(413);
      }
      const data=JSON.parse(body);
      if(!valid(data))return send(400);
      if(req.headers['if-match']!==version(fs.readFileSync(file)))return send(409);
      const content='window.deskLayout = '+JSON.stringify(data,null,2)+';\n';
      const tmp=file+'.'+process.pid+'.tmp';
      fs.writeFileSync(tmp,content,{flag:'wx'});
      fs.renameSync(tmp,file);
      return send(200,version(content));
    }
    if(req.method!=='GET')return send(405);
    const name=req.url==='/'?'index.html':req.url.slice(1);
    if(!/^(index\.html|styles\.css|scripts\/layout-editor\.js|(?:app|world|life|moments)\.js|assets\/(?:site|vendor|audio)\/[\w.-]+\.(?:webp|svg|js|css|mp3))$/.test(name))return send(404);
    const full=path.join(root,name);
    if(!fs.existsSync(full))return send(404);
    res.setHeader('Content-Type',types[name.split('.').pop()]);
    if(name==='index.html'){
      const config=fs.readFileSync(file,'utf8');
      const html=fs.readFileSync(full,'utf8').replace('<script defer src="assets/site/layout.js"></script>',
        '<script>'+config+'</script><script defer src="scripts/layout-editor.js" data-version="'+version(config)+'"></script>');
      return send(200,html);
    }
    fs.createReadStream(full).pipe(res);
  }catch(error){send(error instanceof SyntaxError?400:500)}
}).listen(port,'127.0.0.1',()=>console.log('本地摆放模式  http://'+host+'/#works'));
