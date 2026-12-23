# MOTORVERSE 3.0

An India-focused car and motorcycle showroom by [Abdul Waheed](https://github.com/Abdul221221-tech). Search the collection, put a configuration together and bring a saved build to a showroom appointment.

![Motorverse home with the orange Vortex X1 concept](docs/home.png)

**Next.js · TypeScript · Three.js · GSAP · FastAPI · SQLite / PostgreSQL**

## Explore the showroom

- **Watch the ignition sequence.** A camera moves from the headlights to the side of the car. Fresh home visits and reloads play the short rendered film. Skip it with a tap or Escape, replay it from Home or enable reduced motion to bypass it.
- **Tour the Vortex X1.** Open the 3D page to orbit the car, open both doors, try five colours, toggle headlights or change studio lighting. Five camera positions include the cockpit and wheels. The model loads separately from the film.
- **Find your vehicle.** Browse 12 cars and 12 motorcycles under 21 brand labels. Filter by city, brand and stock. Compare up to four models or use the guided finder.
- **Configure a build.** Try paint, finish, wheels, seats and accessories. Compare finishes with a slider and see each change in an itemized estimate. Copy a link to the settings or save a snapshot to your garage with a QR pass.
- **Plan a visit.** Search 27 sample cities across six Indian regions by city, state or PIN prefix. Nearest-city sorting is opt-in. The city map opens on demand. Request a quote, test drive or ride and check the response from your garage.
- **Explore the company.** About, Services, Showrooms, Contact, Reviews, Help and account pages have independent URLs. The demo labels its sample reviews. New submissions wait for moderation.

![WebGL showroom with doors open](docs/vortex.png)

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

## Try the customer and dealer workflow

1. Go to **Vehicles → Cars**. Choose **Porsche 911 Carrera → Customize**, select Sapphire paint and bronze wheels and save the build. A QR code and a print option appear.
2. Open the saved build and request a quote. The dedicated **Test drive** page also accepts a city, model, preferred day and time in IST. A request stays pending until a dealer responds.
3. Select **Account → Switch demo role → dealer** to open the portal. Reply to the request, inspect the inbox or approve a submitted review. Local demo users share the same sample store. To return to a customer you created, sign out and log back in with that customer account.
4. Your garage keeps the saved estimate. Reopening it fetches current demo pricing. Removing a saved build revokes its pass. Anyone with an active pass URL can see the configuration in the self-hosted app. Share only the builds you intend to share.

![Porsche 911 Carrera with the original emerald paint](docs/studio.png)

![The same car in satin blue with bronze wheels](docs/wheel.png)

[Mobile home](docs/phone.png) · [Registration](docs/signup.png) · [Motorcycle](docs/bike.png) · [Seat detail](docs/seat.png) · [Showroom finder](docs/showrooms.png)

## Project layout

| Area | Source |
| --- | --- |
| App routing and page titles | [Routes](app/routes.ts) and [Next.js pages](app) |
| Customer journey and dealer portal | [Showroom](app/Showroom.tsx) |
| Company, services, models, locations and reviews | [Content](app/Content.tsx) |
| Vehicle illustrations and finishes | [Preview renderer](app/Finish.tsx) and [catalogue](app/catalog.json) |
| Ignition and interactive concept | [Experience](app/Experience.tsx) and [3D renderer](app/Engine.tsx) |
| Pricing, accounts, stock, messages and moderation | [FastAPI application](api/main.py) and [tests](api/test_flow.py) |

## Scope and data

This is a portfolio demo with 20 real model names and four fictional catalogue vehicles. The separate Vortex X1 is a concept study. Its 3D model is adapted from the licensed asset below. The model-specific catalogue and editorial illustrations are generated images. Seat and accessory close-ups are representative. A manufacturer or dealer would need to confirm part compatibility and actual finish.

Prices, vehicle specifications, stock, service areas, hours, estimates and starter reviews are illustrative. Map pins point to city centres. Enquiries and appointments go to the app's database. The demo takes no payments, reserves no stock and sends no external email. Use fictional information when testing. Cross-device QR scanning requires a reachable origin. Localhost on your computer is inaccessible from your phone.

## Configuration and deployment

For normal operation, leave `DEMO_MODE` unset. Start the API with `npm run api` in the active Python environment and the UI with `npm run dev` in a second terminal. The API reads environment variables from its process. Keep secrets in the server environment. Local database files, environment files, private key files and test captures are ignored by Git. Demo access is disabled by default and unavailable with PostgreSQL.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Optional private PostgreSQL connection string, including a Supabase server connection. Use a database role allowed to create the private motorverse schema. Keep it outside public data APIs. |
| `DB_PATH` | Local SQLite path if PostgreSQL is absent. Defaults to motorverse.db outside demo mode. |
| `DEALER_PASSWORD`, `ADMIN_PASSWORD` | Set unique secrets of at least 10 characters before API startup to provision dealer@motorverse.test and admin@motorverse.test. |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Optional server-side AI integration. Prompts are sent to OpenAI when configured. Local keyword matching works without credentials and on provider failure. |
| `SHOWROOM_PHONE`, `SHOWROOM_EMAIL` | Optional verified public business contacts. These values appear in the UI. Set the phone with its international dialling code. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | Server-only SMTP over TLS configuration. The port defaults to 465. Contact notifications use the public showroom email as recipient. |
| `SITE_ORIGIN` | The HTTPS site origin for single-use, 15-minute verification and recovery links. Both SMTP and this origin are required for account emails. |
| `HTTPS_ONLY` | Set to 1 for secure cookies behind HTTPS. |
| `API_ORIGIN` | Set before the Next.js build to the FastAPI origin without a trailing slash. The default is http://127.0.0.1:8000. |

Run `npm test` and `npm run build`. Use `npm start` to serve the built frontend. Host FastAPI separately with `python -m uvicorn api.main:app --host 0.0.0.0 --port 8000`. Use PostgreSQL for ephemeral hosting.

Before a commercial deployment, replace sample content with verified listings and licensed media, set up staff access and operational monitoring, and add abuse prevention, capacity management and a privacy and retention policy. Keep demo mode on an isolated local database.

## Tests

Run `npm test` in the Python environment for the API suite. It covers pricing across the entire sample inventory, input validation, login and recovery, role separation, pass revocation, moderation and enquiry privacy. Mail delivery is mocked.

For a browser walkthrough, start a fresh local demo with its original stock and prices. In another terminal with the same Python environment active, run

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

The browser checks five screen widths, opening playback, reduced motion, registration, search, all 24 previews, configuration changes, saved passes, quotes, test drives, reviews and dealer replies. Screenshots are saved under the ignored test-output directory.

## Asset credits

The interactive concept and opening film use [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) by Eric Chadwick, © 2024 Darmstadt Graphics Group GmbH, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes include texture and geometry compression, removal of emblem and logo details, paint adjustments, animated doors, headlights, new lighting and camera movement. Studio lighting uses [Studio Small 09](https://polyhaven.com/a/studio_small_09) from Poly Haven under CC0.

[Syncopate licence](public/syncopate-LICENSE.txt) · [Unbounded licence](public/unbounded-LICENSE.txt). Inter and Barlow Condensed are supplied by Fontsource. Vehicle names and marks belong to their respective owners. This independent demo has no manufacturer affiliation.
