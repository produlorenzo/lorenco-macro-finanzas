import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {sha256,verifyPackage,publicationPlan,validateManifest} from './verify-package.mjs';
function fixture(t) {
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'editorial-test-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const note='---\ntitle: "Synthetic test"\ndate: "2026-12-15"\nstatus: "draft"\ncover: "/images/test-cover.png"\n---\n\nSynthetic content.\n';
 const entries=[['content/notas/test.mdx','note',Buffer.from(note)],['public/images/test-cover.png','cover',Buffer.from('synthetic bytes; not an actual image')]];
 const files=entries.map(([p,role,bytes])=>{const dst=path.join(root,p);fs.mkdirSync(path.dirname(dst),{recursive:true});fs.writeFileSync(dst,bytes);return {path:p,role,size:bytes.length,sha256:sha256(bytes)};});
 const m={schema:1,cycle:'test-cycle',slug:'test',revision:1,files};
 const a={cycle:m.cycle,revision:1,manifestHash:sha256(Buffer.from(JSON.stringify(m))),reference:'synthetic approval',date:'2026-12-16'};
 return {root,m,a};
}
test('package and publication plan preserve cover bytes',t=>{const {root,m,a}=fixture(t);assert.equal(verifyPackage(root,m).manifestHash,a.manifestHash);const plan=publicationPlan(root,m,a);assert.equal(plan[1].sha256,m.files[1].sha256);assert.match(plan[0].bytes.toString(),/status: "published"/);assert.match(plan[0].bytes.toString(),/date: "2026-12-16"/);});
test('reject wrong revision',t=>{const {root,m,a}=fixture(t);assert.throws(()=>publicationPlan(root,m,{...a,revision:2}),/Approval/);});
test('reject modified cover',t=>{const {root,m}=fixture(t);fs.appendFileSync(path.join(root,m.files[1].path),'x');assert.throws(()=>verifyPackage(root,m),/Byte mismatch/);});
test('reject traversal and duplicate paths',t=>{const {m}=fixture(t);assert.throws(()=>validateManifest({...m,files:[m.files[0],{...m.files[1],path:'public/images/../test.png'}]}));assert.throws(()=>validateManifest({...m,files:[...m.files,m.files[1]]}));});
test('reject no approval',t=>{const {root,m}=fixture(t);assert.throws(()=>publicationPlan(root,m,null),/Approval/);});
test('reject invalid date',t=>{const {root,m,a}=fixture(t);assert.throws(()=>publicationPlan(root,m,{...a,date:'2026-02-30'}),/Invalid approval date/);});
