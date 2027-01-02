"""Render the original Mist Bay backdrop with seeded oil-brush marks. Optional authoring tool.
Requires Pillow and NumPy; site builds and runtime use the committed WebP, not Python.
"""
from pathlib import Path
import math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
rng=random.Random(7129)
W,H=1440,600
def rgb(c): return tuple(bytes.fromhex(c))
def mix(a,b,t): return tuple(int(x+(y-x)*min(1,max(0,t))) for x,y in zip(a,b))
def wob(c,s): return tuple(int(min(255,max(0,a+rng.uniform(-s,s)))) for a in c)
im=Image.new('RGB',(W,H));d=ImageDraw.Draw(im)
for y in range(H):
 t=y/H
 for x in range(0,W,3):
  sky=mix(rgb('8293aa'),rgb('f4d19b'),min(1,t/.61))
  glow=math.exp(-(((x/W-.73)/.28)**2+((t-.29)/.29)**2)*1.6)
  d.line((x,y,x+2,y),fill=mix(sky,rgb('ffeabc'),glow*.92))
def brush(x,y,w,h,c,tilt=0):
 # A tapered, slightly forked stroke; no repeated mesh or tiled noise.
 w=max(1,w);h=max(.5,h)
 pts=[(-w*.52,-h*.09),(-w*.29,-h*.43),(w*.04,-h*.49),(w*.44,-h*.27),(w*.49,0),(w*.31,h*.16),(w*.47,h*.13),(w*.25,h*.35),(-w*.13,h*.46),(-w*.42,h*.2)]
 a,b=math.cos(tilt),math.sin(tilt)
 d.polygon([(x+u*a-v*b,y+u*b+v*a) for u,v in pts],fill=c)
def sampled(x,y): return im.getpixel((int(max(0,min(W-1,x))),int(max(0,min(H-1,y)))))
for i in range(13000):
 x,y=rng.randrange(W),rng.randrange(int(H*.57));c=wob(sampled(x,y),4)
 brush(x,y,rng.uniform(4,28),rng.uniform(.7,3),c,-.07+rng.uniform(-.16,.12))
# Warm banks of cloud, hand-worked at different scales.
for xx,yy,ww,hh,c in [(130,90,365,20,'c5b8b0'),(309,123,222,20,'e1c8ad'),(868,78,270,14,'ead0b0'),(1255,104,224,17,'f4d7ad'),(1164,37,218,15,'afa5aa')]:
 for i in range(int(ww*2)):
  dx,dy=rng.gauss(0,ww*.32),rng.gauss(0,hh*.43)
  if abs(dx)>ww*.7 or abs(dy)>hh*1.1:continue
  x,y=xx+dx,yy+dy;blend=max(0,.72-abs(dx)/ww-abs(dy)/hh*.36)
  brush(x,y,rng.uniform(7,55),rng.uniform(1,5),wob(mix(sampled(x,y),rgb(c),blend),4),-.12)
sunx,suny=1045,162
d.ellipse((sunx-24,suny-24,sunx+24,suny+24),fill=rgb('ffeabb'))
for i in range(100):brush(sunx+rng.uniform(-27,27),suny+rng.uniform(-24,23),rng.uniform(3,11),1,rgb('ffebc7'),-.05)
def ridge(y,a,seed):
 rr=random.Random(seed);offs=[rr.random()*6 for _ in range(6)]
 return np.array([int(y+a*(.50*math.sin(x/285+offs[0])+.28*math.sin(x/129+offs[1])+.15*math.sin(x/55+offs[2])+.08*math.sin(x/18+offs[3])+.035*math.sin(x/5+offs[4]))) for x in range(W)])
