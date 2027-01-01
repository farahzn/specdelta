import {it,expect} from "vitest"
import {analyze,uploaded,compatible,layout,type Cell} from "../src/intelligence"
const lines=(...rows:string[])=>rows.map((text,i)=>({text,x:20,y:600-i*25,w:text.length*5}))
const read=(...rows:string[])=>analyze([lines(...rows)],"arbitrary.pdf","blob:one")
it("keeps coordinates, rows and page boundaries",()=>{
 const a=lines("Flow","test")
 const r=layout([[{...a[0],x:220,text:"10"},...a],lines("A")])
 expect(r.map(l=>l.text)).toEqual(["Flow 10","test","A"])
 expect(r[2].page).toBe(2)
})
it("does not map model mentions or names of files to unrelated meshes",()=>{
 expect(analyze([lines("Annual meeting")],"Noctua NF-A12x15 PWM.pdf","blob:x")).toEqual([])
 expect(read("Pedrollo F 40/160A")).toEqual([])
 expect(read("Manufacturer: Another","Model: Z100","Rated voltage: 18 V")[0].asset).toBe("")
})
it("normalizes measured values and keeps operating conditions distinct",()=>{
 const a=read("Manufacturer: Test","Category: Motor","Model: A","Measured length: 10 cm","Power: 1 kW at 60 Hz")[0]
 const b=read("Manufacturer: Test","Category: Motor","Model: B","Measured length: 115 mm","Power: 1500 W at 50 Hz")[0]
 expect(a.fields[0].normalized).toEqual({unit:"mm",value:100})
 expect(uploaded(a,b).rows.map(f=>f.change)).toEqual(["+15 mm (+15%)","Not comparable"])
 expect(compatible(a,{...b,maker:"Other"})).toBe(false)
})
it("refuses duplicate conflicts, distinguishes missing fields from removals",()=>{
 const [a,b]=read("Engineering change notice","Width: 3 mm to 5 mm","Width: 4 mm to 6 mm","Removed component: old bracket")
 expect(uploaded(a,b).rows.find(f=>f.id==="width")?.documented).toBe(false)
 expect(a.ambiguities).toHaveLength(1)
 expect(uploaded(a,b).rows.find(f=>f.kind==="Removed")?.parameter).toBe("old bracket")
 const [single]=read("Power: 2 kW")
 expect(uploaded(single).rows[0].documented).toBe(false)
 expect(uploaded(single).layouts).toEqual(["Model"])
})
it("reads explicit notice headers in either column order",()=>{
 const cells:Cell[]=lines("Engineering change notice")
 for(const [i,row] of [["Parameter","Updated","Previous"],["Power","2 kW","1 kW"]].entries())row.forEach((text,j)=>cells.push({x:20+j*95,y:510-i*25,text,w:42}))
 const [a,b]=analyze([cells],"test","blob:table")
 expect(uploaded(a,b).rows[0].change).toBe("+1 kW (+100%)")
})
it("does not promote unrelated dimensions, tolerances or packaging",()=>{
 const a=read("Noctua NF-A12x15 PWM","Specifications","Packaging dimensions: 10x20x30 mm","Material: steel")
 expect(a[0].asset).toBe("")
 expect(a[0].fields.map(f=>f.parameter)).toEqual(["packaging dimensions","material"])
 expect(a[0].fields[0].conditions).toBe("Packaging")
 expect(a[0].fields[0].geometry).toBeUndefined()
})
it("separates padded dimensions, typical power and reduced fan speed in specification prints",()=>{
 const [fan]=read("Noctua NF-A12x25 PWM Specification","Size (Form factor) 120 x 120 x 25 mm (square)","Dimensions with anti-vibration pads 120 x 120 x 27 mm","Speed range 0 – 2015 rpm","Rotational speed with LNA (max.) 1700 rpm","Static pressure (max.) 2.34 mm H₂O","Input power (typical) 1.2 W","Rated voltage 12 V")
 expect(fan.model).toBe("NF-A12x25 PWM")
 expect(fan.fields.map(f=>f.value)).toEqual([120,120,25,2015,2.34,12])
 expect(fan.ambiguities).toEqual([])
})
it("uses header coordinates even when adaptor columns are reversed",()=>{
 const cells=lines("Noctua NF-A12x15 PWM","Specifications","Columns","Max. airflow")
 const at=(i:number,x:number,text:string)=>({...cells[i],x,text})
 const [r]=analyze([[...cells,at(2,180,"with L.N.A."),at(2,320,"w/o adaptor"),at(3,180,"66 m³/h"),at(3,320,"93 m³/h")]],"other.pdf","blob:fan")
 expect(r.fields.map(f=>[f.parameter,f.value])).toEqual([["Airflow",93],["Airflow · L.N.A.",66]])
})
it("keeps a padded-only reading out of the frame comparison and separates test setups",()=>{
 const extract=(model:string,temp:number)=>analyze([[...lines("Noctua "+model,"Product specifications","Dimensions (with AVP*)","General performance specifications (+/- 10%)","Airflow","Specifications are obtained after 3 minutes at "+temp+"°C."),{x:210,y:550,w:50,text:"120x120x29 mm"},{x:210,y:500,w:50,text:"96 m³/h"}]],"unknown.pdf","blob:"+temp)[0]
 const p=uploaded(extract("NF-A12x15 PWM",21),extract("NF-A12x25 PWM",27))
 expect(p.rows.find(f=>f.parameter==="Airflow")?.change).toBe("Not comparable")
 expect(p.rows.some(f=>f.parameter==="Frame depth")).toBe(false)
 expect(p.layouts).not.toContain("Overlay")
})
