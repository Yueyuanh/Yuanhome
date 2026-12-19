// Preserve the JPEG bytes for WebGL, including when opening index.html via file://.
const fs=require('node:fs');
const path=require('node:path');
const assets=path.resolve(__dirname,'../assets');
const photos=[1,2,3].map(n=>{
  const bytes=fs.readFileSync(path.join(assets,'photos',n+'.jpg'));
  return 'data:image/jpeg;base64,'+bytes.toString('base64');
});
fs.writeFileSync(path.join(assets,'site','desk-photos.js'),
  'window.deskPhotos = '+JSON.stringify(photos,null,2)+';\n');
