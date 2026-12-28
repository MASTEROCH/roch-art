# кадры пролёта под таймлайн ролика: вертикальный вырез, скорость по плану, смаз из соседних кадров исходника
import cv2,json,numpy as np,os,sys
from concurrent.futures import ThreadPoolExecutor
P=json.load(open('plan.json')); F=P['fps']; V=os.environ['FLIGHT']
def src(t):
    for a,b,s,e in P['bg']:
        if a-1e-6<=t<b-1e-6: return s+(e-s)*(t-a)/(b-a),(e-s)/(b-a)
    return None
c=cv2.VideoCapture(V); os.makedirs('bg',exist_ok=True); cache={}; pos=[-1]
need={}
for n in range(int(P['total']*F)):
    r=src(n/F)
    if r: s,k=r; f0=int(round(s*30)); need[n]=list(range(f0,f0+max(1,int(round(k*.6)))))
want=sorted({x for v in need.values() for x in v}); last={}
def crop(f):
    h,w=f.shape[:2]; cw=int(h*9/16); x=(w-cw)//2; return f[:,x:x+cw]
fr={}; i=-1; W=set(want)
c.set(cv2.CAP_PROP_POS_FRAMES,want[0]); i=want[0]
while i<=want[-1]:
    if i in W:
        ok,f=c.read(); 
        if not ok: break
        fr[i]=crop(f).copy()
    else: c.grab()
    i+=1
def out(n):
    a=np.mean([fr[x].astype(np.float32) for x in need[n] if x in fr],axis=0).astype(np.uint8); a=cv2.resize(a,(1080,1920),interpolation=cv2.INTER_LANCZOS4); b=cv2.GaussianBlur(a,(0,0),2.2); a=cv2.addWeighted(a,1.45,b,-.45,0); cv2.imwrite('bg/%04d.jpg'%n,a,[cv2.IMWRITE_JPEG_QUALITY,90])
with ThreadPoolExecutor(5) as ex: list(ex.map(out,need))
print('пролёт: кадров',len(need),min(need),max(need))
