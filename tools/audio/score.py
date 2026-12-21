"""Everchime score. Run from repository root after sourcing the CC0 sounds."""
from orchestra import Ensemble
from sys import argv

# D major, including borrowed flat seventh & minor subdominant. Each voicing
# makes space for the tune with a bass, a tenor, and three high harp strings.
voicings={
    'D':(38,57,62,66,69), 'D/F#':(42,57,62,66,69), 'Ds':(38,57,62,67,69),
    'G':(43,55,59,62,67), 'G/B':(47,55,59,62,67), 'Gm':(43,55,58,62,67),
    'A':(45,52,61,64,69), 'As':(45,52,62,64,69), 'A/C#':(49,57,61,64,69),
    'Bm':(47,54,59,62,66), 'Em':(40,55,59,64,67), 'C':(48,55,60,64,67),
    'F#m':(42,54,57,61,66), 'F#':(42,54,58,61,66), 'F#s':(42,54,59,61,66),
    'DM':(50,57,62,66,69), 'Am':(45,52,60,64,69), 'E':(40,56,59,64,68),
    'Em/B':(47,55,59,64,67), 'Bm/A':(45,54,59,62,66), 'B':(47,54,59,63,66),
    'F':(41,53,60,65,69), 'Bb':(46,53,58,62,65), 'Dm':(38,53,57,62,65)
}
def chords(s):
    return [voicings[c] for c in s.split()]

def bells():
    # The Lantern Road. 6/8. Opening motif jumps a fourth, then falls by step.
    e=Ensemble(164,48*6,1742)
    harmony=chords('''
        D D/F# G As   D D/F# Em A
        D A/C# Bm F#m   G D/F# Em As
        D A/C# Bm F#m   G Em As D
        Bm Bm/A G DM   Em Bm F#s F#
        G A Bm DM   Em G As A
        G D/F# Em As   DM G Gm As
    ''')
    opening=[(0,69,2.1),(2.6,74,2),(4.5,73,.48,.8),(5,71,.65,.85),
             (6,69,3.8),(10,66,.85),(11,69,.7,.84),(12,71,3.9),
             (16,69,1.1),(17,67,.77,.7),(18,66,2.42),(21,64,2.3,.8),
             (24,62,3.75),(28,64,.85),(29,66,.93),(30,69,3.1),
             (34,66,1.25),(36,67,1.9),(38,66,.8,.78),(39,64,2.3),
             (42,62,1.85),(44,61,.96),(45,64,2.34)]
    answer=[(0,74,3.85),(4,73,.91),(5,71,.87),(6,69,4.35),
            (11,69,.85,.7),(12,71,1.88),(14,74,.86),(15,78,2.65),
            (18,76,2.67),(21,73,2.26,.84),(24,74,2.7),(27,71,1.83),
            (29,69,.85),(30,67,3),(33,66,1.76),(35,64,.88,.84),
            (36,66,1.7),(38,64,2.65,.85),(42,62,4.65,.85)]
    shadow=[(0,66,4.75),(6,62,1.9),(8,64,.86),(9,66,2.7),(12,67,2.55),
            (15,71,2.6),(18,69,3.8),(23,66,.8),(24,64,1.9),(26,67,2.4),
            (30,66,4.4),(36,59,3.8),(40,61,1.85),(42,58,4.8)]
    return_song=[(0,71,4),(4,69,1),(5,67,.8),(6,69,2.8),(9,73,2.45),
                 (12,74,3),(15,78,2.71),(18,81,4.65,.67),(23,78,.75,.73),
                 (24,79,2.45,.75),(27,76,2.63,.88),(30,74,4.75),(36,69,3.65),
                 (40,71,1.2),(42,73,3.5)]
    for i,(root,low,a,b,c) in enumerate(harmony):
        t=i*6; arc=i//8; j=i%8
        level=[.63,.89,.98,.85,1,.65][arc]
        if arc in [0,1,2,4] and j<7 or arc==5 and j<4:
            pattern=[[(0,low),(1,a),(2,b),(3,c),(5,b)],[(0,low),(1,b),(3,c),(4,b),(5,a)],
                     [(0,a),(1,b),(2,c),(4,a+12),(5,c)],[(0,low),(2,a),(3,b)]][i%4]
            for dt,key in pattern:
                e.play('harp',t+dt,key,3.3,level*(.65 if dt==0 else .44 if dt==3 else .34))
        else:
            for n,pitch in enumerate((low,a,b,c)):
                e.play('harp',t+n*.125,pitch,4,level*(.59-n*.067))
        e.play('cello',t,root,5.75,level*.53)
        if i>=4:
            e.play('violin',t,a,5.5,.205*level)
        if arc in (2,3,4) and j not in (3,7):
            e.play('violin',t,b,5.49,.18*level,.28)
        if arc in (1,2,4) and j<7:
            e.play('pluck',t,root+12,1.85,.54)
            e.play('pluck',t+3,low,1.66,.35)
            e.play('drum',t,38,1.5,.26)
            if j%2==0:
                e.play('drum',t+3,43,1.45,.185)
                e.play('drum',t+5,41,1.3,.136)
        if i in (0,4,16,24,32,40,44):
            e.play('bell',t,c+12,4,.13)
            e.play('harp',t+.1,c+12,4,.36)
        if i in (11,19,26,38,41):
            e.play('horn',t,low,5,.31)
    e.line('harp',0,opening[:10],.42)
    e.line('flute',48,opening,.66)
    e.line('flute',96,answer,.72)
    e.line('horn',144,shadow,.57,-12)
    e.line('flute',156,[(0,74,4),(6,76,1.3),(8,74,2),(12,71,4.63)],.38)
    e.line('flute',192,return_song,.61)
    e.line('horn',192,[(0,55,5),(6,57,4.7),(12,59,4.7),(18,57,4.7),(24,55,3.7),(30,59,3.5)],.36)
    e.line('harp',240,[(0,74,4),(4,71,2),(6,69,3),(9,66,3),(12,64,4),(18,62,2),(21,61,2),(24,62,6)],.81)
    e.line('flute',256,[(2,64,3.9),(8,66,4.95),(14,67,4.8),(20,70,3.65),(25,69,4.45)],.35)
    e.render('lantern-road')

