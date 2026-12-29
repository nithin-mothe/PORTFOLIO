# makes the video's sound from scratch: python3 sound.py out.wav
import sys,wave,numpy as np
S=44100;L=int(23.6*S);t=np.arange(L)/S;rng=np.random.default_rng(4);out=np.zeros((L,2))
def add(a,x,g=1,pan=0):
    i=int(a*S);n=min(len(x),L-i);out[i:i+n,0]+=x[:n]*g*(1-max(0,pan));out[i:i+n,1]+=x[:n]*g*(1+min(0,pan))
def lp(x,fc):
    X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/S);return np.fft.irfft(X/(1+(f/fc)**4),len(x))
def bp(x,a,b):
    X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/S);return np.fft.irfft(X*np.exp(-((np.log(f+1)-np.log((a*b)**.5))/np.log(b/a)*1.6)**2),len(x))
env=lambda n,a,d:np.minimum(np.arange(n)/S/a,1)*np.exp(-np.arange(n)/S/d)
def hit(f=48,d=.55):
    n=int(1.6*S);x=np.arange(n)/S;return np.sin(2*np.pi*(f*x+22*(1-np.exp(-x*26))/9))*env(n,.003,d)+lp(rng.normal(size=n),900)*env(n,.001,.05)*1.6
def pop(f):
    n=int(.22*S);x=np.arange(n)/S;return np.sin(2*np.pi*(f*x+f*.6*x*x*4))*env(n,.004,.05)
def click():
    n=int(.09*S);return bp(rng.normal(size=n),1500,5200)*env(n,.0005,.012)*9+np.sin(2*np.pi*190*np.arange(n)/S)*env(n,.001,.02)
def whoosh(d,a=300,b=2600):
    n=int(d*S);x=rng.normal(size=n);w=np.sin(np.pi*np.arange(n)/n)**2;return bp(x,a,b)*w*2.4
# low bed: two chords of soft detuned tones, darker before the torch
def pad(fs,a,b,g):
    n=int((b-a)*S);x=np.arange(n)/S;s=sum(np.sin(2*np.pi*f*x*(1+dt)+p)/(k+1.3) for k,f in enumerate(fs) for dt,p in((0,0),(.0021,1.3),(-.0017,2.1)));w=np.minimum(np.minimum(x/.5,1),(x[::-1])/.6);add(a,s*w,g)
pad([55,82.4,110,130.8],0,4.9,.05);pad([49,73.4,98,146.8,196],4.95,10.9,.045);pad([55,110,164.8,220,261.6],10.6,16.5,.036);pad([43.65,87.3,130.8,174.6,220,329.6],16.2,23.6,.04)
beat=60/106
for k in range(int(10.6/beat)):
    if k*beat>5.4: add(k*beat,hit(44,.12),.22)
for k in range(int((19.4-10.6)/beat*2)):
    a=10.6+k*beat/2;add(a,hit(50,.12),.26 if k%2==0 else 0);n=int(.05*S);add(a,bp(rng.normal(size=n),5000,11000)*env(n,.001,.012),.35,.3 if k%2 else -.3)
add(0,hit(41,.8),.55);add(2.35,pop(520),.5,.4);add(3.2,pop(390),.5,-.4);add(4.74,click(),.85);add(4.95,hit(38,.7),.5)
n=int(3.6*S);x=np.arange(n)/S;add(5,(np.sin(2*np.pi*(620*x+18*np.sin(2*np.pi*.6*x)))+.6*np.sin(2*np.pi*930*x))*np.sin(np.pi*x/3.6)**2*(.7+.3*np.sin(2*np.pi*7*x)),.028)
add(5.05,whoosh(1.4),.3,.5);add(6.4,whoosh(1.3),.24,-.4);add(8.3,hit(36,1),.95)
for a in(10.6,12.3,14):add(a-.22,whoosh(.45,500,5000),.4);add(a,hit(46,.35),.55);add(a+.5,click(),.4)
add(15.0,pop(880),.25);add(16.0,whoosh(.4,500,5000),.4);add(16.2,hit(44,.4),.6);add(17.1,click(),.45);add(18.3,whoosh(1.2,200,6000),.55);add(19.4,hit(36,1),.8);add(19.5,whoosh(1.6),.35)
for k,f in enumerate((440,659.3,880,1318.5)):
    n=int(2.4*S);x=np.arange(n)/S;add(20.75+k*.07,np.sin(2*np.pi*f*x)*env(n,.004,.7),.085,(k-1.5)*.3)
add(20.75,hit(43.65,1),.7);out*=np.minimum(1,(23.6-t)/.7)[:,None];out=np.tanh(out*1.05);out*=.89/np.abs(out).max()
w=wave.open(sys.argv[1],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(S);w.writeframes((out*32767).astype('<i2').tobytes());w.close()
r=lambda a,b:round(float(20*np.log10(np.sqrt((out[int(a*S):int(b*S)]**2).mean())+1e-9)),1);print('levels',[r(a,a+2) for a in range(0,22,2)])
