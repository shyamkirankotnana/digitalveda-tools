# Shot Builder: AI video and image prompt maker

Live: https://digitalveda.in/tools/shot-prompt-builder/

Static files, no build step:

- `logic.js`: the card decks and prompt building (pure functions, `window.Logic`).
- `ui.js`: inputs, cards, URL state, favourites, copy and share.
- `set3d.js`: the camera monitor. A tiny three.js film set (a chai stall, an actor, a street) filmed the way your cards say: shot size and angle place the camera, the camera move plays as a loop, light cards light the set, colour cards grade the picture and lens cards change the focal length. The clapperboard snaps when you copy the prompt. Without WebGL it shows a flat storyboard frame.

three.js, GSAP, ScrollTrigger, Lenis and anime.js load from jsDelivr. Everything runs in the browser; nothing is uploaded.

Self-test: open `?selftest=1`. `?nowebgl=1` shows the flat storyboard frame.

MIT. © 2026 Digital Veda.
