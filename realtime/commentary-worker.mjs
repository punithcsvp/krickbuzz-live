/** Optional, bounded worker. Uses an admin's short-lived bearer token. No key is embedded. */
const source=process.env.APP_ORIGIN||'http://localhost:8080';
const token=process.env.ADMIN_ACCESS_TOKEN;
if(!token)throw Error('Set ADMIN_ACCESS_TOKEN to a verified admin session; never put it in source.');
let stopped=false;
process.on('SIGTERM',()=>{stopped=true;});
while(!stopped){
 const r=await fetch(`${source}/api/matches/demo/commentary`,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:'{}'});
 if(!r.ok){console.error(`Commentary worker stopped at HTTP ${r.status}. Inspect pause state before resuming.`);break;}
 await new Promise(resolve=>setTimeout(resolve,3000));
}
