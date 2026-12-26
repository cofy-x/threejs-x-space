"""Join the end of an original stereo PCM16 ambience to its first second."""
import sys
import wave
import numpy as np

with wave.open(sys.argv[1]) as source:
    rate = source.getframerate()
    audio = np.frombuffer(source.readframes(source.getnframes()), '<i2').reshape(-1,2)
loop = audio[rate:].astype(float)
phase = np.linspace(0,np.pi/2,rate)[:,None]
loop[-rate:] = loop[-rate:]*np.cos(phase)+audio[:rate]*np.sin(phase)
with wave.open(sys.argv[2], 'wb') as output:
    output.setparams((2,2,rate,len(loop),'NONE',''))
    output.writeframes((loop * (25100/np.abs(loop).max())).astype('<i2').tobytes())
