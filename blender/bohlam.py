"""Bohlam Pijar . 1 unit = 30 mm. Ekspor: bohlam.glb (kaca, ulir, tiang, filamen) + untai.bin
untai.bin = 160 untai x 500 titik x int16 xyz (skala 1/8192), hasil raycast ke mesh Blender, sumbu sudah Y-atas."""
import bpy, math, os, struct
from mathutils import Vector
from mathutils.bvhtree import BVHTree
SINI=os.path.dirname(os.path.abspath(__file__))
OUT=os.path.join(SINI,'..','aset','')
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
def mat(n,c,rough=.3,metal=0,emit=None,alpha=1):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Alpha'].default_value=alpha
    if emit: b.inputs['Emission Color'].default_value=(*emit,1); b.inputs['Emission Strength'].default_value=1
    return m
def link(n,me,m):
    o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth=True
    return o
def lathe(n,prof,m,seg=96):
    v=[];f=[];k=len(prof)
    for i in range(seg):
        a=2*math.pi*i/seg
        for r,z in prof: v.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(seg):
        j=(i+1)%seg
        for q in range(k-1): f.append((i*k+q,j*k+q,j*k+q+1,i*k+q+1))
    me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); me.update(); me.validate()
    return link(n,me,m)
def tube(n,pts,r,m,sides=6):
    c=bpy.data.curves.new(n,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=max(0,sides//2-2); c.use_fill_caps=True
    s=c.splines.new('POLY'); s.points.add(len(pts)-1)
    for i,p in enumerate(pts): s.points[i].co=(*p,1)
    o=bpy.data.objects.new(n,c); sc.collection.objects.link(o)
    me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    return link(n,me,m)
def bez(a,b,c,d,n):
    return [tuple((1-t)**3*a[i]+3*(1-t)**2*t*b[i]+3*(1-t)*t*t*c[i]+t**3*d[i] for i in (0,1)) for t in [j/n for j in range(n+1)]]
# kaca: setengah bola atas, bahu, leher
prof=[(math.cos(a),math.sin(a)) for a in [math.pi/2-(math.pi/2+.5)*i/48 for i in range(49)]]
prof[0]=(0.0005,1.0)
e=prof[-1]; t=(-math.sin(.5),-math.cos(.5))
prof+=bez(e,(e[0]+t[0]*.45,e[1]+t[1]*.45),(.45,-1.1),(.43,-1.5),28)[1:]
glass=lathe('Kaca',prof,mat('Kaca',(1,1,1),.02,0,alpha=.12))
# kepala ulir E27: 4 lilitan, ulir sungguhan (heliks)
met=mat('Logam',(.72,.70,.66),.28,1)
seg=96;rows=120;v=[];f=[]
for q in range(rows+1):
    z=-1.42-.92*q/rows; env=min(1,q/8,(rows-q)/8)
    for i in range(seg):
        a=2*math.pi*i/seg; r=.425+.032*env*math.sin(2*math.pi*(q/rows*5.2)-a)
        v.append((r*math.cos(a),r*math.sin(a),z))
for q in range(rows):
    for i in range(seg):
        j=(i+1)%seg; f.append((q*seg+i,(q+1)*seg+i,(q+1)*seg+j,q*seg+j))
me=bpy.data.meshes.new('Ulir'); me.from_pydata(v,[],f); me.update(); ulir=link('Ulir',me,met)
lathe('Isolator',[(.425,-2.34),(.36,-2.42),(.2,-2.52),(.17,-2.53)],mat('Isolator',(.015,.015,.017),.35),64)
lathe('Kontak',[(.17,-2.52),(.165,-2.56),(.1,-2.59),(.0005,-2.6)],met,48)
lathe('Kerah',[(.45,-1.38),(.462,-1.41),(.455,-1.45),(.42,-1.47)],met,96)
# tiang kaca + kawat penyangga
lathe('Tiang',[(.3,-1.5),(.16,-1.3),(.085,-1.0),(.07,-.62),(.11,-.55),(.11,-.49),(.05,-.44),(.0005,-.43)],mat('KacaTiang',(1,1,1),.05,alpha=.25),48)
wire=mat('Kawat',(.55,.5,.45),.3,1)
def arc(u):  # poros filamen: busur melebar, dilihat dari depan seperti senyum terbalik
    x=-.52+1.04*u; return Vector((x,.10*math.sin(math.pi*u),-.02+.16*math.sin(math.pi*u)))
A,Bq=arc(0),arc(1)
for s,P in((-1,A),(1,Bq)):
    tube('Penghantar',[(s*.05,0,-1.35),(s*.06,0,-.75),(s*.12,0,-.5),tuple(P+Vector((-s*.01,0,-.12))),tuple(P)],.011,wire,8)
for u in(.33,.67):
    p=arc(u); tube('Kait',[(0,0,-.47),((p.x)*.5,p.y*.5,-.22),(p.x,p.y,p.z-.06),(p.x,p.y+.02,p.z)],.006,wire,6)
# filamen gulungan ganda
BIG,SMALL,PP=26,13,9; N=BIG*SMALL*PP; fil=[]
for i in range(N+1):
    u=i/N; c=arc(u); T=(arc(min(1,u+1e-3))-arc(max(0,u-1e-3))).normalized(); n1=T.cross(Vector((0,1,0))).normalized(); n2=T.cross(n1)
    def big(u):
        c=arc(u); return c+(n1*math.cos(2*math.pi*BIG*u)+n2*math.sin(2*math.pi*BIG*u))*.05
    P=big(u); T2=(big(u+1e-5)-big(u-1e-5)).normalized(); m1=T2.cross(T).normalized(); m2=T2.cross(m1); a=2*math.pi*BIG*SMALL*u
    fil.append(P+(m1*math.cos(a)+m2*math.sin(a))*.0115)
tube('Filamen',[tuple(p) for p in fil],.0032,mat('Filamen',(1,.5,.15),.4,0,emit=(1,.55,.2)),4)
# ---- untai: garis bujur dari raycast ke mesh, + filamen
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
tg=BVHTree.FromObject(glass,dg); tu=BVHTree.FromObject(ulir,dg)
S,PN,MER=160,500,132; buf=bytearray(); miss=0
for s in range(S):
    for k in range(PN):
        w=k/(PN-1)
        if s<MER:
            a=2*math.pi*(s+.5)/MER; d=Vector((math.cos(a),math.sin(a),0))
            if w<.62:   # bola: arah sudut dari puncak turun
                ph=math.pi/2-.004-(w/.62)*(math.pi/2+.616); o=Vector((0,0,0)); D=d*math.cos(ph)+Vector((0,0,math.sin(ph))); h=tg.ray_cast(o,D)
            elif w<.76:
                z0=-math.tan(.62)*.86; z=z0+(-1.42-z0)*(w-.62)/.14; h=tg.ray_cast(Vector((0,0,z)),d)
            else: h=tu.ray_cast(Vector((0,0,-1.43-.9*(w-.76)/.24)),d)
            if h[0] is None: miss+=1; p=Vector((0,0,0))
            else: p=h[0]
        else:
            p=fil[int((s-MER+w)/(S-MER)*N)]
        buf+=struct.pack('<3h',int(p.x*8192),int(p.z*8192),int(-p.y*8192))
open(OUT+'untai.bin','wb').write(buf); print('UNTAI',len(buf),'miss',miss)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SINI,'bohlam.blend'))
bpy.ops.export_scene.gltf(filepath=OUT+'bohlam.glb',export_format='GLB',export_yup=True,export_apply=True)
print('TRI',sum(len(o.data.loop_triangles) or len(o.data.polygons) for o in sc.objects))
