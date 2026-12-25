# Paler, cleaner walls for buildings.js. usage: patch.py in out
import sys
s=open(sys.argv[1]).read()
def r(a,b):
    global s
    if s.count(a)!=1: print('MISS',s.count(a),a[:70]); return
    s=s.replace(a,b)
r("0: [0xc9bca4, 0xb9a88c, 0xb5a68f, 0xd3c8b4, 0xb98d70, 0xc2a48c, 0xc7b8a8, 0xbdb6aa, 0xa8a196]","0: [0xe0d4bc, 0xd2c2a2, 0xcdbd9f, 0xe6dcc8, 0xcf9f7e, 0xd9bc9c, 0xdccbb6, 0xd2cabb, 0xc6bca8]")
r("1: [0xd8b98a, 0xcf9f7c, 0xe0cfa8, 0xb9c3bf, 0xc98f74, 0xdcc6a0, 0xa9b4a8, 0xb5745a, 0xe3d8c0, 0xc4a37a, 0x9fb0b8]","1: [0xe6cb9c, 0xdfb48e, 0xeadcb8, 0xe2ddcc, 0xd9a88a, 0xe8d5b0, 0xcfd0b6, 0xc98a6c, 0xefe6d0, 0xd8bb8e, 0xdcd6c4]")
r("2: [0xd9c7a3, 0xcdb891, 0xe2d5b8, 0xc9ad87, 0xd6bfa0, 0xc0aa8a]","2: [0xe8dabb, 0xdfcca6, 0xeee4cb, 0xddc49c, 0xe8d3b4, 0xd8c4a2]")
r("7: [0xc6beb0, 0xb5afa6, 0xd2c8b6, 0xa8a49e, 0xc0ae98]","7: [0xdcd2be, 0xcfc7b6, 0xe6dcc6, 0xc8c0b0, 0xdcc8ac]")
r("return c.setHSL(o.h, Math.min(o.s * s, .42), Math.min(.78, Math.max(.3, o.l * .7 + .16))); };\nconst tameRoof","const cold = o.h > .33 && o.h < .85; return c.setHSL(o.h, Math.min(o.s * s * (cold ? .4 : .85), cold ? .14 : .38), Math.min(.82, Math.max(.42, o.l * .7 + .22))); };\nconst tameRoof")
r("l = .66 + .2 * hash(seed, 1, 5)","l = .82 + .16 * hash(seed, 1, 5)")
r("if(k<2&&hv>.35){","if(k<2&&hv>.74){")
r("if(lay==6.) t=mix(vec3(1.),mix(vec3(dot(t,vec3(.333))),t,.6),.75);","if(lay==6.) t=mix(vec3(1.),mix(vec3(dot(t,vec3(.333))),t,.5),hv>.6?.6:.22);")
r("vec3 tint=mix(col,OWN[int(lay)]*(.84+.32*hv),own);","vec3 ow=OWN[int(lay)]; if(lay==1.||lay==7.) ow=mix(ow,vec3(.40,.27,.18),.45)*1.12; else if(lay==9.||lay==3.) ow*=1.18; vec3 tint=mix(col,ow*(.88+.28*hv),own);")
open(sys.argv[2],'w').write(s)