def vale():
    # Above the ferry. A slower 4/4 through the woods, E Dorian with a major IV.
    prog=chords('''
        Em DM G A   Em Em Bm A
        Em G DM A   C G/B As Bm
        Am C G D/F#   Em DM C B
        Em G DM A   Em C Bm D
        G A Bm G   Em DM A As
        Em Em C G   Am Em/B Bm B
    ''')
    e=Ensemble(83,48*4,444)
    first=[(0,64,2),(2.5,66,.46),(3,67,.75),(4,69,2.18),(6.5,62,1.28),
           (8,67,1.24),(9.5,69,.51),(10,71,1.65),(12,73,2.49,.9),(14.5,71,.47),(15,69,.77),
           (16,67,1.74),(18,64,1.71),(20,59,2.48,.63),(24,62,1.45),(25.5,66,2),(28,64,2.9)]
    second=[(0,71,2.83),(3,74,.75),(4,79,2.14,.86),(6.5,76,.44),(7,74,.76),
            (8,69,4.5),(13,73,.8),(14,71,.76),(15,69,.71),(16,67,2.47),(19,64,.75),
            (20,62,1.71),(22,59,1.7),(24,62,1.93),(26,64,1.43),(28,66,2.71)]
    bridge=[(0,69,1.8),(2,72,1.8),(4,76,3.25),(8,74,2.62),(11,71,.61),(12,69,2.55),
            (16,67,1.31),(17.5,66,.52),(18,64,1.88),(20,62,3.83),(24,60,3.7),(28,63,3.4)]
    for i,(root,low,a,b,c) in enumerate(prog):
        t=i*4; j=i%8; arc=i//8
        gain=[.64,.8,.98,.69,1,.72][arc]
        e.play('cello',t,root,3.91,.54*gain)
        if j<6 or arc==2:
            e.play('violin',t,a,3.84,.23*gain)
            if arc in [1,2,4]:
                e.play('violin',t,b,3.73,.17*gain,.29)
        if i%4!=3:
            e.play('harp',t,root+12,2.9,.51)
            e.play('harp',t+1.5,b,2.3,.34)
            e.play('harp',t+2,a,2.1,.29)
            if i%3==1:
                e.play('harp',t+3.5,c,1.48,.29)
        elif j==3:
            e.play('bell',t+2,c+12,2,.079)
        if arc==3 or arc==4:
            for dt,pitch in [(0,root+12),(1.5,low),(2.5,a),(3,low)]:
                e.play('pluck',t+dt,pitch,1.4,.31*gain)
            if j<7:
                e.play('drum',t,35,2,.36*gain)
                e.play('drum',t+2.5,43,1,.165*gain)
    e.line('flute',0,first,.45)
    e.line('horn',32,second,.45,-12)
    e.line('flute',64,bridge,.53)
    e.line('harp',96,first,.67,12)
    e.line('flute',128,second,.58)
    e.line('horn',128,[(0,55,3.77),(4,57,3.7),(8,59,5.1),(16,55,3.49),(20,54,3.8),(24,52,4.82)],.36)
    e.line('cello',160,[(0,52,5.2),(6,55,1.6),(8,60,3.9),(12,59,3.4),(16,57,2.66),(20,55,2.62),(24,54,3.72),(28,51,3.88)],.45,0)
    e.render('above-the-ferry',3.65,.48)


