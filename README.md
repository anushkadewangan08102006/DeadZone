# DEADZONE: Zombie Survival

A low-poly, third-person 3D survival game built with React, Three.js, React Three Fiber, and Drei. The arena and all character/environment models are assembled from lightweight procedural geometry; the project does not fetch 3D assets or paid services. A small Express API stores each browser guest's personal high score in MongoDB Atlas.

## Architecture

- `src/Game.jsx` owns the menu, HUD, input state, guest ID, restart flow, and score submission.
- `src/Survival3D.jsx` renders the R3F scene and runs player movement, mouse aiming, shooting, collision resolution, zombie chase/attacks, wave scaling, ammo pickups, and cleanup in the render loop.
- `src/game/sound.js` synthesizes the ambience, shots, reload clicks, hit feedback, and pickup sounds with the Web Audio API. No audio files are downloaded.
- `server/index.js` exposes health and score submission endpoints. MongoDB updates a guest record with `$max`, so an old score can never replace the guest's best.

The scene state and entity IDs live in a mutable game session object; rendering models are separate components. This keeps high-frequency positions out of React state and leaves room to move session state behind a multiplayer transport later. No multiplayer behavior or accounts are implemented.

## Local setup

Requirements: Node.js 22.12+ and npm (the Vite 8 frontend requires this version; Render is configured for Node 22).

1. In `server/`, copy `.env.example` to `.env`, then set `MONGODB_URI` to an Atlas connection string. `CLIENT_ORIGIN=http://localhost:5173` is the local CORS setting.
2. Start the API from `server/` with `npm install && npm run dev` (API at `http://localhost:3001`). It runs without MongoDB too; health reports `unavailable` and score saves return HTTP 503 until the database connects.
3. In the project root, copy `.env.example` to `.env`, run `npm install && npm run dev` (frontend at `http://localhost:5173`). Set `VITE_API_URL` if the API runs elsewhere.

### Controls

- **WASD:** move relative to the survivor's facing direction.
- **Mouse:** aim with the on-screen reticle.
- **Left click / hold:** fire.
- **R:** reload. Walk over glowing green ammo crates dropped by some zombies to resupply.

Survive successive waves. Every 10 eliminations increases the wave and zombie speed; later waves may spawn tougher zombies. Zombies attack at close range. Health reaches zero to end a run, submit its score, and show the redeploy screen. Mouse aiming and keyboard movement are designed for desktop browsers; the HUD scales down for narrow screens.

## Score API

- `GET /api/health` returns process status and MongoDB connection state.
- `POST /api/scores` accepts `{ "guestId": "browser-generated-id", "score": 120 }`, validates the input, and atomically keeps the greater of the stored and submitted scores. Response: `{ "guestId": "...", "highScore": 120 }`.

The browser creates a UUID when the game loads and stores it as `deadzone_guest_id` in localStorage. The local best remains visible if the API is offline; successful submissions synchronize the stored maximum. No authentication or leaderboard is included.

## Render deployment

1. Push this project directory to a Git repository and create a Render Blueprint from `render.yaml` (or create the services manually).
2. Create a MongoDB Atlas cluster and database user. In Atlas Network Access, allow the Render service to connect. Copy the Atlas URI and URL-encode reserved characters in credentials.
3. Set `MONGODB_URI` on `deadzone-api` and set `CLIENT_ORIGIN` to the deployed frontend origin, such as `https://deadzone-frontend.onrender.com` (comma-separated origins are supported).
4. Set `VITE_API_URL` on the static site to the API origin, such as `https://deadzone-api.onrender.com`. Redeploy the static site after setting it because Vite embeds this value at build time.
5. Check `/api/health` on the API and complete a run to verify score submission.

Never commit `.env` files or expose the MongoDB URI in frontend variables. `render.yaml` leaves secrets unsynced for entry in the Render dashboard.
