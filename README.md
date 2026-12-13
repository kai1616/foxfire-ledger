# The Foxfire Ledger

A short eco-horror puzzle game disguised as a climate news site. Plain HTML, CSS and JavaScript, with no build step and no libraries.

## Run it
Double-click `index.html`. That's it.

To share it, upload the whole folder to **GitHub Pages** (repo → Settings → Pages) or **itch.io** (zip the folder, upload it as an HTML game).

## Files
| File | What it is | How often you'll edit it |
| --- | --- | --- |
| `js/content.js` | **All the writing**: articles, KIT's lines, hints, finale, endings, puzzle answers | Constantly |
| `css/style.css` | Look of the site, glitch effects, KIT's bubble | Sometimes |
| `index.html` | Page frame (masthead, footer, KIT's bubble) | Rarely |
| `js/game.js` | Save data, pages, puzzles, fourth-wall tricks, endings | When adding features |
| `js/kit.js` | KIT's chat bubble: typing, buttons, text input | Rarely |
| `tools/download_photos.py` | Saves local copies of the photos into `images/` | Once, before you submit |
| `js/platform.js` | Device info, plus the hook for a future desktop build | Only for the desktop version |

## Photos
Every photo is an openly licensed image from Wikimedia Commons, listed in `PHOTOS` in `js/content.js` with its credit and license. The site shows a credit under each photo and a full **Photo credits** page (footer link).

The game first looks for `images/<name>.jpg`, then loads the photo from Wikimedia Commons, then shows a colored placeholder. To bundle the photos with the game (recommended before submitting), run once from this folder:

    python3 tools/download_photos.py

## Testing
- **Reset your save:** press **Shift + Alt + R**, or open `index.html#reset`.
- **Answers:** archive date `2031-03-14`. Staff code `40 61 212`.
- Progress is saved in the browser (localStorage). Nothing is ever sent anywhere.

## Fourth-wall tricks included
- Remembers the name typed into the newsletter box, plus visit count and total time on site
- Knows the player's local time, time zone and operating system
- Tab title changes to "kit: are you still there?" when the player switches tabs, and KIT counts the seconds they were gone
- Energy counter in the footer
- Each ending sticks: reopening the site shows the ending the player chose

## Desktop version (optional, later)
Wrap the folder in Electron and expose `window.desktopBridge` with `getUsername()` and `writeNote(name, text)` from a preload script. `platform.js` already uses them if they exist: KIT will know the OS account name, and the "Turn me off" ending will leave Dana's article as a text file.
