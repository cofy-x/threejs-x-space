"""Original longitudinal figured walnut, with pores, chatoyance and wear."""
import argparse
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image


def walnut(size):
    rng = np.random.default_rng(1814)

    def grain(x,y):
        a=gaussian_filter(rng.normal(size=(size,size)).astype("f"), (y,x), mode="wrap")
        return a / max(a.std(),1e-6)

    t=np.arange(size,dtype="f")[None,:]*np.float32(2*np.pi/size)
    radial=grain(62,144)
    phase=t+radial*.076+grain(23,67)*.018+grain(9,34)*.006
    knot=grain(54,103)
    turn=phase*31+np.sin(phase*6)*.47+np.sin(phase*11+knot*.63)*.81
    boundary=np.maximum(np.sin(turn),0)**4
    spring=np.sin(turn*2+1)*.24+np.sin(turn*3)*.14
    pores=grain(.84,6.7)
    fibres=grain(.42,1)
    scars=np.maximum(grain(.69,17)-1.28,0)
    grain_field=(
        .574+radial*.046+grain(12,92)*.05+grain(2.86,32)*.056+np.sin(turn)*.051
        -boundary*.138+spring*.112+pores*.045+fibres*.034-scars*.114)
    height=.51+pores*.086+fibres*.043-scars*.176+boundary*.061
    sheen=.55+knot*.065+np.sin(turn)*.029+pores*.039+fibres*.035
    return np.clip(np.dstack((grain_field,height,sheen))*255,0,255).astype("uint8")



def mill(height=1536,width=512):
    """Twisted bundles and their fine filaments on an unwrapped circumference."""
    rng = np.random.default_rng(743)
    y,x=np.mgrid[:height,:width].astype("f")
    x,y=x/width,y/height

    def rough(s,t):
        field=gaussian_filter(rng.normal(size=x.shape).astype("f"),(s,t),mode="wrap")
        return field/max(field.std(),1e-6)

    # Four strands wrap the central axis. More tightly laid filaments turn in
    # the opposite direction within a strand and follow its uneven tension.
    broad=rough(72,26)
    fine=rough(19,3.15)
    t=2*np.pi*(x+3*y+broad*.0118+fine*.00182)
    ply=t*4
    race=.5+.5*np.cos(ply)
    convex=np.sqrt(.056+race)
    furrow=np.exp(-17*race)
    sub=t*33+.767*np.sin(ply)+.369*rough(13,12)
    twist=t*94+1.354*np.sin(ply)+.59*rough(17,4)
    filament=t*214+.881*np.sin(sub)+.357*rough(5,.9)
    pollen=rough(.64,.67)
    broken=np.maximum(0,rough(7,1.4)-1.167)
    height=convex-.131*furrow+.043*np.cos(sub)+.039*np.cos(twist)+.0091*np.sin(filament)
    slope=(np.roll(height,1,axis=1)-np.roll(height,-1,axis=1))
    direction=.5+slope*2.295+.057*np.sin(sub)+.035*pollen
    luster=.47+.113*broad+.035*fine+.107*np.cos(sub)+.175*np.cos(twist)+.094*np.cos(filament)+.051*pollen+.138*broken
    relief=.271+.471*height-.081*furrow-.071*broken
    return np.clip(np.dstack((direction,luster,relief))*255,0,255).astype("uint8")


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out",required=True,type=Path)
    parser.add_argument("--size",type=int,default=1024)
    args=parser.parse_args()
    args.out.mkdir(exist_ok=True,parents=True)
    Image.fromarray(mill()).save(args.out/"silk.webp",quality=91,method=6)
    Image.fromarray(walnut(args.size)).save(args.out/"grain.webp",quality=93,method=6)