def hollow():
    # The unstruck bell. An irregular echo on the 2nd and 5th eighth notes.
    prog=chords('''
        Dm Dm Bb C    Dm Am Gm As
        Dm Dm C Bb    Gm Dm As A
        Bb C Dm F     C Gm Dm Am
        Dm Gm Bb Am   Gm Bb As A
    ''')
    e=Ensemble(67,len(prog)*4,981)
    for i,(root,low,a,b,c) in enumerate(prog):
        t=i*4; j=i%8
        e.play('cello',t,root,3.98,.49)
        if i%4!=3:
            e.play('violin',t,a,3.91,.145)
        if 8<=i<24:
            e.play('horn',t,low,3.74,.19)
            if j<6:
                e.play('drum',t,31,2,.29)
                e.play('drum',t+.55,34,1,.13)
                if i%2==1:
                    e.play('drum',t+2.5,31,1.53,.21)
        if i%2==0:
            e.play('kettle',t,root,3.4,.15)
            e.play('bell',t+.5,a+12,3,.085,.36)
            e.play('harp',t+2,c,2.1,.24,-.51)
            e.play('bell',t+3.45,a+12,2.5,.034,-.31)
        elif i%4==1:
            e.play('harp',t,c,2.92,.34)
            e.play('harp',t+.51,b,2.6,.24)
            e.play('harp',t+2,a,2.1,.22)
    e.line('horn',0,[(4,50,3),(8,53,3.53),(12,52,3.31),(16,50,5.6),(24,55,3.42),(28,52,2.46)],.37)
    e.line('flute',32,[(0,69,2.5),(3,65,4.87),(8,67,2.34),(11,64,.85),(12,62,3.48),
                       (16,58,3.7),(20,57,3.8),(24,62,3.92),(28,61,2.61)],.39)
    e.line('violin',64,[(0,70,3.5),(4,72,3.47),(8,69,6.51),(16,67,3),(20,70,3.57),(24,69,2.7),(28,64,3.85)],.27)
    e.line('cello',96,[(0,50,3.9),(4,55,2.79),(8,58,3.86),(12,57,3.68),(16,55,3.65),(20,53,3.85),(24,50,3.68),(28,49,3.84)],.4)
    e.render('unstruck-bell',4.25,.57,target=-22)

