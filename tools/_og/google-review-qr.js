// Share image for Review Booster: hero plus language stickers.
(() => {
  const box = document.createElement('div');
  box.innerHTML = '<div style="position:fixed;right:36px;top:120px;display:flex;flex-direction:column;gap:12px;font:700 22px Space Grotesk,\'Noto Sans Devanagari\',sans-serif;z-index:99">' +
    [['English', '#FFF3DC'], ['हिन्दी', '#FFC93C'], ['मराठी', '#00C9A7'], ['QR + poster', '#FF3D81']].map(([t, bg], i) => `<span style="background:${bg};color:#170B26;border:3px solid #170B26;box-shadow:4px 4px 0 #170B26;border-radius:999px;padding:6px 18px;transform:rotate(${[3, -2, 2, -3][i]}deg);text-align:center">${t}</span>`).join('') + '</div>';
  document.body.appendChild(box);
  return 'ok';
})()
