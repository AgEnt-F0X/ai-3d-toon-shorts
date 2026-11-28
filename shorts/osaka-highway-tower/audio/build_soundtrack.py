"""Zero-music, 6-SFX mix for the Osaka highway tower short."""
import json, sys
from pathlib import Path
import numpy as np
from scipy import ndimage, signal
HERE=Path(__file__).resolve().parent; ROOT=HERE.parent
sys.path.insert(0,str(HERE))
from dsp import (SR,TAU,ns,tt,st,dbg,pan,widen,place,lp,hp,bp,fades,read_wav,write_wav,integrated,lra,true_peak,rng)
TARGET=-14.0; CEIL=-1.5

def limiter(x,ceil_db=CEIL,look=0.003,rel=0.08):
    c=dbg(ceil_db); n=x.shape[1]
    up=np.abs(signal.resample_poly(x,4,1,axis=-1)).max(0)
    pk=np.pad(up,(0,max(0,4*n-len(up))))[:4*n].reshape(n,4).max(1)
    gr=np.minimum(1.0,c/np.maximum(pk,1e-12)); La=max(1,ns(look))
    g1=ndimage.minimum_filter1d(gr,2*La+1,mode="nearest"); g2=g1.copy()
    idx=np.flatnonzero(g1<1.0)
    if len(idx):
        kr=1-np.exp(-1/(rel*SR)); gap=ns(rel*8)
        brk=np.flatnonzero(np.diff(idx)>gap)
        starts=np.concatenate([[idx[0]],idx[brk+1]]); ends=np.concatenate([idx[brk],[idx[-1]]])
        for a,b_ in zip(starts,ends):
            e=min(n,b_+gap); seg=g1[a:e]; out=np.empty(len(seg)); g=1.0
            for k in range(len(seg)):
                g=min(seg[k],g+(1-g)*kr); out[k]=g
            g2[a:e]=out
    g3=np.minimum(ndimage.uniform_filter1d(g2,2*La+1,mode="nearest"),1.0)
    return x*g3[None,:]

def whoosh(r,dur=0.42):
    t=tt(dur); return fades(bp(r.standard_normal(len(t)),600,5200)*np.sin(np.pi*t/dur)*0.35,0.01,0.04)
def thud(r):
    t=tt(0.26); return fades(np.sin(TAU*np.linspace(160,52,len(t))*t)*np.exp(-t*30)*0.7+bp(r.standard_normal(len(t)),500,2200)*np.exp(-t*55)*0.4,0.002,0.03)
def beep(r):
    t=tt(0.16); return fades(np.sin(TAU*880*t)*np.exp(-t*22)*0.20,0.004,0.02)
def clink(r):
    t=tt(0.20); return fades(np.sin(TAU*1760*t)*np.exp(-t*20)*0.18+bp(r.standard_normal(len(t)),3000,7000)*np.exp(-t*40)*0.08,0.003,0.02)
def ding():
    t=tt(0.55); return fades((np.sin(TAU*1318*t)+np.sin(TAU*1975*t)*0.5)*np.exp(-t*6)*0.22,0.005,0.08)
def cash(r):
    t=tt(0.24); return fades(bp(r.standard_normal(len(t)),1800,6500)*np.exp(-t*45)*0.24,0.003,0.03)
def poof(r):
    t=tt(0.45); return fades(hp(lp(r.standard_normal(len(t)),4200),500)*np.exp(-t*10)*0.22,0.01,0.06)

def main():
    meta=json.loads((ROOT/"data/lines.json").read_text(encoding="utf-8")); L=meta["lines"]
    voice,sr=read_wav(str(ROOT/"data/voice.wav"))
    if voice.ndim==2: voice=voice.mean(axis=0)
    if sr!=SR: raise RuntimeError(f"expected 48k, got {sr}")
    N=len(voice); r=rng(7); fx=np.zeros((2,N))
    at=lambda sig,t,g=0.30,p=0.0: place(fx, pan(sig,p) if p else widen(sig,0.008), t, gain=g)
    at(whoosh(r), L[0]["start"]+1.7, 0.34, -0.2)     # S1 drives straight through
    at(thud(r), L[2]["end"]-1.5, 0.42)              # S3 law stamp
    at(beep(r), L[4]["start"]+2.1, 0.22, 0.25)      # S5 muffled car
    at(clink(r), L[4]["end"]-1.0, 0.26, -0.2)       # S5 calm cup
    at(ding(), L[5]["end"]-1.2, 0.30)               # S6 elevator ding
    at(cash(r), L[6]["end"]-1.0, 0.28, 0.2)         # S7 rent paid
    at(poof(r), L[7]["end"]-0.8, 0.26)              # S8 tower fades
    venv=np.sqrt(ndimage.uniform_filter1d(voice**2,ns(0.08)))
    duck=1.0/(1.0+12.0*venv)
    bg=fx*duck[None,:]
    vm=float(np.sqrt(np.mean(voice**2)+1e-12)); bm=float(np.sqrt(np.mean(bg**2)+1e-12))
    margin=20*np.log10(vm/bm)
    mix=st(voice*0.96)+bg
    mix[0]=fades(mix[0],0.005,0.005); mix[1]=fades(mix[1],0.005,0.005)
    scaled=mix*dbg(TARGET-integrated(mix)); final,_=limiter(scaled)
    write_wav(str(ROOT/"data/mix.wav"),final)
    shots=[{"id":i+1,"a":int(round(l["start"]*30)),"b":int(round(l["end"]*30))} for i,l in enumerate(L)]
    (ROOT/"data/shots.json").write_text(json.dumps({"shots":shots},indent=2),encoding="utf-8")
    print(f"MIX READY dur={N/SR:.2f}s LUFS={integrated(final):.2f} TP={true_peak(final):.2f} margin={margin:.1f}dB",flush=True)
if __name__=="__main__": main()
