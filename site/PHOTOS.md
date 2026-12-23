# Stock photos

From Unsplash, under the Unsplash License (free for commercial use, no credit required), checked 22 December 2026.
They show other people's sites. Do not caption them as our projects, staff or customers.

| File in public/img | Source |
| --- | --- |
| photo-picker | https://unsplash.com/photos/N_nAAwnBDy8 |
| photo-robot | https://unsplash.com/photos/KntF2PVAf1o |
| photo-trucks | https://unsplash.com/photos/kGoPcmpPT7c |
| photo-laptop | https://unsplash.com/photos/pn6tf73O2As |
| photo-highway (the rings are drawn in endings.jsx) | https://unsplash.com/photos/1D2qu3pFMDo |
| photo-appdesign | https://unsplash.com/photos/jJT2r2n7lYA |
| photo-road (haulier's name blurred) | https://unsplash.com/photos/LhgEKILDWTg |
| photo-aisle | https://unsplash.com/photos/ZlOlRnWk8zU |
| photo-loader | https://unsplash.com/photos/BMWTHHv61lg |
| photo-depot | https://unsplash.com/photos/kq8iWoh5-mU |
| photo-london | https://unsplash.com/photos/FiJTcuy1Feo |

## Screens of our own system

`img/system-*.webp` and `video/robots-3d.mp4` are captures of our Warehouse Intelligence platform, running on its seeded demo data with 15 simulated robots in the SEER M4 simulator (22 December 2026). Its green colour tokens were set to the current brand blues in the browser for the capture. The video replays robot positions recorded from the simulator (sampled about 8 times a second and smoothed) through the real dashboard, rendered frame by frame at 60 fps. The live app refreshes positions every 2 seconds, so its robots move less evenly. The robot and lift models in the 3D view belong to SEER M4.

`video/fleon.mp4`, `video/aiviu.mp4` and `video/jahizz.mp4`, with their `img/*-still.webp` pictures, are not screen captures. They are drawn from the pages of the same name in `site/video/`, which redraw each product's screens with made-up sample data. FLEON follows the Autonoma Transit code, in the blues of the FLEON logo. To change a video, edit its page (open it in a browser to watch it), then run the two commands at the top of `site/video/render.mjs`.

`video/warehouse.mp4` and `img/warehouse-still.webp` are made from real captures of the Warehouse Intelligence app (`site/video/screens/`), taken on 23 December 2026 from a freshly seeded demo database, with the scan and the robot assignment done in the app. Its colour tokens and chart lines were set to the brand blues for the capture. `site/video/warehouse.html` adds the camera moves and the pointer.

The company film comes from `site/video/film.html`, which plays the loops above, the robot recording and three site photos. It is not used on the site. The finished file is `brand-assets/autonoma-film-1920x1080.mp4`.

`img/app-jahizz.webp` is the real Jahizz owner portal, run on this computer with sample data on 23 December 2026.
