"""Decode all shipped Ogg files. Check RMS, peaks and seam discontinuities."""
from codec import read,db
from pathlib import Path
import numpy as np
from collections import Counter

count=Counter()
seconds=Counter()
for p in Path('client/assets/audio').glob('*/*.ogg'):
    data,hz=read(p)
    family=p.parent.name
    assert np.isfinite(data).all() and len(data)>0 and hz>=22050,p
    count[family]+=1
    seconds[family]+=len(data)/hz
    peak=np.max(abs(data))
    assert db(data)>-53 and peak<1.32,(p,peak,db(data))
    if family!='effects':
        assert peak<1,(p,peak)
    if family in ('music','ambience'):
        step=np.max(np.abs(data[0]-data[-1]))
        normal=np.percentile(np.max(np.abs(np.diff(np.r_[data[:hz],data[-hz:]],axis=0)),axis=1),99.5)
        print('%s %0.2fs %.1fdBFS peak %.3f seam %.5f / loud transition %.5f'%(p.name,len(data)/hz,db(data),peak,step,normal))
        assert step<max(.015,normal*1.52),(p,step,normal)
    if family in ('magic','cues'):
        assert db(data)>-29,(p,db(data))
for k,v in count.items():
    print(k,v,'files, %.1fs'%seconds[k])
print(sum(count.values()),'samples OK')

