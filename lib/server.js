
import admin from 'firebase-admin';
import { v2 as cloudinary } from 'cloudinary';

let initialized = false;

function parseServiceAccountJson(raw){
  let text=String(raw||'').replace(/^\uFEFF/,'').trim();
  if(!text) throw Object.assign(new Error('FIREBASE_SERVICE_ACCOUNT_JSON belum diatur di server.'),{status:500});
  const normalize=(obj)=>{
    if(obj&&typeof obj==='object'&&typeof obj.private_key==='string'){
      obj.private_key=obj.private_key.replace(/\\n/g,'\n');
    }
    return obj;
  };
  const tryParse=(candidate)=>{
    const parsed=JSON.parse(candidate);
    if(typeof parsed==='string') return normalize(JSON.parse(parsed));
    if(parsed&&typeof parsed==='object') return normalize(parsed);
    return null;
  };
  try{const ok=tryParse(text);if(ok)return ok;}catch{}
  if((text.startsWith("'")&&text.endsWith("'"))||(text.startsWith('`')&&text.endsWith('`'))){
    text=text.slice(1,-1).trim();
    try{const ok=tryParse(text);if(ok)return ok;}catch{}
  }
  let inString=false,escaped=false,fixed='';
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(inString){
      if(escaped){fixed+=ch;escaped=false;}
      else if(ch==='\\'){fixed+=ch;escaped=true;}
      else if(ch==='"'){fixed+=ch;inString=false;}
      else if(ch==='\n'){fixed+='\\n';}
      else if(ch==='\r'){fixed+='\\r';}
      else{fixed+=ch;}
    }else{
      if(ch==='"')inString=true;
      fixed+=ch;
    }
  }
  try{const ok=tryParse(fixed);if(ok)return ok;}catch{}
  if(!text.startsWith('{')){
    try{const ok=tryParse(Buffer.from(text,'base64').toString('utf8').trim());if(ok)return ok;}catch{}
  }
  throw Object.assign(new Error('FIREBASE_SERVICE_ACCOUNT_JSON bukan JSON yang valid.'),{status:500});
}

export function services(){
  if(!initialized){
    const serviceAccount=parseServiceAccountJson(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);

    if(!admin.apps.length) {
      admin.initializeApp({
        credential:admin.credential.cert(serviceAccount)
      });
    }
    initialized=true;
  }

  if(!process.env.CLOUDINARY_CLOUD_NAME||!process.env.CLOUDINARY_API_KEY||!process.env.CLOUDINARY_API_SECRET) {
    throw Object.assign(new Error('Konfigurasi Cloudinary server belum lengkap.'),{status:500});
  }

  cloudinary.config({
    cloud_name:process.env.CLOUDINARY_CLOUD_NAME,
    api_key:process.env.CLOUDINARY_API_KEY,
    api_secret:process.env.CLOUDINARY_API_SECRET,
    secure:true
  });

  return {admin,db:admin.firestore(),cloudinary};
}

export async function requireUser(req,{allowPending=false}={}){
  const header=req.headers.authorization||'';
  if(!header.startsWith('Bearer ')) {
    throw Object.assign(new Error('Silakan login kembali.'),{status:401});
  }

  const {admin,db,cloudinary}=services();

  let decoded;
  try {
    decoded=await admin.auth().verifyIdToken(header.slice(7),true);
  } catch {
    throw Object.assign(new Error('Sesi login tidak valid. Silakan login kembali.'),{status:401});
  }

  const uid=decoded.uid;

  const ownerUidCandidates=[
    process.env.ADMIN_UID,
    process.env.VITE_ADMIN_UID,
    'TdRrSnNluBOJCgnY3aRzBKMNlpZ2',
  ].map(value=>String(value||'').trim()).filter(Boolean);

  const owner=ownerUidCandidates.includes(uid);

  const snap=await db.doc(`users/${uid}`).get();
  const status=snap.exists?snap.data().status:null;

  if(!owner && status!=='approved' && !(allowPending && status==='pending')) {
    throw Object.assign(new Error('Akun belum disetujui atau tidak memiliki akses.'),{status:403});
  }

  return {uid,owner,db,cloudinary,status,admin};
}

export function sendError(res,error){
  res.status(error.status||500).json({
    error:error.message||'Terjadi kesalahan server.'
  });
}
