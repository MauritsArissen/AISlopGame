"""Author short seamless beds from longer CC0 field recordings."""
import numpy as np
from pathlib import Path
from codec import read,encode,db
dst=Path('client/assets/audio/ambience')
for name,seconds,start in [('birds',61,3),('stream',38,5),('wind',47,17),('waves',57,5),('storm',72,1),('crickets',41,11)]:
    x,rate=read('tmp/downloads/'+name+'.ogg',start+seconds+3)
    x=x[rate*start:]
    n=3*rate
    fade=np.linspace(0,np.pi/2,n)[:,None]
    x[:n]=x[:n]*np.sin(fade)+x[-n:]*np.cos(fade)
    x=x[:-n]
    x*=min(10**((-22-db(x))/20),.84/np.max(np.abs(x)))
    encode(dst/(name+'.ogg'),x,rate,.41)

