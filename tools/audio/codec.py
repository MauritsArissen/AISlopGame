"""Small libsndfile binding for the offline audio build. No game runtime dependencies."""
import ctypes as ct
from ctypes.util import find_library
import os
from pathlib import Path
import numpy as np
from sys import platform

class Info(ct.Structure):
    _fields_ = [('frames',ct.c_longlong),('rate',ct.c_int),('channels',ct.c_int),
                ('format',ct.c_int),('sections',ct.c_int),('seekable',ct.c_int)]

library = os.environ.get('SNDFILE') or find_library('sndfile')
if not library and platform == 'win32':
    library = 'C:/Program Files/Blender Foundation/Blender 5.1/blender.shared/sndfile.dll'
sf = ct.CDLL(library)
sf.sf_open.argtypes = [ct.c_char_p,ct.c_int,ct.POINTER(Info)]
sf.sf_open.restype = ct.c_void_p
for op in (sf.sf_readf_float,sf.sf_writef_float):
    op.argtypes = [ct.c_void_p,ct.c_void_p,ct.c_longlong]
    op.restype = ct.c_longlong
sf.sf_close.argtypes = [ct.c_void_p]
sf.sf_strerror.argtypes = [ct.c_void_p]
sf.sf_strerror.restype = ct.c_char_p
sf.sf_command.argtypes = [ct.c_void_p,ct.c_int,ct.c_void_p,ct.c_int]

def read(path,seconds=None):
    info=Info()
    f=sf.sf_open(str(path).encode(),0x10,ct.byref(info))
    if not f: raise OSError((path,sf.sf_strerror(None)))
    n=info.frames if seconds is None else min(info.frames,int(info.rate*seconds))
    buf=np.zeros((n,info.channels),np.float32)
    assert sf.sf_readf_float(f,buf.ctypes.data,n)==n
    sf.sf_close(f)
    return buf,info.rate

def encode(path,x,rate,quality=.56):
    path=Path(path)
    path.parent.mkdir(exist_ok=True,parents=True)
    data=np.ascontiguousarray(x,dtype=np.float32)
    info=Info(0,rate,1 if data.ndim==1 else data.shape[1],0x200060,0,0)
    f=sf.sf_open(str(path).encode(),0x20,ct.byref(info))
    if not f: raise OSError((path,sf.sf_strerror(None)))
    q=ct.c_double(quality)
    sf.sf_command(f,0x1300,ct.byref(q),ct.sizeof(q))
    for i in range(0,len(data),4096):
        part=data[i:i+4096]
        assert sf.sf_writef_float(f,part.ctypes.data,len(part))==len(part)
    sf.sf_close(f)
    print(path,round(len(data)/rate,1),'sec',round(path.stat().st_size/1024),'KiB')

def db(x):
    return 20*np.log10(1.e-10+np.sqrt(np.mean(x*x)))

if __name__ == '__main__':
    for p in Path('tmp/downloads').glob('*.wav'):
        x,rate=read(p)
        y=x.mean(axis=1)
        spec=abs(np.fft.rfft(y[:rate*5]*np.hanning(min(len(y),rate*5)),n=rate*6))
        f=spec.argmax()/6
        midi=69+12*np.log2(max(.001,f)/440)
        print('%s %.2fs %.1fdB %.1fHz %.2f'%(p.name,len(y)/rate,db(y),f,midi))
    x,rate=read('tmp/downloads/birds.ogg',2)
    encode('tmp/test.ogg',x,rate)

