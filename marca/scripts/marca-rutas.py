import math
F=lambda v:f"{v:.2f}"
def lens(L,w):
    """sépalo como intersección de dos círculos (vesica): construcción pura con compás"""
    R=(w*w/4+L*L/4)/w
    return f"M0,0 A{F(R)},{F(R)} 0 0 1 0,{F(-L)} A{F(R)},{F(R)} 0 0 1 0,0Z"
def markB(fill='#fff',gap=3.6,cx=100,cy=100,center=True):
    s=[]
    def put(d,ang): s.append(f'<path d="{d}" transform="translate({cx},{cy}) rotate({ang})" fill="#fff" stroke="#000" stroke-width="{gap}" stroke-linejoin="round"/>')
    put(lens(92,30),0); put(lens(86,30),126); put(lens(86,30),-126)          # tres sépalos (dorsal + laterales)
    for a in (-56,56):                                                     # dos pétalos: elipses
        s.append(f'<ellipse cx="0" cy="-29" rx="14.5" ry="29" transform="translate({cx},{cy}) rotate({a})" fill="#fff" stroke="#000" stroke-width="{gap}"/>')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="10.5" fill="#fff" stroke="#000" stroke-width="{gap}"/>')  # columna: punto central limpio
    m=f'<mask id="mb" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><rect width="200" height="200" fill="#000"/>{"".join(s)}</mask>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 10 180 180"><defs>{m}</defs><rect width="200" height="200" fill="{fill}" mask="url(#mb)"/></svg>'
def sepal_curl(L,W,curl):
    t=L*curl
    return (f"M0,0 C{W*1.0:.1f},{-L*0.18:.1f} {W*0.8:.1f},{-L*0.58:.1f} {W*0.22+t:.1f},{-L*0.88:.1f} Q{t*1.3:.1f},{-L*0.96:.1f} {t*2.2:.1f},{-L:.1f} "
            f"Q{-W*0.05+t:.1f},{-L*0.9:.1f} {-W*0.3+t*0.5:.1f},{-L*0.84:.1f} C{-W*0.82:.1f},{-L*0.56:.1f} {-W*1.0:.1f},{-L*0.18:.1f} 0,0Z")
def markA(fill='#fff',gap=3.2,cx=100,cy=100):
    """evolución del isotipo original: la X de cuatro sépalos con puntas curvas + flor central, simétrica y vectorial"""
    s=[]
    def put(d,ang,tx=0,ty=0): s.append(f'<path d="{d}" transform="translate({cx+tx},{cy+ty}) rotate({ang})" fill="#fff" stroke="#000" stroke-width="{gap}" stroke-linejoin="round"/>')
    put(sepal_curl(96,22,0.10),-45); put(sepal_curl(96,22,-0.10),45)
    s.append(f'<path d="{sepal_curl(96,22,-0.10)}" transform="translate({cx},{cy}) rotate(-135)" fill="#fff" stroke="#000" stroke-width="{gap}"/>')
    s.append(f'<path d="{sepal_curl(96,22,0.10)}" transform="translate({cx},{cy}) rotate(135)" fill="#fff" stroke="#000" stroke-width="{gap}"/>')
    # flor central como UNA sola silueta: primero corta los brazos (trazo negro), luego se rellena sin líneas internas
    hood=f"M{cx},{cy-38} C{cx+13},{cy-35} {cx+16},{cy-20} {cx+15},{cy-2} L{cx-15},{cy-2} C{cx-16},{cy-20} {cx-13},{cy-35} {cx},{cy-38}Z"
    lobes=[f'<ellipse cx="{cx+a*24}" cy="{cy-8}" rx="25" ry="14" transform="rotate({a*-16} {cx+a*24} {cy-8})"/>' for a in (-1,1)]
    lip=f"M{cx-14},{cy-12} C{cx-15},{cy+10} {cx-7},{cy+24} {cx},{cy+27} C{cx+7},{cy+24} {cx+15},{cy+10} {cx+14},{cy-12}Z"
    g=f'<path d="{hood}"/>'+"".join(lobes)+f'<path d="{lip}"/>'
    s.append(f'<g fill="#000" stroke="#000" stroke-width="{gap*2}" stroke-linejoin="round">{g}</g>')
    s.append(f'<g fill="#fff">{g}</g>')
    m=f'<mask id="ma" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><rect width="200" height="200" fill="#000"/>{"".join(s)}</mask>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="12 12 176 176"><defs>{m}</defs><rect width="200" height="200" fill="{fill}" mask="url(#ma)"/></svg>'
def wordB(fill='#fff',SW=18):
    o=1.6 # sobrepaso óptico de las curvas
    D=f'M0,0H{SW}V100H0Z M{SW},0H44A50,50 0 0 1 44,100H{SW}V{100-SW}H44A{50-SW},{50-SW} 0 0 0 44,{SW}H{SW}Z'
    O=f'M51.5,{-o}A{50+o},{50+o} 0 1 1 51.49,{-o}Z M51.5,{SW-o+o}A{50-SW+0.0},{50-SW} 0 1 0 51.51,{SW}Z'
    rb=28.5
    R=(f'M0,0H{SW}V100H0Z M{SW},0H42A{rb},{rb} 0 0 1 42,57H{SW}V{57-SW}H42A{rb-SW},{rb-SW} 0 0 0 42,{SW}H{SW}Z '
       f'M33,57H53L86,100H65Z')
    A='M0,100L37,0H59L96,100H76L48,25.5L20,100Z'
    parts=[];x=0
    for d,w,g in [(D,95,24),(O,103,22),(R,86,13),(A,96,0)]:
        parts.append(f'<path transform="translate({x},0)" d="{d}" fill-rule="evenodd"/>');x+=w+g
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -4 {x+4} 108"><g fill="{fill}">{"".join(parts)}</g></svg>',x
def wordA(fill='#fff',SW=18):
    D=f'M0,0H{SW}V100H0Z M{SW+8},0H44A50,50 0 0 1 44,100H{SW+8}V{100-SW}H44A{50-SW},{50-SW} 0 0 0 44,{SW}H{SW+8}Z'
    O=f'M50,0A50,50 0 1 1 49.99,0Z M50,{SW}A{50-SW},{50-SW} 0 1 0 50.01,{SW}Z'
    R=f'M0,0H{SW}V100H0Z M{SW+8},0H44A28.5,28.5 0 0 1 44,57H{SW+8}V{57-SW}H44A10.5,10.5 0 0 0 44,{SW}H{SW+8}Z M33,57H53L86,100H65Z'
    A='M0,100L37,0H59L96,100H76L48,25.5L20,100Z'
    parts=[];x=0
    for d,w,g in [(D,94,26),(O,100,24),(R,86,13),(A,96,0)]:
        parts.append(f'<path transform="translate({x},0)" d="{d}" fill-rule="evenodd"/>');x+=w+g
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 {x+4} 104"><g fill="{fill}">{"".join(parts)}</g></svg>',x
if __name__=='__main__':
    open('markB.svg','w').write(markB()); open('markA.svg','w').write(markA())
    open('wordB.svg','w').write(wordB()[0]); open('wordA.svg','w').write(wordA()[0])
    open('markB-dark.svg','w').write(markB(fill='#07080D'))
