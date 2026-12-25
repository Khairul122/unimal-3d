# Unimal 3D campus tour

**English** · [Bahasa Indonesia](README.id.md)

[![Next.js 16.5](https://img.shields.io/badge/Next.js-16.5-000000?logo=nextdotjs)](https://nextjs.org)
[![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev)
[![three.js](https://img.shields.io/badge/three.js-0.187-000000?logo=threedotjs)](https://threejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-0A7D3B)](LICENSE)

An interactive website for exploring both campuses of Universitas Malikussaleh (Unimal) in Aceh, Indonesia. Visitors can walk through the Bukit Indah and Reuleut campuses in 3D, find buildings on a 2D/3D map, get directions, and look up study programmes before they arrive. It runs in the browser and needs no installation.

> [!NOTE]
> This is an independent portfolio project, not an official website of Universitas Malikussaleh. The site itself is in Indonesian.

![Drone-style view of the 3D model of the Bukit Indah campus](docs/images/banner.webp)

## Screenshots

| Home | 3D tour |
|---|---|
| ![Home page with an aerial photo of the campus](docs/images/home.webp) | ![3D tour at the gate of the Reuleut campus](docs/images/tour.webp) |
| **3D map** | **Directions** |
| ![Bukit Indah campus map in 3D with numbered locations](docs/images/map-3d.webp) | ![Walking route from the Reuleut gate to the Faculty of Education](docs/images/directions.webp) |

## Features

- **First-person 3D tour** (`/tour`) with 48 named locations across the two campuses, building collisions, terrain, a minimap, search, and a guided route of 12 stops on each campus.
- **Campus map** (`/peta`) that is a flat plan from above and turns into 3D when tilted. It has search, categories, saved places, shareable links, device location, distance measuring, and walking or driving directions along campus roads.
- **Study programmes** (`/prodi`): 61 programmes in 7 faculties, with accreditation and intake, grouped by faculty, with search and filters for level and accreditation.
- **Visits** (`/kunjungan`): how to reach each campus, and a form that drafts a visit request letter. Nothing is sent to a server.
- **News** (`/berita`): highlights and an archive, each linking to its source.
- **Fallbacks:** without WebGL2 the tour page points visitors to the 2D map, and the content pages stay readable without JavaScript.
- **Reduced motion:** animations follow the visitor's system setting.

## Tech stack

| Area | Tools |
|---|---|
| Framework | Next.js 16 (App Router, static export), React 19, TypeScript |
| 3D | three.js, React Three Fiber, drei |
| Interface | Tailwind CSS 4, Motion, Zustand |
| 3D models | Blender 5.3, scripted in Python |
| Tests | Node.js built-in test runner |

There is no backend, database, or environment variable. The build output is plain static files.

## Getting started

You need [Node.js](https://nodejs.org) 24 or later.

```bash
git clone https://github.com/Khairul122/unimal-3d.git
cd unimal-3d
npm install
npm run dev
```

Open <http://localhost:3100>.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server on port 3100 |
| `npm run build` | Builds the static site into `out/` |
| `npm run check` | Tests campus data, collisions, terrain, trees, and routing |
| `npm run typecheck` | Checks TypeScript types |
| `npm run lint` | Runs ESLint |

### Tour controls

| Input | Action |
|---|---|
| `W` `A` `S` `D` or arrow keys | Walk and turn; hold `Shift` to run |
| Drag | Look around |
| Click or tap the ground | Walk there |
| Click or tap a building | Open its details |
| `/` and `Esc` | Open search, close panels |

## Project structure

```text
app/          Pages (App Router)
components/   Interface: tour/, map/, home/, prodi/, berita/, kunjungan/
data/         Campus content, OpenStreetMap geometry, elevation grids
lib/          Pure functions: collisions, terrain, routing, map camera
scripts/      Data import and Blender model generation
assets/       Intermediate files for Blender, not served
public/       Served images, video, textures, and 3D models
```

Most content edits happen in `data/campus.ts` (locations, tour routes, programmes), `data/prodi.ts` (accreditation and intake), and `data/berita.ts` (news).

[PRD.md](PRD.md) covers the product requirements and [TECH.md](TECH.md) the technical design. Both are in Indonesian.

## Rebuilding the 3D models

You only need this after changing building data. It requires Python 3 with Pillow, and Blender 5.3.

```bash
# Bukit Indah campus
node scripts/export-scene.ts bukit-indah
python scripts/paint-ground.py
blender -b --factory-startup -P scripts/tekstur.py   # first run, or when textures change
blender -b --factory-startup -P scripts/render-maket.py -- cek .
blender -b --factory-startup -P scripts/render-maket.py -- glb public/models kampus.v6
```

For Reuleut, export with `node scripts/export-scene.ts reuleut` and set the environment variable `KAMPUS=reuleut` for the other commands. `cek` looks for overlapping faces and holes. After exporting, update the file name in `components/tour/model.ts`. The full process is in [TECH.md §7.3](TECH.md).

Building shapes and colours follow field photos and videos, which were used for reference only. Parts without a photo are estimates; TECH.md §7.2 lists them.

## Deployment

Import the repository on [Vercel](https://vercel.com/new) and keep the default settings, or upload the contents of `out/` to any static host.

On Vercel, `vercel.json` sets the security headers and blocks common vulnerability scanners. Other hosts ignore that file, so copy its headers into the server configuration. Visitor statistics need Web Analytics enabled in the Vercel dashboard.

## Data sources

| Data | Source |
|---|---|
| Buildings, roads, and areas | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL |
| Terrain | SRTM 30 m, via [OpenTopoData](https://www.opentopodata.org) |
| Driving routes to the campuses | [OSRM](https://project-osrm.org), based on OpenStreetMap |
| Campus photos, news, and emblem | [unimal.ac.id](https://unimal.ac.id) and [UnimalNews](https://news.unimal.ac.id) |

Accreditation follows the list published on unimal.ac.id as of 21 December 2026. Service hours and the short programme descriptions have not been confirmed by the university.

## License

The source code and the original 3D models are released under the [MIT License](LICENSE).

The license does not cover third-party material in this repository:

- **OpenStreetMap data** (`data/osm*.ts`, `data/kedatangan.ts`, and geometry derived from them) is available under the [Open Database License](https://opendatacommons.org/licenses/odbl/). Keep the attribution if you reuse it.
- **The university's name and emblem, campus photos, and news content** (`public/images/kampus/`, `public/images/berita/`, `public/images/lambang-unimal.png`, `assets/lambang.json`, `data/berita.ts`) belong to Universitas Malikussaleh or their respective owners. Ask for their permission before reusing them.
