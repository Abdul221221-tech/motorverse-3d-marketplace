# MOTORVERSE

Choose a car or motorcycle, try a new finish, and take a saved build to the showroom. A single-page vehicle marketplace built by [Abdul Waheed](https://github.com/Abdul221221-tech).

![Silver Vanta and orange Apex in the Motorverse showroom](docs/home.png)

**Next.js 15 · TypeScript · Three.js · GSAP · FastAPI · SQLite / PostgreSQL**

## Inside the showroom

- **Explore 24 vehicles.** Search 12 cars and 12 motorcycles across 21 brand labels in Noida, Lucknow and Delhi. Try `BMW` for a car and a bike, `zx10r` for the Kawasaki or `electric` for battery-powered models. Combine search with brand, body category and stock filters.
- **Compare finishes.** Change paint and sheen, magnify the front wheel, try seat colours and preview an accessory. Use **View original** and **Show custom** to compare the finish. Prices update with each selection.
- **Keep a garage.** Select **Sign up** in the header to register by email and password. Use **Log in** to retrieve saved builds and requests. The **Account** menu lets you sign out. Both entry points stay visible on phones.
- **Skip the opening animation** with a tap or Escape. The intro runs on fresh showroom loads and respects the operating system’s reduced-motion setting.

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

Open [the showroom](http://127.0.0.1:3000) and select **Sign up** to try the customer account flow. For a quick role walkthrough, choose **Log in → Explore demo roles**. [API documentation](http://127.0.0.1:8000/docs) is available while the backend runs. Stop both services with Ctrl+C. The demo uses a separate local SQLite database and disables external AI requests. Use fictional details only.

## Try a complete sale enquiry

1. Select **Noida**, search for **Vanta VX-01** and open **Customize**. Try the seat and wheel detail views. Select **3D & drive** to rotate the body or drive with the arrow keys or on-screen buttons.
2. Open **My garage**, choose **Explore demo roles → customer**, and return to the Vanta studio. In **AI Designer**, preview “Emerald green with bronze wheels under ₹1 lakh”. With the sample prices, ₹35,000 for paint and ₹55,000 for wheels take the ₹48,90,000 base price to **₹49,80,000**.
3. Apply the changes and save the build. The dealer pass contains an unlisted link. Anyone with it can read that saved configuration. Deleting the build revokes the link. Open the build again to recheck the current price and submit a quote or test-drive request.
4. Return to the showroom and select **Account → Switch demo role → dealer**. Review the request, check inventory, add a delivery note and send a quote. Return as the customer to view the response in **My garage**.
5. Use the admin account to review accounts, manage inventory across three sample cities and respond to requests. This demo has one dealership group. All staff see all branches.

## How it works

| Component | Responsibility |
| --- | --- |
| [Showroom](app/page.tsx) | Search, comparison, favourites, studio controls, saved configurations, QR passes and role-specific workspaces |
| [Catalogue](app/catalog.json) | Model names, sample prices, specifications, paint and 3D body style, shared with FastAPI |
| [Finish previews](app/Finish.tsx) | Model-specific illustrations, paint and wheel recolouring, wheel magnifier and sample accessory close-ups |
| [3D viewer](app/Viewer.tsx) | Original procedural models, material changes, orbit controls, lighting, a straight-road driving demo and experimental WebXR placement |
| [FastAPI](api/main.py) | Server-side pricing, session cookies, inventory, role checks, share links, bookings and quote updates |
| [Tests](api/test_flow.py) | Pricing, validation, role separation, ownership, link revocation and quote updates |

The catalogue includes 20 real model names and four original concepts. All stock and INR prices are examples. Generated images illustrate each vehicle. Seats and accessories use representative close-ups. The optional 3D view shares four simplified body styles across the range. These previews cannot establish exact paint, proportions or part compatibility. Drive mode is a visual demo. AR uses fixed placement and requires an immersive AR browser and HTTPS. Scanning a pass on another device requires a reachable website origin. A desktop localhost link will not work on a phone. Paste a build ID if camera scanning is unavailable.

## Configuration and deployment

For normal operation, leave `DEMO_MODE` unset. Start the API with `npm run api` in the active Python environment and the UI with `npm run dev` in a second terminal. The API reads environment variables from its process. Keep secrets in the server environment. Local database files, environment files, private key files and test captures are ignored by Git. Demo access is disabled by default and unavailable with PostgreSQL.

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

Start a fresh local demo with the default sample prices. In a second terminal, activate the Python environment, install Playwright with `python -m pip install playwright`, then run `python -m playwright install chromium` and `python tests/browser.py`. The script checks the intro, reduced motion, registration, returning login, combined filters, visual changes, saved builds, quote replies, all 24 catalogue images and five screen widths. Screenshots go to the ignored test-output directory.

## From the running app

[Desktop](docs/home.png) · [Phone](docs/phone.png) · [Registration](docs/signup.png) · [Motorcycle studio](docs/bike.png) · [Seat preview](docs/seat.png) · [Driving demo](docs/drive.png)

![Porsche studio with the original emerald finish and a live price breakdown](docs/studio.png)

![Sapphire satin finish and a magnified bronze wheel](docs/wheel.png)
