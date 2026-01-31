import threading
from pathlib import Path
from datetime import datetime

import numpy as np
import sounddevice as sd
from scipy.io.wavfile import write as wav_write


class VoiceRecorder:
  """
  Simple in-memory recorder. For MVP we capture mono, 16kHz PCM
  and flush to a temp WAV when stopped.
  """

  def __init__(self, sample_rate: int = 16_000):
    self.sample_rate = sample_rate
    self._buffer = []
    self._stream = None
    self._lock = threading.Lock()

  def _callback(self, indata, frames, time, status):  # type: ignore[override]
    if status:
      print(f"[voice] status: {status}")
    with self._lock:
      self._buffer.append(indata.copy())

  def start(self):
    if self._stream is not None:
      return
    self._buffer = []
    self._stream = sd.InputStream(
      channels=1,
      callback=self._callback,
      samplerate=self.sample_rate,
    )
    self._stream.start()

  def stop(self) -> str:
    if self._stream is None:
      raise RuntimeError("Recorder not started")
    self._stream.stop()
    self._stream.close()
    self._stream = None

    with self._lock:
      if not self._buffer:
        raise RuntimeError("No audio captured")
      audio = np.concatenate(self._buffer, axis=0)

    out_dir = Path("data/audio")
    out_dir.mkdir(parents=True, exist_ok=True)
    ts = datetime.utcnow().strftime("%Y%m%d-%H%M%S")
    path = out_dir / f"clip-{ts}.wav"
    wav_write(path, self.sample_rate, audio)
    return str(path)

