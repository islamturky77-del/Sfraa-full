// Usage: node scripts/pre-store-check.mjs https://preview-url
const base=(process.argv[2]||'').replace(/\/$/,''); if(!base){console.error('pass preview url');process.exit(2)}
const checks=[['/',200],['/country/EG',200],['/privacy',200],['/terms',200],['/prize-terms',200],['/support',200],['/delete-account',200],['/account',200],['/api/profile-tasks',401],['/api/identity-verification',401],['/api/cron/expire-points',401],['/api/gifts',404]];
let fail=0;
for(const [path,want] of checks){try{const r=await fetch(base+path,{redirect:'manual'});const ok=r.status===want||(path==='/account'&&[200,307,308].includes(r.status));console.log(`${ok?'OK':'FAIL'} ${path} ${r.status} want ${want}`);if(!ok)fail++;}catch(e){console.log('FAIL',path,e.message);fail++;}}
try{const r=await fetch(base+'/gold',{redirect:'manual'});const ok=[301,302,307,308].includes(r.status);console.log(`${ok?'OK':'FAIL'} /gold redirect ${r.status}`);if(!ok)fail++;}catch(e){fail++}
process.exit(fail?1:0);
