"""Make the shop atlas. Only the finished raster graphics ship in the browser."""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('font', help='Path to NotoSerifCJKhk-Bold.otf')
parser.add_argument('output', type=Path)
args = parser.parse_args()
shops = [
    ('金城冰室', 'GOLDEN CITY CAFE', '#ff4733', '#ffdd89'),
    ('廣源藥房', 'KWONG YUEN DISPENSARY', '#67ff9c', '#ff4843'),
    ('海景賓館', 'SEA VIEW HOTEL', '#ff3c2a', '#36ddff'),
    ('新記雲吞麵', 'SUN KEE NOODLES', '#ffe096', '#ff4435'),
    ('榮發餅家', 'WING FAT BAKERY', '#ff742a', '#ffe892'),
    ('華興鐘錶', 'WAH HING WATCH CO.', '#75ccff', '#ffd683'),
    ('四季便利店', 'FOUR SEASONS STORE', '#80ffaf', '#f79949'),
    ('美都理髮', 'METRO BARBER', '#ff6782', '#6fbcff'),
    ('海港酒家', 'HARBOUR RESTAURANT', '#ff4020', '#ffb238'),
    ('永樂唱片', 'WING LOK RECORDS', '#3fbaff', '#ffe7c2'),
    ('寶華金行', 'PO WAH JEWELLERY', '#ffd35c', '#ff5442'),
    ('長盛印務', 'CHEUNG SHING PRESS', '#d5f6ff', '#ff554a'),
    ('嘉利洗衣', 'KA LEE LAUNDRY', '#5bd8ff', '#e5524e'),
    ('祥記涼茶', 'CHEUNG KEE HERBAL TEA', '#88eea1', '#ffe6ba'),
    ('南洋海味', 'SOUTH SEAS TRADING', '#ff5842', '#6cfff8'),
    ('星光戲院', 'STAR CINEMA', '#ff5842', '#ffd54b'),
]

def letters(draw, pos, text, size, color, width=0, rim=None):
    font = ImageFont.truetype(args.font, size)
    draw.text(pos, text, font=font, fill=color, stroke_width=width,
              stroke_fill=rim or color, anchor='mm')

def bloom(art):
    return Image.composite(art.filter(ImageFilter.GaussianBlur(7)), art, Image.new('L',art.size,47))