def battle():
    # Break the silence. Short bows above an alternating 3+3+2 hand-drum ostinato.
    prog=chords('''
        Bm Bm G A     Bm Bm G F#
        Bm DM Em F#   G Em F#s F#
        Bm G DM A     Bm G Em A
        G A Bm DM     G Em F#s F#
        Bm F#m G A    Em G F#s F#
    ''')
    e=Ensemble(133,len(prog)*4,56)
    for i,(root,low,a,b,c) in enumerate(prog):
        t=i*4; arc=i//8; j=i%8
        amp=[.78,.9,.72,1,.91][arc]
        e.play('cello',t,root,3.8,.66*amp)
        if arc!=2:
            e.play('violin',t,a,3.72,.24*amp)
        if i%2==0:
            e.play('kettle',t,root,3,.72)
        for dt,gain,pitch in [(0,.86,33),(.75,.21,39),(1.5,.58,36),(2.5,.27,40),(3,.78,33),(3.5,.32,40)]:
            if arc==2 and dt not in (0,1.5,3):
                continue
            if (j==3 or j==7) and dt in [2.5,3]:
                continue
            e.play('drum',t+dt,pitch,1.31,gain*amp)
        if j==7:
            for n in range(5):
                e.play('drum',t+2.5+n*.25,39-.75*n,.93,.27+n*.092)
        for k,r in enumerate(([a,low,a,b,a,low,c,b],[a,b,c,a,b,a,c,b],[a,a,b,c,b,a,b,c])[i%3]):
            if arc==2 and k%3!=0 or j==7 and k>=4 or i%3==0 and k==7:
                continue
            g=.54 if k%3==0 else .24
            e.play('spic',t+k*.5,r,.55,amp*g)
            if k%3==0:
                e.play('pluck',t+k*.5,root+12,.92,.6*amp)
        if i in (0,8,24,32):
            e.play('bell',t,a+12,3,.11)
    challenge=[(0,59,2.4),(3,54,.91),(4,59,1.42),(5.5,61,1.22),(7,62,4.27),
               (12,61,1.44),(13.5,57,1.5),(16,59,4.7),(22,54,1.38),(24,55,3.63),(28,54,2.92)]
    crest=[(0,67,2.79),(3,71,1.08),(4,73,3.42),(8,74,3.56),(12,78,2.8),
           (16,79,2.84),(19,76,1.8),(21,74,2.62),(24,71,3.64),(28,70,3.09)]
    e.line('horn',0,challenge,.58)
    e.line('violin',32,[(0,71,3.4),(4,74,3.3),(8,76,3.74),(12,73,3.35),(16,74,3),(20,71,2.99),(24,71,3.73),(28,70,3.32)],.38)
    e.line('flute',64,[(0,71,1.3),(1.5,74,2.18),(4,79,3.29),(8,78,3.76),(12,76,2.99),
                       (16,74,3.26),(20,71,3.31),(24,67,3.84),(28,69,3.43)],.39)
    e.line('horn',96,crest,.58,-12)
    e.line('violin',96,crest,.33)
    e.line('horn',128,[(0,59,3.66),(4,57,2.52),(8,55,3.52),(12,57,3.15),(16,55,3.4),(20,59,3.03),(24,54,4.54)],.5)
    e.render('break-the-silence',2.24,.35)

def fanfare():
    for name in ['level','quest','accepted','revive','invite']:
        e=Ensemble(110,10,19)
        if name=='level':
            e.line('horn',0,[(0,57,.95),(1,62,1.28),(2.5,61,.38),(3,62,3.76)],.64)
            e.line('cello',0,[(0,45,2.81),(3,38,3.88)],.63)
            for i,n in enumerate([57,62,66,69,74,76,78]):
                e.play('harp',i*.5,n,2.34,.83)
                e.play('bell',i*.5,n+12,1.96,.21)
            for n in (62,66,69):
                e.play('violin',3,n,3.9,.37)
            e.play('kettle',3,38,3.2,.69)
        elif name=='quest':
            e.line('harp',0,[(0,62,1.8),(.28,69,2),(.56,74,2.5),(1,78,2.6)],.8)
            e.play('bell',1,90,2,.23)
            e.play('pluck',0,50,2.1,.64)
        elif name=='accepted':
            e.line('harp',0,[(0,62,1.1),(.29,69,1.61)],.69)
            e.play('bell',.29,81,1.4,.105)
        elif name=='invite':
            e.play('pluck',0,57,1,.6)
            e.play('harp',.3,64,1.4,.34)
        else:
            for i,n in enumerate([50,57,62,64,69,74,76,81]):
                e.play('harp',i*.23,n,2.7,.58)
                if i<6:
                    e.play('violin',i*.23,n,3,.19)
        e.render(name,1.96,.39,False,target=-24)

if __name__=='__main__':
    for piece in [bells,vale,hollow,battle,fanfare]:
        if not argv[1:] or piece.__name__ in argv:
            piece()

