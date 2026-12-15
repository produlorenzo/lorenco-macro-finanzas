import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
export const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const fail = message => { throw new Error(message); };
const safeSlug = s => typeof s === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
export function validateManifest(m) {
  if (!m || m.schema !== 1 || !safeSlug(m.slug) || !Number.isSafeInteger(m.revision) || m.revision < 1 || !safeSlug(m.cycle)) fail('Invalid package identity');
  if (!Array.isArray(m.files) || m.files.length < 2 || m.files.length > 15) fail('Invalid file count');
  const note = 'content/notas/'+m.slug+'.mdx';
  const seen = new Set();
  let notes=0, covers=0;
  for (const f of m.files) {
    if (!f || typeof f.path !== 'string' || seen.has(f.path) || !/^[a-f0-9]{64}$/.test(f.sha256) || !Number.isSafeInteger(f.size) || f.size<1 || f.size>12000000) fail('Invalid file descriptor');
    seen.add(f.path);
    if (f.role==='note' && f.path===note) notes++;
    else if (['cover','chart'].includes(f.role) && /^public\/images\/(?:notas\/)?[a-z0-9][a-z0-9_-]*\.(?:webp|jpg|jpeg|png|svg)$/.test(f.path)) {
      if (f.role==='cover') { if (f.path.endsWith('.svg')) fail('Cover must be raster'); covers++; }
    } else fail('Forbidden path or role: '+f.path);
  }
  if (notes!==1 || covers!==1) fail('Exactly one note and cover required');
  return m;
}
export function verifyPackage(root,m) {
  validateManifest(m);
  const dir = fs.realpathSync(root);
  const files = m.files.map(f=>{
    const target = fs.realpathSync(path.join(dir,f.path));
    if (!target.startsWith(dir+path.sep) || !fs.statSync(target).isFile()) fail('Unsafe package path: '+f.path);
    const bytes=fs.readFileSync(target);
    if(bytes.length!==f.size || sha256(bytes)!==f.sha256) fail('Byte mismatch: '+f.path);
    return {...f,bytes};
  });
  const note=files.find(f=>f.role==='note').bytes.toString('utf8');
  const fm=note.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!fm || !/^status:[ \t]*["']?draft["']?[ \t]*$/m.test(fm[1])) fail('Review package must be draft');
  const cover=files.find(f=>f.role==='cover').path.slice('public'.length);
  const coverLine=fm[1].match(/^cover:[ \t]*["']?([^"'\r\n]+?)["']?[ \t]*$/m);
  if (!coverLine || coverLine[1]!==cover) fail('Cover reference mismatch');
  for(const f of files.filter(f=>f.role==='chart')) if(!note.includes(f.path.slice('public'.length))) fail('Chart missing from MDX: '+f.path);
  return {files,note,cover,manifestHash:sha256(Buffer.from(JSON.stringify(m)))};
}
export function publicationPlan(root,m,approval) {
  const checked=verifyPackage(root,m);
  if (!approval || approval.cycle!==m.cycle || approval.revision!==m.revision || approval.manifestHash!==checked.manifestHash || typeof approval.reference!=='string' || !approval.reference.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(approval.date)) fail('Approval missing or for another revision');
  const d=new Date(approval.date+'T00:00:00Z');
  if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==approval.date) fail('Invalid approval date');
  const note=checked.note.replace(/^---\r?\n([\s\S]*?)\r?\n---/, (all,fm)=>{
    if(!/^date:[ \t]*.+$/m.test(fm)) fail('Missing date');
    return all.replace(fm,fm.replace(/^status:[ \t]*["']?draft["']?[ \t]*$/m,'status: "published"').replace(/^date:[ \t]*.+$/m,'date: "'+approval.date+'"'));
  });
  return checked.files.map(f=>{
    const bytes=f.role==='note'?Buffer.from(note):f.bytes;
    return {path:f.path,role:f.role,size:bytes.length,sha256:sha256(bytes),bytes};
  });
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  try {
    const [dir,manifest,approval]=process.argv.slice(2);
    if(!dir||!manifest) fail('Usage: node scripts/editorial/verify-package.mjs PRIVATE_DIR MANIFEST_JSON [APPROVAL_JSON]');
    const m=JSON.parse(fs.readFileSync(manifest,'utf8'));
    const result=approval ? publicationPlan(dir,m,JSON.parse(fs.readFileSync(approval,'utf8'))).map(({bytes,...f})=>f) : {manifestHash:verifyPackage(dir,m).manifestHash,valid:true};
    console.log(JSON.stringify(result,null,2));
  } catch(e) { console.error(e.message); process.exitCode=1; }
}
