# кадр-сбой: не похож ни на соседа слева, ни на соседа справа, а соседи похожи друг на друга
import cv2,glob,sys,numpy as np
from concurrent.futures import ThreadPoolExecutor
bad=0
for d in sys.argv[1:]:
    r=sorted(glob.glob(d+'/*.jpg'))
    if len(r)<3: continue
    with ThreadPoolExecutor(6) as ex: a=list(ex.map(lambda f:cv2.resize(cv2.imread(f,0),(108,192),interpolation=cv2.INTER_AREA).astype(np.float32),r))
    D=lambda i,j:float(np.abs(a[i]-a[j]).mean())
    for i in range(len(r)):
        for w in (1,2,3,4):
            if i-1<0 or i+w>=len(r): break
            x,y,z=D(i-1,i),D(i+w-1,i+w),D(i-1,i+w)
            if x>7 and y>7 and z<min(x,y)*.45: print('✗',d,'кадры',i,'-',i+w-1,round(x,1),round(y,1),round(z,1)); bad+=1; break
print('сбоев',bad)
