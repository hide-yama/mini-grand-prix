# printed matter of the MOTOR WORKS shop -> atlas.png + atlas.json (rects in px)
import json,math,random,sys
from PIL import Image,ImageDraw,ImageFont,ImageFilter
F='/tmp/fn/';S=2048;im=Image.new('RGB',(S,S),(60,60,60));R={};random.seed(4)
def ft(n,s):return ImageFont.truetype(F+n+'.ttf',s)
def cell(n,x,y,w,h,bg):
    c=Image.new('RGB',(w*2,h*2),bg);d=ImageDraw.Draw(c);R[n]=[x,y,w,h];return c,d
def put(n,c):
    x,y,w,h=R[n];im.paste(c.resize((w,h),Image.LANCZOS),(x,y))
def T(d,x,y,s,f,z,c,a='mm',mw=None,sh=None):
    fo=ft(f,z)
    if mw:
        while fo.getlength(s)>mw and z>8:z-=2;fo=ft(f,z)
    if sh:d.text((x+sh[0],y+sh[1]),s,font=fo,fill=sh[2],anchor=a)
    d.text((x,y),s,font=fo,fill=c,anchor=a)
GOLD=(226,184,92);CRM=(243,232,204);GRN=(16,50,36);RED=(172,30,24)
c,d=cell('sign',0,0,2048,300,GRN);W,H=4096,600
d.rectangle([24,24,W-24,H-24],outline=GOLD,width=14);d.rectangle([56,56,W-56,H-56],outline=GOLD,width=5)
T(d,W/2,250,'MOTOR WORKS','slab',330,GOLD,sh=(10,12,(4,20,13)))
T(d,W/2,490,'CLASSIC & SPORTS CARS   ·   SALES   ·   TUNING   ·   SINCE 1959','bebas',96,CRM)
for x in(250,W-250):
    d.ellipse([x-100,150,x+100,350],outline=GOLD,width=16);d.ellipse([x-28,222,x+28,278],fill=GOLD)
    for k in range(8):
        a=k*math.pi/4;d.line([x+28*math.cos(a),250+28*math.sin(a),x+94*math.cos(a),250+94*math.sin(a)],fill=GOLD,width=10)
put('sign',c)
c,d=cell('enamel',0,304,1024,300,(150,140,120));W,H=2048,600
d.rounded_rectangle([6,6,W-6,H-6],70,fill=RED);d.rounded_rectangle([30,30,W-30,H-30],52,outline=CRM,width=14)
T(d,W/2,268,'Motor Works','lob',330,CRM,sh=(9,11,(90,10,8)));T(d,W/2,508,'整備 ・ 販売 ・ レストア　　創業 昭和三十四年','mincho',66,CRM)
put('enamel',c)
c,d=cell('round',1028,304,500,500,GRN);W=1000
d.ellipse([10,10,990,990],fill=GRN,outline=GOLD,width=26);d.ellipse([120,120,880,880],outline=GOLD,width=10)
T(d,500,400,'Motor','lob',230,CRM);T(d,500,610,'Works','lob',230,CRM);T(d,500,780,'★ 1959 ★'.replace('★','*'),'slab',70,GOLD);T(d,500,235,'OPEN','bebas',110,GOLD)
put('round',c)
c,d=cell('clock',1532,304,300,300,(30,30,30));d.ellipse([4,4,596,596],fill=(236,228,206),outline=(40,34,26),width=22)
for k in range(60):
    a=k*math.pi/30;q=k%5==0;r=235 if q else 250;d.line([300+r*math.sin(a),300-r*math.cos(a),300+262*math.sin(a),300-262*math.cos(a)],fill=(30,26,22),width=12 if q else 4)
for k in range(1,13):T(d,300+195*math.sin(k*math.pi/6),300-195*math.cos(k*math.pi/6),str(k),'play',58,(30,26,22))
T(d,300,390,'MOTOR WORKS','bebas',34,RED);d.line([300,300,300+150*math.sin(4.45),300-150*math.cos(4.45)],fill=(20,18,16),width=18);d.line([300,300,300+215*math.sin(5.4),300-215*math.cos(5.4)],fill=(20,18,16),width=11);d.ellipse([280,280,320,320],fill=RED);put('clock',c)
c,d=cell('open',1836,304,208,140,CRM);d.rectangle([8,8,408,272],outline=RED,width=10);T(d,208,120,'OPEN','slab',120,RED);T(d,208,226,'営業中','mincho',56,(40,30,24));put('open',c)
def plate(n,x,s,bg,fg):
    c,d=cell(n,x,610,250,125,bg);d.rounded_rectangle([6,6,494,244],22,outline=fg,width=7);T(d,250,132,s,'slab',150,fg,mw=440);put(n,c)
