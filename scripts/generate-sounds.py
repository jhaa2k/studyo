"""Generates the ambient loops and alarm chime into assets/sounds/. Requires numpy."""
import os
import wave
import numpy as np

sr = 22050
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'sounds')
os.makedirs(out, exist_ok=True)


def save(name, x):
    x = np.clip(x, -1, 1)
    w = wave.open(os.path.join(out, name), 'wb')
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(sr)
    w.writeframes((x * 32767).astype('<i2').tobytes())
    w.close()


rng = np.random.default_rng(7)
n = sr * 12
f = np.fft.rfftfreq(n, 1 / sr)

# brown noise (FFT-shaped => periodic => seamless loop)
spec = np.fft.rfft(rng.standard_normal(n))
g = np.zeros_like(f)
g[1:] = 1 / np.maximum(f[1:], 1.0)
g[f < 25] = 0
b = np.fft.irfft(spec * g, n)
save('brown-noise.wav', b / np.max(np.abs(b)) * 0.55)

# lo-fi rain: band-limited hiss + soft droplets + low rumble, loopable
spec = np.fft.rfft(rng.standard_normal(n))
band = ((f > 600) & (f < 7000)).astype(float) * (1 / np.sqrt(np.maximum(f, 1)))
hiss = np.fft.irfft(spec * band, n)
hiss = hiss / np.max(np.abs(hiss)) * 0.35
drops = np.zeros(n)
t = np.arange(int(0.05 * sr)) / sr
for _ in range(240):
    pos = int(rng.integers(0, n))
    fr = rng.uniform(1800, 4200)
    amp = rng.uniform(0.04, 0.16)
    burst = amp * np.sin(2 * np.pi * fr * t) * np.exp(-t * 90)
    drops[(pos + np.arange(len(t))) % n] += burst
rumble = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * ((f > 40) & (f < 220)).astype(float), n)
rumble = rumble / np.max(np.abs(rumble)) * 0.12
r = hiss + drops + rumble
save('lofi-rain.wav', r / np.max(np.abs(r)) * 0.6)

# chime: two soft bell strikes
dur = 2.6
t = np.arange(int(dur * sr)) / sr


def bell(f0, start):
    y = np.zeros_like(t)
    m = t >= start
    tt = t[m] - start
    for mul, a, d in [(1, 1.0, 2.2), (2.76, 0.45, 3.0), (5.4, 0.2, 4.5)]:
        y[m] += a * np.sin(2 * np.pi * f0 * mul * tt) * np.exp(-tt * d)
    return y


c = bell(880, 0) + 0.8 * bell(1318.5, 0.55)
c = c / np.max(np.abs(c)) * 0.7
c[:200] *= np.linspace(0, 1, 200)
save('chime.wav', c)
print('Sounds written to', os.path.abspath(out))
