// Private PDFs are supplied separately. No PDF text or images are bundled.
import {createServer} from "vite"
import {getDocument} from "pdfjs-dist/legacy/build/pdf.mjs"
import {readFile} from "node:fs/promises"
import assert from "node:assert/strict"
const root=process.env.SPECDELTA_FIXTURES
assert(root,"Set SPECDELTA_FIXTURES to the folder defined in docs/MANUFACTURERS.md")
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:"custom"})
try{
const {analyze,uploaded}=await server.ssrLoadModule("/src/intelligence.ts")
const files={}
for(const id of ["n15","n25","pump","pv","t19","t24"]){
 const task=getDocument({data:new Uint8Array(await readFile(root+"/"+id+".pdf")),verbosity:0});const pdf=await task.promise
 const pages=[]
 for(let i=1;i<=pdf.numPages;i++){
 const page=await pdf.getPage(i)
 pages.push((await page.getTextContent()).items.filter(c=>c.str?.trim()).map(c=>({x:c.transform[4],y:c.transform[5],w:c.width,text:c.str.trim()})))
 }
 await task.destroy()
 const records=analyze(pages,"anonymous.pdf","blob:"+id)
 for(const r of records){
 assert(!r.ambiguities.length)
 for(const f of r.fields)assert(f.source.text&&f.source.page&&Number.isFinite(f.source.x)&&Number.isFinite(f.source.y)&&f.model===r.model)
 }
 console.log(id,records.map(r=>[r.model,r.fields.length]))
 files[id]=records
}
function readings(r){return r.fields.map(f=>f.value??f.description)}
const {n15,n25,pump,pv,t19,t24}=files
assert.deepEqual(readings(n15[0]),[120,120,15,1.56,12,1850,94.2,23.9,1.53])
assert.deepEqual(readings(n25[0]),[120,120,25,1.68,12,2000,102.1,22.6,2.34])
assert.deepEqual(pump.map(r=>r.model),["F 40/160A","F 50/200A"])
assert.deepEqual(readings(pump[0]),[4,38,38,37.8,37,36.5,36,33.5,30,26,20,16.5,13,473,"FN-24",24])
assert.deepEqual(readings(pump[1]),[18.5,61,61,60.5,60,57,54,50,48,45,769,"FN-32 NU",32])
assert.deepEqual(uploaded(...pump).rows.filter(r=>r.documented&&r.parameter.startsWith("Head")).map(r=>[r.parameter,r.absolute]),[["Head at 24 m³/h",27.5],["Head at 36 m³/h",35],["Head at 48 m³/h",47.5]])
assert.equal(pv.length,8)
assert.deepEqual(pv.map(readings),[
[625,53.72,14.73,44.37,14.09,23.1],[630,53.82,14.81,44.47,14.17,23.3],[635,53.92,14.89,44.57,14.25,23.5],[640,54.02,14.98,44.67,14.33,23.7],[645,54.12,15.06,44.77,14.41,23.9],[650,54.22,15.14,44.87,14.49,24.1],[655,54.32,15.22,44.97,14.57,24.2],[660,54.42,15.30,45.07,14.65,24.4]])
assert.deepEqual(readings(t19[0]),[93.4,560])
assert.deepEqual(readings(t24[0]),[700,320,105])
assert.equal(uploaded(t19[0],t24[0]).rows.filter(r=>r.documented).length,2)
console.log("All readings matched")
}finally{await server.close()}
