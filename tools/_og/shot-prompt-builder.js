// Share image: title on the left, the live camera monitor (three.js film set) on the right.
(() => {
  const mon = document.querySelector('.monitor-panel');
  if (!mon) return 'no monitor';
  const s3 = document.querySelector('[data-code="S03"]');
  if (s3 && !s3.classList.contains('active')) s3.click();
  const css = document.createElement('style');
  css.textContent = `
    #og{position:fixed;inset:0;width:1200px;height:630px;z-index:2147483000;overflow:hidden;font-family:'Space Grotesk',system-ui,sans-serif;color:#FFF3DC;
      background:linear-gradient(180deg,#2B0F4C 0%,#5B2A86 45%,#FF3D81 85%,#FF7A1A 100%)}
    #og .b{position:absolute;left:56px;top:44px;display:inline-flex;align-items:center;gap:8px;background:#FFC93C;color:#170B26;border:3px solid #170B26;box-shadow:4px 4px 0 #170B26;border-radius:12px;padding:6px 12px;font:14px Bungee,sans-serif;transform:rotate(-2deg)}
    #og h1{position:absolute;left:56px;top:112px;margin:0;font:92px/0.95 Bungee,sans-serif;color:#FFF3DC;text-shadow:4px 4px 0 #170B26,8px 8px 0 #FFC93C}
    #og > p{position:absolute;left:56px;top:330px;width:440px;margin:0;font-size:22px;line-height:1.4;font-weight:500}
    #og .chips{position:absolute;left:56px;bottom:52px;display:flex;gap:10px}
    #og .chips span{border:3px solid #170B26;border-radius:999px;padding:6px 14px;font-weight:700;font-size:16px;background:#FFF3DC;color:#170B26;box-shadow:3px 3px 0 #170B26}
    #og .chips span:nth-child(2){background:#00C9A7} #og .chips span:nth-child(3){background:#FFC93C}
    #og .monitor-panel{position:absolute;right:44px;top:64px;width:600px;margin:0;border:3px solid #170B26;box-shadow:10px 10px 0 #170B26;transform:rotate(1deg)}
    #og .monitor-panel .slots{display:none}
    #selftest,.toast{display:none!important}`;
  document.head.appendChild(css);
  const og = document.createElement('div');
  og.id = 'og';
  og.innerHTML = `<div class="b">DIGITAL VEDA · FREE TOOLS</div>
    <h1>SHOT<br>BUILDER</h1>
    <p>Pick a shot, a camera move and a light. See it on the monitor, then copy a clean prompt for Veo, Flow or Nano Banana.</p>
    <div class="chips"><span>Free</span><span>Video + stills</span><span>No sign-up</span></div>`;
  document.body.appendChild(og);
  og.appendChild(mon);
  return 'ok';
})()
