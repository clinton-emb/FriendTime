# FriendTime

FriendTime helps friends turn shared availability into real meetups. It pulls from the phone's
contact book and local events, then suggests people and nearby activities you can meet up around.

## Local setup

### Prerequisites

- Node.js 22.13.x or newer, as required by [Expo SDK 58](https://docs.expo.dev/versions/).
- npm (included with Node.js).
- Expo Go on an Android or iOS device, or an Android/iOS simulator.
- A SerpAPI account and API key for live event results. Without a key, the app uses sample events.

### Install and configure

Open a terminal in the project folder and install dependencies:

```sh
npm install
```

Create a local environment file from the example. In PowerShell:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and set your SerpAPI key:

```env
EXPO_PUBLIC_SERPAPI_API_KEY=your_key_here
```

`.env` is ignored by Git. Keep the key out of commits and shared screenshots. Expo embeds
`EXPO_PUBLIC_` values in the app bundle, so this setup is for local development; production
should call SerpAPI through a backend that keeps the key private.

### Start FriendTime

Run the Expo development server:

```sh
npm start
```

Then scan the QR code with Expo Go, or press `a` to open an Android emulator or `w` to open the
web version. An iOS simulator requires macOS; on an iPhone, scan the QR code with Expo Go. For
live detected-city SerpAPI searches, use Android or iOS; Expo's [reverse geocoding](https://docs.expo.dev/versions/v58.0.0/sdk/location.md#locationreversegeocodeasynclocation)
used to determine the city is supported on those platforms. Grant FriendTime foreground location
permission when prompted.

After changing `.env`, stop Expo with `Ctrl+C` and run `npm start` again so the key is loaded.
Use the in-app **Refresh** button to rerun the event search. Stop the development server with
`Ctrl+C`.

### Common commands

```sh
npm run android   # start on Android
npm run ios       # start on an iOS simulator (macOS)
npm run web       # start in a browser
npm run lint      # lint the project
npm run typecheck # check TypeScript types
```

FriendTime searches public listings with SerpAPI's Google Events engine. The search is scoped
to the user's reverse-geocoded city. Venue addresses are displayed as returned and are not
geocoded or filtered by distance. Distance appears only for sample events that include known
coordinates. If the city search returns no events, FriendTime retries at four points offset by
0.01 degrees around the detected coordinates; those retries use SerpAPI's UULE coordinate
parameter and can count as additional searches on the account.

## SerpAPI setup

Create a SerpAPI account and copy its private API key. For local development, put it in
`.env` as `EXPO_PUBLIC_SERPAPI_API_KEY=...` (see `.env.example`), then restart Expo. The app
falls back to sample listings when the key is missing or the search fails.

`EXPO_PUBLIC_` values are compiled into the client and can be extracted from a shipped app.
Use a server-side proxy with a private `SERPAPI_API_KEY` environment variable for production;
the mobile app should send only the search location to that proxy. Event searches send the
approximate city to SerpAPI. Contacts and friend/event tags are not included.

The Google Events engine returns titles, dates, venue/address, links, and other available
listing details. Coverage and details depend on Google's results for that place; results are
not guaranteed to include every local event or complete venue addresses. SerpAPI usage is
subject to account credits and plan limits.

Tap an event title to expand its time, description, and full address when available. SerpAPI's
Google Event Details endpoint loads those details on demand and provides a Maps link when the
event listing includes one. The app caches detail responses in memory for the current session;
opening a new event may use another SerpAPI search credit.
