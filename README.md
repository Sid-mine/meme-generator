# 😂 Animated Meme Generator

A dependency-free meme generator that runs entirely in the browser. No backend, no build step. Make moving memes and export them as GIFs.

## Features

- **Animated memes from any picture or emoji**: bounce, shake, zoom pulse, wiggle, slow zoom and colour cycle
- **Animated text**: wave, bounce, shake, pop and rainbow
- **Upload a GIF** and the meme keeps its animation, with your text added to every frame
- Top and bottom text with auto-wrapping, adjustable font, size and colours
- Speed and length controls, with seamless loops
- Download as GIF (or a still PNG)
- Works on mobile

## Run locally

GIF export uses a web worker, which browsers block when you open the file directly. Serve the folder instead:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

On Windows, if `python3` isn't found, try `python -m http.server 8000` or `py -m http.server 8000`.

## Add your own templates

1. Put images or GIFs in a `templates/` folder (e.g. `templates/dance.gif`).
2. Add them to the `TEMPLATES` array at the top of `script.js`:

```js
const TEMPLATES = [
  { name: "Drake", src: "templates/drake.jpg" },
  { name: "Dancing", src: "templates/dance.gif" },
];
```

Only use images you have the rights to share.

## Project layout

```
index.html
style.css
script.js
lib/
  gif.js              GIF encoder (gif.js, MIT)
  gif.worker.js       encoder web worker
  gifuct.min.js       GIF decoder (gifuct-js, MIT)
.github/workflows/pages.yml
```

## Deploy to GitHub Pages

Push everything (including the `lib` folder and `.github` folder) to the `main` branch of a **public** repo, then set **Settings → Pages → Source** to **GitHub Actions**. The included workflow publishes the site at `https://<your-username>.github.io/<repo-name>/`.

## Tips

- Large GIFs are slow to encode, so images are scaled down to 480 px on the longest side. Change `MAX_SIZE` in `script.js` if you want bigger.
- Uploaded GIFs with more than 150 frames are thinned out to keep exporting quick (`MAX_GIF_FRAMES`).
- GIFs with gradients get big. A photo or an animated GIF base usually produces smaller files.

## Credits

- [gif.js](https://github.com/jnordberg/gif.js) (MIT)
- [gifuct-js](https://github.com/matt-way/gifuct-js) (MIT)

## License

MIT