plate('pl0',0,'MW 1959',(196,150,40),(24,24,24));plate('pl1',254,'GT 88',(28,28,30),(214,214,208));plate('pl2',508,'LONDON',(222,220,210),(20,40,96));plate('pl3',762,'86 TOGE',(26,70,50),(232,226,206))
# posters
def poster(n,i,bg,fg,top,mid,bot,art):
    c,d=cell(n,i*345,820,340,480,bg);W,H=680,960;d.rectangle([22,22,W-22,H-22],outline=fg,width=6);art(c,d);T(d,W/2,84,top,'bebas',92,fg,mw=600);T(d,W/2,812,mid,'mincho',96,fg,mw=580);T(d,W/2,898,bot,'mincho',34,fg,mw=580)
    px=c.load();put(n,c)
def car(d,x,y,k,col,win=(210,225,230)):
    P=lambda a:[(x+u*k,y+v*k) for u,v in a]
    d.polygon(P([(-1.9,.1),(-1.88,-.28),(-1.7,-.42),(-1.05,-.5),(-.62,-.98),(.75,-1.0),(1.25,-.52),(1.8,-.44),(1.92,-.2),(1.92,.1)]),fill=col)
    d.polygon(P([(-.92,-.5),(-.55,-.9),(.02,-.92),(.02,-.5)]),fill=win);d.polygon(P([(.1,-.5),(.1,-.92),(.68,-.92),(1.05,-.5)]),fill=win)
    for u in(-1.15,1.15):
        for r,cc in((.36,(18,18,18)),(.2,(200,200,196)),(.07,(40,40,40))):d.ellipse([x+(u-r)*k,y+(.08-r)*k,x+(u+r)*k,y+(.08+r)*k],fill=cc)
def a0(c,d):
    for k in range(16):
        a=math.pi+k*math.pi/15;d.polygon([(340,560),(340+900*math.cos(a-.05),560+900*math.sin(a-.05)),(340+900*math.cos(a+.05),560+900*math.sin(a+.05))],fill=(214,132,44))
    d.rectangle([28,560,652,740],fill=(60,40,30));d.polygon([(28,600),(250,430),(400,540),(520,470),(652,600)],fill=(96,56,34));car(d,340,650,130,(190,28,22));d.rectangle([28,140,652,150],fill=(243,232,204))
def a1(c,d):
    for i in range(9):
        for j in range(9):d.rectangle([115+i*50,200+j*50,165+i*50,250+j*50],fill=(16,16,18) if (i+j)%2 else (240,236,226))
def a2(c,d):
    d.polygon([(340,170),(470,430),(500,540),(440,650),(340,684),(240,650),(180,540),(210,430)],fill=(236,180,40));d.ellipse([230,440,450,660],fill=(236,180,40));T(d,340,540,'10W','slab',110,(30,24,20))
def a3(c,d):
    d.ellipse([200,190,480,470],fill=(238,226,196));d.rectangle([28,520,652,740],fill=(30,70,92))
    for k in range(6):d.line([28,560+k*30,652,560+k*30],fill=(70,120,140),width=5)
    d.polygon([(28,740),(652,740),(652,640),(400,560),(300,600),(28,700)],fill=(40,42,46));car(d,330,650,95,(236,232,220),(60,80,90))
def a4(c,d):
    d.polygon([(28,740),(28,560),(250,250),(330,350),(450,210),(652,560),(652,740)],fill=(236,236,232));d.polygon([(28,740),(28,600),(300,480),(652,640),(652,740)],fill=(60,96,72))
    for k in range(9):
        x=60+k*70;d.polygon([(x,640),(x+26,560),(x+52,640)],fill=(30,60,46))
    car(d,340,700,90,(214,120,30))
poster('p0',0,(230,160,70),(60,24,16),'GRAND TOURING','峠の王者','第三回 山岳ラリー 昭和四十一年',a0);poster('p1',1,(26,44,84),(240,232,210),'GRAND PRIX','全日本選手権','富士 ・ 鈴鹿 ・ 筑波',a1);poster('p2',2,(150,26,20),(243,232,204),'MOTOR OIL','いいオイル','エンジンの声が 変わります',a2);poster('p3',3,(16,40,58),(240,226,190),'SEASIDE RUN','海へ行こう','日曜の朝は 早起きして',a3);poster('p4',4,(196,216,224),(28,40,48),'WINTER RALLY','雪の峠','チェーンと 熱いお茶を忘れずに',a4)
# chalk board, calendar, flags
c,d=cell('chalk',0,1310,700,500,(34,44,40));W,H=1400,1000
for k in range(260):
    x,y=random.random()*W,random.random()*H;d.line([x,y,x+random.random()*160-40,y+random.random()*30-15],fill=(42,53,48),width=random.randint(2,14))
