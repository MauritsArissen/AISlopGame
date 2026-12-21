"""Layer recorded Foley into one-shot sounds for spells, creatures and places."""
from functools import lru_cache
import numpy as np
from orchestra import rate, out, source, level, master, pan, fade, resample, stereo, room
from codec import read, encode, db

@lru_cache(maxsize=112)
def clip(name):
    if name.startswith('@'):
        path=out/'effects'/(name[1:]+'.ogg')
    elif name.startswith('$'):
        path=source/(name[1:]+'.wav')
    else:
        path=source/('f_'+name+'.ogg')
        if not path.exists():
            path=path.with_suffix('.wav')
    x,sr=read(path)
    return stereo(x),sr

def render(name,layers,space=.3,decay=1.69,target=-22.8,family='magic'):
    result=np.zeros((rate*15,2),'f')
    end=0
    for layer in layers:
        sample,when,gain,speed,offset,length,*options=layer
        raw,sr=clip(sample)
        start=round(offset*sr)
        buf=raw[start:start+round(length*sr)]
        if speed<0:
            buf=buf[::-1]
        if len(buf)<50:
            raise ValueError(layer)
        buf=resample(buf,sr/rate*abs(speed),length/abs(speed))
        balance,attack,release=(options+[0,.004,.09][len(options):])
        buf=pan(buf*(gain/level(buf)),balance)
        fade(buf,attack,min(len(buf)/rate*.42,release))
        at=round(when*rate)
        result[at:at+len(buf)]+=buf
        end=max(end,at+len(buf))
    y=result[:end]
    if space:
        y=room(y,decay,space)
    sig=np.nonzero(np.max(abs(y),axis=1)>.0009)[0]
    y=y[:min(len(y),sig[-1]+round(rate*.066))]
    y=master(fade(y,.002,.095),target)
    encode(out/family/(name+'.ogg'),y,rate,.57)

# tuple fields: source, time, intensity, speed (negative reverses), source start,
# source length, optional pan / attack / release. All times are in seconds.
swipe=('swipe',0,.86,1,.022,.39)
thump=('@impactPunch_heavy_001',.21,.65,.82,0,.52)
flare=('ignite',.07,.59,1.52,0,1.15,.06,.02,.57)
blast=('@lowFrequency_explosion_000',.24,.57,1.1,0,1.6)
glimmer=('$bellG6',.18,.27,.39,0,1.2)
pluck=('pluck',.073,.76,1.28,0,.48)
bow=[('quiver',0,.72,1.6,.18,.69),pluck,('swipe',.03,.4,1.9,0,.38)]
snap=('lash',.051,.66,.97,.016,.27)
lily=[('drop-2',.01,.5,1.23,0,.34),('harmonics',.11,.48,1.5,1.09,1.49),
      ('$harpA4',.07,.72,1,0,1.28),('$harpD4',.22,.52,1,0,1.62)]
arcs=[('crack',.115,.72,1.84,.93,.84),('ice-1',.127,.57,1.46,0,.3,.36),
      ('ice-2',.19,.47,.87,0,.38,-.38)]
shards=[('@impactGlass_heavy_001',.12,.8,1.17,0,.43),('@impactGlass_light_000',.19,.61,.8,0,.21,-.37),
        ('ice-3',.27,.61,1.47,0,.34,.53),('ice-2',.4,.43,.89,0,.36,-.62)]
