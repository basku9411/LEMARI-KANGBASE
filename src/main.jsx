import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Shield, Mail, Lock, Search, FileText, Image, Video, Link as LinkIcon, CreditCard, StickyNote, LogOut, Plus, Download, Share2, Trash2, Eye, EyeOff, Menu, X, FolderLock, UploadCloud, ChevronRight, CheckCircle2, Folder, FolderPlus, LayoutGrid, List, ArrowLeft, Users, Check, Ban, Clock, Home, Sun, Moon, HardDrive, RefreshCw, AlertTriangle, CheckSquare, Square, Images } from 'lucide-react';
import { auth, db, firebaseReady } from './firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, onAuthStateChanged, signOut } from 'firebase/auth';
import { addDoc, collection, deleteDoc, doc, getDoc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { getDatabase, ref as databaseRef, onValue as onDatabaseValue, set as setDatabaseValue, onDisconnect } from 'firebase/database';
import './style.css';
import { Icon3D, getItemIconName } from './components/Icons3D';
import { prepareLosslessUpload } from './utils/lossless';

const OWNER_UID = 'TdRrSnNluBOJCgnY3aRzBKMNlpZ2';
const ADMIN_UID = import.meta.env.VITE_ADMIN_UID || OWNER_UID;
const PAYMENT_INSTRUCTIONS = import.meta.env.VITE_PAYMENT_INSTRUCTIONS || 'Silakan hubungi pemilik aplikasi untuk memperoleh informasi pembayaran Rp50.000.';
const categories = [
 {id:'all',name:'Semua File',icon:FolderLock,color:'purple'}, {id:'photo',name:'Foto & Gambar',icon:Image,color:'pink'},
 {id:'video',name:'Video',icon:Video,color:'violet'}, {id:'document',name:'Dokumen',icon:FileText,color:'blue'},
 {id:'identity',name:'KTP & Dokumen Penting',icon:CreditCard,color:'amber'}, {id:'link',name:'Koleksi Tautan',icon:LinkIcon,color:'green'}, {id:'note',name:'Catatan Pribadi',icon:StickyNote,color:'orange'}
];
const classify = f => f.type.startsWith('image/')?'photo':f.type.startsWith('video/')?'video':'document';
const NAV_STORAGE_KEY='aman-aja-nav-state';
const VIEW_MODE_STORAGE_KEY='aman-aja-view-mode';
const DEFAULT_NAV={category:'all',currentFolder:null,activeView:'vault'};
const VALID_CATEGORY_IDS=new Set(categories.map(c=>c.id));
function normalizeNavState(raw){
 const activeView=raw?.activeView==='members'?'members':'vault';
 const category=activeView==='members'?'all':(VALID_CATEGORY_IDS.has(raw?.category)?raw.category:'all');
 const currentFolder=activeView==='members'?null:(typeof raw?.currentFolder==='string'&&raw.currentFolder.trim()?raw.currentFolder:null);
 return {category,currentFolder,activeView};
}
function getNavHash(target){
 if(target.activeView==='members')return '#aman-anggota';
 if(target.currentFolder)return '#aman-folder-'+encodeURIComponent(target.currentFolder);
 if(target.category&&target.category!=='all')return '#aman-cat-'+encodeURIComponent(target.category);
 return '#aman-semua-file';
}
function parseNavFromHash(hash,fallbackCategory='all'){
 const h=String(hash||'');
 if(h==='#aman-anggota')return normalizeNavState({activeView:'members'});
 if(h.startsWith('#aman-folder-')){
  try{return normalizeNavState({activeView:'vault',category:fallbackCategory,currentFolder:decodeURIComponent(h.slice('#aman-folder-'.length))});}catch{return null;}
 }
 if(h.startsWith('#aman-cat-')){
  try{return normalizeNavState({activeView:'vault',category:decodeURIComponent(h.slice('#aman-cat-'.length)),currentFolder:null});}catch{return null;}
 }
 if(h==='#aman-semua-file')return {...DEFAULT_NAV};
 return null;
}
function readSavedViewMode(){
 try{return localStorage.getItem(VIEW_MODE_STORAGE_KEY)==='list'?'list':'grid';}catch{return 'grid';}
}
function persistNav(current,stack){
 try{
  const safeCurrent=normalizeNavState(current);
  const safeStack=(Array.isArray(stack)&&stack.length?stack:[safeCurrent]).slice(-40).map(normalizeNavState);
  localStorage.setItem(NAV_STORAGE_KEY,JSON.stringify({current:safeCurrent,stack:safeStack}));
 }catch{}
}
function clearSavedNav(){
 try{localStorage.removeItem(NAV_STORAGE_KEY);}catch{}
}
function readInitialNav(){
 let stored=null;
 try{
  const raw=localStorage.getItem(NAV_STORAGE_KEY);
  if(raw)stored=JSON.parse(raw);
 }catch{stored=null;}
 const storedCurrent=stored?.current?normalizeNavState(stored.current):null;
 const storedStack=Array.isArray(stored?.stack)&&stored.stack.length?stored.stack.slice(-40).map(normalizeNavState):null;
 let historyNav=null;
 try{
  if(window.history.state?.amanAjaNav)historyNav=normalizeNavState(window.history.state.amanAjaNav);
 }catch{}
 const hashNav=parseNavFromHash(window.location.hash,storedCurrent?.category||'all');
 const current=historyNav||hashNav||storedCurrent||{...DEFAULT_NAV};
 const stack=storedStack?[...storedStack]:[current];
 const last=stack[stack.length-1];
 if(!last||last.category!==current.category||last.currentFolder!==current.currentFolder||last.activeView!==current.activeView){
  stack.push(current);
 }
 return {current,stack:stack.slice(-40)};
}
function formatActivityDate(value){try{const date=value?.toDate?value.toDate():value instanceof Date?value:null;return date?new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short'}).format(date):'Memproses...'}catch{return 'Waktu tidak tersedia'}}
function formatFileSize(bytes){if(bytes===undefined||bytes===null||Number.isNaN(bytes))return '';if(bytes<1024)return `${bytes} B`;if(bytes<1024*1024)return `${(bytes/1024).toFixed(0)} KB`;return `${(bytes/1024/1024).toFixed(2)} MB`;}
async function api(path, options={}) { const current=auth.currentUser; if(!current) throw new Error('Sesi masuk berakhir. Silakan masuk kembali.'); const token=await current.getIdToken(); let response; try { response=await fetch(path,{credentials:'include',...options,headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`,...options.headers}}); } catch { throw new Error('Tidak dapat menghubungi server. Periksa koneksi internet dan deployment.'); } const raw=await response.text(); let data={}; try { data=raw?JSON.parse(raw):{}; } catch { data={}; } if(!response.ok){const err=new Error(data.error||`Server gagal (HTTP ${response.status}).`);if(data.code)err.code=data.code;throw err;} if(!data||typeof data!=='object') throw new Error('Respons server tidak valid.'); return data; }
function blobToBase64(blob){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>{const out=String(reader.result||'');const idx=out.indexOf(',');resolve(idx>=0?out.slice(idx+1):out);};
  reader.onerror=()=>reject(new Error('Gagal membaca file untuk upload.'));
  reader.readAsDataURL(blob);
 });
}
async function uploadToGoogleDriveResumable(uploadUrl, blob, contentType, onProgress){
 return new Promise((resolve,reject)=>{
  const xhr=new XMLHttpRequest();
  xhr.open('PUT',uploadUrl);
  if(contentType)xhr.setRequestHeader('Content-Type',contentType);
  xhr.upload.onprogress=event=>{
   if(event.lengthComputable&&typeof onProgress==='function'){
    const pct=Math.min(99,Math.round((event.loaded/event.total)*100));
    onProgress(pct);
   }
  };
  xhr.onerror=()=>reject(Object.assign(new Error('NETWORK_OR_CORS'),{isTransportError:true}));
  xhr.onabort=()=>reject(new Error('Unggahan ke Google Drive dibatalkan.'));
  xhr.onload=()=>{
   let parsed={};
   try{parsed=xhr.responseText?JSON.parse(xhr.responseText):{};}catch{parsed={};}
   if(xhr.status<200||xhr.status>=300){
    reject(new Error(parsed.error?.message||`Google Drive menolak upload (HTTP ${xhr.status}).`));
    return;
   }
   if(!parsed.id){
    reject(new Error('Google Drive tidak mengembalikan ID file.'));
    return;
   }
   if(typeof onProgress==='function')onProgress(100);
   resolve(parsed);
  };
  xhr.send(blob);
 });
}
async function uploadPrivateFile(file, folder, onProgress) {
 const signed=await api('/api/cloudinary-signature',{method:'POST',body:JSON.stringify({folder})});
 if(!signed.cloudName||!signed.apiKey||!signed.signature||!signed.params) throw new Error('Server tidak mengirim tanda tangan upload yang lengkap. Periksa konfigurasi Vercel.');
 const body=new FormData();
 Object.entries(signed.params).forEach(([k,v])=>body.append(k,String(v)));
 body.append('api_key',signed.apiKey);
 body.append('signature',signed.signature);
 body.append('file',file);
 const result=await new Promise((resolve,reject)=>{
  const xhr=new XMLHttpRequest();
  xhr.open('POST',`https://api.cloudinary.com/v1_1/${signed.cloudName}/auto/upload`);
  xhr.upload.onprogress=event=>{
   if(event.lengthComputable&&typeof onProgress==='function'){
    const pct=Math.min(99,Math.round((event.loaded/event.total)*100));
    onProgress(pct);
   }
  };
  xhr.onerror=()=>reject(new Error('Koneksi ke Cloudinary terputus. Periksa internet lalu coba lagi.'));
  xhr.onabort=()=>reject(new Error('Unggahan dibatalkan.'));
  xhr.onload=()=>{
   let parsed={};
   try{parsed=xhr.responseText?JSON.parse(xhr.responseText):{};}catch{parsed={};}
   if(xhr.status<200||xhr.status>=300){
    reject(new Error(parsed.error?.message||`Cloudinary menolak upload (HTTP ${xhr.status}). Periksa batas ukuran dan pengaturan akun Cloudinary.`));
    return;
   }
   if(!parsed.public_id){
    reject(new Error('Cloudinary tidak mengembalikan ID file. Upload belum dapat disimpan.'));
    return;
   }
   if(typeof onProgress==='function')onProgress(100);
   resolve(parsed);
  };
  xhr.send(body);
 });
 return result;
}
function PrivateThumbnail({item}){
 const [src,setSrc]=useState('');
 useEffect(()=>{
  let live=true;
  let objectUrl='';
  const isImage=String(item.mimeType||'').startsWith('image/');
  if(!isImage)return;
  if(item.storageProvider==='gdrive'&&item.driveFileId){
   const current=auth?.currentUser;
   if(!current)return;
   current.getIdToken().then(token=>fetch('/api/drive-file',{
    method:'POST',
    headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},
    body:JSON.stringify({itemId:item.id,action:'preview'})
   })).then(async res=>{
    if(!res.ok)throw new Error('preview failed');
    const blob=await res.blob();
    if(!live)return;
    objectUrl=URL.createObjectURL(blob);
    setSrc(objectUrl);
   }).catch(()=>{});
   return()=>{live=false;if(objectUrl)URL.revokeObjectURL(objectUrl);};
  }
  if(!item.publicId)return;
  api('/api/file-url',{method:'POST',body:JSON.stringify({itemId:item.id,mode:'preview'})}).then(({url})=>{if(live)setSrc(url)}).catch(()=>{});
  return()=>{live=false};
 },[item.id,item.publicId,item.driveFileId,item.storageProvider,item.mimeType,item.category]);
 return src?<img className="private-thumbnail" src={src} alt={item.name} loading="lazy"/>:<div className="file-type file-type-3d"><Icon3D name={getItemIconName(item)} size={68}/></div>;
}
function App(){
 const initialNavRef=useRef(null);
 if(!initialNavRef.current)initialNavRef.current=readInitialNav();
 const [user,setUser]=useState(null),[authReady,setAuthReady]=useState(!auth),[profile,setProfile]=useState(null),[profileLoaded,setProfileLoaded]=useState(false),[authMode,setAuthMode]=useState('login'),[fullName,setFullName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[showPass,setShowPass]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [items,setItems]=useState([]),[folders,setFolders]=useState([]),[foldersLoaded,setFoldersLoaded]=useState(false),[memberUsers,setMemberUsers]=useState([]),[activityLogs,setActivityLogs]=useState([]),[presenceByUid,setPresenceByUid]=useState({}),[category,setCategory]=useState(initialNavRef.current.current.category),[activeView,setActiveView]=useState(initialNavRef.current.current.activeView),[search,setSearch]=useState(''),[mobileMenu,setMobileMenu]=useState(false),[modal,setModal]=useState(''),[folderName,setFolderName]=useState(''),[currentFolder,setCurrentFolder]=useState(initialNavRef.current.current.currentFolder),[viewMode,setViewMode]=useState(readSavedViewMode),[linkTitle,setLinkTitle]=useState(''),[linkUrl,setLinkUrl]=useState(''),[noteTitle,setNoteTitle]=useState(''),[noteBody,setNoteBody]=useState(''),[actionItem,setActionItem]=useState(null),[globalSearchOpen,setGlobalSearchOpen]=useState(false),[globalSearchQuery,setGlobalSearchQuery]=useState(''),[uploadQueue,setUploadQueue]=useState([]);
 const [driveStatus,setDriveStatus]=useState({loading:true,configured:false,missingConfig:[],connected:false,reconnectRequired:false,reconnectReason:'',googleEmail:'',rootFolderId:'',redirectUri:''});
 const [driveBusy,setDriveBusy]=useState(false),[keepCloudinaryBackup,setKeepCloudinaryBackup]=useState(true),[migrationRunning,setMigrationRunning]=useState(false),[migrationInfo,setMigrationInfo]=useState(null);
 const [uploadModalOpen,setUploadModalOpen]=useState(false),[stagedFiles,setStagedFiles]=useState([]),[isDraggingUpload,setIsDraggingUpload]=useState(false);
 const stagedFilesRef=useRef([]);
 stagedFilesRef.current=stagedFiles;
 useEffect(()=>()=>{stagedFilesRef.current.forEach(item=>{if(item.previewUrl)try{URL.revokeObjectURL(item.previewUrl)}catch{}})},[]);
 const migrationCancelRef=useRef(false);
 const [theme,setTheme]=useState(()=>{try{return localStorage.getItem('aman-aja-theme')==='dark'?'dark':'light'}catch{return 'light'}});
 useEffect(()=>{const root=document.documentElement;root.setAttribute('data-aman-theme',theme);try{localStorage.setItem('aman-aja-theme',theme)}catch{};const styleId='aman-aja-theme-styles';let style=document.getElementById(styleId);if(!style){style=document.createElement('style');style.id=styleId;style.textContent=`html[data-aman-theme=dark],html[data-aman-theme=dark] body{background:#111827!important;color:#e7eaf2!important}html[data-aman-theme=dark] .auth-wrap{background:linear-gradient(135deg,#111827,#1b2340)!important}html[data-aman-theme=dark] .auth-card,html[data-aman-theme=dark] .sidebar,html[data-aman-theme=dark] .topbar,html[data-aman-theme=dark] .category-card,html[data-aman-theme=dark] .searchbar,html[data-aman-theme=dark] .empty,html[data-aman-theme=dark] .file-list,html[data-aman-theme=dark] .folder-tile,html[data-aman-theme=dark] .file-tile,html[data-aman-theme=dark] .modal,html[data-aman-theme=dark] .action-sheet,html[data-aman-theme=dark] .upload-progress-panel,html[data-aman-theme=dark] .drive-panel{background:#1c2638!important;color:#e7eaf2!important;border-color:#344158!important}html[data-aman-theme=dark] .side-user,html[data-aman-theme=dark] .field,html[data-aman-theme=dark] .searchbar kbd,html[data-aman-theme=dark] .file-row,html[data-aman-theme=dark] .folder-delete,html[data-aman-theme=dark] .action-sheet button,html[data-aman-theme=dark] .modal-x,html[data-aman-theme=dark] .upload-progress-item,html[data-aman-theme=dark] .upload-progress-close,html[data-aman-theme=dark] .drive-stat,html[data-aman-theme=dark] .upload-stage-item,html[data-aman-theme=dark] .upload-picker-zone,html[data-aman-theme=dark] .upload-target-badge{background:#263349!important;color:#e7eaf2!important;border-color:#3a4961!important}html[data-aman-theme=dark] .upload-stage-item.is-checked{background:#2f2b5e!important;border-color:#6d5cf0!important}html[data-aman-theme=dark] .upload-picker-zone.is-dragging{background:#302b61!important;border-color:#8b7cff!important}html[data-aman-theme=dark] .upload-stage-info b,html[data-aman-theme=dark] .upload-stage-bar b{color:#f1f4fa!important}html[data-aman-theme=dark] .upload-stage-info small,html[data-aman-theme=dark] .upload-drop-hint{color:#aeb9cc!important}html[data-aman-theme=dark] .upload-stage-check{color:#818cf8!important}html[data-aman-theme=dark] .upload-stage-remove{background:#1c2638!important;color:#c3cada!important}html[data-aman-theme=dark] .upload-progress-track{background:#172235!important}html[data-aman-theme=dark] .upload-progress-meta small,html[data-aman-theme=dark] .upload-progress-head p,html[data-aman-theme=dark] .drive-panel p,html[data-aman-theme=dark] .drive-stat small{color:#aeb9cc!important}html[data-aman-theme=dark] .upload-progress-meta b,html[data-aman-theme=dark] .upload-progress-head b,html[data-aman-theme=dark] .drive-panel h3,html[data-aman-theme=dark] .drive-stat b{color:#f1f4fa!important}html[data-aman-theme=dark] .cat-icon-3d,html[data-aman-theme=dark] .file-type-3d,html[data-aman-theme=dark] .global-search-icon-3d{background:transparent!important;box-shadow:none!important}html[data-aman-theme=dark] .icon-3d{filter:drop-shadow(0 10px 16px rgba(0,0,0,.48))!important}html[data-aman-theme=dark] .topbar{border-color:#344158!important}html[data-aman-theme=dark] .nav-item{color:#b6c0d2!important}html[data-aman-theme=dark] .nav-item.active,html[data-aman-theme=dark] .secondary-btn{background:#39316f!important;color:#d8d2ff!important}html[data-aman-theme=dark] .nav-label,html[data-aman-theme=dark] .side-user small,html[data-aman-theme=dark] .topbar small,html[data-aman-theme=dark] .section-head p,html[data-aman-theme=dark] .category-card p,html[data-aman-theme=dark] .file-info small,html[data-aman-theme=dark] .folder-open small,html[data-aman-theme=dark] .empty{color:#aeb9cc!important}html[data-aman-theme=dark] .empty b,html[data-aman-theme=dark] .section-head h3,html[data-aman-theme=dark] .category-card h4,html[data-aman-theme=dark] .file-info b,html[data-aman-theme=dark] .folder-open b,html[data-aman-theme=dark] .modal h3,html[data-aman-theme=dark] .action-sheet-title{color:#f1f4fa!important}html[data-aman-theme=dark] input,html[data-aman-theme=dark] textarea{color:#f1f4fa!important}html[data-aman-theme=dark] .category-breadcrumb{border-color:#344158!important;color:#b6c0d2!important}html[data-aman-theme=dark] .profile-view-toggle,html[data-aman-theme=dark] .view-toggle{background:#263349!important;border-color:#3a4961!important}html[data-aman-theme=dark] .view-toggle button.selected{background:#3a4660!important;color:#fff!important}html[data-aman-theme=dark] .back-folder{background:#39316f!important;color:#e0dcff!important}html[data-aman-theme=dark] .modal input,html[data-aman-theme=dark] .modal textarea{background:#172235!important;border-color:#3a4961!important}html[data-aman-theme=dark] .payment-box{background:#263349!important;border-color:#3a4961!important}html[data-aman-theme=dark] .payment-box p{color:#c4ccda!important}html[data-aman-theme=dark] .theme-toggle{background:#344158!important;color:#f6d879!important;border-color:#4a5a75!important}html[data-aman-theme=dark] .global-search-panel{background:#1c2638!important;color:#e7eaf2!important;border-color:#344158!important}html[data-aman-theme=dark] .global-search-input-wrap{border-color:#344158!important;color:#aeb9cc!important}html[data-aman-theme=dark] .global-search-input-wrap input{color:#f1f4fa!important}html[data-aman-theme=dark] .global-search-input-wrap button,html[data-aman-theme=dark] .global-search-result:hover{background:#263349!important;color:#e7eaf2!important}html[data-aman-theme=dark] .global-search-result-text b{color:#f1f4fa!important}html[data-aman-theme=dark] .global-search-result-text small,html[data-aman-theme=dark] .global-search-hint,html[data-aman-theme=dark] .global-search-empty{color:#aeb9cc!important}html[data-aman-theme=dark] .global-search-result-icon{background:#263a58!important;color:#a9c9ff!important}html[data-aman-theme=dark] .global-search-result-icon.is-folder{background:#493c26!important;color:#f2c96f!important}html[data-aman-theme=dark] .global-search-toggle{background:#263349!important;color:#e7eaf2!important;border-color:#3a4961!important}html[data-aman-theme=dark] .menu-btn{background:#39316f!important;color:#e0dcff!important}html[data-aman-theme=dark] .file-row{border-color:#344158!important}html[data-aman-theme=dark] .action-sheet .cancel-action{background:transparent!important;color:#c3cada!important}.theme-toggle{display:inline-flex;align-items:center;justify-content:center;gap:7px;margin-left:auto;padding:9px 12px;border:1px solid #e5e7ef;border-radius:11px;background:#f7f8fc;color:#535d72;font-size:11px;font-weight:700;white-space:nowrap}.theme-toggle svg{width:17px;height:17px}.topbar .top-avatar{margin-left:0}`;document.head.appendChild(style)}return()=>{root.removeAttribute('data-aman-theme')}},[theme]);
 function toggleTheme(){setTheme(current=>current==='dark'?'light':'dark')} const longPressTimer=useRef(null); const longPressTriggered=useRef(false); const navStack=useRef(initialNavRef.current.stack); const navReady=useRef(false);
 useEffect(()=>{try{localStorage.setItem(VIEW_MODE_STORAGE_KEY,viewMode)}catch{}},[viewMode]);
 function applyNavTarget(target,{replace=false}={}){
  const normalized=normalizeNavState(target);
  if(replace){
   navStack.current=[normalized];
   window.history.replaceState({amanAja:true,amanAjaNav:normalized},'',getNavHash(normalized));
  }else{
   const last=navStack.current[navStack.current.length-1];
   const same=last&&last.category===normalized.category&&last.currentFolder===normalized.currentFolder&&last.activeView===normalized.activeView;
   if(!same){
    navStack.current.push(normalized);
    if(navStack.current.length>40)navStack.current=navStack.current.slice(-40);
    window.history.pushState({amanAja:true,amanAjaNav:normalized},'',getNavHash(normalized));
   }else{
    window.history.replaceState({amanAja:true,amanAjaNav:normalized},'',getNavHash(normalized));
   }
  }
  persistNav(normalized,navStack.current);
  setCategory(normalized.category);
  setCurrentFolder(normalized.currentFolder);
  setActiveView(normalized.activeView);
  setSearch('');
  setMobileMenu(false);
 }
 function navigateApp(next){const current=navStack.current[navStack.current.length-1]||{category,currentFolder,activeView};applyNavTarget({...current,...next});}
 function goBackInApp(){if(navStack.current.length>1){window.history.back();return;}applyNavTarget(DEFAULT_NAV,{replace:true});}
 const isAdmin=!!user && (user.uid===OWNER_UID || (!!ADMIN_UID && user.uid===ADMIN_UID));
 useEffect(()=>{if(!auth){setAuthReady(true);return;}return onAuthStateChanged(auth,nextUser=>{setUser(nextUser);setAuthReady(true);if(nextUser&&db){let sessionId='',newSession=false;try{const key=`aman-aja-session-${nextUser.uid}`;sessionId=sessionStorage.getItem(key)||'';if(!sessionId){newSession=true;sessionId=`${Date.now()}-${Math.random().toString(36).slice(2,9)}`;sessionStorage.setItem(key,sessionId);}}catch{newSession=true;sessionId=`${Date.now()}`;}if(newSession)addDoc(collection(db,'activityLogs'),{uid:nextUser.uid,email:nextUser.email||'',event:'login',sessionId,createdAt:serverTimestamp()}).catch(()=>{});}})},[]);
 useEffect(()=>{
  if(!authReady)return;
  if(!user){navReady.current=false;return;}
  if(!navReady.current){
   const restored=readInitialNav();
   navStack.current=restored.stack;
   setCategory(restored.current.category);
   setCurrentFolder(restored.current.currentFolder);
   setActiveView(restored.current.activeView);
   window.history.replaceState({amanAja:true,amanAjaNav:restored.current},'',getNavHash(restored.current));
   persistNav(restored.current,restored.stack);
   navReady.current=true;
  }
  const onPop=event=>{
   const stateNav=event?.state?.amanAjaNav?normalizeNavState(event.state.amanAjaNav):null;
   if(stateNav){
    const prev=navStack.current[navStack.current.length-2];
    if(prev&&prev.category===stateNav.category&&prev.currentFolder===stateNav.currentFolder&&prev.activeView===stateNav.activeView){
     navStack.current.pop();
    }else{
     navStack.current.push(stateNav);
     if(navStack.current.length>40)navStack.current=navStack.current.slice(-40);
    }
    persistNav(stateNav,navStack.current);
    setCategory(stateNav.category);
    setCurrentFolder(stateNav.currentFolder);
    setActiveView(stateNav.activeView);
    setSearch('');
    setMobileMenu(false);
    return;
   }
   if(navStack.current.length>1){
    navStack.current.pop();
    const previous=normalizeNavState(navStack.current[navStack.current.length-1]);
    persistNav(previous,navStack.current);
    setCategory(previous.category);
    setCurrentFolder(previous.currentFolder);
    setActiveView(previous.activeView);
    setSearch('');
    setMobileMenu(false);
    return;
   }
   const fromHash=parseNavFromHash(window.location.hash,navStack.current[0]?.category||'all')||DEFAULT_NAV;
   navStack.current=[fromHash];
   persistNav(fromHash,navStack.current);
   setCategory(fromHash.category);
   setCurrentFolder(fromHash.currentFolder);
   setActiveView(fromHash.activeView);
   setSearch('');
   setMobileMenu(false);
  };
  window.addEventListener('popstate',onPop);
  return()=>window.removeEventListener('popstate',onPop);
 },[authReady,user]);
 useEffect(()=>{if(!error)return;const timer=setTimeout(()=>setError(''),4000);return()=>clearTimeout(timer)},[error]);
 useEffect(()=>{if(!user||!db){setProfile(null);setProfileLoaded(false);return;}setProfileLoaded(false);return onSnapshot(doc(db,'users',user.uid),s=>{if(s.exists()){const data=s.data();if(isAdmin&&data.status!=='approved'){setProfile({...data,status:'approved'});setProfileLoaded(true);updateDoc(doc(db,'users',user.uid),{status:'approved'}).catch(e=>setError(`Status profil pemilik gagal diperbaiki: ${e.message}`));}else{setProfile(data);setProfileLoaded(true);}}else if(isAdmin){const ownerProfile={displayName:'Pemilik AMAN AJA',email:user.email||'',status:'approved',createdAt:serverTimestamp()};setProfile(ownerProfile);setProfileLoaded(true);setDoc(doc(db,'users',user.uid),ownerProfile,{merge:true}).catch(e=>setError(`Profil pemilik belum dapat dibuat: ${e.message}`));}else{setProfile(null);setProfileLoaded(true);}},e=>{setProfileLoaded(true);setError(`Gagal membaca profil akun: ${e.message}`)});},[user,isAdmin]);
 useEffect(()=>{if(!user||!db||(profile?.status!=='approved'&&!isAdmin)){setItems([]);return;}const q=query(collection(db,'users',user.uid,'items'),orderBy('createdAt','desc'));return onSnapshot(q,s=>setItems(s.docs.map(d=>({id:d.id,...d.data()}))),e=>setError(`Gagal membaca file: ${e.message}`));},[user,profile?.status,isAdmin]);
 useEffect(()=>{if(!user||!db||(profile?.status!=='approved'&&!isAdmin)){setFolders([]);setFoldersLoaded(false);return;}setFoldersLoaded(false);return onSnapshot(query(collection(db,'users',user.uid,'folders'),orderBy('createdAt','asc')),s=>{setFolders(s.docs.map(d=>({id:d.id,...d.data()})));setFoldersLoaded(true);},e=>{setError(`Gagal membaca folder: ${e.message}`)});},[user,profile?.status,isAdmin]);
 useEffect(()=>{if(profileLoaded&&!isAdmin&&activeView==='members'){applyNavTarget(DEFAULT_NAV,{replace:true});}},[profileLoaded,isAdmin,activeView]);
 useEffect(()=>{if(foldersLoaded&&currentFolder&&!folders.some(f=>f.id===currentFolder)){applyNavTarget({activeView:'vault',category,currentFolder:null},{replace:true});}},[foldersLoaded,currentFolder,folders,category]);
 useEffect(()=>{if(!isAdmin||!db){setMemberUsers([]);return;}return onSnapshot(collection(db,'users'),s=>setMemberUsers(s.docs.filter(d=>d.id!==user.uid).map(d=>({uid:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.toMillis?.()||0)-(a.createdAt?.toMillis?.()||0))),e=>setError(`Gagal memuat daftar anggota: ${e.message}`));},[isAdmin]);
 const databaseUrl=import.meta.env.VITE_FIREBASE_DATABASE_URL; const presenceDb=useMemo(()=>{try{return firebaseReady&&databaseUrl?getDatabase(undefined,databaseUrl):null}catch{return null}},[databaseUrl]);
 useEffect(()=>{if(!user||!presenceDb)return;const presenceRef=databaseRef(presenceDb,`presence/${user.uid}`);const connectedRef=databaseRef(presenceDb,'.info/connected');return onDatabaseValue(connectedRef,async snapshot=>{if(snapshot.val()===true){try{await onDisconnect(presenceRef).set({uid:user.uid,email:user.email||'',displayName:profile?.displayName||'',status:'offline',lastSeen:{'.sv':'timestamp'}});await setDatabaseValue(presenceRef,{uid:user.uid,email:user.email||'',displayName:profile?.displayName||'',status:'online',lastSeen:Date.now()});}catch(e){setError(`Status online belum dapat diperbarui: ${e.message}`)}}});},[user,presenceDb,profile?.displayName]);
 useEffect(()=>{if(!isAdmin||!presenceDb||!memberUsers.length){setPresenceByUid({});return;}const cleanups=memberUsers.map(member=>onDatabaseValue(databaseRef(presenceDb,`presence/${member.uid}`),snap=>setPresenceByUid(current=>({...current,[member.uid]:snap.val()||null})),()=>setPresenceByUid(current=>({...current,[member.uid]:null}))));return()=>cleanups.forEach(unsub=>unsub());},[isAdmin,presenceDb,memberUsers]);
 useEffect(()=>{if(!isAdmin||!db){setActivityLogs([]);return;}return onSnapshot(query(collection(db,'activityLogs'),orderBy('createdAt','desc'),limit(100)),snap=>setActivityLogs(snap.docs.map(d=>({id:d.id,...d.data()}))),e=>setError(`Gagal memuat log aktivitas: ${e.message}`));},[isAdmin]);
 async function handleLogout(){try{if(user&&db)await addDoc(collection(db,'activityLogs'),{uid:user.uid,email:user.email||'',event:'logout',sessionId:(()=>{try{return sessionStorage.getItem(`aman-aja-session-${user.uid}`)||''}catch{return ''}})(),createdAt:serverTimestamp()});if(user&&presenceDb)await setDatabaseValue(databaseRef(presenceDb,`presence/${user.uid}`),{uid:user.uid,email:user.email||'',displayName:profile?.displayName||'',status:'offline',lastSeen:Date.now()});}catch(e){console.warn('Pencatatan keluar:',e)}finally{try{sessionStorage.removeItem(`aman-aja-session-${user?.uid}`)}catch{};clearSavedNav();navStack.current=[{...DEFAULT_NAV}];navReady.current=false;setFoldersLoaded(false);setCategory('all');setCurrentFolder(null);setActiveView('vault');setSearch('');try{window.history.replaceState(null,'',window.location.pathname+window.location.search)}catch{};await signOut(auth)}}
 const pendingCount=useMemo(()=>memberUsers.filter(x=>x.status==='pending').length,[memberUsers]);
 const visible=useMemo(()=>items.filter(x=>(category==='all'||x.category===category)&&(x.folderId||null)===(currentFolder||null)&&(`${x.name} ${x.category}`.toLowerCase().includes(search.toLowerCase()))),[items,category,currentFolder,search]);
 const visibleFolders=useMemo(()=>folders.filter(f=>(f.parentId||null)===(currentFolder||null)&&(category==='all'?true:f.category===category)&&f.name.toLowerCase().includes(search.toLowerCase())),[folders,currentFolder,category,search]);
 const counts=useMemo(()=>Object.fromEntries(categories.map(c=>[c.id,c.id==='all'?items.length:items.filter(x=>x.category===c.id).length])),[items]);
 const globalSearchResults=useMemo(()=>{
  const term=globalSearchQuery.trim().toLocaleLowerCase('id-ID');
  if(!term)return [];
  const getTrail=(folderId)=>{const trail=[];const seen=new Set();let id=folderId;while(id&&!seen.has(id)){seen.add(id);const node=folders.find(f=>f.id===id);if(!node)break;trail.unshift(node);id=node.parentId||null;}return trail;};
  const getCategory=(trail,fallback)=>trail[0]?.category||fallback||'all';
  const getLocation=(categoryId,trail)=>{const parts=['Semua kategori'];if(categoryId&&categoryId!=='all')parts.push(categories.find(c=>c.id===categoryId)?.name||categoryId);trail.forEach(f=>parts.push(f.name));return parts.join(' / ');};
  const fileResults=items.filter(item=>String(item.name||'').toLocaleLowerCase('id-ID').includes(term)).map(item=>{const trail=getTrail(item.folderId);const resultCategory=getCategory(trail,item.category);return {type:'file',id:item.id,name:item.name||'File tanpa nama',item,category:resultCategory,folderId:item.folderId||null,location:getLocation(resultCategory,trail),detail:categories.find(c=>c.id===item.category)?.name||'File'};});
  const folderResults=folders.filter(folder=>String(folder.name||'').toLocaleLowerCase('id-ID').includes(term)).map(folder=>{const trail=getTrail(folder.id);const resultCategory=getCategory(trail,folder.category);return {type:'folder',id:folder.id,name:folder.name||'Folder tanpa nama',category:resultCategory,folderId:folder.id,location:getLocation(resultCategory,trail),detail:'Folder'};});
  return [...folderResults,...fileResults].sort((a,b)=>{const aStart=a.name.toLocaleLowerCase('id-ID').startsWith(term)?0:1;const bStart=b.name.toLocaleLowerCase('id-ID').startsWith(term)?0:1;return aStart-bStart||a.name.localeCompare(b.name,'id');}).slice(0,20);
 },[globalSearchQuery,items,folders]);
 function openGlobalSearchResult(result){setGlobalSearchOpen(false);setGlobalSearchQuery('');setSearch('');navigateApp({activeView:'vault',category:result.category||'all',currentFolder:result.folderId||null});}
 useEffect(()=>{if(!globalSearchOpen)return;const onKeyDown=e=>{if(e.key==='Escape')setGlobalSearchOpen(false)};window.addEventListener('keydown',onKeyDown);return()=>window.removeEventListener('keydown',onKeyDown)},[globalSearchOpen]);
 async function refreshDriveStatus(verify=false){
  if(!user||(profile?.status!=='approved'&&!isAdmin))return;
  setDriveStatus(s=>({...s,loading:true}));
  try{
   const data=await api(`/api/drive-auth?action=status${verify?'&verify=1':''}`,{method:'GET'});
   setDriveStatus({loading:false,...data});
  }catch{
   setDriveStatus(s=>({...s,loading:false}));
  }
 }
 useEffect(()=>{
  if(!user||(profile?.status!=='approved'&&!isAdmin)){
   setDriveStatus({loading:false,configured:false,missingConfig:[],connected:false,reconnectRequired:false,reconnectReason:'',googleEmail:'',rootFolderId:'',redirectUri:''});
   return;
  }
  refreshDriveStatus(true);
 },[user?.uid,profile?.status,isAdmin]);
 const driveMigrationStats=useMemo(()=>{
  const driveVerified=items.filter(i=>i.storageProvider==='gdrive'&&i.driveFileId);
  const failed=items.filter(i=>i.publicId&&i.storageProvider!=='gdrive'&&i.migrationStatus==='failed');
  const pending=items.filter(i=>i.publicId&&i.storageProvider!=='gdrive'&&i.migrationStatus!=='failed');
  const backupRetained=items.filter(i=>i.publicId&&i.storageProvider==='gdrive'&&i.migrationStatus==='verified');
  const originalBytes=driveVerified.reduce((sum,i)=>sum+Number(i.originalSize||i.size||0),0);
  const storedBytes=driveVerified.reduce((sum,i)=>sum+Number(i.storedSize||i.size||0),0);
  return {driveVerified,failed,pending,backupRetained,originalBytes,storedBytes};
 },[items]);
 async function connectGoogleDrive(){
  if(driveBusy)return;
  const popup=window.open('about:blank','aman_drive_oauth','width=560,height=680');
  if(!popup){setError('Popup diblokir browser. Izinkan popup untuk menghubungkan Google Drive.');return;}
  setDriveBusy(true);
  setError('');
  let settled=false;
  const cleanup=()=>{
   window.removeEventListener('message',onMsg);
   clearInterval(pollTimer);
   setDriveBusy(false);
  };
  const onMsg=event=>{
   if(event.origin!==window.location.origin)return;
   const msg=event.data||{};
   if(msg.type==='AMAN_DRIVE_AUTH_SUCCESS'){
    settled=true;
    cleanup();
    refreshDriveStatus(true);
    setError(`Google Drive (${msg.googleEmail||'akun Google'}) berhasil terhubung.`);
   }else if(msg.type==='AMAN_DRIVE_AUTH_ERROR'){
    settled=true;
    cleanup();
    setError(msg.error||'Koneksi Google Drive gagal.');
   }
  };
  const pollTimer=setInterval(()=>{
   if(popup.closed&&!settled){
    settled=true;
    cleanup();
    refreshDriveStatus(true);
   }
  },600);
  window.addEventListener('message',onMsg);
  try{
   const {url}=await api('/api/drive-auth',{method:'POST',body:JSON.stringify({action:'auth-url'})});
   popup.location.href=url;
  }catch(err){
   settled=true;
   try{popup.close();}catch{}
   cleanup();
   setError(err.message);
  }
 }
 async function disconnectGoogleDrive(){
  if(!confirm('Putuskan koneksi Google Drive dari akun ini? File yang sudah tersimpan di Google Drive dan Cloudinary tidak dihapus.'))return;
  setDriveBusy(true);
  setError('');
  try{
   await api('/api/drive-auth',{method:'POST',body:JSON.stringify({action:'disconnect'})});
   await refreshDriveStatus(false);
   setError('Koneksi Google Drive diputuskan.');
  }catch(err){
   setError(err.message);
  }finally{
   setDriveBusy(false);
  }
 }
 async function runDriveMigration(mode='all'){
  if(migrationRunning)return;
  if(!driveStatus.connected){setError('Hubungkan Google Drive Anda terlebih dahulu sebelum migrasi.');return;}
  const queue=mode==='single'
   ?[...driveMigrationStats.failed,...driveMigrationStats.pending].slice(0,1)
   :[...driveMigrationStats.failed,...driveMigrationStats.pending];
  if(!queue.length){setError('Tidak ada file Cloudinary yang menunggu migrasi.');return;}
  migrationCancelRef.current=false;
  setMigrationRunning(true);
  let okCount=0,failCount=0;
  for(let i=0;i<queue.length;i++){
   if(migrationCancelRef.current)break;
   const item=queue[i];
   setMigrationInfo({currentIndex:i+1,total:queue.length,currentName:item.name,okCount,failCount});
   try{
    await api('/api/drive-migrate',{method:'POST',body:JSON.stringify({action:'migrate-item',itemId:item.id})});
    okCount++;
   }catch(err){
    failCount++;
    if(err.code==='DRIVE_RECONNECT_REQUIRED'||err.code==='DRIVE_QUOTA_EXCEEDED'){
     setError(err.message);
     if(err.code==='DRIVE_RECONNECT_REQUIRED')refreshDriveStatus(false);
     break;
    }
   }
   setMigrationInfo({currentIndex:i+1,total:queue.length,currentName:item.name,okCount,failCount});
  }
  setMigrationRunning(false);
  setError(migrationCancelRef.current?`Migrasi dihentikan (${okCount} berhasil, ${failCount} gagal).`:`Migrasi selesai: ${okCount} berhasil${failCount?`, ${failCount} gagal (dapat dicoba lagi)`:''}. File lama di Cloudinary tetap dipertahankan.`);
 }
 async function cleanupCloudinaryBackups(){
  if(driveMigrationStats.pending.length>0||driveMigrationStats.failed.length>0){
   setError('Selesaikan dan verifikasi seluruh migrasi file terlebih dahulu.');
   return;
  }
  if(!confirm(`Hapus ${driveMigrationStats.backupRetained.length} file cadangan lama di Cloudinary? Pastikan seluruh file di Google Drive sudah diperiksa.`))return;
  setDriveBusy(true);
  try{
   const res=await api('/api/drive-migrate',{method:'POST',body:JSON.stringify({action:'cleanup-cloudinary',confirmVerified:true})});
   setError(`${res.deletedCount||0} cadangan Cloudinary berhasil dibersihkan.`);
  }catch(err){
   setError(err.message);
  }finally{
   setDriveBusy(false);
  }
 }
 
 async function submitAuth(e){e.preventDefault();setError('');setBusy(true);try{if(!firebaseReady)throw Error('Firebase belum dikonfigurasi. Isi file .env.local terlebih dahulu.');if(authMode==='register'){if(!fullName.trim())throw Error('Nama lengkap wajib diisi.');const cred=await createUserWithEmailAndPassword(auth,email.trim(),password);await setDoc(doc(db,'users',cred.user.uid),{displayName:fullName.trim(),email:email.trim(),status:'pending',createdAt:serverTimestamp(),paymentAmount:50000});}else await signInWithEmailAndPassword(auth,email,password);}catch(err){setError(err.message.replace('Firebase: ',''));}finally{setBusy(false)}}
 async function resetPassword(){setError('');if(!email)return setError('Masukkan alamat email akun Anda terlebih dahulu.');if(!firebaseReady)return setError('Layanan Firebase belum dikonfigurasi.');setBusy(true);try{await sendPasswordResetEmail(auth,email.trim());setError('Link untuk membuat password baru telah dikirim ke email Anda. Periksa kotak masuk dan folder Spam.');}catch(e){setError(e.code==='auth/user-not-found'?'Email tersebut belum terdaftar.':e.code==='auth/invalid-email'?'Format email tidak valid.':'Gagal mengirim email reset. Coba lagi beberapa saat.')}finally{setBusy(false)}}
 function addFilesToStaging(fileList){
  const incoming=Array.from(fileList||[]);
  if(!incoming.length)return;
  const activeCategory=folders.find(f=>f.id===(currentFolder||null))?.category||category;
  setStagedFiles(prev=>{
   const existingKeys=new Set(prev.map(item=>`${item.file.name}|${item.file.size}|${item.file.lastModified}`));
   const added=[];
   for(const file of incoming){
    const key=`${file.name}|${file.size}|${file.lastModified}`;
    if(existingKeys.has(key))continue;
    existingKeys.add(key);
    const fileCategory=activeCategory==='all'?classify(file):activeCategory;
    const tooLarge=file.size>100*1024*1024;
    const isImage=String(file.type||'').startsWith('image/');
    let previewUrl='';
    if(isImage&&file.size<=20*1024*1024){try{previewUrl=URL.createObjectURL(file)}catch{}}
    added.push({
     id:`stage-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
     file,
     name:file.name,
     size:file.size,
     type:file.type||'',
     checked:!tooLarge,
     tooLarge,
     previewUrl,
     icon:getItemIconName({name:file.name,mimeType:file.type,category:fileCategory})
    });
   }
   return [...prev,...added];
  });
 }
 function onPickFilesToStage(e){
  const list=e.target.files;
  if(list&&list.length)addFilesToStaging(list);
  e.target.value='';
 }
 function toggleStagedFile(id){
  setStagedFiles(prev=>prev.map(item=>item.id===id&&!item.tooLarge?{...item,checked:!item.checked}:item));
 }
 function toggleAllStagedFiles(nextChecked){
  setStagedFiles(prev=>prev.map(item=>item.tooLarge?item:{...item,checked:nextChecked}));
 }
 function removeStagedFile(id){
  setStagedFiles(prev=>{
   const target=prev.find(item=>item.id===id);
   if(target?.previewUrl)try{URL.revokeObjectURL(target.previewUrl)}catch{}
   return prev.filter(item=>item.id!==id);
  });
 }
 function clearStagedFiles(){
  setStagedFiles(prev=>{
   prev.forEach(item=>{if(item.previewUrl)try{URL.revokeObjectURL(item.previewUrl)}catch{}});
   return [];
  });
 }
 function closeUploadModal(){
  setUploadModalOpen(false);
  setIsDraggingUpload(false);
 }
 async function startStagedUpload(){
  const selected=stagedFiles.filter(item=>item.checked&&!item.tooLarge).map(item=>item.file);
  if(!selected.length){setError('Tandai minimal satu file untuk diunggah.');return;}
  if(driveStatus.loading){setError('Sedang memeriksa status koneksi Google Drive. Coba sesaat lagi.');return;}
  if(driveStatus.configured&&!driveStatus.connected){
   setError(driveStatus.reconnectRequired?'Koneksi Google Drive kedaluwarsa atau dicabut. Hubungkan ulang Google Drive terlebih dahulu.':'Hubungkan Google Drive Anda terlebih dahulu sebelum mengunggah file baru.');
   return;
  }
  setUploadModalOpen(false);
  setIsDraggingUpload(false);
  clearStagedFiles();
  await uploadFileList(selected);
 }
 async function uploadFiles(e){
  const files=Array.from(e.target.files||[]);
  e.target.value='';
  if(!files.length)return;
  await uploadFileList(files);
 }
 async function uploadFileList(files){
  if(!files||!files.length)return;
  if(driveStatus.loading){
   setError('Sedang memeriksa status koneksi Google Drive. Coba sesaat lagi.');
   return;
  }
  if(driveStatus.configured&&!driveStatus.connected){
   setError(driveStatus.reconnectRequired?'Koneksi Google Drive kedaluwarsa atau dicabut. Hubungkan ulang Google Drive terlebih dahulu.':'Hubungkan Google Drive Anda terlebih dahulu sebelum mengunggah file baru.');
   return;
  }
  const useGoogleDrive=Boolean(driveStatus.configured&&driveStatus.connected);
  setError('');
  setBusy(true);
  const targetFolderId=currentFolder||null;
  const activeCategory=folders.find(f=>f.id===targetFolderId)?.category||category;
  const batchId=`${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
  const entries=files.map((file,index)=>{
   const fileCategory=activeCategory==='all'?classify(file):activeCategory;
   const tooLarge=file.size>100*1024*1024;
   return {
    id:`${batchId}-${index}`,
    file,
    fileCategory,
    name:file.name,
    size:file.size,
    icon:getItemIconName({name:file.name,mimeType:file.type,category:fileCategory}),
    progress:0,
    status:tooLarge?'error':'waiting',
    error:tooLarge?'Melebihi batas 100 MB':''
   };
  });
  setUploadQueue(prev=>[
   ...prev.filter(item=>item.status==='waiting'||item.status==='uploading'||item.status==='saving'),
   ...entries.map(({file,fileCategory,...rest})=>rest)
  ]);
  const updateEntry=(entryId,patch)=>setUploadQueue(prev=>prev.map(item=>item.id===entryId?{...item,...patch}:item));
  let success=0;
  const problems=entries.filter(item=>item.status==='error').map(item=>`${item.name} melebihi batas 100 MB`);
  const validEntries=entries.filter(item=>item.status!=='error');
  let cursor=0;
  const concurrency=Math.min(3,Math.max(1,validEntries.length));
  async function runWorker(){
   while(cursor<validEntries.length){
    const entry=validEntries[cursor++];
    updateEntry(entry.id,{status:'uploading',progress:0,error:''});
    try{
     if(useGoogleDrive){
      const prepared=await prepareLosslessUpload(entry.file);
      const driveMimeType=prepared.compression==='gzip'?'application/gzip':(entry.file.type||'application/octet-stream');
      const session=await api('/api/drive-upload',{
       method:'POST',
       body:JSON.stringify({
        action:'session',
        name:entry.file.name,
        mimeType:entry.file.type||'application/octet-stream',
        compression:prepared.compression,
        originalSize:prepared.originalSize,
        storedSize:prepared.storedSize,
        originalSha256:prepared.originalSha256,
        storedSha256:prepared.storedSha256
       })
      });
      let driveFile;
      try{
       driveFile=await uploadToGoogleDriveResumable(session.uploadUrl,prepared.uploadBlob,driveMimeType,pct=>updateEntry(entry.id,{status:'uploading',progress:pct}));
      }catch(putErr){
       if(putErr.isTransportError&&prepared.uploadBlob.size<=4*1024*1024){
        const contentBase64=await blobToBase64(prepared.uploadBlob);
        const proxyRes=await api('/api/drive-upload',{
         method:'POST',
         body:JSON.stringify({
          action:'proxy',
          name:entry.file.name,
          mimeType:entry.file.type||'application/octet-stream',
          compression:prepared.compression,
          originalSize:prepared.originalSize,
          storedSize:prepared.storedSize,
          originalSha256:prepared.originalSha256,
          storedSha256:prepared.storedSha256,
          contentBase64
         })
        });
        driveFile=proxyRes.driveFile;
       }else{
        throw putErr;
       }
      }
      updateEntry(entry.id,{status:'saving',progress:100});
      await api('/api/drive-upload',{
       method:'POST',
       body:JSON.stringify({
        action:'complete',
        driveFileId:driveFile.id,
        name:entry.file.name,
        category:entry.fileCategory,
        mimeType:entry.file.type||'application/octet-stream',
        folderId:targetFolderId,
        compression:prepared.compression,
        originalSize:prepared.originalSize,
        storedSize:prepared.storedSize,
        originalSha256:prepared.originalSha256,
        storedSha256:prepared.storedSha256
       })
      });
      updateEntry(entry.id,{status:'done',progress:100});
      success++;
     }else{
      const result=await uploadPrivateFile(entry.file,`users/${user.uid}`,pct=>updateEntry(entry.id,{status:'uploading',progress:pct}));
      updateEntry(entry.id,{status:'saving',progress:100});
      await addDoc(collection(db,'users',user.uid,'items'),{
       name:entry.file.name,
       category:entry.fileCategory,
       publicId:result.public_id,
       resourceType:result.resource_type,
       format:result.format||'',
       version:result.version||null,
       assetType:'authenticated',
       mimeType:entry.file.type,
       size:entry.file.size,
       folderId:targetFolderId,
       createdAt:serverTimestamp()
      });
      updateEntry(entry.id,{status:'done',progress:100});
      success++;
     }
    }catch(err){
     if(err.code==='DRIVE_RECONNECT_REQUIRED')refreshDriveStatus(false);
     updateEntry(entry.id,{status:'error',error:err.message});
     problems.push(`${entry.name}: ${err.message}`);
    }
   }
  }
  try{
   await Promise.all(Array.from({length:concurrency},()=>runWorker()));
   setError(problems.length?`${success} file berhasil. Kendala: ${problems.join(' | ')}`:`${success} file berhasil diunggah.`);
  }finally{
   setBusy(false);
  }
 }
 async function uploadProof(e){const file=e.target.files?.[0];if(!file)return;if(file.size>10*1024*1024){setError('Bukti pembayaran maksimal 10 MB.');return;}try{const result=await uploadPrivateFile(file,`payment-proofs/${user.uid}`);await updateDoc(doc(db,'users',user.uid),{paymentProofPublicId:result.public_id,paymentProofResourceType:result.resource_type,paymentProofFormat:result.format||'',paymentSubmittedAt:serverTimestamp()});}catch(err){setError(err.message)}e.target.value=''}
 async function openPrivateItem(item,download=false){
  try{
   if(item.storageProvider==='gdrive'&&item.driveFileId){
    const current=auth.currentUser;
    if(!current)throw new Error('Sesi masuk berakhir. Silakan masuk kembali.');
    const token=await current.getIdToken();
    const res=await fetch('/api/drive-file',{
     method:'POST',
     headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},
     body:JSON.stringify({itemId:item.id,action:download?'download':'preview'})
    });
    if(!res.ok){
     const errData=await res.json().catch(()=>({}));
     if(errData.code==='DRIVE_RECONNECT_REQUIRED')refreshDriveStatus(false);
     throw new Error(errData.error||`Gagal mengunduh file dari Google Drive (HTTP ${res.status}).`);
    }
    const blob=await res.blob();
    const objectUrl=URL.createObjectURL(blob);
    if(download){
     const a=document.createElement('a');
     a.href=objectUrl;
     a.download=item.name||'file';
     document.body.appendChild(a);
     a.click();
     a.remove();
     setTimeout(()=>URL.revokeObjectURL(objectUrl),10000);
    }else{
     window.open(objectUrl,'_blank','noopener,noreferrer');
     setTimeout(()=>URL.revokeObjectURL(objectUrl),60000);
    }
    return;
   }
   const {url}=await api('/api/file-url',{method:'POST',body:JSON.stringify({itemId:item.id,mode:download?'download':'preview'})});
   if(download){const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noreferrer';a.download=item.name;a.click();}
   else window.open(url,'_blank','noopener,noreferrer');
  }catch(e){setError(e.message)}
 }
 async function openPaymentProof(target){try{const {url}=await api('/api/payment-proof-url',{method:'POST',body:JSON.stringify({userId:target.uid})});window.open(url,'_blank','noopener,noreferrer');}catch(e){setError(e.message)}}
 async function addTextItem(e){e.preventDefault();try{if(modal==='link'){if(!/^https?:\/\//i.test(linkUrl))throw Error('Tautan harus diawali http:// atau https://');await addDoc(collection(db,'users',user.uid,'items'),{name:linkTitle,category:'link',url:linkUrl,folderId:currentFolder||null,createdAt:serverTimestamp()});setLinkTitle('');setLinkUrl('');}else{await addDoc(collection(db,'users',user.uid,'items'),{name:noteTitle,description:noteBody,category:'note',folderId:currentFolder||null,createdAt:serverTimestamp()});setNoteTitle('');setNoteBody('')}setModal('')}catch(e){setError(e.message)}}
 async function createFolder(e){e.preventDefault();if(!folderName.trim())return;try{const parent=folders.find(f=>f.id===currentFolder);const folderCategory=parent?.category||category;await addDoc(collection(db,'users',user.uid,'folders'),{name:folderName.trim(),category:folderCategory==='all'?'all':folderCategory,parentId:currentFolder||null,createdAt:serverTimestamp()});setFolderName('');setModal('')}catch(e){setError(`Folder gagal dibuat: ${e.message}`)}}
 async function removeItem(item){if(!confirm(`Hapus “${item.name}”?`))return;try{if(item.driveFileId)await api('/api/drive-file',{method:'POST',body:JSON.stringify({itemId:item.id,action:'delete'})});if(item.publicId)await api('/api/cloudinary-delete',{method:'POST',body:JSON.stringify({itemId:item.id})});await deleteDoc(doc(db,'users',user.uid,'items',item.id));}catch(e){setError(e.message)}}
 async function removeFolder(folder){const hasChildren=folders.some(f=>f.parentId===folder.id)||items.some(i=>i.folderId===folder.id);if(hasChildren)return setError('Folder belum kosong. Pindahkan atau hapus isinya terlebih dahulu.');if(!confirm(`Hapus folder “${folder.name}”?`))return;await deleteDoc(doc(db,'users',user.uid,'folders',folder.id));}
 async function shareItem(item){try{let url=item.url||'';let text=item.description||'';if(item.storageProvider==='gdrive'&&item.driveFileId){setError('File Google Drive hanya dapat diunduh langsung oleh pemilik akun ini.');return;}if(item.publicId){const result=await api('/api/file-url',{method:'POST',body:JSON.stringify({itemId:item.id,mode:'download'})});url=result.url;text='Tautan privat AMAN AJA ini berlaku sekitar 5 menit.';}if(navigator.share){await navigator.share({title:item.name,text,url});}else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url||text||item.name);setError(url?'Tautan sementara disalin.':'Isi berhasil disalin.');}else{window.prompt('Salin tautan atau isi berikut:',url||text||item.name);}}catch(e){if(e.name!=='AbortError')setError(`Gagal membagikan file: ${e.message}`)}}
 async function copyItem(item){try{let value;if(item.storageProvider==='gdrive'&&item.driveFileId){value=item.name;}else if(item.publicId){const {url}=await api('/api/file-url',{method:'POST',body:JSON.stringify({itemId:item.id,mode:'download'})});value=url;}else value=item.url||item.description||item.name;if(!navigator.clipboard?.writeText)throw new Error('Fitur salin tidak didukung browser ini.');await navigator.clipboard.writeText(value);setError('Berhasil disalin.');}catch(e){setError(`Gagal menyalin: ${e.message}`)}}
 async function renameItem(item){const next=window.prompt('Masukkan nama baru:',item.name||'');if(next===null)return;const name=next.trim();if(!name||name===item.name)return;if(name.length>180){setError('Nama maksimal 180 karakter.');return;}try{await updateDoc(doc(db,'users',user.uid,'items',item.id),{name});setError('Nama file berhasil diubah.');}catch(e){setError(`Gagal mengubah nama: ${e.message}`)}}
 function startItemLongPress(item){longPressTriggered.current=false;clearTimeout(longPressTimer.current);longPressTimer.current=setTimeout(()=>{longPressTriggered.current=true;setActionItem(item)},550)}
 function cancelItemLongPress(){clearTimeout(longPressTimer.current)}
 function openItemFromCard(item){if(longPressTriggered.current){longPressTriggered.current=false;return;}if(item.category==='note')alert(item.description||'');else if(item.storageProvider==='gdrive'||item.publicId)openPrivateItem(item);else if(item.url)window.open(item.url,'_blank','noopener,noreferrer')}
 async function changeMemberStatus(target,action){if(!isAdmin||!target?.uid)return;const labels={activate:'mengaktifkan',disable:'menonaktifkan',reject:'menolak'};if(!confirm(`Yakin ingin ${labels[action]||'mengubah status'} anggota ${target.email||target.uid}?`))return;setBusy(true);setError('');try{await api('/api/member-status',{method:'POST',body:JSON.stringify({memberUid:target.uid,action})});setError(`Status anggota ${target.email||target.uid} berhasil diperbarui.`);}catch(e){setError(`Gagal mengubah status anggota: ${e.message}`)}finally{setBusy(false)}}
 if(!authReady)return <main className="auth-wrap"><section className="auth-card status-card"><div className="brand-icon"><Shield size={42}/></div><h2>Memuat brankas...</h2><p className="muted">Memulihkan sesi Anda.</p></section></main>;
 if(!user)return <main className="auth-wrap"><section className="auth-card"><div className="brand-icon"><Shield size={46}/></div><h1>AMAN<br/>AJA</h1><p className="muted intro">Brankas digital pribadi untuk menyimpan semua hal penting Anda.</p>{!firebaseReady&&<div className="notice">Hubungkan Firebase terlebih dahulu. Panduan tersedia di README.</div>}<form onSubmit={submitAuth}>{authMode==='register'&&<><label>NAMA LENGKAP</label><div className="field"><Users/><input type="text" placeholder="Nama lengkap anggota" value={fullName} onChange={e=>setFullName(e.target.value)} maxLength="80" required/></div></>}<label>ALAMAT EMAIL</label><div className="field"><Mail/><input type="email" placeholder="nama@email.com" value={email} onChange={e=>setEmail(e.target.value)} required/></div><label>KATA SANDI</label><div className="field"><Lock/><input type={showPass?'text':'password'} placeholder="Minimal 6 karakter" value={password} onChange={e=>setPassword(e.target.value)} minLength="6" required/><button type="button" className="icon-btn" onClick={()=>setShowPass(!showPass)}>{showPass?<EyeOff/>:<Eye/>}</button></div>{authMode==='login'&&<button type="button" className="forgot" onClick={resetPassword}>LUPA PASSWORD?</button>}{error&&<p className="error">{error}</p>}<button className="primary full" disabled={busy}>{busy?'Memproses...':authMode==='login'?'MASUK KE BRANKAS':'DAFTAR Rp50.000'}</button></form><div className="or">KEANGGOTAAN Rp50.000</div><p className="muted small-center">Pendaftaran baru menunggu verifikasi pembayaran dan persetujuan pemilik.</p><button className="switch" onClick={()=>{setAuthMode(authMode==='login'?'register':'login');setError('')}}>{authMode==='login'?'Belum punya akun? Daftar':'Sudah punya akun? Masuk'}</button></section></main>;
 if(!profileLoaded)return <main className="auth-wrap"><section className="auth-card status-card"><h2>Memuat akun...</h2><p className="muted">Memeriksa profil dan status keanggotaan.</p></section></main>;
 if(!profile&&!isAdmin)return <main className="auth-wrap"><section className="auth-card status-card"><h2>Profil akun tidak ditemukan</h2><p className="muted">Data akun belum tersedia di Firestore. Silakan keluar dan hubungi pemilik aplikasi.</p><button className="primary full" onClick={handleLogout}>Keluar</button></section></main>;
 if(profile?.status==='pending'&&!isAdmin)return <main className="auth-wrap"><section className="auth-card status-card"><div className="brand-icon"><Clock size={42}/></div><h1>MENUNGGU<br/>PERSETUJUAN</h1><p className="muted intro">Akun {user.email} sudah terdaftar. Selesaikan pembayaran Rp50.000 dan unggah bukti pembayaran.</p><div className="payment-box"><b>Biaya pendaftaran: Rp50.000</b><p>{PAYMENT_INSTRUCTIONS}</p></div>{profile.paymentProofPublicId?<div className="notice success-notice">Bukti pembayaran sudah dikirim. Menunggu pemeriksaan pemilik.</div>:<label className="upload-btn proof-upload"><UploadCloud/> Unggah Bukti Pembayaran<input type="file" accept="image/*,.pdf" onChange={uploadProof}/></label>}{error&&<p className="error">{error}</p>}<button className="switch" onClick={handleLogout}>Keluar</button></section></main>;
 if(profile?.status==='disabled'&&!isAdmin)return <main className="auth-wrap"><section className="auth-card status-card"><div className="brand-icon"><Ban size={42}/></div><h1>AKUN DINONAKTIFKAN</h1><p className="muted intro">Akses keanggotaan ini sedang dinonaktifkan oleh pemilik AMAN AJA. File Anda tetap tersimpan, tetapi tidak dapat diakses selama akun nonaktif.</p><button className="primary full" onClick={handleLogout}>KELUAR</button></section></main>;
 if(profile?.status==='rejected'&&!isAdmin)return <main className="auth-wrap"><section className="auth-card status-card"><div className="brand-icon"><Ban size={42}/></div><h1>PENDAFTARAN<br/>DITOLAK</h1><p className="muted intro">Pendaftaran akun ini belum disetujui. Silakan hubungi pemilik aplikasi untuk informasi lebih lanjut.</p><button className="primary full" onClick={handleLogout}>KELUAR</button></section></main>;
 if(profile?.status!=='approved'&&!isAdmin)return <main className="auth-wrap"><section className="auth-card status-card"><h2>Status akun belum aktif</h2><p className="muted">Status: {profile?.status||'belum tersedia'}. Silakan keluar dan hubungi pemilik aplikasi jika status ini tidak sesuai.</p><button className="primary full" onClick={handleLogout}>Keluar</button></section></main>;
 const currentFolderData=folders.find(f=>f.id===currentFolder); const currentFolderName=currentFolderData?.name; const isDashboardView=activeView==='vault'&&category==='all'&&!currentFolder; const folderTrail=[]; let trailId=currentFolder; while(trailId){const node=folders.find(f=>f.id===trailId);if(!node)break;folderTrail.unshift(node);trailId=node.parentId||null;} const trailCategory=folderTrail.find(f=>f.category&&f.category!=='all')?.category; const breadcrumbCategory=trailCategory||category; const breadcrumbCategoryName=breadcrumbCategory==='all'?'':(categories.find(c=>c.id===breadcrumbCategory)?.name||''); const breadcrumbParts=['Semua kategori']; if(breadcrumbCategoryName)breadcrumbParts.push(breadcrumbCategoryName); folderTrail.forEach(f=>breadcrumbParts.push(f.name)); const pageTitle=activeView==='members'?'Anggota':(currentFolderName||categories.find(c=>c.id===category)?.name||(isAdmin?'Brankas Pemilik':'Dasbor Utama')); const uploadingCount=uploadQueue.filter(u=>u.status==='waiting'||u.status==='uploading'||u.status==='saving').length; const completedUploadCount=uploadQueue.filter(u=>u.status==='done').length; const uploadProgressPanel=uploadQueue.length>0&&<section className="upload-progress-panel" aria-live="polite"><div className="upload-progress-head"><div><b>{uploadingCount>0?`Mengunggah ${uploadQueue.length} file (${completedUploadCount}/${uploadQueue.length} selesai)`:`Unggahan selesai (${completedUploadCount}/${uploadQueue.length} berhasil)`}</b><p>{uploadingCount>0?'Semua file sedang diproses ke folder & kategori tujuan.':'Anda dapat menutup panel ini.'}</p></div>{uploadingCount===0&&<button type="button" className="upload-progress-close" onClick={()=>setUploadQueue([])} aria-label="Tutup progres unggahan"><X size={16}/></button>}</div><div className="upload-progress-list">{uploadQueue.map(u=><div className="upload-progress-item" key={u.id}><div className="upload-progress-icon"><Icon3D name={u.icon||'document'} size={30}/></div><div className="upload-progress-meta"><div className="upload-progress-row"><b>{u.name}</b><span>{u.status==='error'?'Gagal':u.status==='done'?'Selesai':u.status==='saving'?'Menyimpan...':u.status==='uploading'?`${u.progress}%`:'Menunggu...'}</span></div><small>{formatFileSize(u.size)}{u.error?` · ${u.error}`:''}</small><div className="upload-progress-track"><div className={`upload-progress-fill ${u.status==='done'?'is-done':u.status==='error'?'is-error':''}`} style={{width:`${u.status==='done'||u.status==='saving'?100:u.progress}%`}}/></div></div></div>)}</div></section>;
 const hasCloudinaryMigrationQueue=driveMigrationStats.pending.length>0||driveMigrationStats.failed.length>0||driveMigrationStats.backupRetained.length>0||driveMigrationStats.driveVerified.length>0;
 const driveReconnectBanner=!driveStatus.loading&&driveStatus.configured&&!driveStatus.connected&&<div className="notice drive-alert-banner"><div><b>{driveStatus.reconnectRequired?'Koneksi Google Drive Perlu Dihubungkan Ulang':'Google Drive Pribadi Belum Terhubung'}</b><p>{driveStatus.reconnectReason||'Hubungkan akun Google Drive pribadi Anda satu kali agar file baru otomatis tersimpan di Drive Anda. File lama di Cloudinary tetap dapat dibuka.'}</p></div><button type="button" className="secondary-btn" disabled={driveBusy} onClick={connectGoogleDrive}><HardDrive size={15}/> {driveStatus.reconnectRequired?'Hubungkan Ulang':'Hubungkan Google Drive'}</button></div>;
 const driveConnectionPanel=activeView==='vault'&&<section className="drive-panel" aria-label="Penyimpanan Google Drive Pribadi">
  <div className="drive-panel-head">
   <div className="drive-panel-title">
    <div className={`drive-badge ${driveStatus.connected?'is-connected':driveStatus.reconnectRequired?'is-warning':''}`}>{driveStatus.connected?<CheckCircle2 size={18}/>:driveStatus.reconnectRequired?<AlertTriangle size={18}/>:<HardDrive size={18}/>}</div>
    <div>
     <h3>Penyimpanan Google Drive Pribadi</h3>
     <p>{driveStatus.loading?'Memeriksa status koneksi Google Drive...':!driveStatus.configured?'Integrasi OAuth Google Drive di server belum diaktifkan. Upload dan akses file tetap menggunakan penyimpanan Cloudinary.':driveStatus.connected?`Terhubung ke ${driveStatus.googleEmail||'akun Google Anda'} (izin drive.file, folder aman AMAN AJA).`:driveStatus.reconnectRequired?(driveStatus.reconnectReason||'Token Google Drive kedaluwarsa atau dicabut. Silakan hubungkan ulang.'):'Setiap anggota menyimpan file ke Google Drive pribadinya sendiri. Cukup hubungkan satu kali.'}</p>
    </div>
   </div>
   <div className="drive-panel-actions">
    {driveStatus.configured&&!driveStatus.connected&&<button type="button" className="upload-btn" disabled={driveBusy} onClick={connectGoogleDrive}><HardDrive size={15}/> {driveStatus.reconnectRequired?'Hubungkan Ulang Google Drive':'Hubungkan Google Drive'}</button>}
    {driveStatus.configured&&driveStatus.connected&&<>
     <button type="button" className="secondary-btn" disabled={driveBusy} onClick={()=>refreshDriveStatus(true)}><RefreshCw size={14}/> Periksa Koneksi</button>
     <button type="button" className="secondary-btn drive-disconnect-btn" disabled={driveBusy||migrationRunning} onClick={disconnectGoogleDrive}>Putuskan Koneksi</button>
    </>}
   </div>
  </div>
  {hasCloudinaryMigrationQueue&&<>
   <div className="drive-stats">
    <div className="drive-stat"><small>Tersimpan di Drive</small><b>{driveMigrationStats.driveVerified.length} file</b></div>
    <div className="drive-stat"><small>Belum Dipindahkan</small><b>{driveMigrationStats.pending.length} file</b></div>
    <div className="drive-stat"><small>Gagal Migrasi</small><b>{driveMigrationStats.failed.length} file</b></div>
    <div className="drive-stat"><small>Ukuran Asli → Tersimpan</small><b>{driveMigrationStats.driveVerified.length?`${formatFileSize(driveMigrationStats.originalBytes)} → ${formatFileSize(driveMigrationStats.storedBytes)}`:'0 B'}</b></div>
   </div>
   {(driveMigrationStats.pending.length>0||driveMigrationStats.failed.length>0||driveMigrationStats.backupRetained.length>0)&&<div className="drive-migration-box">
    <label className="drive-backup-check">
     <input type="checkbox" checked={keepCloudinaryBackup} disabled={migrationRunning} onChange={e=>setKeepCloudinaryBackup(e.target.checked)}/>
     <span>Pertahankan file lama di Cloudinary sebagai cadangan selama dan setelah migrasi</span>
    </label>
    {migrationRunning&&migrationInfo&&<div className="drive-migration-progress">
     <div className="upload-progress-row"><b>Memindahkan ({migrationInfo.currentIndex}/{migrationInfo.total}): {migrationInfo.currentName}</b><span>{migrationInfo.okCount} berhasil · {migrationInfo.failCount} gagal</span></div>
     <div className="upload-progress-track"><div className="upload-progress-fill" style={{width:`${Math.round((migrationInfo.currentIndex/Math.max(1,migrationInfo.total))*100)}%`}}/></div>
    </div>}
    <div className="drive-migration-actions">
     {(driveMigrationStats.pending.length>0||driveMigrationStats.failed.length>0)&&<>
      {!migrationRunning?<button type="button" className="secondary-btn" disabled={!driveStatus.connected||driveBusy} onClick={()=>runDriveMigration('single')}>Uji Migrasi 1 File</button>:null}
      {!migrationRunning?<button type="button" className="upload-btn" disabled={!driveStatus.connected||driveBusy} onClick={()=>runDriveMigration('all')}>{driveMigrationStats.failed.length>0&&driveMigrationStats.pending.length===0?'Coba Lagi File Gagal':driveMigrationStats.driveVerified.length>0?'Lanjutkan Migrasi':'Mulai Migrasi ke Drive'}</button>:<button type="button" className="secondary-btn" onClick={()=>{migrationCancelRef.current=true;}}>Hentikan Sementara</button>}
     </>}
     {driveMigrationStats.pending.length===0&&driveMigrationStats.failed.length===0&&driveMigrationStats.backupRetained.length>0&&!keepCloudinaryBackup&&<button type="button" className="secondary-btn drive-disconnect-btn" disabled={driveBusy||migrationRunning} onClick={cleanupCloudinaryBackups}><Trash2 size={14}/> Hapus Cadangan Cloudinary ({driveMigrationStats.backupRetained.length})</button>}
    </div>
    {driveMigrationStats.failed.length>0&&<div className="drive-failed-list">
     <b>Catatan file gagal migrasi (dapat dicoba lagi):</b>
     {driveMigrationStats.failed.slice(0,5).map(item=><small key={item.id}>{item.name}: {item.migrationError||'Gagal memindahkan file.'}</small>)}
    </div>}
   </div>}
  </>}
 </section>;
 return <div className="app-shell"><aside className={`sidebar ${mobileMenu?'open':''}`}><div className="side-brand"><div className="small-shield"><Shield/></div><b>AMAN AJA</b><button className="close-menu" onClick={()=>setMobileMenu(false)}><X/></button></div><div className="side-user"><div className="avatar">{user.email?.[0]?.toUpperCase()}</div><div><b>{isAdmin?'Pemilik Aplikasi':'Akun Saya'}</b><small>{user.email}</small></div></div>{category==='all'&&activeView==='vault'&&<div className="profile-view-toggle"><span>Tampilan kategori</span><div className="view-toggle"><button className={viewMode==='grid'?'selected':''} onClick={()=>setViewMode('grid')} title="Tampilan Grid"><LayoutGrid/></button><button className={viewMode==='list'?'selected':''} onClick={()=>setViewMode('list')} title="Tampilan List"><List/></button></div></div>}<p className="nav-label">MENU BRANKAS</p>{categories.map(c=>{const Icon=c.icon;return <button key={c.id} className={`nav-item ${activeView==='vault'&&category===c.id?'active':''}`} onClick={()=>navigateApp({activeView:'vault',category:c.id,currentFolder:null})}><Icon size={19}/><span>{c.name}</span><small>{counts[c.id]||0}</small></button>})}{isAdmin&&<button className={`nav-item ${activeView==='members'?'active':''}`} onClick={()=>navigateApp({activeView:'members'})}><Users size={19}/><span>Anggota</span><small>{memberUsers.length}</small></button>}<div className="side-bottom"><div className="secure"><Shield/><b>Keamanan Terjamin</b><small>Ruang penyimpanan privat Anda.</small></div><button className="logout" onClick={handleLogout}><LogOut/> Keluar</button></div></aside>
 <main className="main"><header className="topbar"><button className="menu-btn" onClick={()=>setMobileMenu(true)}><Menu/></button><div><b>{pageTitle}</b><small>{activeView==='members'?'Pengelolaan keanggotaan':(category!=='all'||currentFolder)?'Penjelajah file AMAN AJA':'Selamat datang di AMAN AJA'}</small></div><button type="button" className="theme-toggle" onClick={toggleTheme} title={theme==='dark'?'Gunakan mode cerah':'Gunakan mode gelap'} aria-label={theme==='dark'?'Gunakan mode cerah':'Gunakan mode gelap'}>{theme==='dark'?<Sun size={18}/>:<Moon size={18}/>}<span>{theme==='dark'?'Cerah':'Gelap'}</span></button><button type="button" className="global-search-toggle" onClick={()=>{setGlobalSearchOpen(true);setGlobalSearchQuery('')}} title="Cari di seluruh brankas" aria-label="Cari di seluruh brankas"><Search size={19}/></button><div className="top-avatar">{user.email?.[0]?.toUpperCase()}</div></header>{globalSearchOpen&&<div className="global-search-layer" onClick={()=>setGlobalSearchOpen(false)}><section className="global-search-panel" role="dialog" aria-modal="true" aria-label="Pencarian seluruh brankas" onClick={e=>e.stopPropagation()}><div className="global-search-input-wrap"><Search size={20}/><input autoFocus value={globalSearchQuery} onChange={e=>setGlobalSearchQuery(e.target.value)} placeholder="Cari foto, video, dokumen, folder..."/><button type="button" onClick={()=>setGlobalSearchOpen(false)} aria-label="Tutup pencarian"><X size={18}/></button></div>{!globalSearchQuery.trim()?<div className="global-search-hint">Cari nama file atau folder di seluruh brankas Anda.</div>:globalSearchResults.length===0?<div className="global-search-empty">Tidak ada file atau folder bernama “{globalSearchQuery}”.</div>:<div className="global-search-results">{globalSearchResults.map(result=><button type="button" className="global-search-result" key={`${result.type}-${result.id}`} onClick={()=>openGlobalSearchResult(result)}><span className={`global-search-result-icon global-search-icon-3d ${result.type==='folder'?'is-folder':''}`}><Icon3D name={result.type==='folder'?'folder':getItemIconName(result.item)} size={28}/></span><span className="global-search-result-text"><b>{result.name}</b><small>{result.type==='folder'?'Folder':result.detail} · {result.location}</small></span><ChevronRight size={17}/></button>)}</div>}</section></div>}<section className="content">{error&&<div className={`toast-notice ${/gagal|kendala|error|tidak dapat|kedaluwarsa|penuh/i.test(error)?'toast-error':'toast-success'}`} role="status">{error}</div>}
 {activeView==='members'&&isAdmin?<><div className="section-head file-head"><div><h3>Daftar Anggota</h3><p>{memberUsers.length} akun terdaftar · {memberUsers.filter(x=>x.status==='approved').length} aktif · {memberUsers.filter(x=>x.status==='disabled').length} nonaktif · {pendingCount} menunggu.</p></div></div>{memberUsers.length===0?<div className="empty"><Users size={38}/><b>Belum ada anggota terdaftar</b></div>:<div className="file-list">{memberUsers.map(p=>{const statusLabel=p.status==='approved'?'Aktif':p.status==='disabled'?'Nonaktif':p.status==='pending'?'Menunggu persetujuan':p.status==='rejected'?'Ditolak':'Belum lengkap';const statusClass=p.status==='approved'?'member-active':p.status==='disabled'?'member-disabled':p.status==='pending'?'member-pending':'member-rejected';return <article className="file-row admin-row member-row" key={p.uid}><div className="file-type"><Users/></div><div className="file-info"><b>{p.displayName||p.name||p.email||'Anggota tanpa nama'}</b><small>{p.email||'Email tidak tersedia'}</small><small className="presence-label" style={{display:'inline-flex',alignItems:'center',gap:7,fontWeight:700,color:presenceByUid[p.uid]?.status==='online'?'#16a34a':'#98a2b3'}}><span style={{display:'inline-block',width:9,height:9,borderRadius:'50%',background:presenceByUid[p.uid]?.status==='online'?'#22c55e':'#9ca3af',boxShadow:presenceByUid[p.uid]?.status==='online'?'0 0 0 3px #22c55e22':'none'}}/>{!presenceDb?'Online belum dikonfigurasi':presenceByUid[p.uid]?.status==='online'?'Sedang online':'Offline'}</small><small className={`member-status ${statusClass}`}>{statusLabel}</small><small>Biaya pendaftaran Rp50.000 · {p.paymentProofPublicId?'Bukti pembayaran tersedia':'Belum ada bukti pembayaran'}</small>{p.paymentProofPublicId&&<button type="button" onClick={()=>openPaymentProof(p)}>Lihat bukti pembayaran</button>}</div><div className="member-controls">{(p.status==='pending'||p.status==='disabled'||p.status==='rejected')&&<button type="button" className="member-action activate" disabled={busy} onClick={()=>changeMemberStatus(p,'activate')}><Check size={15}/>{p.status==='pending'?'Setujui & Aktifkan':'Aktifkan'}</button>}{p.status==='approved'&&<button type="button" className="member-action deactivate" disabled={busy} onClick={()=>changeMemberStatus(p,'disable')}><Ban size={15}/> Nonaktifkan</button>}{p.status==='pending'&&<button type="button" className="member-action reject" disabled={busy} onClick={()=>changeMemberStatus(p,'reject')}><X size={15}/> Tolak</button>}</div></article>})}</div>}<div className="notice">Hanya pemilik yang dapat melihat status online dan riwayat aktivitas. Anggota nonaktif tidak dapat masuk atau mengakses file, dan file mereka tidak dihapus.</div><div className="section-head file-head" style={{marginTop:28}}><div><h3>Log Aktivitas Masuk & Keluar</h3><p>Riwayat 100 aktivitas terbaru seluruh akun.</p></div></div>{activityLogs.length===0?<div className="empty"><Clock size={34}/><b>Belum ada aktivitas tercatat</b><small>Riwayat login dan logout akan muncul di sini.</small></div>:<div className="file-list">{activityLogs.map(log=><article className="file-row" key={log.id}><div className="file-type">{log.event==='login'?<CheckCircle2 style={{color:'#16a34a'}}/>:<LogOut style={{color:'#64748b'}}/>}</div><div className="file-info"><b>{log.email||log.uid||'Akun'}</b><small>{log.event==='login'?'Masuk ke AMAN AJA':'Keluar dari AMAN AJA'}</small></div><div style={{marginLeft:'auto',textAlign:'right',fontSize:12,color:'var(--muted,#7b8497)'}}>{formatActivityDate(log.createdAt)}</div></article>)}</div>}</>:isDashboardView?<>
 <div className="welcome"><div><span className="eyebrow">BRANKAS DIGITAL PRIBADI</span><h2>Aman tersimpan,<br/><em>tenang setiap saat.</em></h2><p>Kelola file, folder, dan dokumen penting Anda.</p></div><div className="welcome-shield"><Shield size={76}/></div></div>
 {driveConnectionPanel}
 {uploadProgressPanel}
 <div className="section-head"><div><h3>Brankas Anda</h3><p>Pilih kategori untuk membuka isinya.</p></div><div className="dashboard-head-actions"><button type="button" className="secondary-btn" onClick={()=>{setCategory('all');setCurrentFolder(null);setModal('folder')}}><FolderPlus size={17}/> Folder Baru</button><button type="button" className="upload-btn" onClick={()=>setUploadModalOpen(true)}><UploadCloud size={17}/> {uploadingCount>0?`Upload (${uploadingCount})`:'Upload'}</button></div></div>
 <div className={viewMode==='grid'?'category-grid':'category-list'}>{categories.filter(c=>c.id!=='all').map(c=><button className="category-card" key={c.id} onClick={()=>navigateApp({activeView:'vault',category:c.id,currentFolder:null})}><div className={`cat-icon cat-icon-3d ${c.color}`}><Icon3D name={c.id} size={viewMode==='grid'?62:50}/></div><h4>{c.name}</h4><p>{c.id==='photo'?'Simpan foto dan gambar Anda':c.id==='video'?'Koleksi video pribadi':c.id==='document'?'PDF, Word, dan dokumen lain':c.id==='identity'?'KTP, KK, ijazah, dan lainnya':c.id==='link'?'Situs favorit & referensi penting':'Simpan ide, draf, dan memo penting'}</p><div className="card-foot"><b>{counts[c.id]||0} <small>ITEM</small></b><span><ChevronRight/></span></div></button>)}</div>
 {visibleFolders.length>0&&<><div className="section-head file-head"><div><h3>Folder Saya</h3><p>{visibleFolders.length} folder</p></div></div><div className={viewMode==='grid'?'category-grid':'category-list'}>{visibleFolders.map(folder=><article className="category-card folder-category-card" key={folder.id}><button className="folder-category-open" style={{display:'flex',flexDirection:'column',alignItems:'flex-start',gap:0,background:'transparent',border:0,padding:0,width:'100%',textAlign:'left',flex:1,cursor:'pointer'}} onClick={()=>navigateApp({activeView:'vault',category:'all',currentFolder:folder.id})}><div className="cat-icon cat-icon-3d purple"><Icon3D name="folder" size={viewMode==='grid'?62:50}/></div><h4>{folder.name}</h4><p>Folder pribadi</p><div className="card-foot"><b><small>BUKA FOLDER</small></b><span><ChevronRight/></span></div></button><button className="folder-delete" onClick={()=>removeFolder(folder)} title="Hapus folder"><Trash2 size={15}/></button></article>)}</div></>}
 </>:<>
 <div className="folder-breadcrumb category-breadcrumb"><button className="back-folder" onClick={goBackInApp}><ArrowLeft size={16}/> Kembali</button><span>{breadcrumbParts.join(' / ')}</span></div>
 {driveReconnectBanner}
 <div className="explorer-toolbar"><div className="searchbar"><Search/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari nama file atau folder..."/><kbd>⌕</kbd></div><div className="toolbar"><button className="secondary-btn" onClick={()=>setModal('folder')}><FolderPlus size={17}/> Folder Baru</button>{(category==='link'||category==='note')?<button className="upload-btn" onClick={()=>setModal(category)}><Plus size={18}/> Tambah</button>:<button type="button" className="upload-btn" onClick={()=>setUploadModalOpen(true)}><UploadCloud size={18}/> {uploadingCount>0?`Upload (${uploadingCount})`:'Upload'}</button>}<div className="view-toggle"><button className={viewMode==='grid'?'selected':''} onClick={()=>setViewMode('grid')} title="Tampilan ikon"><LayoutGrid/></button><button className={viewMode==='list'?'selected':''} onClick={()=>setViewMode('list')} title="Tampilan daftar"><List/></button></div></div></div>
 {uploadProgressPanel}
 <div className="section-head file-head"><div><h3>{currentFolderName||categories.find(c=>c.id===category)?.name}</h3><p>{visibleFolders.length} folder · {visible.length} file</p></div></div>
 {visibleFolders.length===0&&visible.length===0?<div className="empty"><FolderLock size={38}/><b>Folder ini masih kosong</b><span>Buat folder baru atau upload file untuk memulai.</span></div>:<div className={viewMode==='grid'?'explorer-grid':'file-list explorer-list'}>{visibleFolders.map(folder=><article className="folder-tile" key={folder.id}><button className="folder-open" onClick={()=>navigateApp({activeView:'vault',category,currentFolder:folder.id})}><div className="folder-icon-3d"><Icon3D name="folder" size={viewMode==='grid'?62:44}/></div><b>{folder.name}</b><small>Folder</small></button><button className="folder-delete" onClick={()=>removeFolder(folder)} title="Hapus folder"><Trash2 size={15}/></button></article>)}{visible.map(item=>{const orig=item.originalSize||item.size;const stored=item.storedSize||item.size;const sizeText=orig?(item.compression==='gzip'&&stored&&stored<orig?`${formatFileSize(orig)} → ${formatFileSize(stored)} (Lossless)`:formatFileSize(orig)):(item.url||'File');const providerText=item.storageProvider==='gdrive'?'Drive':(item.publicId?'Cloudinary':'');return <article className={`${viewMode==='grid'?'file-tile':'file-row'} file-entry`} key={item.id} onTouchStart={()=>startItemLongPress(item)} onTouchEnd={cancelItemLongPress} onTouchMove={cancelItemLongPress} onContextMenu={e=>{e.preventDefault();setActionItem(item)}} onClick={()=>openItemFromCard(item)}><PrivateThumbnail item={item}/><div className="file-info"><b>{item.name}</b><small>{sizeText}{providerText?` · ${providerText}`:''}</small><small className="longpress-hint">Tekan lama untuk pilihan</small></div></article>;})}</div>}
 </>}
 <footer>AMAN AJA <span>•</span> Ruang aman untuk hal-hal penting Anda</footer></section></main>
 {actionItem&&<div className="action-backdrop" onClick={()=>setActionItem(null)}><section className="action-sheet" onClick={e=>e.stopPropagation()}><div className="action-sheet-grip"/><b className="action-sheet-title">{actionItem.name}</b><button onClick={()=>{setActionItem(null);openItemFromCard(actionItem)}}><Eye/> Lihat</button><button onClick={()=>{setActionItem(null);copyItem(actionItem)}}><FileText/> Salin</button>{(actionItem.publicId||actionItem.driveFileId)&&<button onClick={()=>{setActionItem(null);openPrivateItem(actionItem,true)}}><Download/> Download</button>}<button onClick={()=>{setActionItem(null);renameItem(actionItem)}}><FileText/> Edit nama</button>{(actionItem.publicId||actionItem.url)&&<button onClick={()=>{setActionItem(null);shareItem(actionItem)}}><Share2/> Bagikan</button>}<button className="danger-action" onClick={()=>{setActionItem(null);removeItem(actionItem)}}><Trash2/> Hapus</button><button className="cancel-action" onClick={()=>setActionItem(null)}>Batal</button></section></div>}
 {uploadModalOpen&&(()=>{const validStaged=stagedFiles.filter(f=>!f.tooLarge);const checkedStaged=validStaged.filter(f=>f.checked);const totalCheckedSize=checkedStaged.reduce((s,f)=>s+f.size,0);const allChecked=validStaged.length>0&&checkedStaged.length===validStaged.length;const targetLabel=currentFolderName?breadcrumbParts.join(' / '):(category==='all'?'Otomatis sesuai jenis file':(categories.find(c=>c.id===category)?.name||'Brankas Anda'));return <div className="modal-backdrop" onClick={closeUploadModal}><section className="modal upload-modal" role="dialog" aria-modal="true" aria-label="Upload Banyak File" onClick={e=>e.stopPropagation()} onDragOver={e=>{e.preventDefault();if(!isDraggingUpload)setIsDraggingUpload(true)}} onDragLeave={e=>{if(e.currentTarget===e.target)setIsDraggingUpload(false)}} onDrop={e=>{e.preventDefault();setIsDraggingUpload(false);addFilesToStaging(e.dataTransfer?.files)}}>
  <button type="button" className="modal-x" onClick={closeUploadModal} aria-label="Tutup"><X/></button>
  <h3>Upload Banyak File</h3>
  <div className="upload-target-badge">Tujuan: <b>{targetLabel}</b></div>
  <div className={`upload-picker-zone ${isDraggingUpload?'is-dragging':''}`}>
   <div className="upload-picker-actions">
    <label htmlFor="aman-pick-media" className="upload-picker-btn is-media">
     <Images size={20}/>
     <span><b>Foto & Video</b><small>Tandai banyak dari galeri</small></span>
    </label>
    <input id="aman-pick-media" className="sr-only-input" type="file" multiple accept="image/*,video/*" onChange={onPickFilesToStage}/>
    <label htmlFor="aman-pick-any" className="upload-picker-btn">
     <UploadCloud size={20}/>
     <span><b>Semua Jenis File</b><small>PDF, dokumen, foto, dll.</small></span>
    </label>
    <input id="aman-pick-any" className="sr-only-input" type="file" multiple onChange={onPickFilesToStage}/>
   </div>
   <p className="upload-drop-hint">Bisa tambah file berkali-kali dari folder berbeda, atau seret & lepas file di sini.</p>
  </div>
  {stagedFiles.length>0&&<>
   <div className="upload-stage-bar">
    <button type="button" className="upload-stage-toggle-all" disabled={!validStaged.length} onClick={()=>toggleAllStagedFiles(!allChecked)}>
     {allChecked?<CheckSquare size={17}/>:<Square size={17}/>}
     <b>{allChecked?'Batal Tandai Semua':'Tandai Semua'}</b>
    </button>
    <span>{checkedStaged.length}/{stagedFiles.length} file · {formatFileSize(totalCheckedSize)}</span>
    <button type="button" className="upload-stage-clear" onClick={clearStagedFiles}>Kosongkan</button>
   </div>
   <div className="upload-stage-list">
    {stagedFiles.map(item=><div key={item.id} className={`upload-stage-item ${item.checked?'is-checked':''} ${item.tooLarge?'is-too-large':''}`} onClick={()=>!item.tooLarge&&toggleStagedFile(item.id)} role="checkbox" aria-checked={item.checked} tabIndex={item.tooLarge?-1:0} onKeyDown={e=>{if(!item.tooLarge&&(e.key===' '||e.key==='Enter')){e.preventDefault();toggleStagedFile(item.id)}}}>
     <span className="upload-stage-check">{item.tooLarge?<Ban size={18}/>:item.checked?<CheckSquare size={20}/>:<Square size={20}/>}</span>
     {item.previewUrl?<img src={item.previewUrl} alt="" className="upload-stage-thumb"/>:<div className="upload-stage-icon"><Icon3D name={item.icon||'document'} size={30}/></div>}
     <div className="upload-stage-info">
      <b>{item.name}</b>
      <small>{formatFileSize(item.size)}{item.tooLarge?' · Melebihi batas 100 MB':''}</small>
     </div>
     <button type="button" className="upload-stage-remove" aria-label={`Hapus ${item.name} dari daftar`} onClick={e=>{e.stopPropagation();removeStagedFile(item.id)}}><X size={15}/></button>
    </div>)}
   </div>
  </>}
  <button type="button" className="primary full upload-submit-btn" disabled={!checkedStaged.length} onClick={startStagedUpload}>
   {checkedStaged.length?`UPLOAD ${checkedStaged.length} FILE TERPILIH`:'PILIH FILE TERLEBIH DAHULU'}
  </button>
 </section></div>})()}
 {mobileMenu&&<div className="scrim" onClick={()=>setMobileMenu(false)}/>} {modal&&<div className="modal-backdrop" onClick={()=>setModal('')}><form className="modal" onSubmit={modal==='folder'?createFolder:addTextItem} onClick={e=>e.stopPropagation()}><button type="button" className="modal-x" onClick={()=>setModal('')}><X/></button><h3>{modal==='folder'?'Buat folder baru':modal==='link'?'Tambah tautan':'Tambah catatan'}</h3>{modal==='folder'?<><label>NAMA FOLDER</label><input value={folderName} onChange={e=>setFolderName(e.target.value)} required placeholder="Contoh: Foto Keluarga" autoFocus/></>:<><label>JUDUL</label><input value={modal==='link'?linkTitle:noteTitle} onChange={e=>modal==='link'?setLinkTitle(e.target.value):setNoteTitle(e.target.value)} required placeholder="Masukkan judul"/>{modal==='link'?<><label>URL TAUTAN</label><input type="url" value={linkUrl} onChange={e=>setLinkUrl(e.target.value)} required placeholder="https://contoh.com"/></>:<><label>ISI CATATAN</label><textarea value={noteBody} onChange={e=>setNoteBody(e.target.value)} rows="5" placeholder="Tulis catatan pribadi..."/></>}</>}<button className="primary full">{modal==='folder'?'Buat Folder':'Simpan'}</button></form></div>}</div>
}
createRoot(document.getElementById('root')).render(<App/>);
