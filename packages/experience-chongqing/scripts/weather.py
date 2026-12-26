"""Generate periodic albedo and packed slope/roughness maps in a chosen directory."""
from pathlib import Path
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.spatial import cKDTree

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
n = 1024
rng = np.random.default_rng(1871)
y, x = np.mgrid[0:n, 0:n] / n

def noise(w, h=None):
    h = h or w
    return map_coordinates(rng.normal(size=(h,w)), [y*h,x*w], order=3, mode="grid-wrap")

def saturate(a):
    return np.clip(a,0,1)

def mix(a,b,mask):
    return a + (np.asarray(b)-a)*mask[...,None]

def save(name, a, quality):
    Image.fromarray(np.clip(a,0,255).astype('uint8')).save(out / (name+'.webp'), quality=quality, method=5)

def field(freq, amps):
    return sum(noise(freq*2**i)*a for i,a in enumerate(amps))

def smooth(a,k):
    return gaussian_filter(a, k, mode='wrap')

def surface(name, color, relief, rough):
    dy, dx = [(np.roll(relief,-1,i)-np.roll(relief,1,i))*.5 for i in (0,1)]
    occlusion = saturate(1+.13*(relief-smooth(relief,3)))
    save(name, color * occlusion[...,None], 87)
    save(name+'-detail',np.stack([.5-.6*dx,rough,.5+.6*dy],axis=-1)*255,93)

cloud = field(3,[.56,.4,.29,.26,.22,.18,.15,.13])
dust = field(48,[.25,.26,.31,.38,.37])
grit = rng.normal(size=(n,n))
chips = saturate((dust+grit*.28-1.04)*3)
stain = saturate(cloud*.54+noise(86,4)*.12)
flow = saturate(noise(42,3)*.33+noise(226,8)*.21+stain-.34)
moss = field(10,[.58,.39,.38,.24,.2,.22]) + dust*.28 + flow
warp = field(6,[7,3,1.6,.8,.52,.35])
warp2 = field(6,[7,3,1.6,.8,.52,.35])
# Irregular joint failure follows the boundaries of a subset of Voronoi cells.
pts = rng.random((22,2))
dist, ids = cKDTree(pts,boxsize=1).query(np.stack([(x+warp/n)%1,(y+warp2/n)%1],axis=-1),k=2)
cracks = saturate(1.1-(dist[:,:,1]-dist[:,:,0])*520)*saturate(noise(4)+.16)
raw = cloud*17 + grit*9 + dust*18 - chips*33 - cracks*65
stone = raw[...,None]+np.array([125,123,116])
h = cloud*1.6+grit*.102+dust*.27-.47*chips-.86*cracks
damp = field(4,[.65,.5,.37,.19,.15,.077,.053,.04])
pool = saturate(10*(damp-.5))
wet = saturate(.63+.42*damp)
surface('slate', stone*(1-.33*wet[...,None]), h*(1-.974*pool), saturate((.62+dust*.098-.38*wet)*(1-.87*pool)))
surface('cement',(raw-31*stain-21*flow)[...,None]+[166,160,146],h*.88,saturate(.73+dust*.1-.29*stain))

def courses(cols,rows,uneven):
    a = y*rows + warp2*uneven*.004 + dust*.005
    r = np.floor(a).astype(int)
    b = x*cols+r*.5 + uneven*(warp*.004 + .12*rng.normal(size=rows)[r%rows]) + dust*.004
    c = np.floor(b).astype(int)
    depth = np.minimum((.5-np.abs(b%1-.5))*n/cols,(.5-np.abs(a%1-.5))*n/rows)
    shade = rng.normal(size=(rows,cols))[r%rows,c%cols]
    return depth,shade

d, shade = courses(5,12,1)
edge = saturate((d+cloud*1.4+dust-1)/7)
block = (raw+shade*19-flow*29)[...,None]+[122,119,105]
block = mix(raw[...,None]*.48+[42,43,39],block,saturate(d*.31))
growth = saturate((moss+(1-edge)*1.52-1.13)*1.6)
surface('ashlar',mix(block,(dust*15+cloud*9+grit*5)[...,None]+[55,71,31],growth),
        h*1.35+shade*.62+smooth(edge,1.1)*4.7+growth*.58,saturate(.56+dust*.12-flow*.24+growth*.15))

d, shade = courses(10,32,.22)
brick = (shade*23 + raw*.67 - flow*28)[...,None]+[153,83,58]
lime = (raw*.9-stain*29-flow*44)[...,None]+[185,181,161]
edge = saturate((d+dust*.68-.7)*.66)
brick = mix(lime*.61,brick,edge)
brick_h = h*.56 + smooth(edge,.77)*1.9
surface('brick',brick,brick_h,saturate(.74-stain*.26+dust*.1))
loss = saturate((cloud+.43*dust+.7*stain-1.38)*5)
failed = saturate((smooth(cloud,4)+.33*stain+.105*dust-1.34)*13)
lime = mix(lime,stone*.8,loss)
lime = mix(lime,brick,failed)
surface('stucco',lime,h*.8-loss*.54-smooth(failed,1.1)*3+brick_h*failed,saturate(.72-.19*flow+.06*grit))
oxide = saturate((cloud+dust*.28+.1)*4)
surface('iron',mix(raw[...,None]+[68,95,90],(dust*21+cloud*16)[...,None]+[102,52,26],oxide),
        h*.42+oxide*.46,saturate(.31+oxide*.38+dust*.09))