def magic():
    # Keep basic attacks short and reserve the wide stereo tails for finishers.
    render('verdict',[swipe,flare,('steel',.14,.86,.81,0,.36),('@impactPlate_light_000',.16,.33,1.26,0,.5)],.19,1.04)
    render('dawn',[('draw',0,.47,1.46,0,.72),('@impactMetal_heavy_001',.31,.84,.66,0,.34),
                   ('@impactBell_heavy_001',.36,.41,.8,0,1.7),('coals',0,.28,.7,1,1.3,0,.28,.69),glimmer],.36,2.1)
    render('oathchain',[('chain-1',0,.73,1.36,0,.5,-.4),('chain-2',.1,.84,1.35,0,.53,.27),
                        ('chain-4',.22,.69,.97,0,.45),('steel',.29,.91,.59,0,.37),
                        ('chain',.26,.41,.95,.93,.44),thump,snap],.22,1.24)
    render('defiance',[('belfry',.06,1,.69,1.47,1.73,0,.033,.85),('@impactBell_heavy_000',.035,.68,.59,0,1.44),
                       ('@impactPlate_heavy_001',0,.86,.78,0,.34),blast],.54,2.89)
    render('sunrise',[('wing',0,.86,.68,0,.87,-.57),('wing',.065,.84,.61,0,.95,.57),
                      ('flock',.14,.28,.7,.84,1.33),('ignite',.34,.66,.86,0,2.31,0,.14,.97),
                      ('@impactBell_heavy_001',.26,.53,1.05,0,1.66),blast,glimmer],.47,2.7)
    render('thread',[('windrush',0,.67,1.22,0,.29),('harmonics',0,.53,-2.14,.95,.41),
                     ('@impactGlass_light_001',.103,.45,.87,0,.2),('$bellG6',.127,.17,.56,0,.57),
                     ('@forceField_000',.031,.15,1.37,0,.72)],.31,1.21)
    render('prism',[('chime',0,.53,-2.45,.29,.45),*shards,thump,
                    ('@explosionCrunch_000',.13,.5,1.34,0,.76),('$bellG6',.18,.22,.59,0,.68),
                    ('$bellG6',.25,.13,.89,0,.51,.34)],.43,1.93)
    render('afterimage',[('windrush',0,.88,-.73,0,.24,-.35),('wing',.16,.41,1.41,0,.63,.36),
                         ('harmonics',.11,.54,-1.7,.3,.9,.55),('windrush',.21,.66,1.37,0,.27,.45),
                         ('@forceField_001',.22,.27,-1.69,0,.63)],.38,1.4)
    render('horizon',[('@lowFrequency_explosion_000',0,.66,-1.36,.04,1.1),('ignite',0,.36,-1.57,.1,1.2,-.28,.21,.23),
                      ('chime',.13,.31,-2.27,.4,1.3,.51),('thunder',.53,.61,.79,1.96,2.26,0,.19,.95),
                      ('@impactGlass_heavy_002',.76,.73,.54,0,.23),('@forceField_000',.73,.29,.51,0,.87)],.42,2.1)
    render('midnight',[('belfry',0,.46,-2.38,3.22,1.66,-.3),('belfry',.62,.49,.93,3.21,1.61,.3,.031,.61),
                       ('@impactBell_heavy_001',.6,.66,.63,0,1.5),('@impactBell_heavy_002',1,.31,.89,0,.62),
                       ('harmonics',.17,.48,1.36,.04,2.6),blast],.51,2.7)
    render('bond',[snap,('leaves-3',.02,.64,1.72,0,.47),('brush',.09,.75,1.09,4,.58),
                   ('@impactWood_light_001',.14,.71,.83,0,.24),('windrush',0,.54,1.43,0,.32)],.21,1.04)
    render('lily',lily+[('leaves-1',0,.24,.89,0,.4),glimmer],.38,1.88)
    render('fang',[('leaves-4',0,.64,.92,0,.51),('howl',.085,.64,.79,.087,1.26),
                   ('snarl',.036,.36,.83,1.05,.82),('windrush',.065,.56,.63,0,.3)],.58,2.04)
    render('roots',[('brush',0,.68,.83,3.87,.77),('brush',.27,.53,.68,.13,.54,-.54),
                    ('@impactPlank_medium_000',.17,.75,.73,0,.78),('leaves-2',.19,.77,1.34,0,.47,.53),
                    ('@impactWood_heavy_000',.35,.67,.91,0,.3),thump],.34,1.5)
    render('rain',[*lily,('flock',0,.55,.92,1.21,1.61),('water',.21,.42,.7,0,.92,-.37),
                   ('water',.46,.41,.87,0,.92,.37),('$harpC5',.53,.43,1.128,0,2.4),
                   ('$bellG6',.71,.19,.48,0,1.26)],.59,2.9)
    render('skyneedle',bow+[('lash',.027,.7,1.23,0,.31),('leather-3',0,.68,1.85,0,.42)],.18,1.12)
    render('fork',[*bow,*arcs,('thunder',.19,.54,1.82,2.36,2.2,0,.006,.44)],.31,1.78)
    render('snare',[('windrush',0,.62,.86,0,.3),('chain-3',.04,.64,1.31,0,.4),
                    ('@impactMetal_medium_001',.23,.56,.83,0,.13),*arcs,thump],.27,1.69)
    render('feather',[('flock',0,.4,1.37,.91,1.54),('wing',.018,.85,.82,0,.86),
                      ('windrush',0,.62,.83,0,.34),('wing',.29,.37,1.1,.04,.68,.31)],.36,1.46)
    render('tempest',[*arcs,('thunder',0,.78,1.07,1.42,3.86,0,.046,.83),
                      ('crack',.44,.63,.83,2,1.86,.23,.034,.53),('wing',.05,.58,.67,0,.74,-.36)],.36,2.29)
    render('storm',[*arcs,('@impactPunch_heavy_000',.13,.57,.91,0,.45)],.19,1.26)
    render('heal',[('drop-3',0,.54,1.31,0,.27),('$harpE5',.021,.39,1,0,.72)],.24,1.2,target=-26)
    render('toll',[('belfry',0,.62,.84,3.034,5.1,0,.21,1.02)],.45,3.35)


