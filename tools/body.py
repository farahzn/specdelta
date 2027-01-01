# © 2027 Farah Zainab. Run blender -b --factory-startup -P tools/body.py
import bpy, math, os
from math import sqrt, sin, cos, pi, exp
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
def mesh(name,rows):
    verts=[(x,-z,y) for row in rows for x,y,z in row]
    n=len(rows[0])
    faces=[(i-n-1,i-n,i,i-1) for i in range(n,len(verts)) if i%n]
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    obj=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    for poly in data.polygons: poly.use_smooth=True
# Separate, curved door skins with physical seam gaps. Sample longitudinal profiles using cubic Hermite interpolation.
knots=[(-2.51,.606,.67),(-2.32,.718,.91),(-1.95,.788,.998),(-1.51,.834,1.015),(-1.02,.918,.964),(-.32,.944,.943),(.5,.953,.951),(1.2,.976,1.015),(1.57,.988,1.033),(2.15,.924,.974),(2.452,.847,.816)]
def curve(x,i):
    a=next(j for j in range(len(knots)-1) if x<=knots[j+1][0]+1e-6)
    b=a+1
    def slope(k):
        l,r=knots[max(k-1,0)],knots[min(k+1,len(knots)-1)]
        return (r[i]-l[i])/(r[0]-l[0])
    d=knots[b][0]-knots[a][0]
    t=(x-knots[a][0])/d
    return knots[a][i]*(1-t)**2*(1+2*t)+knots[b][i]*t*t*(3-2*t)+d*t*(1-t)*((1-t)*slope(a)-t*slope(b))
def section(x,s):
    w=curve(x,2)
    h=curve(x,1)
    dx=abs(abs(x)-1.52)
    shoulder=h+(.105 if x<0 else .065)*exp(-6*dx*dx)
    low=.398+sqrt(.426**2-dx**2) if dx<.426 else .185
    # Roll the lip back towards the wheel well.
    side=[(.90,low+.014),(1,low),(1.008,low+.016)]
    side += [(z,low+t*(shoulder-low)) for z,t in [(.999,.11),(.977,.26),(.986,.53),(1,.72),(.998,.83),(.977,.92),(.95,.965)]]
    top=[(.95,shoulder-.035),(.907,shoulder-.004),(.838,shoulder+.012),(.779,shoulder+.008),(.707,h+.011),(.664,h-.009),(.56,h-.012),(.34,h-.001),(0,h+.006)]
    side[-1]=top[0]
    def points(rows):
        return [(x+(.17 if x<0 else -.13)*z*z*max(0,(abs(x)-2)/.51)**2,y,s*w*z) for z,y in rows]
    return points(side),points(top)
for s in [-1,1]:
    def grid(a,b,n):return [a+i*(b-a)/n for i in range(n+1)]
    for j,(a,b) in enumerate(zip([-2.51,-.99,.11,1.035],[-.997,.103,1.028,2.452])):
        xs=grid(a,b,78 if j in [0,3] else 28)
        xs+= [c+.426*cos(pi*i/60) for c in [-1.52,1.52] for i in range(61) if a<c+.426*cos(pi*i/60)<b]
        mesh('Door' if j in [1,2] else 'Fender',[section(x,s)[0] for x in sorted(xs)])
    mesh('Bonnet',[section(x,s)[1] for x in grid(-2.51,2.452,150)])
    for x in [-2.51,2.452]:
        side,top=section(x,s)
        rows=[]
        for i in range(21):
            t=i/20
            rows.append([(X,.185+(Y-.185)*t,Z) for X,Y,Z in top])
        mesh('Valance',rows)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/shell.glb'),export_format='GLB',export_materials='NONE')