c=c.filter(ImageFilter.GaussianBlur(7));d=ImageDraw.Draw(c);wh=(222,224,214);T(d,W/2,110,'本日の整備','mincho',104,wh)
d.line([160,185,1240,190],fill=wh,width=5)
for k,(a,b) in enumerate([('エンジン','吸気と排気を みがく'),('ターボ','羽根の がたつき なし'),('タイヤ','四本とも 新品'),('サス','路面に 吸いつくように'),('軽量化','いらない物は おろす')]):T(d,120,280+k*118,a,'mincho',70,(236,206,120),'lm');T(d,560,280+k*118,b,'mincho',62,wh,'lm')
T(d,1280,930,'源','mincho',90,(226,120,100));put('chalk',c)
c,d=cell('cal',704,1310,340,480,(240,236,224));car(d,340,330,130,(24,72,52));d.rectangle([0,0,680,90],fill=RED);T(d,340,48,'MOTOR WORKS','slab',58,CRM);T(d,340,510,'12','play',130,(40,34,30))
for k in range(31):
    q=(k+2)%7;r=(k+2)//7;T(d,90+q*84,620+r*62,str(k+1),'bebas',50,RED if q==0 else (40,34,30))
put('cal',c)
c,d=cell('jack',1048,1310,520,312,(22,44,110));W,H=1040,624
def ln(a,b,w,cc):d.line([a,b],fill=cc,width=w)
for w,cc in((130,(236,234,226)),(44,(178,28,34))):ln((0,0),(W,H),w,cc);ln((0,H),(W,0),w,cc)
for w,cc in((210,(236,234,226)),(124,(178,28,34))):ln((W/2,0),(W/2,H),w,cc);ln((0,H/2),(W,H/2),w,cc)
put('jack',c)
c,d=cell('speed',1048,1630,1000,170,(18,18,20));T(d,1000,170,'SPEED SHOP','slab',220,(238,190,60),mw=1300,sh=(8,8,(120,30,20)))
for x in(0,1700):
    for i in range(6):
        for j in range(7):
            if (i+j)%2:d.rectangle([x+i*50,j*50,x+i*50+50,j*50+50],fill=(236,232,220))
put('speed',c)
c,d=cell('pump',1572,1310,300,300,CRM);d.ellipse([20,20,580,580],fill=RED);T(d,300,260,'MW','slab',220,CRM);T(d,300,420,'GASOLINE','bebas',90,CRM);put('pump',c)
for k,(bg,a,b) in enumerate([((178,28,24),'OIL','30'),((22,60,110),'GREASE','No.1'),((214,166,40),'WAX','GLOSS'),((20,74,54),'COOLANT','−30'),((230,224,206),'POLISH','FINE'),((60,60,66),'BRAKE','DOT 4')]):
    c,d=cell('can%d'%k,k*204,1820,200,200,bg);fg=(40,34,30) if k in(2,4) else CRM;d.rectangle([0,50,400,350],outline=fg,width=8);T(d,200,160,a,'slab',100,fg,mw=370);T(d,200,280,b.replace('−','-'),'bebas',90,fg);put('can%d'%k,c)
c,d=cell('papers',1228,1820,200,200,(232,228,214))
for k in range(16):d.line([40,60+k*20,random.randint(200,360),60+k*20],fill=(90,90,96),width=5)
put('papers',c)
c,d=cell('box',1432,1820,300,200,(150,112,70));d.rectangle([270,0,330,400],fill=(196,176,130));T(d,140,120,'PARTS','slab',64,(70,40,24));T(d,430,300,'取扱注意','mincho',50,RED);put('box',c)
c,d=cell('gauge',1736,1820,200,200,(20,20,22));d.ellipse([10,10,390,390],fill=(236,232,220),outline=(170,170,168),width=16)
for k in range(11):
    a=math.radians(135+k*27);d.line([200+130*math.cos(a),200+130*math.sin(a),200+165*math.cos(a),200+165*math.sin(a)],fill=(20,20,20),width=8)
d.line([200,200,120,130],fill=RED,width=10);put('gauge',c)
im.save('/tmp/shop/atlas.png');im.save('/tmp/shop/atlas.webp',quality=86,method=6);json.dump(R,open('/tmp/shop/atlas.json','w'))
