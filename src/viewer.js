/* viewer: an attached file opens to read right where it is (Dec 9, 2026).
   Every Files / Attachments block in Team HQ (tasks, Team Meeting topics, plans, Sync Up spaces and items,
   expense receipts) opens files through attView. Before this, only pictures and PDFs opened; everything else
   downloaded. Now these open in the same pop-up, with Download still there:
     emails      .msg (Outlook) and .eml: From, To, Cc, Date, Subject, the message as it was written, and its
                 attachments, which open the same way (Back returns to the email)
     Word        .docx: headings, lists, tables, bold and italics, links and pictures
     Excel       .xlsx: each sheet as a table, dates and money as Excel shows them
     PowerPoint  .pptx: the words on each slide, in order
     text        .txt .csv .tsv .md .json .xml .log .rtf .html .ics .vcf
     video/audio .mp4 .mov .webm .mp3 .m4a .wav
   Everything is read in the page; nothing is sent anywhere. The page's safety rules allow only its own code, so
   no outside library is used. An email's own formatting shows in a closed-off frame that can't run scripts. */

/* this module runs outside the page's own code, so it carries its own small helpers */
const $ = (q,r)=> (r||document).querySelector(q);
function el(tag, cls, txt){ const n=document.createElement(tag); if(cls) n.className=cls; if(txt!=null) n.textContent=txt; return n; }
let vwToastT=0;
function toast(msg){ const t=document.getElementById('toast'); if(!t) return; t.textContent=msg; t.hidden=false; clearTimeout(vwToastT); vwToastT=setTimeout(()=>{ t.hidden=true; }, 3400); }
function sheet(build){ const m=document.getElementById('sheet'), box=document.getElementById('sheet-box'); if(!m || !box) return; box.textContent=''; box.className='modal-box'; build(box); m.hidden=false; }
function closeSheet(){ const m=document.getElementById('sheet'); if(m) m.hidden=true; }
const attBlob = id => window.__expApi && window.__expApi.attBlob ? window.__expApi.attBlob(id) : window.__relayFile(id).then(b=>b);
const attDownload = a => window.__att && window.__att.download ? window.__att.download(a) : Promise.resolve();
function attIcon(a){
  const k=vwKind(a), p = k==='image' ? '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/>'
    : k==='msg' || k==='eml' || a.email ? '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'
    : k==='pdf' || k==='docx' ? '<path d="M6 2h9l5 5v15H6z"/><path d="M15 2v5h5M9 14h6M9 17h4"/>'
    : '<path d="M6 2h9l5 5v15H6z"/><path d="M15 2v5h5"/>';
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('class','atti'); s.innerHTML=p; return s; }