def mountain(y,amp,seed,near,far,trees=False):
 top=ridge(y,amp,seed);c0,c1=rgb(near),rgb(far)
 for x,t in enumerate(top):
  d.line((x,int(t),x,H),fill=mix(c0,c1,.2+.5*math.sin(x/220+seed)**2))
 for i in range(7000):
  x=rng.randrange(W);dy=rng.random()**1.35*(H-int(top[x]));y1=top[x]+dy
  slope=float(top[min(W-1,x+7)]-top[max(0,x-7)])/14
  c=mix(c0,c1,.16+.54*math.sin(x/220+seed)**2+.12*math.sin(dy/12+x/30))
  brush(x,y1,rng.uniform(2,16)*(1+dy/H),rng.uniform(.9,3),wob(c,7),math.atan(slope)*.7-.14)
 if trees:
  for i in range(750):
   x=rng.randrange(W);y1=top[x]+rng.random()*14;h=rng.uniform(2,7)
   d.polygon([(x-1,y1),(x,y1-h),(x+2,y1)],fill=wob(mix(c0,c1,.32),5))
 return top
mountain(225,67,8,'a69ca7','c5ad9f')
mountain(266,71,3,'8d96a0','b7aa9c')
mountain(308,63,12,'758d8c','a8a390',True)
mountain(349,44,18,'607f75','909a7d',True)
# Mist in the valley, followed by distant lake with sunlit broken reflections.
for i in range(1200):
 x=rng.randrange(W);y=rng.randint(305,363);brush(x,y,rng.uniform(5,41),rng.uniform(.8,4),mix(sampled(x,y),rgb('d6c9a6'),.21),-.03)
water=ridge(385,15,13)
for x,t in enumerate(water):d.line((x,int(t),x,H),fill=mix(rgb('759795'),rgb('a6ad92'),x/W*.45))
for i in range(2500):
 x=rng.randrange(W);y=rng.randrange(378,H)
 if y<int(water[x]):continue
 brush(x,y,rng.uniform(3,31),rng.uniform(.8,3),wob(mix(sampled(x,y),rgb('dfc693'),.4*math.exp(-((x-sunx)/180)**2)),10),rng.uniform(-.06,.05))
front=ridge(432,29,22)
for x,t in enumerate(front):
 for y in range(int(t),H,2):d.line((x,y,x,y+1),fill=mix(rgb('9b9e74'),rgb('697c5e'),min(1,(y-t)/130)))
for i in range(10000):
 x=rng.randrange(W);y=rng.randint(int(front[x]),H);brush(x,y,rng.uniform(3,19),rng.uniform(1,4),wob(sampled(x,y),14),rng.uniform(-.7,.1))
def pine(x,base,h,depth):
 col=mix(rgb('334f47'),rgb('6c8472'),depth)
 d.line((x,base,x+h*.03,base-h),fill=mix(col,rgb('716851'),.38),width=max(1,int(h*.035)))
 for k in range(int(h*3)):
  t=rng.uniform(.08,1);dx=rng.uniform(-1,1)*h*.21*(1-t)**.6;xx=x+dx;yy=base-h*t+abs(dx)*.25
  brush(xx,yy,max(2,h*.10*(1-t)+2),max(2,h*.036),wob(mix(col,rgb('b6ab75'),.25*(dx<0)*rng.random()),9),(.27 if dx<0 else -.27))
for i in range(150):
 x=rng.choice([rng.uniform(-15,310),rng.uniform(1190,1460)]);base=rng.uniform(410,483);pine(x,base,rng.uniform(6,29),.57)
for x,h in [(-4,245),(28,170),(62,154),(100,118),(130,93),(161,72),(180,57),(1445,221),(1418,158),(1381,132),(1344,88),(1313,70),(1288,51)]:
 pine(x,525+rng.uniform(-18,23),h,.10)
# Canvas weave and pigment variation, baked into a small static asset.
a=np.asarray(im).astype(np.float32);yy,xx=np.mgrid[:H,:W];noise=np.random.default_rng(7129).normal(0,1.9,(H,W))+np.sin(xx*np.pi*.66)*.63+np.cos(yy*np.pi*.8)*.7
a=np.clip(a+noise[:,:,None],0,255).astype(np.uint8)
out=Path(__file__).resolve().parents[1]/'public'/'world-dusk.webp';out.parent.mkdir(exist_ok=True);Image.fromarray(a).save(out,quality=85,method=5)
