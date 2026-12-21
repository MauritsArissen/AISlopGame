"""Small offline sampler. Events are in beats, instruments in concert pitch.

VSCO sample names use two different octave conventions. Root pitches below
are measured MIDI pitches, not the numbers in the filenames.
"""
from functools import lru_cache
import random
from pathlib import Path
import numpy as np
from codec import read, encode, db

rate = 44100
source = Path('tmp/downloads')
out = Path('client/assets/audio')
bank = {
    # root pitch, stereo stage position, onset anticipation, attack, release
    'cello': ({'G1':42.97,'D2':50.02,'A2':56.96,'C3':60}, .26, .07, .23, .42),
    'violin': ({'G2':55,'D3':62,'A3':69,'C4':72,'G4':79}, -.34, .18, .34, .55),
    'horn': ({'F2':53,'A2':57,'C3':60}, .14, .065, .165, .32),
    'flute': ({'C3':60,'E3':64,'A3':69,'C4':72,'E4':76,'A4':81}, -.06, .038, .06, .15),
    'spic': ({'A2':57,'D3':62,'A3':69,'C4':72}, -.33, .02, .002, .22),
    'pluck': ({'D2':50,'A2':57}, .26, .008, .001, .24),
    'harp': ({'A2':44.92,'C3':48,'E3':51.93,'B3':58.86,'D4':61.86,'A4':68.88,'C5':71.89,'E5':75.92}, .1, .012, .002, .47),
    'bell': ({'G6':103.15}, -.13, .004, .002, .51),
    'drum': ({'p':36,'mp':36,'f':36}, -.06, .017, .001, .33),
    'kettle': ({'1':41.46,'3':49.5}, .17, .003, .001, .61)
}
def stereo(data):
    return np.repeat(data,2,axis=1) if data.shape[1]==1 else data[:,:2]

def pan(data,p):
    return data * np.sqrt([1-np.clip(p,-1,1),1+np.clip(p,-1,1)])

def resample(data,speed,seconds):
    # Cubic interpolation maintains smooth note attacks for large pitch shifts.
    n=min(int(rate*seconds),int((len(data)-4)/speed))
    pos=np.arange(n)*speed+1
    i=pos.astype(np.int32)
    f=(pos-i).astype('f')[:,None]
    a,b,c,d=data[i-1],data[i],data[i+1],data[i+2]
    return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))

def fade(data,attack,release):
    a=min(len(data),max(1,int(rate*attack)))
    r=min(len(data),max(1,int(rate*release)))
    data[:a]*=np.sin(np.linspace(0,np.pi/2,a))[:,None]**2
    data[-r:]*=np.cos(np.linspace(0,np.pi/2,r))[:,None]**2
    return data

