# Customization

- `frontend/config.js`: date, question, answers and hint. The default four-second demo accepts amor or love.
- `frontend/index.html`: Spanish example text, album, twelve collage slots, rotating phrase, music section and letter. Translate or replace the text for your own gift.
- `frontend/assets/photos/`: replace the generic SVG placeholders with your own authorized images. Give each unique photo useful alt text; remove `aria-hidden` on slots that contain unique meaningful images. Slot 2 uses two copies of the same image to transition to a heart.
- `frontend/assets/videos/`: add MP4/H.264 videos and set `data-video` and `data-video-label` on slots 1, 3 or 12. Empty slots remain photos. Videos are muted and loop only while the expanded collage is visible. Reduced-motion mode offers manual controls. Failed or blocked video playback retains the image.
- `frontend/records.js`: edit the songs array with Spotify track IDs. The QR and direct link use the same ID.
- `frontend/styles.css`, `polish.css`, `collage.css`: original visual theme and layout.

Do not use the countdown as a security mechanism. Host personal versions privately.

## Word search and letter
`word-search.js` defines the 9×10 puzzle, four hidden words and selection logic. Keep `WORD_GRID`, `WORD_ROWS`, `WORD_SIZE`, and `WORDS` consistent if you customize the puzzle. The four drawn hearts fill with each unique match and empty on reset. The completion message is editable in `.word-complete`. `keepsakes.css` styles the hand-drawn puzzle and editorial lily letter. Edit the letter in `#mensaje` in `frontend/index.html`; its text is real HTML. The public lily artwork is a generic local SVG illustration. The Spotify player is optional and requires internet.

The closing poster animates on entry; the envelope floats while visible and briefly lifts with a heart burst before opening the letter. Motion is disabled when the visitor requests reduced motion. The public template uses its own generic local envelope and lily artwork; no private photos or personal letter text are copied.
