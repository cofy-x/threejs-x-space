"""Generate the lane's periodic wall finishes and fictional printed ephemera."""
import argparse
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[1] / "src/assets/homes")
parser.add_argument("--font", default="/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc")
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(19960717)


def noise(x, y=None):
    # Bicubic with a two-sample halo. All fields repeat exactly at the tile edges.
    y = y or x
    halo = np.pad(rng.standard_normal((y, x), np.float32), 2, mode="wrap")
    return np.asarray(Image.fromarray(halo).resize((n, n), Image.Resampling.BICUBIC, box=(2, 2, x+2, y+2)))


def blend(a, b, k):
    k = np.clip(k[..., None], 0, 1)
    return a*(1-k)+b*k


def save(name, rgb):
    Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).save(args.output/(name+".webp"), quality=90, method=5)


def finish(name, color, height, roughness):
    # R and B store signed slope. Green stores roughness.
    dx = np.roll(height, 1, 1)-np.roll(height, -1, 1)
    dy = np.roll(height, -1, 0)-np.roll(height, 1, 0)
    save(name, color)
    save(name+"-detail", np.stack([127.5+dx*64, roughness, 127.5+dy*64], axis=-1))


n = 1536
y, x = np.indices((n, n), dtype=np.float32)
fine = rng.standard_normal((n, n), np.float32)
grain = .36*fine+.42*noise(910)+.36*noise(360)+.35*noise(175)
mottle = noise(57)+noise(15)+noise(5)
wash = noise(96, 12)+noise(25, 8)+noise(9, 4)
pores = np.maximum(0, -.92-grain*1.25)
dust = grain*9+mottle*3-35*pores
# Brick width 256 mm including 10 mm joints, 64 mm courses.
yy = y+1.4*noise(8, 15)+.54*noise(60)+.33*grain
row = np.floor(yy/32).astype(int)
xx = x+row%2*64+noise(75, 6)+1.2*noise(13, 12)+.75*grain
cell = row%48, np.floor(xx/128).astype(int)%12
def brick_jitter():
    return rng.standard_normal((48, 12), np.float32)[cell]
xx += brick_jitter()*1.2
yy += brick_jitter()*.42
dist = np.minimum(64-np.abs(xx%128-64), 16-np.abs(yy%32-16))
chips = np.maximum(0, mottle*.67+grain*1.1-1.6)**1.6
rim = dist-2.7+.5*grain-chips
burn = np.abs(brick_jitter())
kiln = brick_jitter()*12
mortar = dust-14*np.exp(-np.abs(rim)/1.65)+2*wash
brick = blend([157, 147, 128]+mortar[..., None], [167, 86, 57]+(kiln+dust+wash*4)[..., None]-burn[..., None]*[8, 3, -4], rim+.7)
brick = blend(brick, [178, 160, 121]+dust[..., None], (wash*.55+mottle*.3+brick_jitter()*.4-1.45)*.65)
brick *= 1-.24*np.exp(-np.abs(rim[..., None]+.47)/1.5)
h = 2.9*np.clip((rim+1)*.29, 0, 1) + grain*.24+wash*.035-pores*.44
finish("brick", brick, h, 212+grain*14+wash*4)

# Limewash over old walls with islands of exposed brick, crumbling edges and hairline cracks.
split = np.abs(noise(7)+noise(22)*.31+noise(55)*.08+noise(199)*.04+grain*.012)
crack = np.clip(1.1-split*28, 0, 1)*np.clip(mottle-.3, 0, 1)
coat = 2.7-mottle*.59-wash*.54+grain*.47
plaster = [191, 185, 165]+(dust+wash*7-60*crack-22*np.exp(-np.abs(coat)/.7))[..., None]
finish("plaster", blend(brick*.8, plaster, coat*3), h*.12+grain*.45+np.clip(coat*2,0,1)*2.8-crack, 213+grain*15)

n = 768
fine = rng.standard_normal((n, n), np.float32)
grain = .55*fine+.4*noise(330)+.34*noise(90)
patch = noise(22)+noise(9)+noise(6)
stone = [168, 163, 150]+(grain*20+patch*8+noise(50, 15)*7-36*np.maximum(0, grain-1.2))[..., None]
finish("stone", stone, grain*.46+patch*.12, 196+grain*24)
lines = noise(460, 9)*.63+noise(145, 12)*.42+noise(46, 8)*.54+noise(16, 6)*.35
peel = np.clip((patch+lines+.26*fine-2.92)*2.8, 0, 1)
wood = [154, 122, 88]+(lines*23+patch*4+fine*8+peel*55)[..., None]
finish("wood", wood, lines*.24+fine*.07-peel, 160+lines*14+48*peel)

def paper(name, w, h, color, words, border=None):
    img = Image.new("RGB", (w,h), color)
    d = ImageDraw.Draw(img)
    if border:
        d.rounded_rectangle((8,8,w-8,h-8),8,outline=border,width=4)
    for txt, size, offset, ink in words:
        font = ImageFont.truetype(args.font, size)
        d.text((w//2,offset),txt,font=font,fill=ink,anchor="mm",stroke_width=1)
    save(name, np.asarray(img)+rng.standard_normal((h,w,1))*7)


cream = "#ece1c5"
red = "#a53727"
ink = "#403a31"
paper("notice",430,570,"#c7b58f",[
    ("夏 季 卫 生 通 知",44,78,red),
    ("各位居民同志",32,171,ink),
    ("请于星期六下午三时",32,233,ink),
    ("参加弄堂大扫除",32,290,ink),
    ("疏通阴沟  清除积水",32,347,ink),
    ("里弄居民委员会",28,441,ink),
    ("一九九六年七月",26,495,ink)], red)
paper("lane",640,200,"#184865",[("永  安  里",112,95,cream)], cream)
paper("calendar",320,422,"#e6d8b5",[("一九九六年七月",32,51,red),("17",168,190,red),("星期三",44,315,ink),("农历六月初二",28,370,ink)], red)
paper("advice",384,96,"#803129",[("节约用水",57,42,cream)], cream)

# One additional non-commensurate projection breaks repetition. Darker sections
# follow the drip channels under the sill, lighter ones are chalk and old lime.
n = 1024
drips = (noise(37,4)*.41+noise(81,7)*.4+noise(130,12)*.33+noise(281,18)*.25+
         noise(390,54)*.23+noise(53)*.16+noise(185)*.18+noise(650)*.21)
spots = (noise(5)*.8+noise(13)*.55+noise(49)*.45+noise(131)*.37+noise(500)*.32+noise(864)*.24)
chalk = noise(32,8)*.7+noise(51,32)*.63+noise(211)*.58+noise(520)*.69
save("runoff", np.stack((128+drips*68,128+spots*49,128+chalk*49),axis=-1))
