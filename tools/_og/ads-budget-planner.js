// Share image for the ads budget planner: hero with funnel stickers.
(() => {
  document.querySelectorAll('nav a, header nav').forEach((e) => (e.style.visibility = 'hidden'));
  document.querySelectorAll('a, button').forEach((e) => { if (/start planning/i.test(e.textContent)) e.style.visibility = 'hidden'; });
  const box = document.createElement('div');
  box.innerHTML = '<div style="position:fixed;left:0;right:0;bottom:26px;display:flex;justify-content:center;gap:12px;font:700 20px Space Grotesk,sans-serif;z-index:99">' +
    [['Clicks', '#3FA9F5'], ['Leads', '#00C9A7'], ['Customers', '#FFC93C'], ['ROAS', '#FF3D81'], ['+18% GST', '#FFF3DC']].map(([t, bg], i) => `<span style="background:${bg};color:#170B26;border:3px solid #170B26;box-shadow:4px 4px 0 #170B26;border-radius:999px;padding:6px 16px;transform:rotate(${[-3, 2, -2, 3, -1][i]}deg)">${t}</span>`).join('') + '</div>';
  document.body.appendChild(box);
  return 'ok';
})()
