# Синтез короткой фанфары (собственная генерация, без чужих сэмплов).
import numpy as np, wave
SR = 44100
def note(f, dur, amp=0.3, attack=0.03, release=0.12, vib=0.0):
    t = np.arange(int(SR*dur))/SR
    ph = 2*np.pi*f*t + (vib*np.sin(2*np.pi*5.5*t)*np.clip(t-0.25,0,None)*4)
    # медный тембр: гармоники с убыванием, яркость растёт к атаке
    bright = np.clip(t/attack,0,1)
    y = sum((1/k**1.15)*np.sin(k*ph)*(bright if k>3 else 1) for k in range(1,14))
    env = np.minimum(np.clip(t/attack,0,1), np.clip((dur-t)/release,0,1))
    env *= 0.85 + 0.15*np.exp(-t*6)  # лёгкий «удар» в начале
    return amp*y*env
def timp(dur, f=65, amp=0.5):
    t = np.arange(int(SR*dur))/SR
    y = np.sin(2*np.pi*f*t*(1+0.15*np.exp(-t*20)))*np.exp(-t*3.5)
    n = np.random.default_rng(1).normal(0,1,len(t))*np.exp(-t*30)*0.3
    return amp*(y+n)
def roll(dur, amp=0.25):
    t = np.arange(int(SR*dur))/SR
    hits = (np.sin(2*np.pi*14*t)>0.95).astype(float)
    n = np.random.default_rng(2).normal(0,1,len(t))
    env = np.convolve(hits, np.exp(-np.arange(800)/150), 'same')
    return amp*n*env*np.linspace(0.3,1,len(t))
total = 6.2
out = np.zeros(int(SR*total))
def put(x, at):
    i=int(at*SR); out[i:i+len(x)] += x[:len(out)-i]
G4,C5,E5,G5,C4,E4,G3 = 392.0,523.25,659.25,783.99,261.63,329.63,196.0
b=0.16
# та-та-та-таа (триоли и подъём)
for k,(f,d) in enumerate([(G4,b),(G4,b),(G4,b)]): put(note(f,d*0.9,0.22),k*b)
put(note(C5,0.45,0.25),3*b)
put(note(G4,0.14,0.2),3*b+0.48); put(note(C5,0.14,0.22),3*b+0.64)
put(note(E5,0.40,0.24),3*b+0.80)
# финальный аккорд до мажор, долгий, с вибрато
t0 = 3*b+1.25
for f,a in [(C4,0.16),(E4,0.14),(G4,0.15),(C5,0.17),(E5,0.12),(G5,0.10)]:
    put(note(f,total-t0,a,attack=0.05,release=1.6,vib=0.004),t0)
put(roll(t0-0.05,0.08),0.05)
put(timp(1.5),0); put(timp(1.5,73),3*b); put(timp(4.5,65,0.7),t0)
# мягкий срез верхов и нормализация
k = np.ones(6)/6; out = np.convolve(out,k,'same')
out *= 0.8/np.max(np.abs(out))
# вход/выход без щелчков
fade=int(0.01*SR); out[:fade]*=np.linspace(0,1,fade); out[-int(0.3*SR):]*=np.linspace(1,0,int(0.3*SR))
pcm = (out*32767).astype(np.int16)
with wave.open('fanfare.wav','wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
