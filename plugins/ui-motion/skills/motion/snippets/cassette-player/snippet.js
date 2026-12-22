function mount(root) {
  const el = root.matches('.ux-cassette-player') ? root : root.querySelector('.ux-cassette-player');
  const events = new AbortController();
  const { signal } = events;
  const button = el.querySelector('button');
  const time = el.querySelector('output');
  let audio, tick, index = 0, tone;
  const notes = [294, 440, 587, 554, 440, 370, 330, 294];
  function pause() {
    clearInterval(tick);
    tone?.stop();
    tone = null;
    if (index === notes.length) index = 0;
    el.classList.remove('playing');
    button.textContent = index ? '▶ Resume' : '▶ Play';
  }
  function beat() {
    if (index === notes.length) {
      pause();
      time.value = '00:04';
      return;
    }
    if (index % 2 === 0) time.value = '00:0' + index / 2;
    tone = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    tone.frequency.value = notes[index++];
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(.08, now + .02);
    gain.gain.exponentialRampToValueAtTime(.0001, now + .45);
    tone.connect(gain).connect(audio.destination);
    tone.start();
    tone.stop(now + .46);
  }
  button.addEventListener('click', async () => {
    if (el.classList.contains('playing')) return pause();
    try {
      audio ??= new AudioContext();
      await audio.resume();
      if (signal.aborted || el.classList.contains('playing')) return;
      el.classList.add('playing');
      button.textContent = 'Ⅱ Pause';
      beat();
      tick = setInterval(beat, 500);
    } catch {
      pause();
      time.value = 'Audio unavailable';
    }
  }, { signal });
  return () => { events.abort(); pause(); audio?.close(); };
}
