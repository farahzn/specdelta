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
async function parse(id){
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
 return records
}
if(process.argv.includes("--acceptance")){
 const [a]=await parse("slim"),[b]=await parse("detailed")
 assert.deepEqual([a.model,b.model],["NF-A12x15 PWM","NF-A12x25 PWM"])
 function verify(record,page,values){
  for(const [name,value] of Object.entries(values)){
   const f=record.fields.find(v=>v.parameter===name)
   assert.equal(f?.value??f?.description,value,name)
   assert.equal(f.source.page,"p. "+page,name)
  }
 }
 verify(a,1,{"Frame depth":15,"Rotational speed":1850,Airflow:94.2,"Acoustic noise":23.9,"Static pressure":1.53,
 "Rotational speed · L.N.A.":1400,"Airflow · L.N.A.":70.8,"Acoustic noise · L.N.A.":16.8,"Static pressure · L.N.A.":0.9,"Max input":1.56,"Bearing type":"SSO2",Width:120,Height:120,Voltage:12})
 verify(b,2,{"Frame depth":25,"Frame depth with pads":27,Width:120,Height:120,"Width with pads":120,"Height with pads":120})
 verify(b,3,{"Frame material":"PBT ABS GF30","Impeller material":"LCP GF30","Bearing type":"SSO2"})
 verify(b,4,{"Rated voltage":12,"Starting voltage":7,"Rated current":0.14,"Rated power consumption":1.68,"Poles / slots / phases":"4/4/1","Operating voltage range":"7.0V - 13.2V DC"})
 verify(b,6,Object.fromEntries(["stop",460,930,1330,1680,2000].map((v,i)=>["Speed at "+20*i+"% PWM",v])))
 verify(b,7,{"Rotational speed":2000,Airflow:102.1,"Acoustic noise":22.6,"Static pressure":2.34,
 "Pressure at 102.1 m³/h":0,"Pressure at 76.5 m³/h":0.87,"Pressure at 45.6 m³/h":1.52,"Pressure at 18.7 m³/h":1.92,"Pressure at 0 m³/h":2.34})
 const note=b.fields.find(f=>f.parameter==="Measurement conditions")
 assert.equal(note.source.page,"p. 8")
 assert.match(note.description,/5 minutes.*25°C.*65%.*vertically in free air/)
 assert.match(b.fields.find(f=>f.parameter==="Speed at 20% PWM").conditions,/±20%/)
 for(const [x,y,delta] of [[a,b,10],[b,a,-10]]){
   const p=uploaded(x,y)
   assert.deepEqual(p.rows.filter(v=>v.documented).map(v=>[v.parameter,v.absolute]),[["Frame depth",delta]])
   assert(p.layouts.includes("Overlay"))
   for(const name of ["Rotational speed","Airflow","Acoustic noise","Static pressure"]){
    const row=p.rows.find(v=>v.parameter===name)
    assert.equal(row.change,"Not comparable")
    assert.equal(row.absolute,null)
   }
 }
 console.log("Private acceptance passed")
}else{
const files={}
for(const id of ["n15","n25","pump","pv","t19","t24"])files[id]=await parse(id)
function readings(r){return r.fields.filter(f=>!f.parameter.endsWith(" · L.N.A.") && f.parameter!=="Bearing type").map(f=>f.value??f.description)}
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
}
}finally{await server.close()}
