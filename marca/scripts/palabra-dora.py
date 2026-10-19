import math
def tang(c1,c2,r,up):
    """tangente interna entre dos círculos de igual radio; devuelve puntos en c1 y c2"""
    ux,uy=c2[0]-c1[0],c2[1]-c1[1];d=math.hypot(ux,uy);ux/=d;uy/=d
    cb=2*r/d;sb=math.sqrt(1-cb*cb)
    best=None
    for sg in (1,-1):
        nx=cb*ux-sg*sb*uy; ny=cb*uy+sg*sb*ux
        if (ny<0)==up: best=(nx,ny)
    nx,ny=best
    return (c1[0]+r*nx,c1[1]+r*ny),(c2[0]-r*nx,c2[1]-r*ny)
def word(SW=26,Rc=24,G=72,wO=74,gapR=22,gapA=10,fill='#fff',soft=7,dOpt=0):
    H=100;y0=SW/2;y1=H-SW/2;cDx=wO+SW/2-Rc+dOpt
    f=lambda p:f"{p[0]:.2f},{p[1]:.2f}"
    oL=cDx+G-Rc; oR=oL+wO
    C1=(cDx,y0+Rc); C2=(oL+Rc,y1-Rc); C3=(oL+Rc,y0+Rc); C4=(cDx,y1-Rc)
    p1,p2=tang(C1,C2,Rc,True)     # n apunta arriba-derecha
    q2,q1=tang(C3,C4,Rc,True)     # m apunta arriba-izquierda
    over=(f"M0,{y0} H{cDx} A{Rc},{Rc} 0 0 1 {f(p1)} L{f(p2)} A{Rc},{Rc} 0 0 0 {oL+Rc:.2f},{y1} "
          f"H{oR-Rc:.2f} A{Rc},{Rc} 0 0 0 {oR:.2f},{y1-Rc:.2f} V{y0+Rc:.2f} A{Rc},{Rc} 0 0 0 {oR-Rc:.2f},{y0} H{oL+Rc:.2f} A{Rc},{Rc} 0 0 0 {f(q2)}")
    under=f"M{oL+Rc+1:.2f},{y0} H{oL+Rc:.2f} A{Rc},{Rc} 0 0 0 {f(q2)} L{f(q1)} A{Rc},{Rc} 0 0 1 {cDx},{y1} H0"
    X=((p1[0]+p2[0])/2,(p1[1]+p2[1])/2);ux,uy=p2[0]-p1[0],p2[1]-p1[1];n=math.hypot(ux,uy);ux/=n;uy/=n;L=30
    cut=f"M{X[0]-ux*L:.2f},{X[1]-uy*L:.2f} L{X[0]+ux*L:.2f},{X[1]+uy*L:.2f}"
    right=oR+SW/2
    # R: bucle de esquinas redondas abierto a la izquierda + cola
    x=right+gapR; hb=34; rb=hb/2; bx=x+30
    rq=14; R=f'<path d="M{x:.2f},{y0} H{bx:.2f} A{rq},{rq} 0 0 1 {bx+rq:.2f},{y0+rq:.2f} V{y0+hb-rq:.2f} A{rq},{rq} 0 0 1 {bx:.2f},{y0+hb:.2f} H{x+10:.2f}" fill="none" stroke="{fill}" stroke-width="{SW}"/>'
    ytop=y0+hb-SW/2+soft/2; s=soft/2
    leg=f'<path d="M{x+12+s:.2f},{ytop:.2f} H{x+36-s:.2f} L{x+76-s:.2f},{H-s} H{x+50+s:.2f} Z" fill="{fill}" stroke="{fill}" stroke-width="{soft}" stroke-linejoin="round"/>'
    xA=x+76+gapA
    A=(f'<path d="M{xA+s:.2f},{H-s} L{xA+36:.2f},{s+1} H{xA+62:.2f} L{xA+98-s:.2f},{H-s} H{xA+72:.2f} L{xA+49:.2f},{40} L{xA+26:.2f},{H-s} Z" '
       f'fill="{fill}" stroke="{fill}" stroke-width="{soft}" stroke-linejoin="round"/>')
    W=xA+98
    m=(f'<mask id="u" maskUnits="userSpaceOnUse" x="-5" y="-5" width="{W+10:.2f}" height="{H+10}">'
       f'<path d="{under}" fill="none" stroke="#fff" stroke-width="{SW}"/><path d="{cut}" stroke="#000" stroke-width="{SW+16}"/></mask>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 {W+2:.2f} {H+2}"><defs>{m}</defs>'
            f'<rect x="-5" y="-5" width="{W+10:.2f}" height="{H+10}" fill="{fill}" mask="url(#u)"/>'
            f'<path d="{over}" fill="none" stroke="{fill}" stroke-width="{SW}"/>{R}{leg}{A}</svg>'),W
if __name__=='__main__':
    open('w5-a.svg','w').write(word()[0])
    open('w5-b.svg','w').write(word(SW=28,Rc=26,G=80,wO=78)[0])
    open('w5-c.svg','w').write(word(SW=24,Rc=20,G=66,wO=72)[0])