const VW_TEXT = /^(txt|text|log|md|markdown|json|xml|ics|vcf|yaml|yml|ini|cfg)$/;
const VW_MEDIA_V = /^(mp4|m4v|mov|webm|ogv)$/, VW_MEDIA_A = /^(mp3|m4a|wav|ogg|oga|aac|flac)$/;
function vwExt(name){ const m=/\.([A-Za-z0-9]{1,8})$/.exec(String(name||'')); return m ? m[1].toLowerCase() : ''; }
function vwKind(a){
  const x=vwExt(a.name), t=String(a.type||'').toLowerCase();
  if(/^image\/(png|jpe?g|gif|webp|svg\+xml|bmp|avif)$/.test(t) || /^(png|jpe?g|gif|webp|svg|bmp|avif)$/.test(x)) return 'image';
  if(x==='pdf' || t==='application/pdf') return 'pdf';
  if(x==='msg' || t==='application/vnd.ms-outlook') return 'msg';
  if(x==='eml' || t==='message/rfc822') return 'eml';
  if(x==='docx' || /wordprocessingml\.document/.test(t)) return 'docx';
  if(x==='xlsx' || x==='xlsm' || /spreadsheetml\.sheet/.test(t)) return 'xlsx';
  if(x==='pptx' || /presentationml\.presentation/.test(t)) return 'pptx';
  if(x==='csv' || t==='text/csv') return 'csv';
  if(x==='tsv' || t==='text/tab-separated-values') return 'tsv';
  if(x==='rtf' || t==='application/rtf' || t==='text/rtf') return 'rtf';
  if(x==='html' || x==='htm' || t==='text/html') return 'html';
  if(VW_TEXT.test(x) || /^text\//.test(t) || t==='application/json') return 'text';
  if(VW_MEDIA_V.test(x) || /^video\//.test(t)) return 'video';
  if(VW_MEDIA_A.test(x) || /^audio\//.test(t)) return 'audio';
  return '';
}
window.__attCanView = a => !!vwKind(a);

/* ---------- bytes ---------- */
const vwU8 = b => b instanceof Uint8Array ? b : new Uint8Array(b);
const vwDV = a => new DataView(a.buffer, a.byteOffset, a.byteLength);
function vwCs(cs){
  cs=String(cs||'').trim().toLowerCase().replace(/^["']|["']$/g,'');
  if(!cs || cs==='us-ascii' || cs==='ascii') return 'windows-1252';
  if(/^\d+$/.test(cs)){ const n=+cs; return n===65001 ? 'utf-8' : n===1200 ? 'utf-16le' : n===20127 ? 'windows-1252' : n===28591 ? 'iso-8859-1' : n===932 ? 'shift_jis' : n===936 ? 'gbk' : n===949 ? 'euc-kr' : n===950 ? 'big5' : 'windows-'+n; }
  return cs;
}
function vwDec(a, cs){ try{ return new TextDecoder(vwCs(cs)).decode(a); }catch(e){ return new TextDecoder('utf-8').decode(a); } }
const vwUtf16 = a => new TextDecoder('utf-16le').decode(a).replace(/\0+$/,'');
function vwBstr(a){ let s=''; for(let i=0;i<a.length;i+=8192) s+=String.fromCharCode.apply(null, a.subarray(i,i+8192)); return s; }
function vwSbytes(s){ const a=new Uint8Array(s.length); for(let i=0;i<s.length;i++) a[i]=s.charCodeAt(i)&255; return a; }
function vwUtf8(a){ a=vwU8(a); if(a[0]===0xEF && a[1]===0xBB && a[2]===0xBF) a=a.subarray(3);
  if(a[0]===0xFF && a[1]===0xFE) return vwUtf16(a.subarray(2));
  try{ return new TextDecoder('utf-8',{fatal:true}).decode(a); }catch(e){ return vwDec(a,'windows-1252'); } }
function vwB64(a){ let s=''; for(let i=0;i<a.length;i+=0x8000) s+=String.fromCharCode.apply(null, a.subarray(i,i+0x8000)); return btoa(s); }
function vwSize(n){ n=+n||0; return n>=1048576 ? (n/1048576).toFixed(1)+' MB' : n>=1024 ? Math.round(n/1024)+' KB' : n+' bytes'; }

/* ---------- Outlook .msg: a compound file (MS-CFB) holding MAPI properties (MS-OXMSG) ---------- */
function vwCfb(buf){
  const a=vwU8(buf), d=vwDV(a);
  if(!(a[0]===0xD0 && a[1]===0xCF && a[2]===0x11 && a[3]===0xE0)) throw new Error('not a compound file');
  const ss=1<<d.getUint16(30,true), ms=1<<d.getUint16(32,true), END=0xFFFFFFFA;
  const dir0=d.getUint32(48,true), cut=d.getUint32(56,true)||4096, mf0=d.getUint32(60,true), dif0=d.getUint32(68,true), nDif=d.getUint32(72,true);
  const sec=i=>a.subarray((i+1)*ss, (i+2)*ss);
  const fs=[]; for(let i=0;i<109;i++){ const v=d.getUint32(76+i*4,true); if(v<END) fs.push(v); }
  for(let di=dif0, g=0; di<END && g<=nDif; g++){ const sd=vwDV(sec(di)), per=ss/4-1; if(sd.byteLength<ss) break;
    for(let i=0;i<per;i++){ const v=sd.getUint32(i*4,true); if(v<END) fs.push(v); } di=sd.getUint32(per*4,true); }
  const per=ss/4, fat=new Uint32Array(fs.length*per);
  fs.forEach((s,k)=>{ const b=sec(s); if(b.length<ss) return; const sd=vwDV(b); for(let i=0;i<per;i++) fat[k*per+i]=sd.getUint32(i*4,true); });
  const chain=(start, tab)=>{ const out=[]; for(let i=start, g=0; i<END && i<tab.length && g<tab.length; g++){ out.push(i); i=tab[i]; } return out; };
  const big=(start, size)=>{ const c=chain(start, fat), o=new Uint8Array(c.length*ss); c.forEach((s,k)=>o.set(sec(s), k*ss)); return size==null ? o : o.subarray(0, size); };
  const dirB=big(dir0), ents=[];
  for(let o=0;o+128<=dirB.length;o+=128){ const e=vwDV(dirB.subarray(o,o+128)), nl=e.getUint16(64,true);
    ents.push({name: nl>2 ? vwUtf16(dirB.subarray(o, o+Math.min(nl,64)-2)) : '', type:e.getUint8(66), left:e.getUint32(68,true), right:e.getUint32(72,true), child:e.getUint32(76,true), start:e.getUint32(116,true), size:e.getUint32(120,true)}); }
  const root=ents[0]; if(!root) throw new Error('empty compound file');
  const mfB=big(mf0), mf=new Uint32Array(mfB.length/4); for(let i=0;i<mf.length;i++) mf[i]=vwDV(mfB).getUint32(i*4,true);
  const mini=big(root.start, root.size);
  const read=e=>{ if(e.type===5 || e.size>=cut) return big(e.start, e.size);
    const c=chain(e.start, mf), o=new Uint8Array(c.length*ms); c.forEach((s,k)=>o.set(mini.subarray(s*ms, s*ms+ms), k*ms)); return o.subarray(0, e.size); };
  const kids=e=>{ const out=[], seen=new Set(); const walk=i=>{ if(i>=ents.length || seen.has(i)) return; seen.add(i); const x=ents[i]; walk(x.left); out.push(x); walk(x.right); }; walk(e.child); return out; };
  return {root, kids, read};
}
function vwMsgProps(F, node, hdr){
  const P={str:{}, raw8:{}, bin:{}, fix:{}, node:{}};
  for(const k of F.kids(node)){
    const m=/^__substg1\.0_([0-9A-F]{4})([0-9A-F]{4})$/i.exec(k.name);
    if(m){ const tag=m[1].toUpperCase(), ty=m[2].toUpperCase();
      if(k.type===1){ P.node[tag]=k; continue; }
      const b=F.read(k);
      if(ty==='001F') P.str[tag]=vwUtf16(b); else if(ty==='001E') P.raw8[tag]=b; else if(ty==='0102') P.bin[tag]=b;
    } else if(k.name==='__properties_version1.0'){ const b=F.read(k), d=vwDV(b);
      for(let o=hdr;o+16<=b.length;o+=16) P.fix[d.getUint16(o+2,true).toString(16).toUpperCase().padStart(4,'0')]={ty:d.getUint16(o,true), lo:d.getUint32(o+8,true), hi:d.getUint32(o+12,true)}; }
  }
  const cp=(P.fix['3FFD']||P.fix['3FDE']||{}).lo;
  Object.keys(P.raw8).forEach(t=>{ if(!(t in P.str)) P.str[t]=vwDec(P.raw8[t], cp||'windows-1252').replace(/\0+$/,''); });
  P.cp=cp; return P;
}
const vwFileTime = f => f && (f.hi||f.lo) ? new Date((f.hi*4294967296+f.lo)/10000-11644473600000) : null;
const vwAddr = s => s && !/^\/o=/i.test(s) && s.indexOf('@')>0 ? s : '';
function vwMsg(F, node, hdr){
  node=node||F.root;
  const P=vwMsgProps(F, node, hdr), S=P.str;
  const em={subject:S['0037']||'', fromName:S['0C1A']||S['0042']||'', fromEmail:vwAddr(S['5D01'])||vwAddr(S['0C1F'])||vwAddr(S['5D02'])||vwAddr(S['0065']),
    date:vwFileTime(P.fix['0039'])||vwFileTime(P.fix['0E06'])||vwFileTime(P.fix['3007']), to:[], cc:[], bcc:[], html:'', text:S['1000']||'', atts:[]};
  for(const k of F.kids(node)){
    if(k.type===1 && /^__recip_version1\.0_#/i.test(k.name)){ const R=vwMsgProps(F, k, 8), ty=(R.fix['0C15']||{}).lo||1;
      const name=R.str['3001']||'', mail=vwAddr(R.str['39FE'])||vwAddr(R.str['3003']);
      const who=name && mail && name!==mail ? name+' <'+mail+'>' : (name||mail); if(who) (ty===2 ? em.cc : ty===3 ? em.bcc : em.to).push(who); }
    else if(k.type===1 && /^__attach_version1\.0_#/i.test(k.name)){ const A=vwMsgProps(F, k, 8);
      const how=(A.fix['3705']||{}).lo, hidden=!!(A.fix['7FFE']||{}).lo, cid=(A.str['3712']||'').replace(/^<|>$/g,'');
      if(how===5 && A.node['3701']){ const sub=vwMsg(F, A.node['3701'], 24);
        em.atts.push({name:(A.str['3001']||sub.subject||'Attached email').replace(/[\\/:*?"<>|]/g,'')+'.msg', type:'application/vnd.ms-outlook', email:sub, size:0}); continue; }
      const bytes=A.bin['3701']; if(!bytes) continue;
      em.atts.push({name:A.str['3707']||A.str['3704']||A.str['3001']||'Attachment', type:A.str['370E']||'', bytes, size:bytes.length, cid, inline:hidden || !!cid}); }
  }
  if(!em.to.length && S['0E04']) em.to=S['0E04'].split(/;\s*/).filter(Boolean);
  if(!em.cc.length && S['0E03']) em.cc=S['0E03'].split(/;\s*/).filter(Boolean);
  if(P.bin['1013']){ const b=P.bin['1013'], head=vwBstr(b.subarray(0,2048)), mc=/charset=["']?([\w-]+)/i.exec(head);
    em.html=vwDec(b, mc ? mc[1] : ((P.fix['3FDE']||{}).lo || P.cp || 'utf-8')); }
  else if(S['1013']) em.html=S['1013'];
  else if(P.bin['1009']){ try{ const r=vwRtf(vwLzfu(P.bin['1009'])); if(r.html) em.html=r.text; else if(!em.text) em.text=r.text; }catch(e){} }
  return em;
}
/* compressed RTF (MS-OXRTFCP) */
const VW_LZ='{\\rtf1\\ansi\\mac\\deff0\\deftab720{\\fonttbl;}{\\f0\\fnil \\froman \\fswiss \\fmodern \\fscript \\fdecor MS Sans SerifSymbolArialTimes New RomanCourier{\\colortbl\\red0\\green0\\blue0\r\n\\par \\pard\\plain\\f0\\fs20\\b\\i\\u\\tab\\tx';
function vwLzfu(b){
  const d=vwDV(b), comp=d.getUint32(0,true), raw=d.getUint32(4,true), magic=d.getUint32(8,true);
  if(magic===0x414C454D) return b.subarray(16, 16+raw);
  if(magic!==0x75465A4C) throw new Error('not compressed RTF');
  const dict=new Uint8Array(4096); for(let i=0;i<VW_LZ.length;i++) dict[i]=VW_LZ.charCodeAt(i);
  let w=VW_LZ.length, i=16; const end=Math.min(b.length, comp+4), out=new Uint8Array(raw+16); let n=0;
  const put=c=>{ if(n<out.length) out[n++]=c; dict[w]=c; w=(w+1)&4095; };
  while(i<end){ const fl=b[i++];
    for(let bit=0; bit<8 && i<end; bit++){
      if(fl&(1<<bit)){ const off=(b[i]<<4)|(b[i+1]>>4), len=(b[i+1]&15)+2; i+=2; if(off===w) return out.subarray(0,n); for(let k=0;k<len;k++) put(dict[(off+k)&4095]); }
      else put(b[i++]);
    } }
  return out.subarray(0,n);
}
/* RTF to text, or to the HTML Outlook wrapped inside it (\fromhtml) */
const VW_RTF_SKIP=/^(fonttbl|colortbl|stylesheet|info|pict|object|header|footer|headerl|headerr|footerl|footerr|listtable|listoverridetable|rsidtbl|themedata|colorschememapping|latentstyles|datastore|xmlnstbl|generator|mmathPr|fldinst|filetbl|revtbl|pgdsctbl|nonshppict|pntext|pntxta|pntxtb|pn|listtext)$/;
function vwRtf(bytes){
  const s=vwBstr(vwU8(bytes)), html=/\\fromhtml1/.test(s.slice(0,600));
  const cpm=/\\ansicpg(\d+)/.exec(s.slice(0,2000)); const cp=cpm ? +cpm[1] : 1252;
  let out='', pend=[]; const flush=()=>{ if(pend.length){ out+=vwDec(Uint8Array.from(pend), cp); pend=[]; } };
  const emit=t=>{ flush(); out+=t; };
  const st=[{skip:false, hr:false, uc:1, tag:false}]; let cur=st[0], first=false, skipU=0;
  for(let i=0;i<s.length;i++){
    const c=s[i];
    if(c==='{'){ st.push(cur={skip:cur.skip, hr:cur.hr, uc:cur.uc, tag:cur.tag}); first=true; continue; }
    if(c==='}'){ if(st.length>1) st.pop(); cur=st[st.length-1]; first=false; continue; }
    if(c==='\r' || c==='\n') continue;
    if(c==='\\'){
      const n=s[i+1];
      if(n==='\\' || n==='{' || n==='}'){ i++; if(skipU>0){ skipU--; continue; } if(!cur.skip && (!cur.hr || cur.tag)) pend.push(n.charCodeAt(0)); first=false; continue; }
      if(n==="'"){ const h=parseInt(s.substr(i+2,2),16); i+=3; if(skipU>0){ skipU--; continue; } if(!cur.skip && (!cur.hr || cur.tag) && !isNaN(h)) pend.push(h); first=false; continue; }
      if(n==='*'){ i++; if(first){ const m=/^\\([a-z]+)/.exec(s.slice(i+1,i+40)); if(m && /^htmltag/.test(m[1]) && html){ cur.tag=true; } else cur.skip=true; } continue; }
      if(n==='~'){ i++; if(!cur.skip && (!cur.hr || cur.tag)) emit(' '); continue; }
      if(n==='-' || n==='_'){ i++; continue; }
      const m=/^([a-zA-Z]+)(-?\d+)? ?/.exec(s.slice(i+1,i+40)); if(!m){ i++; continue; }
      i+=m[0].length; const wd=m[1], p=m[2]!=null ? +m[2] : null, was=first; first=false;
      if(was && VW_RTF_SKIP.test(wd)){ cur.skip=true; continue; }
      if(/^htmltag/.test(wd)){ cur.tag=true; continue; }
      if(wd==='htmlrtf'){ cur.hr = p!==0; continue; }
      if(wd==='uc'){ cur.uc=p||0; continue; }
      if(wd==='u'){ if(!cur.skip && (!cur.hr || cur.tag)){ let v=p; if(v<0) v+=65536; emit(String.fromCharCode(v)); } skipU=cur.uc; continue; }
      if(cur.skip || (cur.hr && !cur.tag)) continue;
      if(wd==='par' || wd==='line') emit(html && !cur.tag ? '' : '\n'); else if(wd==='tab') emit('\t');
      continue;
    }
    if(skipU>0){ skipU--; continue; }
    first=false;
    if(!cur.skip && (!cur.hr || cur.tag)) pend.push(c.charCodeAt(0)&255);
  }
  flush();
  return {html, text: html ? out : out.replace(/\n{3,}/g,'\n\n').trim()};
}

/* ---------- .eml (MIME) ---------- */
function vwWords(s){
  s=s.replace(/(=\?[^?]+\?[BbQq]\?[^?]*\?=)\s+(?==\?)/g,'$1');
  return s.replace(/=\?([^?*]+)(?:\*[^?]*)?\?([BbQq])\?([^?]*)\?=/g,(all,cs,enc,txt)=>{
    try{ const raw = /b/i.test(enc) ? atob(txt) : txt.replace(/_/g,' ').replace(/=([0-9A-Fa-f]{2})/g,(x,h)=>String.fromCharCode(parseInt(h,16)));
      return vwDec(vwSbytes(raw), cs); }catch(e){ return all; } });
}
const vwHdr = v => vwWords(vwUtf8(vwSbytes(v||'')));
function vwParam(v, name){
  v=String(v||''); const ext=new RegExp(';\\s*'+name+"\\*=\\s*([^']*)'[^']*'([^;]*)",'i').exec(v);
  if(ext){ try{ return vwDec(vwSbytes(unescape(ext[2].trim().replace(/^"|"$/g,''))), ext[1]||'utf-8'); }catch(e){} }
  const parts=[]; const re=new RegExp(';\\s*'+name+'\\*(\\d+)(\\*?)=\\s*("([^"]*)"|[^;]*)','ig'); let m;
  while((m=re.exec(v))) parts[+m[1]]= m[4]!=null ? m[4] : m[3].trim();
  if(parts.length){ let j=parts.join(''); const e=/^([^']*)'[^']*'(.*)$/.exec(j); if(e){ try{ j=vwDec(vwSbytes(unescape(e[2])), e[1]||'utf-8'); }catch(x){} } return j; }
  const p=new RegExp('(?:^|;)\\s*'+name+'=\\s*("([^"]*)"|[^;]*)','i').exec(v);
  return p ? vwHdr(p[2]!=null ? p[2] : p[1].trim()) : '';
}
function vwSplitPart(raw){
  const m=/\r?\n\r?\n/.exec(raw), head=m ? raw.slice(0,m.index) : raw, body=m ? raw.slice(m.index+m[0].length) : '';
  const H={}; head.replace(/\r?\n[ \t]+/g,' ').split(/\r?\n/).forEach(l=>{ const i=l.indexOf(':'); if(i>0){ const k=l.slice(0,i).trim().toLowerCase(); if(!(k in H)) H[k]=l.slice(i+1).trim(); } });
  return {H, body};
}
function vwBody(H, body){
  const cte=String(H['content-transfer-encoding']||'').toLowerCase();
  if(cte==='base64'){ try{ return atob(body.replace(/[^A-Za-z0-9+/=]/g,'').replace(/=+(?=[A-Za-z0-9+/])/g,'')); }catch(e){ return ''; } }
  if(cte==='quoted-printable') return body.replace(/[ \t]+(?=\r?\n)/g,'').replace(/=\r?\n/g,'').replace(/=([0-9A-Fa-f]{2})/g,(x,h)=>String.fromCharCode(parseInt(h,16)));
  return body;
}
function vwEml(bytes){
  const em={subject:'', fromName:'', fromEmail:'', date:null, to:[], cc:[], bcc:[], html:'', text:'', atts:[]};
  const top=vwSplitPart(vwBstr(vwU8(bytes))), H=top.H;
  const from=vwHdr(H.from||''), fm=/^\s*"?([^"<]*?)"?\s*<([^>]+)>/.exec(from);
  em.fromName=fm ? fm[1].trim() : ''; em.fromEmail=fm ? fm[2].trim() : from.trim();
  em.subject=vwHdr(H.subject||''); const dt=H.date ? new Date(H.date) : null; em.date=dt && !isNaN(dt) ? dt : null;
  const list=v=>vwHdr(v||'').split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(x=>x.trim().replace(/^"([^"]*)"/,'$1')).filter(Boolean);
  em.to=list(H.to); em.cc=list(H.cc);
  const walk=(P, depth)=>{
    if(depth>8) return;
    const ct=String(P.H['content-type']||'text/plain'), type=ct.split(';')[0].trim().toLowerCase();
    const disp=String(P.H['content-disposition']||''), name=vwParam(disp,'filename')||vwParam(ct,'name');
    if(/^multipart\//.test(type)){ const bd=vwParam(ct,'boundary'); if(!bd) return;
      const esc=bd.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'), chunks=P.body.split(new RegExp('(?:^|\\r?\\n)--'+esc+'(?:--)?[ \\t]*(?=\\r?\\n|$)'));
      chunks.slice(1).forEach(c=>{ const t=c.replace(/^\r?\n/,''); if(t.trim()) walk(vwSplitPart(t), depth+1); }); return; }
    const data=vwBody(P.H, P.body), cid=String(P.H['content-id']||'').replace(/^\s*<|>\s*$/g,'');
    if(type==='message/rfc822'){ const sub=vwEml(vwSbytes(data)); em.atts.push({name:(name||(sub.subject||'Attached email').replace(/[\\/:*?"<>|]/g,'')+'.eml'), type:'message/rfc822', email:sub, size:data.length}); return; }
    const isAtt=/^\s*attachment/i.test(disp) || (name && !/^text\/(plain|html)$/.test(type)) || (!/^text\//.test(type) && !/^multipart/.test(type));
    if(!isAtt && type==='text/html'){ em.html+=vwDec(vwSbytes(data), vwParam(ct,'charset')||'utf-8'); return; }
    if(!isAtt && type==='text/plain'){ em.text+=(em.text ? '\n\n' : '')+vwDec(vwSbytes(data), vwParam(ct,'charset')||'utf-8'); return; }
    const b=vwSbytes(data); em.atts.push({name:name||('Attachment.'+(type.split('/')[1]||'bin')), type, bytes:b, size:b.length, cid, inline:/^\s*inline/i.test(disp) && !!cid});
  };
  walk(top, 0);
  return em;
}

/* ---------- .docx / .xlsx / .pptx (zip files) ---------- */
async function vwUnzip(buf){
  const a=vwU8(buf), d=vwDV(a); let e=-1;
  for(let i=a.length-22; i>=Math.max(0,a.length-65557); i--) if(d.getUint32(i,true)===0x06054B50){ e=i; break; }
  if(e<0) throw new Error('not a zip file');
  const n=d.getUint16(e+10,true); let o=d.getUint32(e+16,true); const F={};
  for(let k=0;k<n && o+46<=a.length;k++){
    if(d.getUint32(o,true)!==0x02014B50) break;
    const meth=d.getUint16(o+10,true), csz=d.getUint32(o+20,true), nl=d.getUint16(o+28,true), xl=d.getUint16(o+30,true), cl=d.getUint16(o+32,true), lo=d.getUint32(o+42,true);
    const name=new TextDecoder().decode(a.subarray(o+46,o+46+nl)); F[name]={meth, csz, lo}; o+=46+nl+xl+cl; }
  const cache={};
  const get=async name=>{ const f=F[name]; if(!f) return null; if(cache[name]) return cache[name];
    const ln=d.getUint16(f.lo+26,true), lx=d.getUint16(f.lo+28,true), raw=a.subarray(f.lo+30+ln+lx, f.lo+30+ln+lx+f.csz);
    let out; if(f.meth===0) out=raw; else if(f.meth===8){
      if(typeof DecompressionStream!=='function') throw new Error('This browser can’t open zipped files.');
      out=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
    else throw new Error('unsupported zip method'); cache[name]=out; return out; };
  const xml=async name=>{ const b=await get(name); return b ? new DOMParser().parseFromString(vwUtf8(b), 'application/xml') : null; };
  return {has:n=>!!F[n], names:()=>Object.keys(F), get, xml};
}
const vwKids = (n, local) => Array.from(n ? n.children : []).filter(c=>!local || c.localName===local);
const vwFind = (n, local) => n ? Array.from(n.getElementsByTagNameNS('*', local)) : [];
const VW_RNS='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const vwRid = (n, local) => n ? (n.getAttributeNS(VW_RNS, local||'id') || '') : '';
const vwAttr = (n, local) => { if(!n) return ''; for(const at of Array.from(n.attributes)) if(at.localName===local) return at.value; return ''; };
async function vwRels(Z, path){ const dir=path.replace(/[^/]*$/,''), R={}, x=await Z.xml(dir+'_rels/'+path.slice(dir.length)+'.rels');
  vwFind(x,'Relationship').forEach(r=>{ const t=r.getAttribute('Target')||'', ext=r.getAttribute('TargetMode')==='External';
    R[r.getAttribute('Id')]={t: ext ? t : vwJoin(dir, t), ext}; }); return R; }
function vwJoin(dir, t){ if(t[0]==='/') return t.slice(1); const p=(dir+t).split('/'), o=[]; p.forEach(s=>{ if(s==='..') o.pop(); else if(s && s!=='.') o.push(s); }); return o.join('/'); }
const VW_IMG={png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', gif:'image/gif', bmp:'image/bmp', webp:'image/webp', svg:'image/svg+xml'};
function vwSafeUrl(u){ return /^(https?:|mailto:)/i.test(String(u||'').trim()) ? String(u).trim() : ''; }

async function vwDocx(buf){
  const Z=await vwUnzip(buf), doc=await Z.xml('word/document.xml'); if(!doc) throw new Error('no document');
  const R=await vwRels(Z,'word/document.xml'), wrap=el('div','vwdoc vwpaper');
  const run=(r, into)=>{ const pr=vwKids(r,'rPr')[0], on=k=>{ const x=vwKids(pr,k)[0]; return x && !/^(0|false|none)$/.test(vwAttr(x,'val')); };
    let node=into; const wrapIn=t=>{ const e=el(t); node.appendChild(e); node=e; };
    if(on('b')) wrapIn('b'); if(on('i')) wrapIn('i'); if(on('u')) wrapIn('u'); if(on('strike')) wrapIn('s');
    for(const c of vwKids(r)){
      if(c.localName==='t') node.appendChild(document.createTextNode(c.textContent));
      else if(c.localName==='tab') node.appendChild(document.createTextNode('\t'));
      else if(c.localName==='br' || c.localName==='cr') node.appendChild(el('br'));
      else if(c.localName==='drawing' || c.localName==='pict'){ const bl=vwFind(c,'blip')[0]||vwFind(c,'imagedata')[0]; const id=vwRid(bl,'embed')||vwRid(bl,'id');
        if(id && R[id] && !R[id].ext) imgs.push({id:R[id].t, at:node.appendChild(el('span','vwimg'))}); } } };
  const imgs=[];
  const para=(p, into)=>{
    const pr=vwKids(p,'pPr')[0], sty=vwAttr(vwKids(pr,'pStyle')[0],'val'), num=vwKids(pr,'numPr')[0];
    const hm=/^(?:Heading|heading)\s?(\d)$/.exec(sty)||(/^Title$/i.test(sty) ? [0,'1'] : null);
    const e=el(hm ? 'h'+Math.min(6, (+hm[1])+1) : num ? 'li' : 'p'); if(num) e.style.marginLeft=(1.2+1.2*(+vwAttr(vwKids(num,'ilvl')[0],'val')||0))+'em';
    const jc=vwAttr(vwKids(pr,'jc')[0],'val'); if(/^(center|right)$/.test(jc)) e.style.textAlign=jc;
    for(const c of vwKids(p)){
      if(c.localName==='r') run(c, e);
      else if(c.localName==='hyperlink'){ const id=vwRid(c), u=id && R[id] ? vwSafeUrl(R[id].t) : ''; const a=el(u ? 'a' : 'span'); if(u){ a.href=u; a.target='_blank'; a.rel='noopener'; }
        vwKids(c,'r').forEach(r=>run(r,a)); e.appendChild(a); }
      else if(c.localName==='ins' || c.localName==='smartTag' || c.localName==='sdt'){ vwFind(c,'r').forEach(r=>run(r,e)); }
    }
    if(!e.childNodes.length) e.appendChild(el('br'));
    into.appendChild(e);
  };
  const block=(n, into)=>{
    for(const c of vwKids(n)){
      if(c.localName==='p') para(c, into);
      else if(c.localName==='tbl'){ const t=el('table','vwtbl'); vwKids(c,'tr').forEach(tr=>{ const row=el('tr'); vwKids(tr,'tc').forEach(tc=>{ const td=el('td');
          const sp=+vwAttr(vwKids(vwKids(tc,'tcPr')[0],'gridSpan')[0],'val'); if(sp>1) td.colSpan=sp; block(tc, td); row.appendChild(td); }); t.appendChild(row); }); into.appendChild(t); }
      else if(c.localName==='sdt'){ block(vwKids(c,'sdtContent')[0], into); }
    }
  };
  block(vwKids(doc.documentElement,'body')[0], wrap);
  for(const im of imgs){ const b=await Z.get(im.id).catch(()=>null); if(!b) continue; const i=el('img'); i.alt=''; i.src='data:'+(VW_IMG[vwExt(im.id)]||'image/png')+';base64,'+vwB64(b); im.at.appendChild(i); }
  return wrap;
}

function vwColIdx(ref){ const m=/^([A-Z]+)/.exec(ref||''); if(!m) return -1; let n=0; for(const ch of m[1]) n=n*26+ch.charCodeAt(0)-64; return n-1; }
function vwColName(i){ let s=''; i++; while(i>0){ const r=(i-1)%26; s=String.fromCharCode(65+r)+s; i=Math.floor((i-1)/26); } return s; }
const VW_NF={1:'0',2:'0.00',3:'#,##0',4:'#,##0.00',9:'0%',10:'0.00%',37:'#,##0',38:'#,##0',39:'#,##0.00',40:'#,##0.00',44:'$#,##0.00',5:'$#,##0',6:'$#,##0',7:'$#,##0.00',8:'$#,##0.00'};
function vwNum(v, code, date1904){
  const n=+v; if(v==='' || isNaN(n)) return v;
  const c=String(code||'').split(';')[0], bare=c.replace(/"[^"]*"|\\.|\[[^\]]*\]/g,'');
  if(code && /[dmyhs]/i.test(bare) && !/^General$/i.test(c)){
    const ms=Math.round((n-(date1904 ? -1462 : 0)-25569)*86400000), dt=new Date(ms); if(isNaN(dt)) return v;
    const hasDate=/[dy]/i.test(bare) || /m{3,}/i.test(bare), hasTime=/[hs]/i.test(bare);
    const o={timeZone:'UTC'}; if(hasDate) Object.assign(o,{month:'short', day:'numeric', year:'numeric'}); if(hasTime) Object.assign(o,{hour:'numeric', minute:'2-digit'});
    return dt.toLocaleString('en-US', o);
  }
  if(/%/.test(bare)){ const dp=((/\.(0+)/.exec(bare)||[0,''])[1]).length; return (n*100).toFixed(dp)+'%'; }
  if(/[0#]/.test(bare)){ const dp=((/\.(0+)/.exec(bare)||[0,''])[1]).length, cur=/\$|€|£/.exec(c);
    const s=Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:dp, maximumFractionDigits:dp, useGrouping:/,/.test(bare)});
    return (n<0 ? (/\(/.test(String(code).split(';')[1]||'') ? '(' : '-') : '')+(cur ? cur[0] : '')+s+(n<0 && /\(/.test(String(code).split(';')[1]||'') ? ')' : ''); }
  return String(Math.abs(n)<1e15 && n%1 ? +n.toPrecision(12) : n);
}
async function vwXlsx(buf){
  const Z=await vwUnzip(buf), wb=await Z.xml('xl/workbook.xml'); if(!wb) throw new Error('no workbook');
  const R=await vwRels(Z,'xl/workbook.xml'), date1904=/^(1|true)$/.test(vwAttr(vwFind(wb,'workbookPr')[0],'date1904'));
  const ss=[]; const sx=await Z.xml('xl/sharedStrings.xml'); vwFind(sx,'si').forEach(si=>ss.push(vwFind(si,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('')));
  const fmts=Object.assign({}, VW_NF), xfs=[]; const st=await Z.xml('xl/styles.xml');
  vwFind(st,'numFmt').forEach(f=>{ fmts[f.getAttribute('numFmtId')]=f.getAttribute('formatCode'); });
  [14,15,16,17,22].forEach(i=>{ if(!(i in fmts)) fmts[i]= i===22 ? 'm/d/yyyy h:mm' : 'm/d/yyyy'; }); [18,19,20,21,45,46,47].forEach(i=>{ if(!(i in fmts)) fmts[i]='h:mm'; });
  const cx=vwFind(st,'cellXfs')[0]; vwKids(cx,'xf').forEach(x=>xfs.push(fmts[x.getAttribute('numFmtId')]||''));
  const sheets=[];
  for(const s of vwFind(wb,'sheet')){
    if(/hidden/i.test(s.getAttribute('state')||'')) continue;
    const r=R[vwRid(s)]; if(!r) continue; const x=await Z.xml(r.t); if(!x) continue;
    const rows=[]; let maxC=0;
    vwFind(x,'row').forEach(row=>{ const ri=(+row.getAttribute('r')||rows.length+1)-1; if(ri>5000) return; const cells=[]; let ci=-1;
      vwKids(row,'c').forEach(c=>{ const ref=c.getAttribute('r'); ci= ref ? vwColIdx(ref) : ci+1; if(ci>200) return;
        const t=c.getAttribute('t')||'n', v=(vwKids(c,'v')[0]||{}).textContent||'';
        let out = t==='s' ? (ss[+v]||'') : t==='inlineStr' ? vwFind(c,'t').map(n=>n.textContent).join('') : t==='b' ? (v==='1' ? 'TRUE' : 'FALSE') : t==='str' || t==='e' ? v : vwNum(v, xfs[+c.getAttribute('s')||0], date1904);
        if(out!=='' && out!=null){ cells[ci]=out; maxC=Math.max(maxC, ci+1); } });
      if(cells.length) rows[ri]=cells; });
    sheets.push({name:s.getAttribute('name')||'Sheet', rows, maxC});
  }
  const wrap=el('div','vwxl'), tabs=el('div','vwtabs'), body=el('div','vwxlb');
  const show=k=>{ Array.from(tabs.children).forEach((b,j)=>b.classList.toggle('on', j===k)); body.textContent='';
    const S=sheets[k]; if(!S.rows.length){ body.appendChild(el('p','vwnone','This sheet is empty.')); return; }
    const last=Math.min(S.rows.length, 2000), t=el('table','vwgrid'), hr=el('tr'); hr.appendChild(el('th'));
    for(let c=0;c<S.maxC;c++) hr.appendChild(el('th',null,vwColName(c))); t.appendChild(hr);
    for(let r=0;r<last;r++){ const tr=el('tr'); tr.appendChild(el('th',null,String(r+1))); const row=S.rows[r]||[];
      for(let c=0;c<S.maxC;c++){ const v=row[c]; const td=el('td',null,v==null ? '' : String(v)); if(v!=null && /^[-($€£]?[\d,.]+%?\)?$/.test(String(v))) td.className='n'; tr.appendChild(td); } t.appendChild(tr); }
    body.appendChild(t); if(S.rows.length>last) body.appendChild(el('p','vwnone','Showing the first '+last+' rows of '+S.rows.length+'. Download it to see the rest.')); };
  sheets.forEach((S,k)=>{ const b=el('button','vwtab',S.name); b.type='button'; b.addEventListener('click',()=>show(k)); tabs.appendChild(b); });
  if(!sheets.length) throw new Error('no sheets');
  if(sheets.length>1) wrap.appendChild(tabs); wrap.appendChild(body); show(0);
  return wrap;
}
async function vwPptx(buf){
  const Z=await vwUnzip(buf), pr=await Z.xml('ppt/presentation.xml'); if(!pr) throw new Error('no presentation');
  const R=await vwRels(Z,'ppt/presentation.xml'), wrap=el('div','vwslides'); let k=0;
  for(const s of vwFind(pr,'sldId')){ const r=R[vwRid(s)]; if(!r) continue; const x=await Z.xml(r.t); if(!x) continue; k++;
    const card=el('div','vwslide vwpaper'); card.appendChild(el('div','vwsn','Slide '+k));
    vwFind(x,'sp').forEach(sp=>{ const ph=vwAttr(vwFind(sp,'ph')[0],'type'), paras=vwFind(sp,'p').map(p=>vwFind(p,'t').map(t=>t.textContent).join('')).filter(t=>t.trim());
      paras.forEach((t,i)=>card.appendChild(el(/title/i.test(ph) && i===0 ? 'h3' : 'p', null, t))); });
    vwFind(x,'graphicFrame').forEach(g=>vwFind(g,'tr').forEach(tr=>{ const t=vwFind(tr,'tc').map(tc=>vwFind(tc,'t').map(n=>n.textContent).join('')).join(' · '); if(t.trim()) card.appendChild(el('p',null,t)); }));
    if(card.children.length===1) card.appendChild(el('p','vwnone','No words on this slide.'));
    wrap.appendChild(card); }
  if(!k) throw new Error('no slides');
  return wrap;
}

/* ---------- text, tables and email ---------- */
function vwLinkify(text, into){
  const re=/\b(https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]])|([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g; let at=0, m;
  while((m=re.exec(text))){ if(m.index>at) into.appendChild(document.createTextNode(text.slice(at,m.index)));
    const a=el('a',null,m[0]); a.href=m[1] ? m[1] : 'mailto:'+m[2]; a.target='_blank'; a.rel='noopener'; into.appendChild(a); at=m.index+m[0].length; }
  if(at<text.length) into.appendChild(document.createTextNode(text.slice(at)));
  return into;
}
function vwCsv(text, sep){
  const rows=[]; let row=[], f='', q=false;
  for(let i=0;i<text.length;i++){ const c=text[i];
    if(q){ if(c==='"'){ if(text[i+1]==='"'){ f+='"'; i++; } else q=false; } else f+=c; continue; }
    if(c==='"' && f===''){ q=true; continue; }
    if(c===sep){ row.push(f); f=''; continue; }
    if(c==='\n' || c==='\r'){ if(c==='\r' && text[i+1]==='\n') i++; row.push(f); rows.push(row); row=[]; f=''; continue; }
    f+=c; }
  if(f!=='' || row.length){ row.push(f); rows.push(row); }
  const t=el('table','vwgrid'), last=Math.min(rows.length, 2000);
  rows.slice(0,last).forEach((r,i)=>{ const tr=el('tr'); r.forEach(v=>tr.appendChild(el(i===0 ? 'th' : 'td', null, v))); t.appendChild(tr); });
  const w=el('div','vwxlb'); w.appendChild(t); if(rows.length>last) w.appendChild(el('p','vwnone','Showing the first '+last+' rows of '+rows.length+'. Download it to see the rest.'));
  return w;
}
const vwPre = text => vwLinkify(text, el('div','vwtext vwpaper'));
function vwFrame(html, title){
  const fr=el('iframe','vwframe'); fr.title=title||'Message';
  fr.setAttribute('sandbox','allow-popups allow-popups-to-escape-sandbox');
  fr.setAttribute('referrerpolicy','no-referrer');
  fr.srcdoc='<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>html{background:#fff}body{margin:16px 18px;color:#1d2430;font:14px/1.5 -apple-system,"Segoe UI",Roboto,Arial,sans-serif;overflow-wrap:anywhere}img{max-width:100%;height:auto}table{max-width:100%}pre{white-space:pre-wrap}</style></head><body>'+
    String(html).replace(/<script\b[\s\S]*?<\/script\s*>/gi,'').replace(/<base\b[^>]*>/gi,'').replace(/<meta\b[^>]*http-equiv[^>]*>/gi,'')+'</body></html>';
  return fr;
}
function vwWhen(d){ return d ? d.toLocaleString('en-US',{weekday:'short', month:'short', day:'numeric', year:'numeric', hour:'numeric', minute:'2-digit'}) : ''; }
function vwEmailView(em, open){
  const w=el('div','vwmail');
  const hd=el('div','vwmh');
  const row=(k, v)=>{ if(!v) return; const r=el('div','vwmr'); r.appendChild(el('span','k',k)); r.appendChild(vwLinkify(v, el('span','v'))); hd.appendChild(r); };
  row('From', em.fromName && em.fromEmail && em.fromName!==em.fromEmail ? em.fromName+' <'+em.fromEmail+'>' : (em.fromName||em.fromEmail));
  row('To', em.to.join('; ')); row('Cc', em.cc.join('; ')); row('Bcc', em.bcc.join('; ')); row('Sent', vwWhen(em.date));
  w.appendChild(hd);
  let html=em.html; const used=new Set();
  if(html){ const byCid={}; em.atts.forEach(a=>{ if(a.cid && a.bytes) byCid[a.cid.toLowerCase()]=a; });
    html=html.replace(/(["'(])cid:([^"')\s>]+)/gi,(all,q,id)=>{ let k=id; try{ k=decodeURIComponent(id); }catch(e){} const a=byCid[k.toLowerCase()];
      if(!a) return all; used.add(a); return q+'data:'+(a.type && /^image\//.test(a.type) ? a.type : (VW_IMG[vwExt(a.name)]||'image/png'))+';base64,'+vwB64(a.bytes); }); }
  const files=em.atts.filter(a=>!used.has(a) && !(a.inline && a.cid && html && /^image\//.test(a.type||'')));
  if(files.length){ const fl=el('div','vwmatt'); fl.appendChild(el('span','k', files.length+' attached'));
    files.forEach(a=>{ const b=el('button','vwchip'); b.type='button'; b.title=window.__attCanView(a) ? 'Look at it' : 'Download it';
      b.appendChild(attIcon(a)); const t=el('span',null,a.name); if(a.size) t.appendChild(el('small',null,' '+vwSize(a.size))); b.appendChild(t);
      b.addEventListener('click',()=>open(a)); fl.appendChild(b); });
    w.appendChild(fl); }
  if(html) w.appendChild(vwFrame(html, em.subject));
  else { const t=vwPre(em.text || '(This email has no message text.)'); t.classList.add('vwprose'); w.appendChild(t); }
  return w;
}

/* ---------- the pop-up ---------- */
async function vwBytes(a){
  if(a.bytes) return vwU8(a.bytes);
  if(a.blob) return new Uint8Array(await a.blob.arrayBuffer());
  return new Uint8Array(await (await attBlob(a.id)).arrayBuffer());
}
async function vwSave(a){
  if(a.id && !a.bytes && !a.email) return attDownload(a);
  try{ const dl=await window.claude.use('downloads'); if(!dl){ toast('Downloads are not available here.'); return; }
    let data=a.bytes ? new Blob([a.bytes], {type:a.type||'application/octet-stream'}) : null;
    if(!data && a.email) data=new Blob([vwEmailText(a.email)], {type:'text/plain'});
    await dl.save({filename: a.email && !a.bytes ? (a.name||'email').replace(/\.(msg|eml)$/i,'')+'.txt' : (a.name||'file'), data}); }
  catch(e){ if(e && e.code==='declined') return; toast('That file didn’t download. Try again.'); }
}
function vwEmailText(em){ return ['From: '+(em.fromName ? em.fromName+' <'+em.fromEmail+'>' : em.fromEmail), 'To: '+em.to.join('; '), em.cc.length ? 'Cc: '+em.cc.join('; ') : '', 'Sent: '+vwWhen(em.date), 'Subject: '+em.subject, '', em.text || ''].filter((x,i)=>x!=='' || i===5).join('\n'); }
async function vwRender(a){
  const k = a.email ? 'mail' : vwKind(a);
  const urlOf=async type=>URL.createObjectURL(new Blob([await vwBytes(a)], {type: type||a.type||''}));
  if(k==='mail') return {node:vwEmailView(a.email, x=>{ x.parent=a; vwOpen(x, a); }), title:a.email.subject||a.name, email:a.email};
  if(k==='image'){ const im=el('img'); im.alt=a.name||''; im.src=await urlOf(VW_IMG[vwExt(a.name)]||a.type); const v=el('div','attview'); v.appendChild(im); return {node:v}; }
  if(k==='pdf'){ const v=el('div','attview'), fr=el('iframe'); fr.src=await urlOf('application/pdf'); fr.title=a.name||'PDF'; v.appendChild(fr); v.appendChild(el('p','note','If the PDF doesn’t show here, download it to open it.')); return {node:v}; }
  if(k==='video' || k==='audio'){ const m=el(k); m.controls=true; m.src=await urlOf(); m.className='vwmedia'; return {node:m}; }
  const b=await vwBytes(a);
  if(k==='msg'){ const em=vwMsg(vwCfb(b), null, 32); return {node:vwEmailView(em, x=>{ x.parent=a; vwOpen(x, a); }), title:em.subject||a.name, email:em}; }
  if(k==='eml'){ const em=vwEml(b); return {node:vwEmailView(em, x=>{ x.parent=a; vwOpen(x, a); }), title:em.subject||a.name, email:em}; }
  if(k==='docx') return {node:await vwDocx(b)};
  if(k==='xlsx') return {node:await vwXlsx(b)};
  if(k==='pptx') return {node:await vwPptx(b)};
  if(k==='csv' || k==='tsv') return {node:vwCsv(vwUtf8(b), k==='tsv' ? '\t' : ',')};
  if(k==='rtf') return {node:vwPre(vwRtf(b).text)};
  if(k==='html') return {node:vwFrame(vwUtf8(b), a.name)};
  if(k==='text'){ let t=vwUtf8(b); if(vwExt(a.name)==='json' || /json/.test(a.type||'')){ try{ t=JSON.stringify(JSON.parse(t), null, 2); }catch(e){} } return {node:vwPre(t)}; }
  return null;
}
let vwSeq=0;
async function vwOpen(a, back){
  if(!a.email && !vwKind(a)) return a.id && !a.bytes ? attDownload(a) : vwSave(a);
  const my=++vwSeq;
  sheet(box=>{ box.classList.add('attsheet','vwsheet'); box.appendChild(el('h2',null, a.name||'File')); box.appendChild(el('p','vwload','Opening '+(a.name||'the file')+'…')); });
  let r=null, why='';
  try{ r=await vwRender(a); }catch(e){ why=String(e && e.message || e); }
  const box=$('#sheet-box'); if(my!==vwSeq || !box || $('#sheet').hidden) return;
  if(r) a._title=r.title||a.name;
  box.textContent='';
  if(back){ const bk=el('button','btn ghost sm vwback','← Back to '+(back._title||back.name||'the email')); bk.type='button'; bk.addEventListener('click',()=>vwOpen(back, back.parent)); box.appendChild(bk); }
  const h=el('h2',null, r && r.title || a.name || 'File'); h.id='sheet-t'; box.appendChild(h);
  if(r && r.email && a.name && r.title!==a.name.replace(/\.(msg|eml)$/i,'') && r.title.replace(/[^a-z0-9]/gi,'')!==a.name.replace(/\.(msg|eml)$/i,'').replace(/[^a-z0-9]/gi,'')) box.appendChild(el('p','vwfn', a.name+(a.size ? ' · '+vwSize(a.size) : '')));
  if(r) box.appendChild(r.node);
  else box.appendChild(el('p','vwnone','This file couldn’t be shown here'+(why && /browser/.test(why) ? ' ('+why+')' : '')+'. Download it to open it.'));
  const acts=el('div','modal-acts');
  const d=el('button','btn ghost', r && r.email && !a.id && !a.bytes ? 'Download as Text' : 'Download'); d.type='button'; d.addEventListener('click', ()=> vwSave(a));
  const c=el('button','btn','Close'); c.type='button'; c.addEventListener('click', closeSheet);
  acts.appendChild(d); acts.appendChild(c); box.appendChild(acts);
  c.focus();
}

/* a file inside an email remembers the email it came from, so Back returns there */
function vwView(a){ return vwOpen(a, null); }
/* the page's own attView hands every file to this (index.html checks window.__attViewer first) */
window.__attViewer = a => vwView(a);
window.__vw = {kind:vwKind, cfb:vwCfb, msg:(b)=>vwMsg(vwCfb(b), null, 32), eml:vwEml, rtf:vwRtf, lzfu:vwLzfu, open:vwView};

(function css(){
  const s=document.createElement('style'); s.id='vw-css'; s.textContent=`
#sheet-box.vwsheet{max-width:min(1100px,calc(100vw - 32px));width:min(1100px,calc(100vw - 32px))}
.vwsheet h2{overflow-wrap:anywhere}
.vwload,.vwnone{font-size:13.5px;color:var(--ink-3);margin:6px 0}
.vwfn{font-size:12px;color:var(--ink-3);margin:-6px 0 10px;overflow-wrap:anywhere}
.vwback{margin:0 0 8px}
.vwpaper{background:#fff;color:#1d2430;border:1px solid var(--rule);border-radius:4px}
.vwtext{white-space:pre-wrap;overflow-wrap:anywhere;font:13.5px/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;padding:14px 16px;max-height:68vh;overflow:auto}
.vwtext.vwprose{font:14px/1.55 -apple-system,"Segoe UI",Roboto,Arial,sans-serif}
.vwtext a,.vwdoc a,.vwmh a{color:#1a5fb4}
.vwdoc{padding:22px 28px;max-height:68vh;overflow:auto;font:14px/1.55 -apple-system,"Segoe UI",Roboto,Arial,sans-serif}
.vwdoc p{margin:0 0 8px;white-space:pre-wrap}.vwdoc li{display:list-item;list-style:disc;margin:0 0 4px;white-space:pre-wrap}
.vwdoc h2,.vwdoc h3,.vwdoc h4{margin:14px 0 8px;line-height:1.3;color:#0d314c}.vwdoc h2{font-size:21px}.vwdoc h3{font-size:17px}.vwdoc h4{font-size:15px}
.vwdoc img{max-width:100%;height:auto}
.vwtbl{border-collapse:collapse;margin:8px 0 12px;width:100%}.vwtbl td{border:1px solid #c9d2dc;padding:5px 7px;vertical-align:top}.vwtbl td p{margin:0}
.vwxl{display:flex;flex-direction:column;gap:8px}
.vwtabs{display:flex;flex-wrap:wrap;gap:4px}
.vwtab{border:1px solid var(--border-strong);border-radius:4px;background:var(--surface);color:var(--ink-2);font:inherit;font-size:12.5px;font-weight:600;padding:5px 10px;cursor:pointer}
.vwtab.on{background:var(--c1);border-color:var(--c1);color:#fff}
.vwxlb{max-height:66vh;overflow:auto;border:1px solid var(--rule);border-radius:4px;background:#fff}
.vwgrid{border-collapse:collapse;font-size:12.5px;color:#1d2430;min-width:100%}
.vwgrid th,.vwgrid td{border:1px solid #dde3ea;padding:4px 8px;white-space:nowrap;max-width:420px;overflow:hidden;text-overflow:ellipsis;text-align:left}
.vwgrid th{background:#f1f4f7;color:#55606e;font-weight:600;position:sticky;top:0}
.vwgrid tr > th:first-child{position:sticky;left:0;text-align:right;z-index:1}
.vwgrid td.n{text-align:right;font-variant-numeric:tabular-nums}
.vwslides{display:flex;flex-direction:column;gap:10px;max-height:68vh;overflow:auto}
.vwslide{padding:14px 18px}.vwslide h3{margin:2px 0 8px;font-size:17px;color:#0d314c}.vwslide p{margin:0 0 5px;font-size:13.5px}
.vwsn{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#6b7684;margin-bottom:6px}
.vwmedia{width:100%;max-height:68vh;background:#000;border-radius:4px}audio.vwmedia{background:none}
.vwmail{display:flex;flex-direction:column;gap:10px}
.vwmh{display:flex;flex-direction:column;gap:3px;padding:10px 12px;border:1px solid var(--rule);border-radius:4px;background:var(--surface-2)}
.vwmr{display:grid;grid-template-columns:56px 1fr;gap:8px;font-size:13px;line-height:1.45}
.vwmr .k,.vwmatt .k{color:var(--ink-3);font-weight:600}.vwmr .v{color:var(--ink);overflow-wrap:anywhere}
.vwmh a{color:var(--c1)}
.vwmatt{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:13px}
.vwchip{display:inline-flex;align-items:center;gap:7px;max-width:100%;border:1px solid var(--border-strong);border-radius:4px;background:var(--surface);color:var(--ink);font:inherit;font-size:12.5px;font-weight:600;padding:5px 9px;cursor:pointer;text-align:left}
.vwchip:hover{border-color:var(--c1);background:var(--sky-wash,var(--surface-2))}
.vwchip span{min-width:0;overflow-wrap:anywhere}.vwchip small{font-weight:400;color:var(--ink-3)}.vwchip .atti{width:16px;height:16px}
.vwframe{width:100%;height:62vh;border:1px solid var(--rule);border-radius:4px;background:#fff}
@media(max-width:620px){#sheet-box.vwsheet{width:auto}.vwdoc{padding:14px 14px}.vwframe{height:58vh}.vwmr{grid-template-columns:44px 1fr}}
`; document.head.appendChild(s); })();
