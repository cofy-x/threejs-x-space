"""Cast concrete, 5.6 m square. Usage: python scripts/paving.py src/assets"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageDraw

out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
n=1536
rng=np.random.default_rng(19960719)
def noise(m):
    a = rng.standard_normal((m,m)).astype('f')
    a = np.pad(a,2,mode='wrap')
    return np.asarray(Image.fromarray(a).resize((n,n),Image.Resampling.BICUBIC,box=(2,2,m+2,m+2)))
grain, grit, stone, patches = noise(n), noise(718),noise(290),noise(11)
age = .36*patches+.22*noise(28)+.18*noise(89)+.11*noise(164)+.35*noise(5)
marks=Image.new('L',(n,n))
draw=ImageDraw.Draw(marks)
def broken(a,b,scale):
    if np.linalg.norm(b-a)<3: return [tuple(a)]
    mid=(a+b)*.5+rng.standard_normal(2)*scale
    return broken(a,mid,scale*.59)+broken(mid,b,scale*.59)
for i in range(34):
    a=rng.uniform(10,n-10,2)
    b=np.clip(a+rng.standard_normal(2)*216,10,n-10)
    pts=broken(a,b,np.linalg.norm(b-a)*.13)
    draw.line(pts,80 if i%3 else 117, width=int(rng.integers(2,7)))
    draw.line(pts,242,width=int(rng.integers(1,3)))
    for m in range(len(pts)//83):
        start=np.array(pts[rng.integers(len(pts))])
        draw.line(broken(start,start+rng.standard_normal(2)*52,10),int(rng.integers(70,215)),width=1)
for i in range(11500):
    a,b=rng.uniform(0,n,2)
    r=rng.exponential(.74)
    draw.ellipse((a-r,b-r*.86,a+r,b+r*.86),int(rng.uniform(21,204)))
fracture=np.array(marks)/255.
height=.044*grain+.084*grit+.071*stone-.61*fracture+.38*age
rock=162+10*grain+8*grit+6*stone+23*age-77*fracture
def save(a,name,q):
    Image.fromarray(np.uint8(np.clip(a,0,255))).save(out/(name+'.webp'),quality=q)
save(np.stack([rock+2,rock,rock-6-patches*4],-1),'cement',90)
dx=np.roll(height,1,axis=1)-np.roll(height,-1,axis=1)
dy=np.roll(height,-1,axis=0)-np.roll(height,1,axis=0)
save(127.5+127.5*np.stack((dx,dy,np.ones_like(dx)),axis=-1)/np.sqrt(1+dx*dx+dy*dy)[:,:,None],'relief',87)
