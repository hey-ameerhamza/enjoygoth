# enjoygoth

## Hoshimi Bay

A 3D anime open-world social game for the browser, built with Three.js and made for Android phones in landscape. Explore a seaside town, make friends, go on dates, fish, dance and ride the Ferris wheel.

### Run it

The game has no build step. Serve this folder with any static web server and open it:

    python3 -m http.server 8123

Then visit http://localhost:8123.

### Layout

- `index.html`, `css/`: page and interface styles
- `js/`: game code (`game.js` is the entry point)
- `assets/`: characters, hair, animations and textures
- `vendor/`: Three.js r170 (MIT)
- `tools/`: development scripts for converting models and testing. `all.sh` needs the source `.vrm` files in `tools/vrm` (not included); run `pack.py` after converting.

### Credits

- Characters are adapted from VRoid sample models. Most are marked CC0; AvatarSample_A, B and C (`aoi`, `nia` and `kai`) are under pixiv's own terms.
- Animations: Quaternius Universal Animation Library (CC0)
