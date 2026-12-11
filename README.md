# Tokyo Snow Globe

A snow globe with a miniature Tokyo sealed inside, and cherry blossom petals instead of snow. Drag to spin it;
press **Shake the globe** (or double-click the scene) to blow the petals into a vortex.

Everything is built in code with [three.js](https://threejs.org/): the glass dome, the wooden base, Tokyo Tower,
the Skytree, the lit-up buildings (window lights are a canvas texture), sakura trees, a torii gate, stars and a
moon. The petals are one instanced mesh with per-petal gravity, drag, flutter, swirl and settling physics.

## Sources

None. No external models, images, sounds or data: every mesh and texture is generated at runtime, so the page
works fully offline. The only dependency is the three.js library.

## How it was made

- Model: `lm-studio/qwen4-35b-a3b`
- Agent: omp (coding assistant in the terminal)
- Tokens: not tracked for this session.

Built on 2026-12-11.