def foley():
    for family in ['anvil','splash-run','leaves','puddle','chain','grass','mud','leather','drop','ice']:
        for i in range(1,5):
            name=family+'-'+str(i)
            if (source/('f_'+name+'.wav')).is_file():
                render(name,[(name,0,1,1,0,2)],0,target=-24,family='foley')
    for name,layers in {
        'snarl1':[('snarl',0,1,.92,1.04,.74)],
        'snarl2':[('snarl',0,1,.93,6,.83)],
        'snarl3':[('snarl',0,1,.79,9.81,1.07)],
        'boar1':[('boar',0,1,.78,0,.54)],
        'boar2':[('boar',0,1,.74,.57,.53)],
        'squeal':[('squeal',0,1,.78,0,1.1)],
        'beast':[('beast',0,.67,.95,1.13,.97),('snarl',0,.33,.79,9.021,.76)],
        'howl':[('howl',0,1,.7,.1,1.51)],
        'wraith':[('drake',0,.56,-1.62,3.8,1.33),('beast',.08,.41,.81,2.39,1.42)],
        'roar':[('drake',0,.67,1,2.86,2.39),('beast',.03,.82,.79,6.99,1.17)],
        'gull':[('gull',0,1,.98,0,3.66)],
        'owl':[('owl',0,1,1,0,5.7)],
        'neigh':[('neigh',0,1,1,1.19,2.43)],
        'snort':[('snort',0,1,1,6.08,.96)],
        'hoof1':[('hoof',0,1,1,.49,.48)],
        'hoof2':[('hoof',0,1,1,.99,.47)],
        'hoof3':[('hoof',0,1,1,1.49,.47)],
        'hoof4':[('hoof',0,1,1,2,.52)],
        'forge':[('fire',0,1,1,.85,9.81,0,.71,1.42)],
        'splash':[('water',0,1,.86,0,1.2)],
        'swoosh':[('windrush',0,1,1,0,.32)],
        'ring':[('steel',0,1,.84,0,.38)],
        'sip':[('drop-2',0,.76,.71,0,.33),('drop-3',.21,.57,.73,0,.43)],
        'slam':[('crack',.016,.87,.94,.94,.77),('@impactPlank_medium_000',0,.97,.85,0,.48),
                ('@explosionCrunch_001',0,.46,.88,0,.81),blast],
    }.items():
        render(name,layers,.04 if name.startswith('hoof') else .24,.35 if name.startswith('hoof') else 1.55,
               -23 if name!='forge' else -24,'foley')

if __name__=='__main__':
    magic()
    foley()