def level(data):
    # 125 ms near-peak RMS keeps quiet tails from distorting articulation gains.
    n=min(len(data),rate//8)
    power=np.mean(data[:len(data)//n*n].reshape(-1,n*data.shape[1])**2,axis=1)
    return max(.00001,np.sqrt(np.quantile(power,.975)),np.max(abs(data))*.115)

@lru_cache(maxsize=64)
def sample(instrument,key):
    x,sr=read(source/(instrument+key+'.wav'))
    x=stereo(x)
    ix=np.nonzero(np.max(abs(x),axis=1)>.035*np.max(abs(x)))[0][0]
    x=x[max(0,ix-int(sr*.016)):]
    return x/level(x),sr

@lru_cache(maxsize=250)
def pitched(instr,key,semitones):
    x,sr=sample(instr,key)
    limit={'kettle':3.1,'spic':1,'pluck':2,'harp':4.3,'drum':1.45,'bell':4}.get(instr,6.6)
    return resample(x,sr/rate*2**(semitones/12),limit)

def room(data,seconds,amount,seed=57,tone=5600):
    """Stereo early reflections and a band-limited diffuse tail."""
    rng=np.random.default_rng(seed)
    n=int(rate*seconds)
    u=np.arange(n)/rate
    wet=np.zeros((len(data)+n,2),'f')
    # Blend channels before the late reflections to avoid isolated instrument tails.
    mono=data.mean(axis=1)
    for k in (0,1):
        ir=rng.standard_normal(n)*np.exp(-7*u/seconds)*np.minimum(1,np.maximum(0,(u-.027)/.035))
        ir/=np.linalg.norm(ir)
        for t,gain in [(.019,.31),(.037,.24),(.056,.2),(.091,-.118)]:
            ir[round((t+rng.uniform(-.005,.005))*rate)]+=gain
        b=1<<(max(rate//2,n)-1).bit_length()
        freq=np.fft.rfftfreq(2*b,1/rate)
        curve=(freq/118)/np.sqrt(1+(freq/118)**2)/np.sqrt(1+(freq/tone)**4)
        spectrum=np.fft.rfft(ir,n=2*b)*curve*amount
        for start in range(0,len(data),b):
            r=np.fft.irfft(spectrum*np.fft.rfft(.32*data[start:start+b,k]+.68*mono[start:start+b],n=2*b))
            dst=wet[start:start+2*b,k]
            dst+=r[:len(dst)]
    wet[:len(data)]+=data
    return wet

def master(x,target=-20.8):
    # Gentle saturation on peaks only. Leave >1.5dB of conversion headroom.
    x*=10**((target-db(x))/20)
    x=.85*np.tanh(x/.85)
    return x.astype('f')

def wrap(data,length):
    y=data[:length].copy()
    for i in range(length,len(data),length):
        seg=data[i:i+length]
        y[:len(seg)]+=seg
    return y

class Ensemble:
    def __init__(self,bpm,beats,seed):
        self.beat=60/bpm
        self.length=round(rate*self.beat*beats)
        self.rng=random.Random(seed)
        self.track=np.zeros((self.length+7*rate,2),'f')
        self.notes=0

    def add(self,time,data):
        t=round(time*rate)
        if t<0:
            s=min(-t,len(data))
            self.track[self.length+t:self.length+t+s]+=data[:s]
            t=0
            data=data[s:]
        self.track[t:t+len(data)]+=data

    def play(self,instrument,start,pitch,beats,velocity=.6,position=None):
        if not velocity or pitch is None:
            return
        roots,pos,lead,attack,release=bank[instrument]
        if instrument=='drum':
            key='p' if velocity<.25 else 'mp' if velocity<.65 else 'f'
        else:
            key=min(roots,key=lambda k:abs(pitch-roots[k]))
        shift=pitch-roots[key]
        if instrument in ('spic','drum','pluck','kettle'):
            shift+=self.rng.choice([-.05,0,.06])
        raw=pitched(instrument,key,round(shift,2))
        duration=beats*self.beat
        length=round(rate*(duration+lead+release*.84))
        note=raw[:length].copy()
        if instrument in ('violin','horn','cello','flute'):
            # Independent bow swells / breath arcs and staggered cutoffs.
            u=np.linspace(0,np.pi,len(note),dtype='f')
            note*=(.76+.31*np.sin(u**self.rng.uniform(.8,2)))[:,None]
            attack=min(attack,duration*.55)
        fade(note,attack,min(release,duration*.75+.06))
        if position is None:
            position=pos+self.rng.uniform(-.095,.095)
        velocity*=self.rng.uniform(.92,1.05)
        when=start*self.beat-lead+self.rng.uniform(-.014,.014)
        self.add(when,pan(note*velocity,position))
        self.notes+=1

    def line(self,instrument,bar,sequence,velocity,transpose=0,unit=1):
        for event in sequence:
            time,n,dur=event[:3]
            weight=event[3] if len(event)>3 else 1
            self.play(instrument,bar+time*unit,n+transpose,dur*unit,velocity*weight)

    def render(self,name,tail=2.7,reverb=.39,loop=True,target=-20.8):
        if loop:
            x=room(wrap(self.track,self.length),tail,reverb)
            y=wrap(x,self.length)
            dest=out/'music'
        else:
            y=room(self.track[:self.length],tail,reverb)
            y=y[:np.nonzero(np.max(abs(y),axis=1)>.001)[0][-1]+512]
            fade(y,.008,.13)
            dest=out/'cues'
        y=master(y,target)
        print(name,self.notes,'notes, RMS %0.1f dBFS, peak %.3f'%(db(y),abs(y).max()),flush=True)
        encode(dest/(name+'.ogg'),y,rate,.49)

