# MOTORVERSE

Choose a car or motorcycle, try a new finish, and take a saved build to the showroom. A single-page vehicle marketplace built by [Abdul Waheed](https://github.com/Abdul221221-tech).

![Silver Vanta and orange Apex in the Motorverse showroom](docs/home.png)

**Next.js 15 · TypeScript · Three.js · GSAP · FastAPI · SQLite / PostgreSQL**

## Run the local demo

Use Node.js 22 or 24 and Python 3.12. Start in the folder where you want the repository.

```sh
git clone https://github.com/Abdul221221-tech/motorverse-3d-marketplace.git
cd motorverse-3d-marketplace
npm ci
python -m venv .venv
```

Activate the environment with `.venv\Scripts\Activate.ps1` in PowerShell or `source .venv/bin/activate` in Bash. Then run

```sh
python -m pip install -r requirements.txt
python demo.py
```

Open [the showroom](http://127.0.0.1:3000) and select **Sign in** for one-click demo accounts. [API documentation](http://127.0.0.1:8000/docs) is available while the backend runs. Stop both services with Ctrl+C. The demo uses a separate local SQLite database and disables external AI requests. Use fictional details only.

## Try a complete sale enquiry

1. Choose **Noida → Vanta VX-01 → Customize**. Rotate the model, change the finish and toggle the interior. In Drive mode, use the arrow keys or hold the on-screen buttons.
2. Sign in as the demo customer. In **AI Designer**, preview “Emerald green with bronze wheels under ₹1 lakh”. With the sample prices, ₹35,000 for paint and ₹55,000 for wheels take the ₹48,90,000 base price to **₹49,80,000**.
3. Apply the changes and save the build. The dealer pass contains an unlisted link. Anyone with it can read that saved configuration. Deleting the build revokes the link. Open the build again to recheck the current price and submit a quote or test-drive request.
4. Return to the showroom, sign out and use the dealer account. Review the request, check inventory, add a delivery note and send a quote. Return as the customer to view the response in **My garage**.
5. Use the admin account to review accounts, manage inventory across three sample cities and respond to requests. This demo has one dealership group. All staff see all branches.

## How it works

| Component | Responsibility |
| --- | --- |
| [Showroom](app/page.tsx) | Search, comparison, favourites, studio controls, saved configurations, QR passes and role-specific workspaces |
| [3D viewer](app/Viewer.tsx) | Original procedural models, material changes, orbit controls, lighting, a straight-road driving demo and experimental WebXR placement |
| [FastAPI](api/main.py) | Server-side pricing, session cookies, inventory, role checks, share links, bookings and quote updates |
| [Tests](api/test_flow.py) | Pricing, validation, role separation, ownership, link revocation and quote updates |

The four vehicles and prices are fictional. The generated showroom photos illustrate design intent. The interactive models are simplified 3D approximations. Drive mode is a visual demo. AR uses fixed placement and requires an immersive AR browser and HTTPS. Scanning a pass on another device requires a reachable website origin. A desktop localhost link will not work on a phone. Paste a build ID if camera scanning is unavailable.

## Configuration and deployment

For normal operation, leave `DEMO_MODE` unset. Start the API with `npm run api` in the active Python environment and the UI with `npm run dev` in a second terminal. The API reads environment variables from its process. Never commit credentials.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Optional private PostgreSQL connection string, including a Supabase server connection. Use a database role allowed to create the private motorverse schema. Keep it outside public data APIs. |
| `DB_PATH` | Local SQLite path if PostgreSQL is absent. Defaults to motorverse.db outside demo mode. |
| `DEALER_PASSWORD`, `ADMIN_PASSWORD` | Set unique secrets of at least 10 characters before API startup to provision dealer@motorverse.test and admin@motorverse.test. |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Optional server-side AI integration. Prompts are sent to OpenAI when configured. Local keyword matching works without credentials and on provider failure. |
| `HTTPS_ONLY` | Set to 1 for secure cookies behind HTTPS. |
| `API_ORIGIN` | Set before the Next.js build to the FastAPI origin without a trailing slash. The default is http://127.0.0.1:8000. |

Run `npm test` and `npm run build`. Use `npm start` to serve the built frontend. Host FastAPI separately with `python -m uvicorn api.main:app --host 0.0.0.0 --port 8000`. Use PostgreSQL for ephemeral hosting.

This is a portfolio demonstration. Requests update the garage on refresh. The app does not process payments, reserve stock, verify emails or connect to real dealers. Before public production use, add abuse limits for login and AI calls, staff onboarding and recovery, monitoring, database migrations and privacy controls. Never expose the local demo accounts publicly.

## Browser smoke test

Start a fresh local demo with the default sample prices. In a second terminal, activate the Python environment, install Playwright with `python -m pip install playwright`, then run `python -m playwright install chromium` and `python tests/browser.py`. The script creates a sample build and quote, checks desktop and phone widths and stores screenshots in the ignored test-output directory.

## From the running app

[Desktop showroom](docs/home.png) · [Phone layout](docs/phone.png) · [Motorcycle studio](docs/bike.png) · [Drive controls](docs/drive.png) · [Dealer review](docs/dealer.png)

![Interactive Vanta studio showing eight swatches and server pricing](docs/studio.png)
