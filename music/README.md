# music/ — background tracks

Drop `.ogg` files here. The playlist lives in `scripts/music.js`:

```js
const TRACKS = ['music/Ass City1.ogg', 'music/Ass City2.ogg'];
```

Add the name of any new track to that list and it joins the rotation — the game plays
them in order, forever, starting once you leave the title screen (browsers only allow
audio after the first click or key anyway). Tracks missing from disk are skipped, so a
renamed file never breaks the playlist.

The Music slider on the title and pause screens scales the volume; it writes to
`audioSettings` in `scripts/audio.js`, and every sound effect scales through `sfx()` there too.
