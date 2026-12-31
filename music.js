// لحن Happy Birthday to You (ملكية عامة) بصوت صندوق موسيقى، يتولد داخل الجوال بدون ملف صوت.
window.buildMusic = function () {
  const SR = 22050, BEAT = 0.64, BEATS = 51, N = Math.round(BEATS * BEAT * SR);
  const dry = new Float32Array(N);

  function note(midi, beat, vol, tail, parts, attack) {
    const f = 440 * Math.pow(2, (midi - 69) / 12), len = Math.floor(tail * 3.2 * SR);
    const start = Math.round((((beat % BEATS) + BEATS) % BEATS) * BEAT * SR);
    for (const [mul, amp, damp] of parts) {
      const w = 2 * Math.PI * f * mul / SR, k = 1 / (tail * damp * SR);
      for (let i = 0; i < len; i++) {
        const env = Math.exp(-i * k) * Math.min(1, i / (attack * SR)) * Math.min(1, (len - i) / 800);
        dry[(start + i) % N] += Math.sin(w * i) * env * amp * vol; // يلف على البداية فما يبان القطع
      }
    }
  }
  const box = [[1, 1, 1], [2, .28, .6], [4, .1, .3]], pluck = [[1, 1, 1], [2, .12, .5]];

  // [النغمة، الضربة] من بداية المقطع
  const tune = [[72,-1],[72,-.25],[74,0],[72,1],[77,2],[76,3],[72,5],[72,5.75],[74,6],[72,7],[79,8],[77,9],
    [72,11],[72,11.75],[84,12],[81,13],[77,14],[76,15],[74,16],[82,17],[82,17.75],[81,18],[77,19],[79,20],[77,21]];
  const third = {74:70,72:69,77:72,76:72,79:76,84:81,81:77,82:79};
  const F = [53,57,60], C = [48,55,58], B = [46,53,58];
  const chords = [F, C, C, F, F, B, F, F];

  for (let v = 0; v < 2; v++) {
    const at = v * 24;
    for (const [m, b] of tune) {
      note(m, at + b, .5, .75, box, .004);
      if (v) note(third[m], at + b, .16, .6, box, .006);
    }
    chords.forEach((ch, bar) => {
      const b = at + bar * 3;
      const c = bar === 6 ? [F, F, C] : [ch, ch, ch];
      note(c[0][0], b, .34, .8, pluck, .02);
      note(c[1][1] + 12, b + 1, .15, .5, pluck, .01);
      note(c[2][2] + 12, b + 2, .15, .5, pluck, .01);
      if (v) note(c[1][2] + 12, b + 1.5, .09, .4, pluck, .01);
    });
  }
  [65, 69, 72, 77].forEach((m, i) => note(m, 48 + i * .5, .2, .8, box, .005));

  // صدى خفيف
  const out = new Float32Array(N);
  const taps = [[.19, .2], [.31, .14], [.47, .09]].map(([s, g]) => [Math.round(s * SR), g]);
  let peak = 0;
  for (let i = 0; i < N; i++) {
    let x = dry[i];
    for (const [d, g] of taps) x += dry[(i - d + N) % N] * g;
    out[i] = x; peak = Math.max(peak, Math.abs(x));
  }
  const view = new DataView(new ArrayBuffer(44 + N * 2));
  const str = (o, s) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };
  str(0, "RIFF"); view.setUint32(4, 36 + N * 2, true); str(8, "WAVEfmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, SR, true); view.setUint32(28, SR * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  str(36, "data"); view.setUint32(40, N * 2, true);
  const g = .42 / peak * 32767;
  for (let i = 0; i < N; i++) view.setInt16(44 + i * 2, out[i] * g, true);
  return URL.createObjectURL(new Blob([view], { type: "audio/wav" }));
};
