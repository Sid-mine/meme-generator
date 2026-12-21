# 😂 Meme Generator

A simple, dependency-free meme generator that runs entirely in the browser using the HTML5 Canvas. No backend, no build step.

## Features

- Upload any image or pick a template
- Top and bottom text with auto-wrapping
- Adjustable font, size, text colour and outline colour
- Download as PNG or copy to clipboard
- Mobile friendly

## Run locally

Just open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Add your own templates

1. Put images in the `templates/` folder (e.g. `templates/drake.jpg`).
2. Add them to the `TEMPLATES` array at the top of `script.js`:

```js
const TEMPLATES = [
  { name: "Drake", src: "templates/drake.jpg" },
];
```

Only use images you have the rights to share.

## Deploy to GitHub Pages

1. Create a new GitHub repo and push this folder:

```bash
git init
git add .
git commit -m "Initial commit: meme generator"
git branch -M main
git remote add origin https://github.com/<your-username>/meme-generator.git
git push -u origin main
```

2. In the repo go to **Settings → Pages**, set **Source** to **GitHub Actions** (the included workflow deploys automatically), or choose **Deploy from a branch → main → /(root)**.
3. Your site will be live at `https://<your-username>.github.io/meme-generator/`.

## Ideas for next steps

- Draggable / multiple text boxes
- Stickers and emoji
- Template search via an API (e.g. Imgflip)
- Save memes to a gallery with a backend

## License

MIT