atlas = Image.new('RGB', (2048,2048), '#111212')
for i,(zh,en,gas,trim) in enumerate(shops):
    vertical = Image.new('RGB',(128,768),['#231417','#182021','#1e1422','#102221'][i%4])
    v = ImageDraw.Draw(vertical)
    v.rounded_rectangle((6,6,121,761), radius=[7,35,52][i%3], outline=trim,width=3)
    if i%3 != 1:
        v.rounded_rectangle((12,12,115,755),radius=30,outline=gas,width=2)
    v.ellipse((20,22,108,110),outline=gas,width=4)
    if i == 1:
        v.line((64,38,64,93),trim,15)
        v.line((37,65,91,65),trim,15)
    elif i == 5:
        v.line((42,52,64,66,64,35),trim,5)
    elif i in (0,3,8,13):
        v.chord((34,42,94,90),0,180,outline=trim,width=4)
        for u in [50,65,80]:
            v.line((u,57,u-3,49,u+1,41),trim,3)
    elif i == 2:
        for u in [53,65,77]:
            v.line((32,u+3,54,u-2,74,u+3,92,u-2),trim,4)
    else:
        letters(v,(64,62),en[0],53,trim)
    for j,char in enumerate(zh):
        letters(v,(64,115+551*(j+.5)/len(zh)),char,88,gas,3 if i%3==2 else 1)
        if i%3 == 2:
            letters(v,(64,115+551*(j+.5)/len(zh)),char,88,'#803529')
    for j in range(3):
        v.line((33,679+j*14,64,691+j*14,94,679+j*14),trim,3)
    atlas.paste(bloom(vertical).resize((128,640), Image.Resampling.LANCZOS),(i*128,0))

    horizontal = Image.new('RGB',(1024,128),['#201110','#0c211e','#111626','#30201a'][i%4])
    h = ImageDraw.Draw(horizontal)
    if i in (4,6,7,11,13):
        h.rectangle((3,2,1020,125), '#c3b582')
        gas = ['#254e3f', '#bb3727'][i%2]
        trim = ['#962719', '#244233'][i%2]
        h.rectangle((580,4,1018,123), '#e5d8c1')
        h.rectangle((15,6,567,121),outline=gas,width=3)
    elif i in (8,10,15):
        h.rectangle((3,2,1020,125), '#411818')
        for x in range(13,1017,17):
            for y in (5,117):
                h.ellipse((x,y,x+6,y+6),fill=trim)
    else:
        h.rounded_rectangle((6,6,1017,121),radius=42,outline=trim,width=4)
        h.rounded_rectangle((12,12,1011,115),radius=35,outline=trim,width=2)
    for j,char in enumerate(zh):
        letters(h,(30+540*(j+.5)/len(zh),58),char,92,gas,1)
    parts = en.split()
    letters(h,(790,38),' '.join(parts[:-1]),32 if len(en)>17 else 39,trim)
    letters(h,(790,86),parts[-1],36,trim)
    h.line((578,19,578,108),gas,3)
    atlas.paste(bloom(horizontal),(1024*(i%2),768+128*(i//2)))

notices = [
    ['今日特餐','雲吞麵   $12','菠蘿油    $5','凍奶茶    $7','紅豆冰    $8'],
    ['金城冰室','咖啡  奶茶','西多士  鮮牛油','外賣  2510 1628'],
    ['海平街','Hoi Ping St','25 - 47 →'],
    ['的士站','TAXI','11 pm - 6 am'],
    ['順晟日報','本港消息','夏日驟雨','晚間交通消息'],
    ['注意安全','小心地滑','CAUTION'],
    ['營業中','OPEN','11:00 - 24:00'],
    ['凍飲','汽水     $5','檸檬茶   $7','鮮橙汁   $8'],
]
for i, lines in enumerate(notices):
    notice=Image.new('RGB',(256,256),['#182b29','#f7e4ba','#14202b','#1e3341','#e9e0ca','#feb82e','#943321','#e1ceb2'][i])
    pen=ImageDraw.Draw(notice)
    ink='#fff0c1' if i in (0,2,3,6) else '#292a21'
    pen.rectangle((7,7,248,248),outline=ink,width=3)
    letters(pen,(128,48),lines[0],47,ink if i in (2,3,6) else '#e64229')
    for n,line in enumerate(lines[1:]):
        letters(pen,(128,90+138*(n+.5)/(len(lines)-1)),line,24 if len(line)>8 else 28,ink)
    atlas.paste(notice,(i*256,1792))
for i in range(16):
    square = Image.new('RGB', (128,128), ['#193641','#841525','#284d2b','#163c34','#453646','#d0773f'][i%6])
    draw = ImageDraw.Draw(square)
    if i < 8:
        # Original abstract record sleeves, reused in the cinema lobby.
        base = ['#c74728','#e4c97d','#e5be4c','#99b4ac'][i%4]
        draw.ellipse((27-i*4,24,112-i*4,109),base)
        for j in range(4):
            draw.line((10+j*37,7, -29+j*37,124), '#efdecb', 1)
        draw.polygon([(7,121),(32+i*6,34),(81,105),(115,113)],fill='#172327')
        letters(draw,(97,16), ['夜車','海岸','微光','南風','暮雨','漁火','飛鳥','往事'][i],19,'#f4e9c6')
        letters(draw,(93,115), 'STEREO',9,'#f4e9c6')
    elif i<12:
        menu = [['煎蛋','多士'],['凍檸','紅茶'],['豬扒','撈麵'],['粟米','雞飯']][i-8]
        draw.rectangle((3,4,124,123),fill='#eee5c6')
        for j,txt in enumerate(menu):
            letters(draw,(64,31+57*j),txt,47,'#a5291b')
    else:
        ads=[['營業時間','10:00 - 23:00'],['門口通道','請勿泊車'],['冷氣開放','AIR COND.'],['特價優惠','八折']][i-12]
        draw.rectangle((5,5,122,122),outline='#eed8ab',width=3)
        letters(draw,(64,36),ads[0],24,'#f7e9ab')
        letters(draw,(64,84),ads[1],14 if i<15 else 36,'#f7e9ab')
    atlas.paste(square,(i*128,640))
atlas.save(args.output, quality=94, method=6)
