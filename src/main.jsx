import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Shield, Mail, Lock, Search, FileText, Image, Video, Link as LinkIcon, CreditCard, StickyNote, LogOut, Plus, Download, Share2, Trash2, Eye, EyeOff, Menu, X, FolderLock, UploadCloud, ChevronRight, CheckCircle2, Folder, FolderPlus, LayoutGrid, List, ArrowLeft, Users, Check, Ban, Clock, Home, Sun, Moon, HardDrive, ExternalLink, Loader2, AlertCircle, CheckSquare, MoreVertical, Images } from 'lucide-react';
import { auth, db, firebaseReady } from './firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, onAuthStateChanged, signOut } from 'firebase/auth';
import { addDoc, collection, deleteDoc, doc, getDoc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import './style.css';
import { Vault3DIcon, resolveIconKind } from './components/VaultIcons3D';
import { MultiUploadModal } from './components/MultiUploadModal';
import { DriveIntegrationModal } from './components/DriveIntegrationModal';
import { PaymentTopupModal } from './components/PaymentTopupModal';
import { LoadingScreen, resolveGreetingName, loadCachedGreetingName, saveCachedGreetingName, clearCachedGreetingName } from './components/LoadingScreen';
import { sha256Browser, tryLosslessCompressBrowser } from './utils/lossless';
import { createRootNavEntry, isSameNavEntry, normalizeNavEntry, buildHashForNavEntry, parseHashToNavEntry, buildUrlForNavEntry, getParentNavEntry, saveNavRouteToStorage, loadNavRouteFromStorage, saveNavHistoryToStorage, loadNavHistoryFromStorage, resolveStartupNavPlan, clearNavRouteStorage, shouldHandleBackspaceKey, extractFileList, filterDuplicateUploadFiles, resolvePreviewKind } from './utils/vaultNavigation';

const OWNER_UID = 'TdRrSnNluBOJCgnY3aRzBKMNlpZ2';
const ADMIN_UID = import.meta.env.VITE_ADMIN_UID || OWNER_UID;
const PAYMENT_INSTRUCTIONS = import.meta.env.VITE_PAYMENT_INSTRUCTIONS || 'Silakan hubungi pemilik aplikasi untuk memperoleh informasi pembayaran Rp50.000.';
const categories = [
 {id:'all',name:'Semua File',icon:FolderLock,color:'purple'}, {id:'photo',name:'Foto & Gambar',icon:Image,color:'pink'},
 {id:'video',name:'Video',icon:Video,color:'violet'}, {id:'document',name:'Dokumen',icon:FileText,color:'blue'},
 {id:'identity',name:'KTP & Dokumen Penting',icon:CreditCard,color:'amber'}, {id:'link',name:'Koleksi Tautan',icon:LinkIcon,color:'green'}, {id:'note',name:'Catatan Pribadi',icon:StickyNote,color:'orange'}
];
const classify = f => { const t = String(f?.type || '').toLowerCase(); if (t.startsWith('image/')) return 'photo'; if (t.startsWith('video/')) return 'video'; const n = String(f?.name || '').toLowerCase(); if (/\.(png|jpe?g|webp|gif|bmp|svg|heic|avif)$/i.test(n)) return 'photo'; if (/\.(mp4|webm|mov|m4v|mkv|avi)$/i.test(n)) return 'video'; return 'document'; };
function formatActivityDate(value){try{const date=value?.toDate?value.toDate():value instanceof Date?value:null;return date?new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short'}).format(date):'Memproses...'}catch{return 'Waktu tidak tersedia'}}
async function api(path, options={}) { const current=auth.currentUser; if(!current) throw new Error('Sesi masuk berakhir. Silakan masuk kembali.'); const token=await current.getIdToken(); let response; try { response=await fetch(path,{...options,headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`,...options.headers}}); } catch { throw new Error('Tidak dapat menghubungi server Vercel. Periksa koneksi internet dan deployment.'); } const raw=await response.text(); let data={}; try { data=raw?JSON.parse(raw):{}; } catch { data={}; } if(!response.ok) throw new Error(data.error||`Server Vercel gagal (HTTP ${response.status}). Periksa Functions/Runtime Logs pada deployment terbaru.`); if(!data||typeof data!=='object') throw new Error('Respons server tidak valid. Periksa log Vercel.'); return data; }
async function uploadPrivateFile(file, folder) { const signed=await api('/api/cloudinary-signature',{method:'POST',body:JSON.stringify({folder})}); if(!signed.cloudName||!signed.apiKey||!signed.signature||!signed.params) throw new Error('Server tidak mengirim tanda tangan upload yang lengkap. Periksa konfigurasi Vercel.'); const body=new FormData(); Object.entries(signed.params).forEach(([k,v])=>body.append(k,String(v))); body.append('api_key',signed.apiKey); body.append('signature',signed.signature); body.append('file',file); let response; try { response=await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/auto/upload`,{method:'POST',body}); } catch { throw new Error('Koneksi ke Cloudinary terputus. Periksa internet lalu coba lagi.'); } const raw=await response.text(); let result={}; try { result=raw?JSON.parse(raw):{}; } catch { result={}; } if(!response.ok) throw new Error(result.error?.message||`Cloudinary menolak upload (HTTP ${response.status}). Periksa batas ukuran dan pengaturan akun Cloudinary.`); if(!result.public_id) throw new Error('Cloudinary tidak mengembalikan ID file. Upload belum dapat disimpan.'); return result; }
async function uploadPrivateFileWithProgress(file, folder, { onProgress, registerAbort } = {}) {
 const signed = await api('/api/cloudinary-signature', { method: 'POST', body: JSON.stringify({ folder }) });
 if (!signed.cloudName || !signed.apiKey || !signed.signature || !signed.params) throw new Error('Server tidak mengirim tanda tangan upload yang lengkap. Periksa konfigurasi Vercel.');
 const body = new FormData();
 Object.entries(signed.params).forEach(([k, v]) => body.append(k, String(v)));
 body.append('api_key', signed.apiKey);
 body.append('signature', signed.signature);
 body.append('file', file);
 return await new Promise((resolve, reject) => {
  const xhr = new XMLHttpRequest();
  registerAbort?.(() => xhr.abort());
  xhr.open('POST', `https://api.cloudinary.com/v1_1/${signed.cloudName}/auto/upload`);
  xhr.upload.onprogress = (ev) => {
   if (ev.lengthComputable && onProgress) {
    const pct = Math.min(95, Math.max(1, Math.round((ev.loaded / ev.total) * 95)));
    onProgress(pct);
   }
  };
  xhr.onload = () => {
   let result = {};
   try { result = xhr.responseText ? JSON.parse(xhr.responseText) : {}; } catch { result = {}; }
   if (xhr.status < 200 || xhr.status >= 300) {
    reject(new Error(result.error?.message || `Cloudinary menolak upload (HTTP ${xhr.status}). Periksa batas ukuran dan pengaturan akun Cloudinary.`));
    return;
   }
   if (!result.public_id) {
    reject(new Error('Cloudinary tidak mengembalikan ID file. Upload belum dapat disimpan.'));
    return;
   }
   resolve(result);
  };
  xhr.onerror = () => reject(new Error('Koneksi ke Cloudinary terputus. Periksa internet lalu coba lagi.'));
  xhr.onabort = () => reject(Object.assign(new Error('Unggahan dibatalkan.'), { name: 'AbortError' }));
  xhr.send(body);
 });
}
function blobToBase64(blob) {
 return new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => {
   const result = String(reader.result || '');
   const idx = result.indexOf(',');
   resolve(idx >= 0 ? result.slice(idx + 1) : result);
  };
  reader.onerror = () => reject(new Error('Gagal membaca file di browser.'));
  reader.readAsDataURL(blob);
 });
}
// Browser-side SHA-256 and lossless gzip helpers are imported from ./utils/lossless
async function uploadFileToMemberDrive(file, { category, folderId, onProgress, registerAbort } = {}) {
 const current = auth.currentUser;
 if (!current) throw new Error('Sesi masuk berakhir. Silakan masuk kembali.');
 const token = await current.getIdToken();

 if (file.size <= 3 * 1024 * 1024) {
  const dataBase64 = await blobToBase64(file);
  return await new Promise((resolve, reject) => {
   const xhr = new XMLHttpRequest();
   registerAbort?.(() => xhr.abort());
   xhr.open('POST', '/api/drive-upload');
   xhr.setRequestHeader('Content-Type', 'application/json');
   xhr.setRequestHeader('Authorization', `Bearer ${token}`);
   xhr.upload.onprogress = (ev) => {
    if (ev.lengthComputable && onProgress) {
     const pct = Math.min(85, Math.max(5, Math.round((ev.loaded / ev.total) * 85)));
     onProgress(pct);
    }
   };
   xhr.onload = () => {
    let result = {};
    try { result = xhr.responseText ? JSON.parse(xhr.responseText) : {}; } catch { result = {}; }
    if (xhr.status < 200 || xhr.status >= 300) {
     reject(new Error(result.error || `Gagal mengunggah ke Google Drive (HTTP ${xhr.status}).`));
     return;
    }
    resolve(result);
   };
   xhr.onerror = () => reject(new Error('Koneksi ke server terputus saat mengunggah ke Google Drive.'));
   xhr.onabort = () => reject(Object.assign(new Error('Unggahan dibatalkan.'), { name: 'AbortError' }));
   xhr.send(JSON.stringify({
    action: 'upload',
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
    category,
    folderId: folderId || null,
    dataBase64,
   }));
  });
 }

 const { payload, compression, sha256 } = await tryLosslessCompressBrowser(file);
 const driveName = compression === 'gzip' ? `${file.name}.gz` : file.name;
 const driveMime = compression === 'gzip' ? 'application/gzip' : (file.type || 'application/octet-stream');

 const session = await api('/api/drive-upload', {
  method: 'POST',
  body: JSON.stringify({
   action: 'session',
   name: driveName,
   mimeType: driveMime,
   size: payload.size,
  }),
 });

 const driveResult = await new Promise((resolve, reject) => {
  const xhr = new XMLHttpRequest();
  registerAbort?.(() => xhr.abort());
  xhr.open('PUT', session.uploadUrl);
  xhr.setRequestHeader('Content-Type', driveMime);
  xhr.upload.onprogress = (ev) => {
   if (ev.lengthComputable && onProgress) {
    const pct = Math.min(95, Math.max(2, Math.round((ev.loaded / ev.total) * 95)));
    onProgress(pct);
   }
  };
  xhr.onload = () => {
   let parsed = {};
   try { parsed = xhr.responseText ? JSON.parse(xhr.responseText) : {}; } catch { parsed = {}; }
   if (xhr.status < 200 || xhr.status >= 300 || !parsed.id) {
    reject(new Error(parsed.error?.message || `Google Drive menolak unggahan (HTTP ${xhr.status}).`));
    return;
   }
   resolve(parsed);
  };
  xhr.onerror = () => reject(new Error('Koneksi ke Google Drive terputus saat mengunggah.'));
  xhr.onabort = () => reject(Object.assign(new Error('Unggahan dibatalkan.'), { name: 'AbortError' }));
  xhr.send(payload);
 });

 return await api('/api/drive-upload', {
  method: 'POST',
  body: JSON.stringify({
   action: 'complete',
   driveFileId: driveResult.id,
   name: file.name,
   mimeType: file.type || 'application/octet-stream',
   size: file.size,
   originalSize: file.size,
   storedSize: payload.size,
   compression,
   sha256,
   category,
   folderId: folderId || null,
  }),
 });
}
function PrivateThumbnail({item}){
 const [src,setSrc]=useState('');
 const [failed,setFailed]=useState(false);
 useEffect(()=>{let live=true;setSrc('');setFailed(false);if((!item.publicId&&!item.driveFileId)||!String(item.mimeType||'').startsWith('image/'))return;api('/api/file-url',{method:'POST',body:JSON.stringify({itemId:item.id,mode:'preview'})}).then(({url})=>{if(live)setSrc(url)}).catch(()=>{if(live)setFailed(true)});return()=>{live=false}},[item.id,item.publicId,item.driveFileId,item.category]);
 return (src&&!failed)?<img className="private-thumbnail" src={src} alt={item.name} loading="lazy" onError={()=>setFailed(true)}/>:<div className="file-type file-type-3d"><Vault3DIcon kind={resolveIconKind(item)} size={62}/></div>;
}
function App(){
 const [user,setUser]=useState(null),[authReady,setAuthReady]=useState(!auth),[profile,setProfile]=useState(null),[profileLoaded,setProfileLoaded]=useState(false),[authMode,setAuthMode]=useState('login'),[fullName,setFullName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[showPass,setShowPass]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [items,setItems]=useState([]),[itemsLoaded,setItemsLoaded]=useState(false),[folders,setFolders]=useState([]),[memberUsers,setMemberUsers]=useState([]),[activityLogs,setActivityLogs]=useState([]),[category,setCategory]=useState('all'),[activeView,setActiveView]=useState('vault'),[search,setSearch]=useState(''),[mobileMenu,setMobileMenu]=useState(false),[modal,setModal]=useState(''),[folderName,setFolderName]=useState(''),[currentFolder,setCurrentFolder]=useState(null),[viewMode,setViewMode]=useState(()=>{try{return localStorage.getItem('aman-aja-view-mode')==='list'?'list':'grid'}catch{return 'grid'}}),[linkTitle,setLinkTitle]=useState(''),[linkUrl,setLinkUrl]=useState(''),[noteTitle,setNoteTitle]=useState(''),[noteBody,setNoteBody]=useState(''),[actionItem,setActionItem]=useState(null),[globalSearchOpen,setGlobalSearchOpen]=useState(false),[globalSearchQuery,setGlobalSearchQuery]=useState('');
 const [selectionMode,setSelectionMode]=useState(false),[selectedItemIds,setSelectedItemIds]=useState(()=>new Set()),[bulkDeleteBusy,setBulkDeleteBusy]=useState(false);
 const [guestBrowse,setGuestBrowse]=useState(false),[paymentModalOpen,setPaymentModalOpen]=useState(false);
 const [confirmDialog,setConfirmDialog]=useState(null);
 const confirmResolverRef=useRef(null);
 function askConfirm({title='Yakin mau hapus?',message='',confirmLabel='Hapus',cancelLabel='Batal',danger=true}){
  return new Promise(resolve=>{
   if(confirmResolverRef.current)confirmResolverRef.current(false);
   confirmResolverRef.current=resolve;
   setConfirmDialog({title,message,confirmLabel,cancelLabel,danger});
  });
 }
 function closeConfirm(result){
  const resolve=confirmResolverRef.current;
  confirmResolverRef.current=null;
  setConfirmDialog(null);
  if(resolve)resolve(Boolean(result));
 }
 useEffect(()=>{
  if(!confirmDialog)return;
  const onKey=e=>{if(e.key==='Escape')closeConfirm(false);};
  window.addEventListener('keydown',onKey);
  return()=>window.removeEventListener('keydown',onKey);
 },[confirmDialog]);
 useEffect(()=>()=>{if(confirmResolverRef.current){confirmResolverRef.current(false);confirmResolverRef.current=null;}},[]);
 const [uploadQueue,setUploadQueue]=useState([]),[uploadModalOpen,setUploadModalOpen]=useState(false),[uploadBusy,setUploadBusy]=useState(false);
 const uploadQueueRef=useRef([]); const cancelAllRef=useRef(false); const activeAbortRef=useRef(new Map()); const uploadBusyRef=useRef(false);
 const [driveModalOpen,setDriveModalOpen]=useState(false),[driveStatus,setDriveStatus]=useState({configured:true,connected:false,email:null,needsReconnect:false,reconnectReason:null,stats:null}),[driveBusy,setDriveBusy]=useState(false),[migrationData,setMigrationData]=useState(null),[migrationState,setMigrationState]=useState({running:false,paused:false,processed:0,total:0,currentItemId:null,lastMessage:''});
 const migrationPauseRef=useRef(false); const migrationRunningRef=useRef(false); const drivePopupRef=useRef(null); const drivePollRef=useRef(null);
 const [previewItem,setPreviewItem]=useState(null),[previewMeta,setPreviewMeta]=useState({loading:false,url:'',error:''});
 const activePreviewIdRef=useRef(null); const previewItemCacheRef=useRef(new Map()); const itemsRef=useRef([]); const foldersRef=useRef([]); const itemsLoadedRef=useRef(false); const pendingRestorePreviewIdRef=useRef(null); const userUidRef=useRef(null); const selectionModeRef=useRef(false);
 itemsRef.current=items; foldersRef.current=folders; itemsLoadedRef.current=itemsLoaded; migrationRunningRef.current=migrationState.running; userUidRef.current=user?.uid||null; selectionModeRef.current=selectionMode;
 const categoryNames=useMemo(()=>Object.fromEntries(categories.map(c=>[c.id,c.name])),[]);
 const [cachedGreeting]=useState(()=>loadCachedGreetingName());
 const greetingName=useMemo(()=>resolveGreetingName({profile,user,cachedName:user?'':cachedGreeting}),[profile,user,cachedGreeting]);
 useEffect(()=>{if(user&&greetingName)saveCachedGreetingName(greetingName);},[user,greetingName]);
 function updateQueue(updater){const prev=uploadQueueRef.current;const next=typeof updater==='function'?updater(prev):updater;uploadQueueRef.current=next;setUploadQueue(next);}
 const [theme,setTheme]=useState(()=>{try{return localStorage.getItem('aman-aja-theme')==='dark'?'dark':'light'}catch{return 'light'}});
 useEffect(()=>{try{localStorage.setItem('aman-aja-view-mode',viewMode)}catch{}},[viewMode]);
 useEffect(()=>{const root=document.documentElement;root.setAttribute('data-aman-theme',theme);try{localStorage.setItem('aman-aja-theme',theme)}catch{};let metaTheme=document.querySelector('meta[name="theme-color"]');if(!metaTheme){metaTheme=document.createElement('meta');metaTheme.setAttribute('name','theme-color');document.head.appendChild(metaTheme);}metaTheme.setAttribute('content',theme==='dark'?'#0f172a':'#f5f6fb');const styleId='aman-aja-theme-styles';let style=document.getElementById(styleId);if(!style){style=document.createElement('style');style.id=styleId;document.head.appendChild(style);}style.textContent=`html[data-aman-theme=dark],html[data-aman-theme=dark] body,html[data-aman-theme=dark] .app-shell,html[data-aman-theme=dark] .main,html[data-aman-theme=dark] .content{background:#0f172a!important;color:#e7eaf2!important}html[data-aman-theme=dark] .auth-wrap{background:linear-gradient(135deg,#0f172a,#1b2340)!important}html[data-aman-theme=dark] .auth-card,html[data-aman-theme=dark] .sidebar,html[data-aman-theme=dark] .topbar,html[data-aman-theme=dark] .category-card,html[data-aman-theme=dark] .searchbar,html[data-aman-theme=dark] .empty,html[data-aman-theme=dark] .file-list,html[data-aman-theme=dark] .folder-tile,html[data-aman-theme=dark] .file-tile,html[data-aman-theme=dark] .modal,html[data-aman-theme=dark] .action-sheet{background:#192338!important;color:#e7eaf2!important;border-color:#2d3c56!important}html[data-aman-theme=dark] .side-user,html[data-aman-theme=dark] .field,html[data-aman-theme=dark] .searchbar kbd,html[data-aman-theme=dark] .file-row,html[data-aman-theme=dark] .folder-delete,html[data-aman-theme=dark] .action-sheet button,html[data-aman-theme=dark] .modal-x{background:#233049!important;color:#e7eaf2!important;border-color:#364766!important}html[data-aman-theme=dark] .topbar{border-color:#26344c!important;background:#121b2ef2!important}html[data-aman-theme=dark] .nav-item{color:#b6c0d2!important}html[data-aman-theme=dark] .nav-item.active,html[data-aman-theme=dark] .secondary-btn{background:#39316f!important;color:#e2ddff!important}html[data-aman-theme=dark] .nav-label,html[data-aman-theme=dark] .side-user small,html[data-aman-theme=dark] .topbar small,html[data-aman-theme=dark] .section-head p,html[data-aman-theme=dark] .category-card p,html[data-aman-theme=dark] .file-info small,html[data-aman-theme=dark] .folder-open small,html[data-aman-theme=dark] .empty{color:#9fb0c9!important}html[data-aman-theme=dark] .empty b,html[data-aman-theme=dark] .section-head h3,html[data-aman-theme=dark] .category-card h4,html[data-aman-theme=dark] .file-info b,html[data-aman-theme=dark] .folder-open b,html[data-aman-theme=dark] .modal h3,html[data-aman-theme=dark] .action-sheet-title,html[data-aman-theme=dark] .card-foot>b{color:#f1f4fa!important}html[data-aman-theme=dark] .card-foot span{background:#26334c!important;color:#cbd5e1!important}html[data-aman-theme=dark] .folder-delete{color:#f1a7b2!important}html[data-aman-theme=dark] footer{color:#7c8da8!important}html[data-aman-theme=dark] input,html[data-aman-theme=dark] textarea{color:#f1f4fa!important}html[data-aman-theme=dark] .category-breadcrumb{border-color:#2b3a54!important;color:#b6c0d2!important}html[data-aman-theme=dark] .profile-view-toggle,html[data-aman-theme=dark] .view-toggle{background:#233049!important;border-color:#364766!important}html[data-aman-theme=dark] .view-toggle button.selected{background:#3b4968!important;color:#fff!important}html[data-aman-theme=dark] .back-folder{background:#39316f!important;color:#e0dcff!important}html[data-aman-theme=dark] .modal input,html[data-aman-theme=dark] .modal textarea{background:#141e30!important;border-color:#364766!important}html[data-aman-theme=dark] .payment-box{background:#233049!important;border-color:#364766!important}html[data-aman-theme=dark] .payment-box p{color:#c4ccda!important}html[data-aman-theme=dark] .theme-toggle{background:#2c3a52!important;color:#f6d879!important;border-color:#445675!important}html[data-aman-theme=dark] .global-search-panel{background:#192338!important;color:#e7eaf2!important;border-color:#2d3c56!important}html[data-aman-theme=dark] .global-search-input-wrap{border-color:#2d3c56!important;color:#aeb9cc!important}html[data-aman-theme=dark] .global-search-input-wrap input{color:#f1f4fa!important}html[data-aman-theme=dark] .global-search-input-wrap button,html[data-aman-theme=dark] .global-search-result:hover{background:#233049!important;color:#e7eaf2!important}html[data-aman-theme=dark] .global-search-result-text b{color:#f1f4fa!important}html[data-aman-theme=dark] .global-search-result-text small,html[data-aman-theme=dark] .global-search-hint,html[data-aman-theme=dark] .global-search-empty{color:#aeb9cc!important}html[data-aman-theme=dark] .global-search-result-icon{background:#263a58!important;color:#a9c9ff!important}html[data-aman-theme=dark] .global-search-result-icon.is-folder{background:#493c26!important;color:#f2c96f!important}html[data-aman-theme=dark] .global-search-toggle{background:#233049!important;color:#e7eaf2!important;border-color:#364766!important}html[data-aman-theme=dark] .menu-btn{background:#39316f!important;color:#e0dcff!important}html[data-aman-theme=dark] .file-row{border-color:#2a3852!important}html[data-aman-theme=dark] .action-sheet .cancel-action{background:transparent!important;color:#c3cada!important}.theme-toggle{display:inline-flex;align-items:center;justify-content:center;gap:7px;margin-left:auto;padding:9px 12px;border:1px solid #e5e7ef;border-radius:11px;background:#f7f8fc;color:#535d72;font-size:11px;font-weight:700;white-space:nowrap}.theme-toggle svg{width:17px;height:17px}.topbar .top-avatar{margin-left:0}`;},[theme]);
 function toggleTheme(){setTheme(current=>current==='dark'?'light':'dark')}
 const longPressTimer=useRef(null); const longPressTriggered=useRef(false);
 const historyStackRef=useRef([createRootNavEntry()]); const currentStepRef=useRef(0); const pushedDepthRef=useRef(0); const navReady=useRef(false); const handledDriveQueryRef=useRef(false);
 async function fetchPreviewForItem(item){
  if(!item)return;
  previewItemCacheRef.current.set(item.id,item);
  activePreviewIdRef.current=item.id;
  if(item.publicId||item.driveFileId){
   setPreviewMeta({loading:true,url:'',error:''});
   try{
    const {url}=await api('/api/file-url',{method:'POST',body:JSON.stringify({itemId:item.id,mode:'preview'})});
    if(activePreviewIdRef.current===item.id){
     setPreviewMeta({loading:false,url,error:''});
    }
   }catch(e){
    if(activePreviewIdRef.current===item.id){
     setPreviewMeta({loading:false,url:'',error:e.message||'Gagal memuat pratinjau file.'});
    }
   }
  }else{
   setPreviewMeta({loading:false,url:item.url||'',error:''});
  }
 }
 function applyNavSnapshot(rawEntry){
  const entry=normalizeNavEntry(rawEntry);
  setActiveView(entry.activeView);
  setCategory(entry.category);
  setCurrentFolder(entry.currentFolder);
  setSearch('');
  const ov=entry.overlay;
  setMobileMenu(ov?.type==='menu');
  setGlobalSearchOpen(ov?.type==='search');
  if(ov?.type!=='search')setGlobalSearchQuery('');
  setModal(ov?.type==='modal'?(ov.value||''):'');
  setUploadModalOpen(ov?.type==='upload');
  setDriveModalOpen(ov?.type==='drive');
  if(ov?.type!=='select'){
   setSelectionMode(false);
   setSelectedItemIds(new Set());
  }
  if(ov?.type==='action'){
   const found=previewItemCacheRef.current.get(ov.itemId)||itemsRef.current.find(i=>i.id===ov.itemId)||null;
   setActionItem(found);
  }else{
   setActionItem(null);
  }
  if(ov?.type==='preview'){
   const found=previewItemCacheRef.current.get(ov.itemId)||itemsRef.current.find(i=>i.id===ov.itemId)||null;
   if(found){
    pendingRestorePreviewIdRef.current=null;
    setPreviewItem(found);
    if(activePreviewIdRef.current!==found.id){
     fetchPreviewForItem(found);
    }
   }else if(!itemsLoadedRef.current&&ov.itemId){
    pendingRestorePreviewIdRef.current=ov.itemId;
    activePreviewIdRef.current=ov.itemId;
    setPreviewItem(null);
    setPreviewMeta({loading:true,url:'',error:''});
   }else{
    pendingRestorePreviewIdRef.current=null;
    activePreviewIdRef.current=null;
    setPreviewItem(null);
    setPreviewMeta({loading:false,url:'',error:'File tidak ditemukan.'});
   }
  }else{
   pendingRestorePreviewIdRef.current=null;
   activePreviewIdRef.current=null;
   setPreviewItem(null);
   setPreviewMeta({loading:false,url:'',error:''});
  }
 }
 function commitNavSnapshot(rawEntry,{replace=false}={}){
  const target=normalizeNavEntry(rawEntry);
  const idx=currentStepRef.current;
  const current=historyStackRef.current[idx]||createRootNavEntry();
  if(!replace&&isSameNavEntry(current,target)){
   applyNavSnapshot(target);
   return;
  }
  if(userUidRef.current){
   saveNavRouteToStorage(userUidRef.current,target);
  }
  if(replace){
   const nextStack=historyStackRef.current.slice(0,idx+1);
   nextStack[idx]=target;
   historyStackRef.current=nextStack;
   if(userUidRef.current){
    saveNavHistoryToStorage(userUidRef.current,nextStack,idx);
   }
   window.history.replaceState({amanAja:true,step:idx,entry:target},'',buildUrlForNavEntry(target));
   applyNavSnapshot(target);
   return;
  }
  const nextStep=idx+1;
  const nextStack=historyStackRef.current.slice(0,idx+1);
  nextStack.push(target);
  historyStackRef.current=nextStack;
  currentStepRef.current=nextStep;
  pushedDepthRef.current+=1;
  if(userUidRef.current){
   saveNavHistoryToStorage(userUidRef.current,nextStack,nextStep);
  }
  window.history.pushState({amanAja:true,step:nextStep,entry:target},'',buildUrlForNavEntry(target));
  applyNavSnapshot(target);
 }
 function navigateApp(next){
  const idx=currentStepRef.current;
  const current=historyStackRef.current[idx]||createRootNavEntry();
  const replaceCurrentOverlay=current.overlay?.type==='menu'||current.overlay?.type==='search';
  const target=normalizeNavEntry({
   activeView:next.activeView??current.activeView,
   category:next.category??current.category,
   currentFolder:next.currentFolder!==undefined?next.currentFolder:current.currentFolder,
   overlay:null,
  });
  commitNavSnapshot(target,{replace:replaceCurrentOverlay});
 }
 function openOverlay(overlay,{replaceTypes=[]}={}){
  const idx=currentStepRef.current;
  const current=historyStackRef.current[idx]||createRootNavEntry();
  const shouldReplace=Boolean(current.overlay && (current.overlay.type===overlay.type || replaceTypes.includes(current.overlay.type)));
  commitNavSnapshot({...current,overlay},{replace:shouldReplace});
 }
 function closeTopOverlay(expectedType=null){
  const idx=currentStepRef.current;
  const current=historyStackRef.current[idx];
  if(current?.overlay&&(!expectedType||current.overlay.type===expectedType)){
   if(pushedDepthRef.current>0&&idx>0){
    window.history.back();
    return;
   }
   commitNavSnapshot({...current,overlay:null},{replace:true});
   return;
  }
  if(current){
   const cleared={...current,overlay:null};
   historyStackRef.current[idx]=cleared;
   if(userUidRef.current){
    saveNavRouteToStorage(userUidRef.current,cleared);
    saveNavHistoryToStorage(userUidRef.current,historyStackRef.current,idx);
   }
   applyNavSnapshot(cleared);
  }
 }
 function openMobileMenu(){openOverlay({type:'menu'});}
 function openGlobalSearch(){setGlobalSearchQuery('');openOverlay({type:'search'});}
 function openModal(modalType,routeOverrides=null){
  if(routeOverrides){
   const idx=currentStepRef.current;
   const current=historyStackRef.current[idx]||createRootNavEntry();
   const replaceCurrentOverlay=current.overlay?.type==='menu'||current.overlay?.type==='search';
   commitNavSnapshot({...current,...routeOverrides,overlay:{type:'modal',value:modalType}},{replace:replaceCurrentOverlay});
   return;
  }
  openOverlay({type:'modal',value:modalType});
 }
 function openUploadModal(){openOverlay({type:'upload'});}
 function openActionSheet(item){
  if(!item)return;
  previewItemCacheRef.current.set(item.id,item);
  openOverlay({type:'action',itemId:item.id});
 }
 function goBackInApp(){
  if(pushedDepthRef.current>0&&currentStepRef.current>0){
   window.history.back();
   return;
  }
  const current=historyStackRef.current[currentStepRef.current]||createRootNavEntry();
  const parent=getParentNavEntry(current,foldersRef.current);
  if(parent){
   commitNavSnapshot(parent,{replace:true});
   return;
  }
  const root=createRootNavEntry();
  historyStackRef.current=[root];
  currentStepRef.current=0;
  pushedDepthRef.current=0;
  if(userUidRef.current){
   saveNavRouteToStorage(userUidRef.current,root);
   saveNavHistoryToStorage(userUidRef.current,[root],0);
  }
  window.history.replaceState({amanAja:true,step:0,entry:root},'',buildUrlForNavEntry(root));
  applyNavSnapshot(root);
 }
 const isAdmin=!!user && (user.uid===OWNER_UID || (!!ADMIN_UID && user.uid===ADMIN_UID));
 useEffect(()=>{if(!auth){setAuthReady(true);return;}return onAuthStateChanged(auth,nextUser=>{setUser(nextUser);setAuthReady(true);if(nextUser&&db){let sessionId='',newSession=false;try{const key=`aman-aja-session-${nextUser.uid}`;sessionId=sessionStorage.getItem(key)||'';if(!sessionId){newSession=true;sessionId=`${Date.now()}-${Math.random().toString(36).slice(2,9)}`;sessionStorage.setItem(key,sessionId);}}catch{newSession=true;sessionId=`${Date.now()}`;}if(newSession)addDoc(collection(db,'activityLogs'),{uid:nextUser.uid,email:nextUser.email||'',event:'login',sessionId,createdAt:serverTimestamp()}).catch(()=>{});}})},[]);
 const userUid=user?.uid||null;
 useEffect(()=>{
  if(!userUid){
   historyStackRef.current=[createRootNavEntry()];
   currentStepRef.current=0;
   pushedDepthRef.current=0;
   navReady.current=false;
   applyNavSnapshot(createRootNavEntry());
   return;
  }
  if(!navReady.current){
   const plan=resolveStartupNavPlan({
    hash:window.location.hash,
    historyState:window.history.state,
    storedRoute:loadNavRouteFromStorage(userUid),
    storedHistory:loadNavHistoryFromStorage(userUid),
    folders:foldersRef.current,
   });
   historyStackRef.current=plan.stack;
   currentStepRef.current=plan.step;
   pushedDepthRef.current=plan.pushedDepth;
   const keepSearch=window.location.search||'';
   const pathname=window.location.pathname||'/';
   if(plan.mode==='seed'&&plan.stack.length>1){
    window.history.replaceState(
     {amanAja:true,step:0,entry:plan.stack[0]},
     '',
     buildUrlForNavEntry(plan.stack[0],{pathname,search:''})
    );
    for(let i=1;i<plan.stack.length;i++){
     window.history.pushState(
      {amanAja:true,step:i,entry:plan.stack[i]},
      '',
      buildUrlForNavEntry(plan.stack[i],{pathname,search:i===plan.stack.length-1?keepSearch:''})
     );
    }
   }else{
    window.history.replaceState(
     {amanAja:true,step:plan.step,entry:plan.initial},
     '',
     buildUrlForNavEntry(plan.initial,{pathname,search:keepSearch})
    );
   }
   saveNavRouteToStorage(userUid,plan.initial);
   saveNavHistoryToStorage(userUid,plan.stack,plan.step);
   applyNavSnapshot(plan.initial);
   navReady.current=true;
  }
  const onPop=(event)=>{
   const prevStep=currentStepRef.current;
   const prevEntry=historyStackRef.current[prevStep]||createRootNavEntry();
   const isOurs=event?.state?.amanAja===true;
   const stateStep=isOurs&&typeof event.state.step==='number'&&event.state.step>=0?event.state.step:null;
   const stateEntry=isOurs&&event.state.entry&&typeof event.state.entry==='object'?normalizeNavEntry(event.state.entry):null;

   if(!isOurs&&event?.state===null){
    const fromHash=parseHashToNavEntry(window.location.hash);
    if(fromHash&&!isSameNavEntry(prevEntry,fromHash)){
     const nextStep=prevStep+1;
     const nextStack=historyStackRef.current.slice(0,prevStep+1);
     nextStack.push(fromHash);
     historyStackRef.current=nextStack;
     currentStepRef.current=nextStep;
     pushedDepthRef.current+=1;
     window.history.replaceState({amanAja:true,step:nextStep,entry:fromHash},'',buildUrlForNavEntry(fromHash));
     saveNavRouteToStorage(userUid,fromHash);
     saveNavHistoryToStorage(userUid,nextStack,nextStep);
     applyNavSnapshot(fromHash);
     return;
    }
   }

   let targetStep;
   if(stateStep!==null&&(stateStep<historyStackRef.current.length||stateEntry)){
    pushedDepthRef.current=Math.max(0,pushedDepthRef.current+(stateStep-prevStep));
    targetStep=stateStep;
   }else{
    pushedDepthRef.current=Math.max(0,pushedDepthRef.current-1);
    targetStep=Math.max(0,prevStep-1);
   }
   currentStepRef.current=targetStep;
   const target=normalizeNavEntry(
    stateEntry||historyStackRef.current[targetStep]||parseHashToNavEntry(window.location.hash)||createRootNavEntry()
   );
   if(targetStep>=historyStackRef.current.length){
    while(historyStackRef.current.length<targetStep){
     historyStackRef.current.push(createRootNavEntry());
    }
    historyStackRef.current.push(target);
   }else{
    historyStackRef.current[targetStep]=target;
   }
   saveNavRouteToStorage(userUid,target);
   saveNavHistoryToStorage(userUid,historyStackRef.current,targetStep);
   if(targetStep<prevStep&&targetStep>0&&isSameNavEntry(prevEntry,target)){
    window.history.back();
    return;
   }
   applyNavSnapshot(target);
  };
  const onHashChange=()=>{
   if(window.history.state?.amanAja===true)return;
   const parsed=parseHashToNavEntry(window.location.hash);
   if(!parsed)return;
   const idx=currentStepRef.current;
   const current=historyStackRef.current[idx];
   if(current&&isSameNavEntry(current,parsed))return;
   const nextStep=idx+1;
   const nextStack=historyStackRef.current.slice(0,idx+1);
   nextStack.push(parsed);
   historyStackRef.current=nextStack;
   currentStepRef.current=nextStep;
   pushedDepthRef.current+=1;
   window.history.replaceState({amanAja:true,step:nextStep,entry:parsed},'',buildUrlForNavEntry(parsed));
   saveNavRouteToStorage(userUid,parsed);
   saveNavHistoryToStorage(userUid,nextStack,nextStep);
   applyNavSnapshot(parsed);
  };
  window.addEventListener('popstate',onPop);
  window.addEventListener('hashchange',onHashChange);
  return()=>{
   window.removeEventListener('popstate',onPop);
   window.removeEventListener('hashchange',onHashChange);
  };
 },[userUid]);
 useEffect(()=>{
  if(!user||(profile?.status!=='approved'&&!isAdmin))return;
  const onKeyDown=(e)=>{
   const current=historyStackRef.current[currentStepRef.current];
   if(e.key==='Escape'&&current?.overlay){
    if(current.overlay.type==='upload'&&uploadBusyRef.current)return;
    if(current.overlay.type==='drive'&&migrationRunningRef.current)return;
    e.preventDefault();
    closeTopOverlay();
    return;
   }
   if(shouldHandleBackspaceKey(e,document.activeElement)){
    const parent=getParentNavEntry(current||createRootNavEntry(),foldersRef.current);
    if(pushedDepthRef.current>0||parent){
     e.preventDefault();
     goBackInApp();
    }
   }
  };
  window.addEventListener('keydown',onKeyDown);
  return()=>window.removeEventListener('keydown',onKeyDown);
 },[user,profile?.status,isAdmin]);
 useEffect(()=>{if(!error)return;const timer=setTimeout(()=>setError(''),4500);return()=>clearTimeout(timer)},[error]);
 useEffect(()=>{if(!user||!db){setProfile(null);setProfileLoaded(false);return;}setProfileLoaded(false);return onSnapshot(doc(db,'users',user.uid),s=>{if(s.exists()){const data=s.data();if(isAdmin&&data.status!=='approved'){setProfile({...data,status:'approved'});setProfileLoaded(true);updateDoc(doc(db,'users',user.uid),{status:'approved'}).catch(e=>setError(`Status profil pemilik gagal diperbaiki: ${e.message}`));}else{setProfile(data);setProfileLoaded(true);}}else if(isAdmin){const ownerProfile={displayName:'Pemilik AMAN AJA',email:user.email||'',status:'approved',createdAt:serverTimestamp()};setProfile(ownerProfile);setProfileLoaded(true);setDoc(doc(db,'users',user.uid),ownerProfile,{merge:true}).catch(e=>setError(`Profil pemilik belum dapat dibuat: ${e.message}`));}else{setProfile(null);setProfileLoaded(true);}},e=>{setProfileLoaded(true);setError(`Gagal membaca profil akun: ${e.message}`)});},[user,isAdmin]);
 useEffect(()=>{if(!user||!db||(profile?.status!=='approved'&&!isAdmin)){setItems([]);setItemsLoaded(false);return;}setItemsLoaded(false);const q=query(collection(db,'users',user.uid,'items'),orderBy('createdAt','desc'));return onSnapshot(q,s=>{setItems(s.docs.map(d=>({id:d.id,...d.data()})));setItemsLoaded(true);},e=>{setItemsLoaded(true);setError(`Gagal membaca file: ${e.message}`)});},[user,profile?.status,isAdmin]);
 useEffect(()=>{
  if(!itemsLoaded||!pendingRestorePreviewIdRef.current)return;
  const targetId=pendingRestorePreviewIdRef.current;
  const found=items.find(i=>i.id===targetId)||null;
  pendingRestorePreviewIdRef.current=null;
  if(found){
   setPreviewItem(found);
   fetchPreviewForItem(found);
  }else{
   const current=historyStackRef.current[currentStepRef.current]||createRootNavEntry();
   if(current.overlay?.type==='preview'&&current.overlay.itemId===targetId){
    commitNavSnapshot({...current,overlay:null},{replace:true});
   }
  }
 },[itemsLoaded,items]);
 async function refreshDriveStatus(){if(!user||(profile?.status!=='approved'&&!isAdmin))return null;try{const data=await api('/api/drive-status',{method:'GET'});setDriveStatus(data);return data;}catch{return null;}}
 async function refreshMigrationList(){if(!user||(profile?.status!=='approved'&&!isAdmin))return null;try{const data=await api('/api/drive-migrate',{method:'POST',body:JSON.stringify({action:'list'})});setMigrationData(data);return data;}catch(e){setError(e.message);return null;}}
 useEffect(()=>{if(!user||(profile?.status!=='approved'&&!isAdmin)){setDriveStatus({configured:true,connected:false,email:null,needsReconnect:false,reconnectReason:null,stats:null});setMigrationData(null);return;}refreshDriveStatus();},[user,profile?.status,isAdmin]);
 useEffect(()=>{
  if(!user||(profile?.status!=='approved'&&!isAdmin)||handledDriveQueryRef.current)return;
  const params=new URLSearchParams(window.location.search);
  const oauthOutcome=params.get('drive_oauth');
  if(!oauthOutcome)return;
  handledDriveQueryRef.current=true;
  const oauthEmail=params.get('email')||'';
  const oauthErr=params.get('error')||'';
  const currentEntry=historyStackRef.current[currentStepRef.current]||createRootNavEntry();
  const basePath=window.location.pathname||'/';
  window.history.replaceState({amanAja:true,step:currentStepRef.current,entry:currentEntry},'',`${basePath}${buildHashForNavEntry(currentEntry)}`);
  if(oauthOutcome==='success'){
   setError(`Google Drive${oauthEmail?` (${oauthEmail})`:''} berhasil terhubung.`);
   refreshDriveStatus();
  }else{
   setError(oauthErr||'Gagal menghubungkan Google Drive.');
  }
 },[user,profile?.status,isAdmin]);
 useEffect(()=>{const onMsg=(event)=>{if(event.origin!==window.location.origin)return;const msg=event.data;if(!msg||typeof msg!=='object')return;if(msg.type==='AMAN_DRIVE_OAUTH_SUCCESS'){if(drivePollRef.current){clearInterval(drivePollRef.current);drivePollRef.current=null;}setDriveBusy(false);setError(`Google Drive (${msg.email||'Akun Google'}) berhasil terhubung.`);refreshDriveStatus().then(()=>{if(historyStackRef.current[currentStepRef.current]?.overlay?.type==='drive')refreshMigrationList();});}else if(msg.type==='AMAN_DRIVE_OAUTH_ERROR'){if(drivePollRef.current){clearInterval(drivePollRef.current);drivePollRef.current=null;}setDriveBusy(false);setError(msg.error||'Gagal menghubungkan Google Drive.');}};window.addEventListener('message',onMsg);return()=>{window.removeEventListener('message',onMsg);if(drivePollRef.current){clearInterval(drivePollRef.current);drivePollRef.current=null;}};},[user,profile?.status,isAdmin]);
 useEffect(()=>{if(!user||!db||(profile?.status!=='approved'&&!isAdmin)){setFolders([]);return;}return onSnapshot(query(collection(db,'users',user.uid,'folders'),orderBy('createdAt','asc')),s=>setFolders(s.docs.map(d=>({id:d.id,...d.data()}))),e=>setError(`Gagal membaca folder: ${e.message}`));},[user,profile?.status,isAdmin]);
 useEffect(()=>{if(!isAdmin||!db){setMemberUsers([]);return;}return onSnapshot(collection(db,'users'),s=>setMemberUsers(s.docs.filter(d=>d.id!==user.uid).map(d=>({uid:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.toMillis?.()||0)-(a.createdAt?.toMillis?.()||0))),e=>setError(`Gagal memuat daftar anggota: ${e.message}`));},[isAdmin]);
 useEffect(()=>{if(!isAdmin||!db){setActivityLogs([]);return;}return onSnapshot(query(collection(db,'activityLogs'),orderBy('createdAt','desc'),limit(100)),snap=>setActivityLogs(snap.docs.map(d=>({id:d.id,...d.data()}))),e=>setError(`Gagal memuat log aktivitas: ${e.message}`));},[isAdmin]);
 async function handleLogout(){try{if(user&&db)await addDoc(collection(db,'activityLogs'),{uid:user.uid,email:user.email||'',event:'logout',sessionId:(()=>{try{return sessionStorage.getItem(`aman-aja-session-${user.uid}`)||''}catch{return ''}})(),createdAt:serverTimestamp()});}catch(e){console.warn('Pencatatan keluar:',e)}finally{clearNavRouteStorage(user?.uid);clearCachedGreetingName();setGuestBrowse(false);setPaymentModalOpen(false);pushedDepthRef.current=0;try{sessionStorage.removeItem(`aman-aja-session-${user?.uid}`)}catch{};window.history.replaceState(null,'',window.location.pathname||'/');await signOut(auth)}}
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
 function openGlobalSearchResult(result){
  setGlobalSearchQuery('');
  setSearch('');
  navigateApp({activeView:'vault',category:result.category||'all',currentFolder:result.folderId||null});
 }

 async function submitAuth(e){e.preventDefault();setError('');setBusy(true);try{if(!firebaseReady)throw Error('Firebase belum dikonfigurasi. Isi file .env.local terlebih dahulu.');if(authMode==='register'){if(!fullName.trim())throw Error('Nama lengkap wajib diisi.');const cred=await createUserWithEmailAndPassword(auth,email.trim(),password);await setDoc(doc(db,'users',cred.user.uid),{displayName:fullName.trim(),email:email.trim(),status:'pending',createdAt:serverTimestamp(),paymentAmount:50000});}else await signInWithEmailAndPassword(auth,email,password);}catch(err){setError(err.message.replace('Firebase: ',''));}finally{setBusy(false)}}
 async function resetPassword(){setError('');if(!email)return setError('Masukkan alamat email akun Anda terlebih dahulu.');if(!firebaseReady)return setError('Layanan Firebase belum dikonfigurasi.');setBusy(true);try{await sendPasswordResetEmail(auth,email.trim());setError('Link untuk membuat password baru telah dikirim ke email Anda. Periksa kotak masuk dan folder Spam.');}catch(e){setError(e.code==='auth/user-not-found'?'Email tersebut belum terdaftar.':e.code==='auth/invalid-email'?'Format email tidak valid.':'Gagal mengirim email reset. Coba lagi beberapa saat.')}finally{setBusy(false)}}
 function enqueueFileList(rawFiles){
  const list=extractFileList(rawFiles);
  if(!list.length)return;
  setError('');
  const targetFolderId=currentFolder||null;
  const {accepted,skippedDuplicate}=filterDuplicateUploadFiles(list,uploadQueueRef.current,itemsRef.current,targetFolderId);
  if(!accepted.length){
   setError(skippedDuplicate>0?`${skippedDuplicate} file dilewati karena sudah ada di folder ini atau dalam antrean.`:'Tidak ada file baru yang ditambahkan.');
   openUploadModal();
   return;
  }
  const activeCategory=foldersRef.current.find(f=>f.id===targetFolderId)?.category||category;
  const batchStamp=Date.now();
  const newEntries=accepted.map((file,index)=>{
   const mimeType=String(file.type||'');
   const safeExt=mimeType.startsWith('image/')?(mimeType.split('/')[1]||'jpg').replace(/[^a-z0-9]/gi,'').slice(0,5):mimeType.startsWith('video/')?(mimeType.split('/')[1]||'mp4').replace(/[^a-z0-9]/gi,'').slice(0,5):'bin';
   const rawName=String(file.name||'').trim();
   const fileName=rawName||`${mimeType.startsWith('video/')?'video':mimeType.startsWith('image/')?'foto':'file'}-${batchStamp}-${index+1}.${safeExt}`;
   const fileSize=Number(file.size||0);
   return {
    id:`${batchStamp}-${index}-${Math.random().toString(36).slice(2,8)}`,
    file,
    name:fileName,
    size:fileSize,
    mimeType,
    category:activeCategory==='all'?classify({type:mimeType,name:fileName}):activeCategory,
    folderId:targetFolderId,
    selected:true,
    status:fileSize>100*1024*1024?'error':'queued',
    progress:0,
    error:fileSize>100*1024*1024?'Melebihi batas 100 MB':'',
   };
  });
  updateQueue(prev=>[...prev.filter(item=>item.status!=='success'),...newEntries]);
  if(skippedDuplicate>0){
   setError(`${newEntries.length} file masuk antrean (${skippedDuplicate} duplikat dilewati).`);
  }else if(newEntries.length>1){
   setError(`${newEntries.length} file ditambahkan ke antrean unggah.`);
  }
  openUploadModal();
 }
 function enqueueUploadFiles(e){
  const input=e?.currentTarget||e?.target||null;
  const files=extractFileList(input?.files);
  if(files.length){
   enqueueFileList(files);
  }
  if(input){
   setTimeout(()=>{try{input.value='';}catch{}},0);
  }
 }
 function toggleUploadSelectItem(id){if(uploadBusyRef.current)return;updateQueue(prev=>prev.map(item=>item.id===id&&item.status==='queued'?{...item,selected:item.selected===false}:item));}
 function toggleUploadSelectAll(){if(uploadBusyRef.current)return;updateQueue(prev=>{const queued=prev.filter(item=>item.status==='queued');const allSelected=queued.length>0&&queued.every(item=>item.selected!==false);return prev.map(item=>item.status==='queued'?{...item,selected:!allSelected}:item);});}
 async function processUploadQueue(targetIds=null){if(uploadBusyRef.current)return;uploadBusyRef.current=true;cancelAllRef.current=false;setError('');setUploadBusy(true);let success=0,failed=0;const useDrive=Boolean(driveStatus?.connected&&!driveStatus?.needsReconnect);try{const snapshot=uploadQueueRef.current;const queueIds=targetIds?targetIds:snapshot.filter(item=>item.status==='queued'&&item.selected!==false).map(item=>item.id);for(const id of queueIds){const currentItem=uploadQueueRef.current.find(item=>item.id===id);if(!currentItem||currentItem.status!=='queued')continue;if(cancelAllRef.current){updateQueue(prev=>prev.map(item=>item.id===id&&item.status==='queued'?{...item,status:'cancelled',progress:0}:item));continue;}if(currentItem.size>100*1024*1024){failed++;updateQueue(prev=>prev.map(item=>item.id===id?{...item,status:'error',progress:0,error:'Melebihi batas 100 MB'}:item));continue;}updateQueue(prev=>prev.map(item=>item.id===id?{...item,status:'uploading',progress:2,error:''}:item));try{if(useDrive){const driveRes=await uploadFileToMemberDrive(currentItem.file,{category:currentItem.category,folderId:currentItem.folderId,onProgress:(pct)=>updateQueue(prev=>prev.map(item=>item.id===id&&item.status==='uploading'?{...item,progress:pct}:item)),registerAbort:(abortFn)=>activeAbortRef.current.set(id,abortFn)});activeAbortRef.current.delete(id);success++;updateQueue(prev=>prev.map(item=>item.id===id?{...item,status:'success',progress:100,error:'',storageProvider:'google-drive',bytesSaved:driveRes.bytesSaved||0,sha256:driveRes.sha256||null}:item));}else{const result=await uploadPrivateFileWithProgress(currentItem.file,`users/${user.uid}`,{onProgress:(pct)=>updateQueue(prev=>prev.map(item=>item.id===id&&item.status==='uploading'?{...item,progress:pct}:item)),registerAbort:(abortFn)=>activeAbortRef.current.set(id,abortFn)});activeAbortRef.current.delete(id);updateQueue(prev=>prev.map(item=>item.id===id?{...item,status:'saving',progress:98}:item));await addDoc(collection(db,'users',user.uid,'items'),{name:currentItem.name,category:currentItem.category,publicId:result.public_id,resourceType:result.resource_type,format:result.format||'',version:result.version||null,assetType:'authenticated',mimeType:currentItem.mimeType,size:currentItem.size,folderId:currentItem.folderId||null,createdAt:serverTimestamp()});success++;updateQueue(prev=>prev.map(item=>item.id===id?{...item,status:'success',progress:100,error:'',storageProvider:'cloudinary'}:item));}}catch(err){activeAbortRef.current.delete(id);if(err?.name==='AbortError'){updateQueue(prev=>prev.map(item=>item.id===id?{...item,status:'cancelled',progress:0,error:''}:item));}else{failed++;updateQueue(prev=>prev.map(item=>item.id===id?{...item,status:'error',progress:0,error:err?.message||'Gagal mengunggah file.'}:item));if(/dicabut|kedaluwarsa|hubungkan kembali/i.test(err?.message||'')){refreshDriveStatus();}}}}if(success>0||failed>0){setError(failed?`${success} file berhasil, ${failed} gagal diunggah.`:`${success} file berhasil diunggah${useDrive?' ke Google Drive':''}.`);if(useDrive)refreshDriveStatus();}}finally{uploadBusyRef.current=false;setUploadBusy(false);}}
 function cancelQueuedItem(id){const target=uploadQueueRef.current.find(item=>item.id===id);if(!target)return;if(target.status==='uploading'){activeAbortRef.current.get(id)?.();return;}if(target.status==='queued'){if(!uploadBusyRef.current){updateQueue(prev=>prev.filter(item=>item.id!==id));}else{updateQueue(prev=>prev.map(item=>item.id===id?{...item,status:'cancelled',progress:0}:item));}}}
 function cancelAllUploads(){cancelAllRef.current=true;activeAbortRef.current.forEach(abortFn=>{try{abortFn()}catch{}});activeAbortRef.current.clear();updateQueue(prev=>prev.map(item=>(item.status==='queued'||item.status==='uploading')?{...item,status:'cancelled',progress:0}:item));}
 function retryQueuedItem(id){if(uploadBusyRef.current)return;updateQueue(prev=>prev.map(item=>item.id===id?{...item,selected:true,status:'queued',progress:0,error:''}:item));setTimeout(()=>processUploadQueue([id]),0);}
 function retryAllFailed(){if(uploadBusyRef.current)return;const retryIds=uploadQueueRef.current.filter(item=>item.status==='error'||item.status==='cancelled').map(item=>item.id);if(!retryIds.length)return;updateQueue(prev=>prev.map(item=>retryIds.includes(item.id)?{...item,selected:true,status:'queued',progress:0,error:''}:item));setTimeout(()=>processUploadQueue(retryIds),0);}
 function clearFinishedUploads(){if(uploadBusyRef.current)return;updateQueue(prev=>prev.filter(item=>item.status!=='success'));}
 async function openDriveManager(){openOverlay({type:'drive'},{replaceTypes:['menu']});setDriveBusy(true);try{await refreshDriveStatus();await refreshMigrationList();}finally{setDriveBusy(false);}}
 async function connectGoogleDrive(forceConsent=false){
  if(driveBusy)return;
  const shouldForce=forceConsent===true;
  setError('');
  setDriveBusy(true);
  const popup=window.open('about:blank','aman_drive_oauth','width=560,height=680');
  try{
   const {url}=await api('/api/drive-oauth-start',{method:'POST',body:JSON.stringify({forceConsent:shouldForce})});
   if(!popup||popup.closed||typeof popup.closed==='undefined'){
    window.location.assign(url);
    return;
   }
   drivePopupRef.current=popup;
   popup.location.href=url;
   if(drivePollRef.current)clearInterval(drivePollRef.current);
   drivePollRef.current=setInterval(()=>{
    if(popup.closed){
     clearInterval(drivePollRef.current);
     drivePollRef.current=null;
     setDriveBusy(false);
     refreshDriveStatus().then(()=>{
      if(historyStackRef.current[currentStepRef.current]?.overlay?.type==='drive')refreshMigrationList();
     });
    }
   },500);
  }catch(e){
   try{popup?.close();}catch{}
   setDriveBusy(false);
   setError(e.message);
  }
 }
 function handleDriveTrigger(){
  if(driveBusy)return;
  if(!driveStatus.connected||driveStatus.needsReconnect){
   connectGoogleDrive(Boolean(driveStatus.needsReconnect));
   return;
  }
  openDriveManager();
 }
 async function disconnectGoogleDrive(){if(!confirm('Putuskan koneksi Google Drive pribadi? File yang sudah ada di Google Drive maupun cadangan Cloudinary tidak akan dihapus.'))return;setDriveBusy(true);try{const data=await api('/api/drive-status',{method:'POST',body:JSON.stringify({action:'disconnect'})});setDriveStatus(data);setError('Koneksi Google Drive diputuskan. File Anda tetap aman.');}catch(e){setError(e.message);}finally{setDriveBusy(false);}}
 async function runMigrationIds(itemIds,{isTest=false}={}){if(migrationState.running||!itemIds.length)return;migrationPauseRef.current=false;setMigrationState({running:true,paused:false,processed:0,total:itemIds.length,currentItemId:null,lastMessage:''});let ok=0,fail=0,savedBytes=0,lastSha='';try{for(let i=0;i<itemIds.length;i++){if(migrationPauseRef.current){setMigrationState(s=>({...s,running:false,paused:true,currentItemId:null,lastMessage:`Migrasi dijeda (${ok} berhasil, ${fail} gagal). Tekan Lanjutkan Migrasi kapan saja.`}));break;}const id=itemIds[i];setMigrationState(s=>({...s,currentItemId:id}));try{const res=await api('/api/drive-migrate',{method:'POST',body:JSON.stringify({action:'migrate-one',itemId:id})});ok++;savedBytes+=Number(res.bytesSaved||0);lastSha=res.sha256||'';}catch{fail++;}setMigrationState(s=>({...s,processed:i+1}));await refreshMigrationList();}if(!migrationPauseRef.current){const msg=isTest?(ok>0?`Uji migrasi 1 file berhasil! SHA-256: ${lastSha.slice(0,16)}… · Hemat ${savedBytes} byte.`:'Uji migrasi 1 file gagal. Periksa pesan error pada file.'):`Migrasi selesai: ${ok} berhasil, ${fail} gagal. Cadangan Cloudinary tetap aman.`;setMigrationState(s=>({...s,running:false,paused:false,currentItemId:null,lastMessage:msg}));setError(msg);}await refreshDriveStatus();}catch(e){setMigrationState(s=>({...s,running:false,currentItemId:null,lastMessage:e.message}));setError(e.message);}}
 async function handleTestOneMigration(){const pendingItem=(migrationData?.items||[]).find(x=>x.migrationStatus==='pending');if(!pendingItem)return setError('Tidak ada file Cloudinary yang menunggu migrasi.');await runMigrationIds([pendingItem.id],{isTest:true});}
 async function handleStartOrResumeMigration(){const pendingIds=(migrationData?.items||[]).filter(x=>x.migrationStatus==='pending').map(x=>x.id);if(!pendingIds.length)return setError('Semua file Cloudinary sudah dimigrasi.');await runMigrationIds(pendingIds);}
 function handlePauseMigration(){migrationPauseRef.current=true;}
 async function handleRetryFailedMigration(){const failedIds=(migrationData?.items||[]).filter(x=>x.migrationStatus==='failed').map(x=>x.id);if(!failedIds.length)return;await runMigrationIds(failedIds);}
 async function handleMigrateSingleItem(itemId){await runMigrationIds([itemId],{isTest:true});}
 async function uploadProofFile(file){if(!file)return;if(file.size>10*1024*1024)throw new Error('Bukti pembayaran maksimal 10 MB.');if(!user)throw new Error('Silakan masuk atau daftar akun terlebih dahulu untuk menyimpan bukti ke sistem.');const result=await uploadPrivateFile(file,`payment-proofs/${user.uid}`);await updateDoc(doc(db,'users',user.uid),{paymentProofPublicId:result.public_id,paymentProofResourceType:result.resource_type,paymentProofFormat:result.format||'',paymentSubmittedAt:serverTimestamp()});}
 async function uploadProof(e){const file=e.target.files?.[0];if(!file)return;try{await uploadProofFile(file);}catch(err){setError(err.message)}e.target.value=''}
 async function openPrivateItem(item,download=false){if(!download){openInAppPreview(item);return;}try{const {url}=await api('/api/file-url',{method:'POST',body:JSON.stringify({itemId:item.id,mode:'download'})});const a=document.createElement('a');a.href=url;if(!url.startsWith('/')){a.target='_blank';a.rel='noreferrer';}a.download=item.name;a.click();}catch(e){setError(e.message)}}
 async function openInAppPreview(item){
  if(!item)return;
  previewItemCacheRef.current.set(item.id,item);
  openOverlay({type:'preview',itemId:item.id},{replaceTypes:['action']});
  await fetchPreviewForItem(item);
 }
 async function openPaymentProof(target){try{const {url}=await api('/api/payment-proof-url',{method:'POST',body:JSON.stringify({userId:target.uid})});window.open(url,'_blank','noopener,noreferrer');}catch(e){setError(e.message)}}
 async function addTextItem(e){e.preventDefault();try{if(modal==='link'){if(!/^https?:\/\//i.test(linkUrl))throw Error('Tautan harus diawali http:// atau https://');await addDoc(collection(db,'users',user.uid,'items'),{name:linkTitle,category:'link',url:linkUrl,folderId:currentFolder||null,createdAt:serverTimestamp()});setLinkTitle('');setLinkUrl('');}else{await addDoc(collection(db,'users',user.uid,'items'),{name:noteTitle,description:noteBody,category:'note',folderId:currentFolder||null,createdAt:serverTimestamp()});setNoteTitle('');setNoteBody('')}closeTopOverlay('modal');}catch(e){setError(e.message)}}
 async function createFolder(e){e.preventDefault();if(!folderName.trim())return;try{const parent=folders.find(f=>f.id===currentFolder);const folderCategory=parent?.category||category;await addDoc(collection(db,'users',user.uid,'folders'),{name:folderName.trim(),category:folderCategory==='all'?'all':folderCategory,parentId:currentFolder||null,createdAt:serverTimestamp()});setFolderName('');closeTopOverlay('modal');}catch(e){setError(`Folder gagal dibuat: ${e.message}`)}}
 async function removeItem(item){const ok=await askConfirm({title:'Yakin mau hapus?',message:`“${item.name}” akan dihapus.`,confirmLabel:'Hapus',cancelLabel:'Batal',danger:true});if(!ok)return;try{if(item.publicId)await api('/api/cloudinary-delete',{method:'POST',body:JSON.stringify({itemId:item.id})});await deleteDoc(doc(db,'users',user.uid,'items',item.id));if(activePreviewIdRef.current===item.id)closeTopOverlay('preview');}catch(e){setError(e.message)}}
 function enterSelectionMode(initialItemId=null){
  const next=new Set();
  if(initialItemId)next.add(initialItemId);
  setSelectedItemIds(next);
  setSelectionMode(true);
  if(!selectionModeRef.current){
   openOverlay({type:'select'},{replaceTypes:['action']});
  }
 }
 function exitSelectionMode(){
  setSelectionMode(false);
  setSelectedItemIds(new Set());
  if(historyStackRef.current[currentStepRef.current]?.overlay?.type==='select'){
   closeTopOverlay('select');
  }
 }
 function toggleSelectVaultItem(itemId){
  setSelectedItemIds(prev=>{
   const next=new Set(prev);
   if(next.has(itemId))next.delete(itemId);
   else next.add(itemId);
   return next;
  });
 }
 function toggleSelectAllVisible(){
  const visibleIds=visible.map(x=>x.id);
  if(!visibleIds.length)return;
  setSelectedItemIds(prev=>{
   const allPicked=visibleIds.every(id=>prev.has(id));
   if(allPicked)return new Set();
   return new Set(visibleIds);
  });
 }
 async function removeSelectedItems(){
  if(bulkDeleteBusy)return;
  const targets=itemsRef.current.filter(x=>selectedItemIds.has(x.id));
  if(!targets.length)return;
  const ok=await askConfirm({title:'Yakin mau hapus?',message:`${targets.length} file akan dihapus.`,confirmLabel:'Hapus',cancelLabel:'Batal',danger:true});
  if(!ok)return;
  setBulkDeleteBusy(true);
  let deleted=0,failed=0;
  try{
   for(const item of targets){
    try{
     if(item.publicId)await api('/api/cloudinary-delete',{method:'POST',body:JSON.stringify({itemId:item.id})});
     await deleteDoc(doc(db,'users',user.uid,'items',item.id));
     deleted++;
    }catch{
     failed++;
    }
   }
   if(failed){
    setError(`${deleted} file dihapus, ${failed} file gagal dihapus.`);
   }else{
    setError(`${deleted} file berhasil dihapus.`);
   }
   exitSelectionMode();
  }finally{
   setBulkDeleteBusy(false);
  }
 }
 async function removeFolder(folder){const hasChildren=folders.some(f=>f.parentId===folder.id)||items.some(i=>i.folderId===folder.id);if(hasChildren)return setError('Folder belum kosong. Pindahkan atau hapus isinya terlebih dahulu.');const ok=await askConfirm({title:'Yakin mau hapus?',message:`Folder “${folder.name}” akan dihapus.`,confirmLabel:'Hapus',cancelLabel:'Batal',danger:true});if(!ok)return;await deleteDoc(doc(db,'users',user.uid,'folders',folder.id));}
 async function shareItem(item){try{let url=item.url||'';let text=item.description||'';if(item.publicId||item.driveFileId){const result=await api('/api/file-url',{method:'POST',body:JSON.stringify({itemId:item.id,mode:'download'})});url=new URL(result.url,window.location.origin).href;text='Tautan privat AMAN AJA ini berlaku sekitar 5 menit.';}if(navigator.share){await navigator.share({title:item.name,text,url});}else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url||text||item.name);setError(url?'Tautan sementara disalin.':'Isi berhasil disalin.');}else{window.prompt('Salin tautan atau isi berikut:',url||text||item.name);}}catch(e){if(e.name!=='AbortError')setError(`Gagal membagikan file: ${e.message}`)}}
 async function copyItem(item){try{let value;if(item.publicId||item.driveFileId){const {url}=await api('/api/file-url',{method:'POST',body:JSON.stringify({itemId:item.id,mode:'download'})});value=new URL(url,window.location.origin).href;}else value=item.url||item.description||item.name;if(!navigator.clipboard?.writeText)throw new Error('Fitur salin tidak didukung browser ini.');await navigator.clipboard.writeText(value);setError('Berhasil disalin.');}catch(e){setError(`Gagal menyalin: ${e.message}`)}}
 async function renameItem(item){const next=window.prompt('Masukkan nama baru:',item.name||'');if(next===null)return;const name=next.trim();if(!name||name===item.name)return;if(name.length>180){setError('Nama maksimal 180 karakter.');return;}try{await updateDoc(doc(db,'users',user.uid,'items',item.id),{name});setError('Nama file berhasil diubah.');}catch(e){setError(`Gagal mengubah nama: ${e.message}`)}}
 function startItemLongPress(item){longPressTriggered.current=false;clearTimeout(longPressTimer.current);longPressTimer.current=setTimeout(()=>{longPressTriggered.current=true;try{navigator.vibrate?.(25)}catch{};enterSelectionMode(item.id)},480)}
 function cancelItemLongPress(){clearTimeout(longPressTimer.current)}
 function openItemFromCard(item){if(longPressTriggered.current){longPressTriggered.current=false;return;}if(selectionModeRef.current){toggleSelectVaultItem(item.id);return;}openInAppPreview(item);}
 async function changeMemberStatus(target,action){if(!isAdmin||!target?.uid)return;const labels={activate:'mengaktifkan',disable:'menonaktifkan',reject:'menolak'};if(!confirm(`Yakin ingin ${labels[action]||'mengubah status'} anggota ${target.email||target.uid}?`))return;setBusy(true);setError('');try{await api('/api/member-status',{method:'POST',body:JSON.stringify({memberUid:target.uid,action})});setError(`Status anggota ${target.email||target.uid} berhasil diperbarui.`);}catch(e){setError(`Gagal mengubah status anggota: ${e.message}`)}finally{setBusy(false)}}
 if(!authReady)return <LoadingScreen name={greetingName} subtitle="Brankas pribadi kamu lagi disiapin..."/>;
 if(!user&&!guestBrowse)return <main className="auth-wrap"><section className="auth-card"><div className="brand-icon"><Shield size={46}/></div><h1>AMAN<br/>AJA</h1><p className="muted intro">Brankas digital pribadi untuk menyimpan semua hal penting Anda.</p>{!firebaseReady&&<div className="notice">Hubungkan Firebase terlebih dahulu. Panduan tersedia di README.</div>}<form onSubmit={submitAuth}>{authMode==='register'&&<><label>NAMA LENGKAP</label><div className="field"><Users/><input type="text" placeholder="Nama lengkap anggota" value={fullName} onChange={e=>setFullName(e.target.value)} maxLength="80" required/></div></>}<label>ALAMAT EMAIL</label><div className="field"><Mail/><input type="email" placeholder="nama@email.com" value={email} onChange={e=>setEmail(e.target.value)} required/></div><label>KATA SANDI</label><div className="field"><Lock/><input type={showPass?'text':'password'} placeholder="Minimal 6 karakter" value={password} onChange={e=>setPassword(e.target.value)} minLength="6" required/><button type="button" className="icon-btn" onClick={()=>setShowPass(!showPass)}>{showPass?<EyeOff/>:<Eye/>}</button></div>{authMode==='login'&&<button type="button" className="forgot" onClick={resetPassword}>LUPA PASSWORD?</button>}{error&&<p className="error">{error}</p>}<button className="primary full" disabled={busy}>{busy?'Memproses...':authMode==='login'?'MASUK KE BRANKAS':'DAFTAR Rp50.000'}</button></form><button type="button" className="guest-browse-btn" onClick={()=>{setError('');setGuestBrowse(true);}}>Lihat Beranda Dulu</button><div className="or">KEANGGOTAAN Rp50.000</div><p className="muted small-center">Sekali bayar Rp50.000 untuk menikmati penyimpanan selamanya setelah konfirmasi admin.</p><button className="switch" onClick={()=>{setAuthMode(authMode==='login'?'register':'login');setError('')}}>{authMode==='login'?'Belum punya akun? Daftar':'Sudah punya akun? Masuk'}</button></section></main>;
 if(user&&!profileLoaded)return <LoadingScreen name={greetingName} subtitle="Sebentar ya, lagi membuka akun & file kamu..."/>;
 if(user&&profile?.status==='disabled'&&!isAdmin)return <main className="auth-wrap"><section className="auth-card status-card"><div className="brand-icon"><Ban size={42}/></div><h1>AKUN DINONAKTIFKAN</h1><p className="muted intro">Akses keanggotaan ini sedang dinonaktifkan oleh pemilik AMAN AJA. File Anda tetap tersimpan, tetapi tidak dapat diakses selama akun nonaktif.</p><button className="primary full" onClick={handleLogout}>KELUAR</button></section></main>;
 if(user&&profile?.status==='rejected'&&!isAdmin)return <main className="auth-wrap"><section className="auth-card status-card"><div className="brand-icon"><Ban size={42}/></div><h1>PENDAFTARAN<br/>DITOLAK</h1><p className="muted intro">Pendaftaran akun ini belum disetujui. Silakan hubungi pemilik aplikasi untuk informasi lebih lanjut.</p><button className="primary full" onClick={handleLogout}>KELUAR</button></section></main>;
 const isLockedAccess=!isAdmin&&(!user||profile?.status!=='approved');
 const openPaymentGate=()=>{setMobileMenu(false);setPaymentModalOpen(true);};
 const goToAuthFromGuest=()=>{setPaymentModalOpen(false);setGuestBrowse(false);setError('');};
 const avatarLetter=user?.email?.[0]?.toUpperCase()||'T';
 const currentFolderData=folders.find(f=>f.id===currentFolder); const currentFolderName=currentFolderData?.name; const isDashboardView=isLockedAccess||(activeView==='vault'&&category==='all'&&!currentFolder); const folderTrail=[]; let trailId=currentFolder; while(trailId){const node=folders.find(f=>f.id===trailId);if(!node)break;folderTrail.unshift(node);trailId=node.parentId||null;} const trailCategory=folderTrail.find(f=>f.category&&f.category!=='all')?.category; const breadcrumbCategory=trailCategory||category; const breadcrumbCategoryName=breadcrumbCategory==='all'?'':(categories.find(c=>c.id===breadcrumbCategory)?.name||''); const breadcrumbParts=['Semua kategori']; if(breadcrumbCategoryName)breadcrumbParts.push(breadcrumbCategoryName); folderTrail.forEach(f=>breadcrumbParts.push(f.name)); const pageTitle=isLockedAccess?'Dasbor Utama':(activeView==='members'?'Anggota':(currentFolderName||categories.find(c=>c.id===category)?.name||(isAdmin?'Brankas Pemilik':'Dasbor Utama'))); const previewKind=resolvePreviewKind(previewItem); const allVisibleSelected=visible.length>0&&visible.every(x=>selectedItemIds.has(x.id)); const selectedCount=selectedItemIds.size;
 return <div className="app-shell"><aside className={`sidebar ${mobileMenu?'open':''}`}><div className="side-brand"><div className="small-shield"><Shield/></div><b>AMAN AJA</b><button className="close-menu" onClick={()=>isLockedAccess?setMobileMenu(false):closeTopOverlay('menu')}><X/></button></div><div className="side-user"><div className="avatar">{avatarLetter}</div><div><b>{isAdmin?'Pemilik Aplikasi':!user?'Pengunjung':isLockedAccess?'Belum Aktif':'Akun Saya'}</b><small>{user?.email||'Belum masuk akun'}</small></div></div>{category==='all'&&activeView==='vault'&&<div className="profile-view-toggle"><span>Tampilan kategori</span><div className="view-toggle"><button className={viewMode==='grid'?'selected':''} onClick={()=>isLockedAccess?openPaymentGate():setViewMode('grid')} title="Tampilan Grid"><LayoutGrid/></button><button className={viewMode==='list'?'selected':''} onClick={()=>isLockedAccess?openPaymentGate():setViewMode('list')} title="Tampilan List"><List/></button></div></div>}<p className="nav-label">MENU BRANKAS</p>{categories.map(c=>{const Icon=c.icon;return <button key={c.id} className={`nav-item ${!isLockedAccess&&activeView==='vault'&&category===c.id?'active':''}`} onClick={()=>isLockedAccess?openPaymentGate():navigateApp({activeView:'vault',category:c.id,currentFolder:null})}><Icon size={19}/><span>{c.name}</span><small>{counts[c.id]||0}</small></button>})}<button type="button" className="nav-item drive-nav-item" disabled={driveBusy} onClick={()=>isLockedAccess?openPaymentGate():handleDriveTrigger()}><HardDrive size={19}/><span>{driveStatus.needsReconnect?'Hubungkan Ulang Drive':driveStatus.connected?'Google Drive':'Hubungkan Google Drive'}</span><small className={`drive-nav-badge ${driveStatus.needsReconnect?'is-warn':driveStatus.connected?'is-on':''}`}>{driveBusy?'...':driveStatus.needsReconnect?'Perbarui':driveStatus.connected?'Terhubung':isLockedAccess?'Terkunci':'1-Klik'}</small></button>{isAdmin&&<button className={`nav-item ${activeView==='members'?'active':''}`} onClick={()=>navigateApp({activeView:'members'})}><Users size={19}/><span>Anggota</span><small>{memberUsers.length}</small></button>}<div className="side-bottom"><div className="secure"><Shield/><b>Keamanan Terjamin</b><small>Ruang penyimpanan privat Anda.</small></div>{user?<button className="logout" onClick={handleLogout}><LogOut/> Keluar</button>:<button className="logout" onClick={goToAuthFromGuest}><Lock/> Masuk / Daftar</button>}</div></aside>
 <main className="main"><header className="topbar"><button className="menu-btn" onClick={()=>isLockedAccess?setMobileMenu(true):openMobileMenu()}><Menu/></button><div><b>{pageTitle}</b><small>{isLockedAccess?'Aktifkan Rp50.000 untuk akses selamanya':activeView==='members'?'Pengelolaan keanggotaan':(category!=='all'||currentFolder)?'Penjelajah file AMAN AJA':'Selamat datang di AMAN AJA'}</small></div><button type="button" className="theme-toggle" onClick={toggleTheme} title={theme==='dark'?'Gunakan mode cerah':'Gunakan mode gelap'} aria-label={theme==='dark'?'Gunakan mode cerah':'Gunakan mode gelap'}>{theme==='dark'?<Sun size={18}/>:<Moon size={18}/>}<span>{theme==='dark'?'Cerah':'Gelap'}</span></button><button type="button" className="global-search-toggle" onClick={()=>isLockedAccess?openPaymentGate():openGlobalSearch()} title="Cari di seluruh brankas" aria-label="Cari di seluruh brankas"><Search size={19}/></button><div className="top-avatar" onClick={isLockedAccess?openPaymentGate:undefined} style={isLockedAccess?{cursor:'pointer'}:undefined}>{avatarLetter}</div></header>{!isLockedAccess&&globalSearchOpen&&<div className="global-search-layer" onClick={()=>closeTopOverlay('search')}><section className="global-search-panel" role="dialog" aria-modal="true" aria-label="Pencarian seluruh brankas" onClick={e=>e.stopPropagation()}><div className="global-search-input-wrap"><Search size={20}/><input autoFocus value={globalSearchQuery} onChange={e=>setGlobalSearchQuery(e.target.value)} placeholder="Cari foto, video, dokumen, folder..."/><button type="button" onClick={()=>closeTopOverlay('search')} aria-label="Tutup pencarian"><X size={18}/></button></div>{!globalSearchQuery.trim()?<div className="global-search-hint">Cari nama file atau folder di seluruh brankas Anda.</div>:globalSearchResults.length===0?<div className="global-search-empty">Tidak ada file atau folder bernama “{globalSearchQuery}”.</div>:<div className="global-search-results">{globalSearchResults.map(result=><button type="button" className="global-search-result" key={`${result.type}-${result.id}`} onClick={()=>openGlobalSearchResult(result)}><span className={`global-search-result-icon is-3d ${result.type==='folder'?'is-folder':''}`}><Vault3DIcon kind={result.type==='folder'?'folder':resolveIconKind(result.item)} size={34}/></span><span className="global-search-result-text"><b>{result.name}</b><small>{result.type==='folder'?'Folder':result.detail} · {result.location}</small></span><ChevronRight size={17}/></button>)}</div>}</section></div>}<section className={`content${selectionMode?' has-selection-bar':''}`}>{error&&<div className={`toast-notice ${/gagal|kendala|error|tidak dapat|dicabut|kedaluwarsa|melebihi/i.test(error)?'toast-error':'toast-success'}`} role="status">{error}</div>}{!isLockedAccess&&driveStatus.needsReconnect&&<div className="drive-reconnect-alert" role="alert"><AlertCircle size={18}/><div><b>Koneksi Google Drive perlu diperbarui</b><small>{driveStatus.reconnectReason||'Token Google Drive dicabut atau tidak dapat diperbarui.'}</small></div><button type="button" className="upload-btn" disabled={driveBusy} onClick={()=>connectGoogleDrive(true)}>{driveBusy?'Menghubungkan...':'Hubungkan Kembali'}</button></div>}
 {isLockedAccess&&<div className="locked-home-banner" role="status"><div className="locked-home-banner-text"><Lock size={18}/><div><b>{!user?'Akun belum aktif':'Menunggu persetujuan admin'}</b><small>{profile?.paymentProofPublicId?'Bukti transaksi sudah dikirim. Ketuk kartu mana saja untuk menghubungi WA Admin.':'Bayar Rp50.000 sekali untuk membuka fitur penyimpanan selamanya.'}</small></div></div><button type="button" className="locked-home-cta" onClick={openPaymentGate}>{profile?.paymentProofPublicId?'Lihat Status':'Aktifkan Rp50.000'}</button></div>}
 {activeView==='members'&&isAdmin?<><div className="folder-breadcrumb category-breadcrumb"><button type="button" className="back-folder" onClick={goBackInApp}><ArrowLeft size={16}/> Kembali</button><span>Dasbor Utama / Anggota</span></div><div className="section-head file-head"><div><h3>Daftar Anggota</h3><p>{memberUsers.length} akun terdaftar · {memberUsers.filter(x=>x.status==='approved').length} aktif · {memberUsers.filter(x=>x.status==='disabled').length} nonaktif · {pendingCount} menunggu.</p></div></div>{memberUsers.length===0?<div className="empty"><Users size={38}/><b>Belum ada anggota terdaftar</b></div>:<div className="file-list">{memberUsers.map(p=>{const statusLabel=p.status==='approved'?'Aktif':p.status==='disabled'?'Nonaktif':p.status==='pending'?'Menunggu persetujuan':p.status==='rejected'?'Ditolak':'Belum lengkap';const statusClass=p.status==='approved'?'member-active':p.status==='disabled'?'member-disabled':p.status==='pending'?'member-pending':'member-rejected';return <article className="file-row admin-row member-row" key={p.uid}><div className="file-type"><Users/></div><div className="file-info"><b>{p.displayName||p.name||p.email||'Anggota tanpa nama'}</b><small>{p.email||'Email tidak tersedia'}</small><small className={`member-status ${statusClass}`}>{statusLabel}</small><small>Biaya pendaftaran Rp50.000 · {p.paymentProofPublicId?'Bukti pembayaran tersedia':'Belum ada bukti pembayaran'}</small>{p.paymentProofPublicId&&<button type="button" onClick={()=>openPaymentProof(p)}>Lihat bukti pembayaran</button>}</div><div className="member-controls">{(p.status==='pending'||p.status==='disabled'||p.status==='rejected')&&<button type="button" className="member-action activate" disabled={busy} onClick={()=>changeMemberStatus(p,'activate')}><Check size={15}/>{p.status==='pending'?'Setujui & Aktifkan':'Aktifkan'}</button>}{p.status==='approved'&&<button type="button" className="member-action deactivate" disabled={busy} onClick={()=>changeMemberStatus(p,'disable')}><Ban size={15}/> Nonaktifkan</button>}{p.status==='pending'&&<button type="button" className="member-action reject" disabled={busy} onClick={()=>changeMemberStatus(p,'reject')}><X size={15}/> Tolak</button>}</div></article>})}</div>}<div className="notice">Hanya pemilik yang dapat melihat daftar anggota dan riwayat aktivitas. Anggota nonaktif tidak dapat masuk atau mengakses file, dan file mereka tidak dihapus.</div><div className="section-head file-head" style={{marginTop:28}}><div><h3>Log Aktivitas Masuk & Keluar</h3><p>Riwayat 100 aktivitas terbaru seluruh akun.</p></div></div>{activityLogs.length===0?<div className="empty"><Clock size={34}/><b>Belum ada aktivitas tercatat</b><small>Riwayat login dan logout akan muncul di sini.</small></div>:<div className="file-list">{activityLogs.map(log=><article className="file-row" key={log.id}><div className="file-type">{log.event==='login'?<CheckCircle2 style={{color:'#16a34a'}}/>:<LogOut style={{color:'#64748b'}}/>}</div><div className="file-info"><b>{log.email||log.uid||'Akun'}</b><small>{log.event==='login'?'Masuk ke AMAN AJA':'Keluar dari AMAN AJA'}</small></div><div style={{marginLeft:'auto',textAlign:'right',fontSize:12,color:'var(--muted,#7b8497)'}}>{formatActivityDate(log.createdAt)}</div></article>)}</div>}</>:isDashboardView?<>
 <div className="welcome" onClick={isLockedAccess?openPaymentGate:undefined} style={isLockedAccess?{cursor:'pointer'}:undefined}><div><span className="eyebrow">BRANKAS DIGITAL PRIBADI</span><h2>Aman tersimpan,<br/><em>tenang setiap saat.</em></h2><p>Kelola file, folder, dan dokumen penting Anda.</p></div><div className="welcome-shield"><Shield size={76}/></div></div>
 <div className="section-head"><div><h3>Brankas Anda</h3><p>Pilih kategori untuk membuka isinya.</p></div><div className="toolbar"><button type="button" className="secondary-btn" disabled={driveBusy} onClick={()=>isLockedAccess?openPaymentGate():handleDriveTrigger()}><HardDrive size={16}/> {driveBusy?'Menghubungkan...':driveStatus.needsReconnect?'Hubungkan Ulang Drive':driveStatus.connected?'Drive Terhubung':'Hubungkan Google Drive'}</button><button className="secondary-btn" onClick={()=>isLockedAccess?openPaymentGate():openModal('folder',{activeView:'vault',category:'all',currentFolder:null})}><FolderPlus size={17}/> Folder Baru</button></div></div>
 <div className={viewMode==='grid'?'category-grid':'category-list'}>{categories.filter(c=>c.id!=='all').map(c=><button className="category-card" key={c.id} onClick={()=>isLockedAccess?openPaymentGate():navigateApp({activeView:'vault',category:c.id,currentFolder:null})}><div className={`cat-icon cat-icon-3d ${c.color}`}><span className="cat-count-badge">{counts[c.id]||0}</span><Vault3DIcon kind={c.id} size={90}/></div><h4>{c.name}</h4><p>{c.id==='photo'?'Simpan foto dan gambar Anda':c.id==='video'?'Koleksi video pribadi':c.id==='document'?'PDF, Word, dan dokumen lain':c.id==='identity'?'KTP, KK, ijazah, dan lainnya':c.id==='link'?'Situs favorit & referensi penting':'Simpan ide, draf, dan memo penting'}</p><div className="card-foot"><b>{counts[c.id]||0} <small>ITEM</small></b><span><ChevronRight/></span></div></button>)}</div>
 {!isLockedAccess&&visibleFolders.length>0&&<><div className="section-head file-head"><div><h3>Folder Saya</h3><p>{visibleFolders.length} folder</p></div></div><div className={viewMode==='grid'?'category-grid':'category-list'}>{visibleFolders.map(folder=><article className="category-card folder-category-card" key={folder.id}><button className="folder-category-open" onClick={()=>navigateApp({activeView:'vault',category:'all',currentFolder:folder.id})}><div className="cat-icon cat-icon-3d amber"><Vault3DIcon kind="folder" size={86}/></div><h4>{folder.name}</h4><p>Folder pribadi</p><div className="card-foot"><b><small>BUKA FOLDER</small></b><span><ChevronRight/></span></div></button><button className="folder-delete" onClick={()=>removeFolder(folder)} title="Hapus folder" aria-label={`Hapus folder ${folder.name}`}><Trash2 size={15}/></button></article>)}</div></>}
 </>:<>
 <div className="folder-breadcrumb category-breadcrumb"><button type="button" className="back-folder" onClick={goBackInApp}><ArrowLeft size={16}/> Kembali</button><span>{breadcrumbParts.join(' / ')}</span></div>
 <div className="explorer-toolbar"><div className="searchbar"><Search/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari nama file atau folder..."/><kbd>⌕</kbd></div><div className="toolbar"><button className="secondary-btn" onClick={()=>openModal('folder')}><FolderPlus size={17}/> Folder Baru</button>{(category==='link'||category==='note')?<button className="upload-btn" onClick={()=>openModal(category)}><Plus size={18}/> Tambah</button>:uploadBusy?<button type="button" className="upload-btn" onClick={openUploadModal}><UploadCloud size={18}/> Progres Upload</button>:<><label className="secondary-btn gallery-pick-btn" title="Pilih banyak foto & video dari galeri"><Images size={16}/> Galeri<input type="file" accept="image/*,video/*" multiple onChange={enqueueUploadFiles}/></label><label className="upload-btn"><Plus size={18}/> Pilih Banyak File<input type="file" multiple onChange={enqueueUploadFiles}/></label></>}<div className="view-toggle"><button className={viewMode==='grid'?'selected':''} onClick={()=>setViewMode('grid')} title="Tampilan ikon"><LayoutGrid/></button><button className={viewMode==='list'?'selected':''} onClick={()=>setViewMode('list')} title="Tampilan daftar"><List/></button></div></div></div>
 <div className="section-head file-head"><div><h3>{currentFolderName||categories.find(c=>c.id===category)?.name}</h3><p>{visibleFolders.length} folder · {visible.length} file</p></div>{visible.length>0&&<button type="button" className={`select-mode-btn ${selectionMode?'is-active':''}`} onClick={()=>selectionMode?exitSelectionMode():enterSelectionMode(null)}><CheckSquare size={15}/><span>{selectionMode?'Selesai Pilih':'Pilih Banyak'}</span></button>}</div>
 {visibleFolders.length===0&&visible.length===0?<div className="empty"><FolderLock size={38}/><b>Folder ini masih kosong</b><span>Buat folder baru atau upload file untuk memulai.</span></div>:<div className={viewMode==='grid'?'explorer-grid':'file-list explorer-list'}>{visibleFolders.map(folder=><article className="folder-tile" key={folder.id}><button className="folder-open" onClick={()=>navigateApp({activeView:'vault',category,currentFolder:folder.id})}><Vault3DIcon kind="folder" size={64}/><b>{folder.name}</b><small>Folder</small></button><button className="folder-delete" onClick={()=>removeFolder(folder)} title="Hapus folder" aria-label={`Hapus folder ${folder.name}`}><Trash2 size={15}/></button></article>)}{visible.map(item=>{const isSelected=selectedItemIds.has(item.id);return <article className={`${viewMode==='grid'?'file-tile':'file-row'} file-entry${isSelected?' is-selected':''}${selectionMode?' is-selecting':''}`} key={item.id} onTouchStart={()=>startItemLongPress(item)} onTouchEnd={cancelItemLongPress} onTouchMove={cancelItemLongPress} onTouchCancel={cancelItemLongPress} onContextMenu={e=>{e.preventDefault();enterSelectionMode(item.id)}} onClick={()=>openItemFromCard(item)}>{selectionMode&&<span className={`select-badge ${isSelected?'is-checked':''}`} aria-hidden="true">{isSelected?<Check size={14}/>:null}</span>}<PrivateThumbnail item={item}/><div className="file-info"><b>{item.name}</b><small>{item.size?`${(item.size/1024/1024).toFixed(2)} MB`:item.url||'File'}</small><small className="longpress-hint">{selectionMode?'Ketuk untuk memilih':'Tekan lama untuk pilih banyak'}</small></div>{!selectionMode&&<button type="button" className="item-more-btn" onClick={e=>{e.stopPropagation();openActionSheet(item)}} title="Opsi file" aria-label={`Opsi untuk ${item.name}`}><MoreVertical size={16}/></button>}</article>})}</div>}
 {selectionMode&&<div className="selection-bar" role="region" aria-label="Pilihan banyak file"><div className="selection-bar-info"><b>{selectedCount} dipilih</b><button type="button" className="selection-link-btn" onClick={toggleSelectAllVisible}>{allVisibleSelected?'Batal Semua':'Pilih Semua'}</button></div><div className="selection-bar-actions"><button type="button" className="queue-btn" onClick={exitSelectionMode} disabled={bulkDeleteBusy}>Batal</button><button type="button" className="queue-danger-btn" onClick={removeSelectedItems} disabled={bulkDeleteBusy||selectedCount===0}>{bulkDeleteBusy?<Loader2 size={15} className="spin"/>:<Trash2 size={15}/>}<span>Hapus ({selectedCount})</span></button></div></div>}
 </>}
 <footer>AMAN AJA <span>•</span> Ruang aman untuk hal-hal penting Anda</footer></section></main>
 {!isLockedAccess&&previewItem&&<div className="preview-backdrop" onClick={()=>closeTopOverlay('preview')}><section className="preview-shell" role="dialog" aria-modal="true" aria-label={previewItem.name||'Pratinjau file'} onClick={e=>e.stopPropagation()}><header className="preview-head"><button type="button" className="back-folder preview-back-btn" onClick={goBackInApp}><ArrowLeft size={16}/> Kembali</button><div className="preview-title-group"><b title={previewItem.name}>{previewItem.name}</b><small>{previewItem.size?`${(previewItem.size/1024/1024).toFixed(2)} MB`:previewKind==='note'?'Catatan pribadi':previewKind==='link'?'Tautan tersimpan':'Pratinjau file'}</small></div><div className="preview-head-actions">{(previewItem.publicId||previewItem.driveFileId)&&<button type="button" className="queue-btn" onClick={()=>openPrivateItem(previewItem,true)} title="Unduh"><Download size={15}/><span>Unduh</span></button>}{(previewItem.publicId||previewItem.driveFileId||previewItem.url)&&<button type="button" className="queue-btn" onClick={()=>shareItem(previewItem)} title="Bagikan"><Share2 size={15}/></button>}<button type="button" className="modal-x preview-close-x" onClick={()=>closeTopOverlay('preview')} aria-label="Tutup pratinjau"><X size={18}/></button></div></header><div className="preview-stage">{previewMeta.loading?<div className="preview-state"><Loader2 size={30} className="spin"/><span>Memuat pratinjau...</span></div>:previewMeta.error?<div className="preview-state is-error"><AlertCircle size={30}/><b>Pratinjau tidak dapat dimuat</b><small>{previewMeta.error}</small>{(previewItem.publicId||previewItem.driveFileId)&&<button type="button" className="upload-btn" onClick={()=>openPrivateItem(previewItem,true)}><Download size={16}/> Unduh File</button>}</div>:previewKind==='photo'?<img className="preview-media" src={previewMeta.url} alt={previewItem.name}/>:previewKind==='video'?<video className="preview-media" src={previewMeta.url} controls autoPlay playsInline/>:previewKind==='pdf'||previewKind==='text'?<div className="preview-doc"><iframe title={previewItem.name} src={previewMeta.url}/><div className="preview-doc-bar"><a className="secondary-btn" href={previewMeta.url} target="_blank" rel="noreferrer"><ExternalLink size={15}/> Buka Tab Baru</a><button type="button" className="upload-btn" onClick={()=>openPrivateItem(previewItem,true)}><Download size={15}/> Unduh</button></div></div>:previewKind==='note'?<article className="preview-note"><h4>{previewItem.name}</h4><pre>{previewItem.description||'(Catatan kosong)'}</pre><div className="preview-doc-bar"><button type="button" className="secondary-btn" onClick={()=>copyItem(previewItem)}><FileText size={15}/> Salin Catatan</button></div></article>:previewKind==='link'?<div className="preview-doc-card"><Vault3DIcon kind="link" size={64}/><h4>{previewItem.name}</h4><p>{previewItem.url}</p><div className="preview-doc-bar"><a className="upload-btn" href={previewItem.url} target="_blank" rel="noreferrer"><ExternalLink size={15}/> Buka Tautan</a><button type="button" className="secondary-btn" onClick={()=>copyItem(previewItem)}><FileText size={15}/> Salin URL</button></div></div>:<div className="preview-doc-card"><Vault3DIcon kind={resolveIconKind(previewItem)} size={64}/><h4>{previewItem.name}</h4><p>Pratinjau langsung belum tersedia untuk tipe file ini. Anda dapat mengunduh atau membukanya di tab baru.</p><div className="preview-doc-bar"><button type="button" className="upload-btn" onClick={()=>openPrivateItem(previewItem,true)}><Download size={15}/> Unduh File</button>{previewMeta.url&&<a className="secondary-btn" href={previewMeta.url} target="_blank" rel="noreferrer"><ExternalLink size={15}/> Buka Tab Baru</a>}</div></div>}</div></section></div>}
 {!isLockedAccess&&actionItem&&<div className="action-backdrop" onClick={()=>closeTopOverlay('action')}><section className="action-sheet" onClick={e=>e.stopPropagation()}><div className="action-sheet-grip"/><b className="action-sheet-title">{actionItem.name}</b><button onClick={()=>openInAppPreview(actionItem)}><Eye/> Lihat</button><button onClick={()=>enterSelectionMode(actionItem.id)}><CheckSquare/> Tandai banyak</button><button onClick={()=>{closeTopOverlay('action');copyItem(actionItem)}}><FileText/> Salin</button>{(actionItem.publicId||actionItem.driveFileId)&&<button onClick={()=>{closeTopOverlay('action');openPrivateItem(actionItem,true)}}><Download/> Download</button>}<button onClick={()=>{closeTopOverlay('action');renameItem(actionItem)}}><FileText/> Edit nama</button>{(actionItem.publicId||actionItem.driveFileId||actionItem.url)&&<button onClick={()=>{closeTopOverlay('action');shareItem(actionItem)}}><Share2/> Bagikan</button>}<button className="danger-action" onClick={()=>{closeTopOverlay('action');removeItem(actionItem)}}><Trash2/> Hapus</button><button className="cancel-action" onClick={()=>closeTopOverlay('action')}>Batal</button></section></div>}
 {mobileMenu&&<div className="scrim" onClick={()=>isLockedAccess?setMobileMenu(false):closeTopOverlay('menu')}/>} {!isLockedAccess&&modal&&<div className="modal-backdrop" onClick={()=>closeTopOverlay('modal')}><form className="modal" onSubmit={modal==='folder'?createFolder:addTextItem} onClick={e=>e.stopPropagation()}><button type="button" className="modal-x" onClick={()=>closeTopOverlay('modal')}><X/></button><h3>{modal==='folder'?'Buat folder baru':modal==='link'?'Tambah tautan':'Tambah catatan'}</h3>{modal==='folder'?<><label>NAMA FOLDER</label><input value={folderName} onChange={e=>setFolderName(e.target.value)} required placeholder="Contoh: Foto Keluarga" autoFocus/></>:<><label>JUDUL</label><input value={modal==='link'?linkTitle:noteTitle} onChange={e=>modal==='link'?setLinkTitle(e.target.value):setNoteTitle(e.target.value)} required placeholder="Masukkan judul"/>{modal==='link'?<><label>URL TAUTAN</label><input type="url" value={linkUrl} onChange={e=>setLinkUrl(e.target.value)} required placeholder="https://contoh.com"/></>:<><label>ISI CATATAN</label><textarea value={noteBody} onChange={e=>setNoteBody(e.target.value)} rows="5" placeholder="Tulis catatan pribadi..."/></>}</>}<button className="primary full">{modal==='folder'?'Buat Folder':'Simpan'}</button></form></div>}
 {!isLockedAccess&&<MultiUploadModal open={uploadModalOpen} queue={uploadQueue} isUploading={uploadBusy} driveConnected={Boolean(driveStatus?.connected&&!driveStatus?.needsReconnect)} targetFolderName={currentFolderName||''} categoryNames={categoryNames} onAddFiles={enqueueUploadFiles} onDropFiles={enqueueFileList} onToggleSelectItem={toggleUploadSelectItem} onToggleSelectAll={toggleUploadSelectAll} onStartUpload={()=>processUploadQueue()} onCancelItem={cancelQueuedItem} onCancelAll={cancelAllUploads} onRetryItem={retryQueuedItem} onRetryAllFailed={retryAllFailed} onClearFinished={clearFinishedUploads} onClose={()=>closeTopOverlay('upload')}/>}
 {!isLockedAccess&&<DriveIntegrationModal open={driveModalOpen} driveStatus={driveStatus} driveBusy={driveBusy} migrationData={migrationData} migrationState={migrationState} onClose={()=>closeTopOverlay('drive')} onConnectDrive={connectGoogleDrive} onDisconnectDrive={disconnectGoogleDrive} onRefreshMigration={refreshMigrationList} onTestOneMigration={handleTestOneMigration} onStartOrResumeMigration={handleStartOrResumeMigration} onPauseMigration={handlePauseMigration} onRetryFailedMigration={handleRetryFailedMigration} onMigrateSingleItem={handleMigrateSingleItem}/>}
 <PaymentTopupModal open={isLockedAccess&&paymentModalOpen} onClose={()=>setPaymentModalOpen(false)} user={user} profile={profile} paymentInstructions={PAYMENT_INSTRUCTIONS} onUploadProof={uploadProofFile} onGoToAuth={goToAuthFromGuest} onLogout={handleLogout} error={error}/>
 {confirmDialog&&<div className="confirm-backdrop" onClick={()=>closeConfirm(false)}><section className="confirm-card" role="alertdialog" aria-modal="true" aria-labelledby="confirm-dialog-title" aria-describedby="confirm-dialog-msg" onClick={e=>e.stopPropagation()}><div className="confirm-icon-wrap" aria-hidden="true"><Trash2 size={22}/></div><h3 id="confirm-dialog-title">{confirmDialog.title}</h3>{confirmDialog.message&&<p id="confirm-dialog-msg">{confirmDialog.message}</p>}<div className="confirm-actions"><button type="button" className="confirm-btn-cancel" onClick={()=>closeConfirm(false)}>{confirmDialog.cancelLabel||'Batal'}</button><button type="button" className={confirmDialog.danger?'confirm-btn-danger':'confirm-btn-primary'} autoFocus onClick={()=>closeConfirm(true)}>{confirmDialog.confirmLabel||'Hapus'}</button></div></section></div>}</div>
}
createRoot(document.getElementById('root')).render(<App/>);
