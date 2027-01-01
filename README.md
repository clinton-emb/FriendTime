# FriendTime

FriendTime searches public listings with SerpAPI's Google Events engine. The search is scoped
to the user's reverse-geocoded city, then venue addresses are geocoded on device and listings
more than 25 miles away are removed. Google Events does not provide an exact radius filter, and
some results without geocodable venue addresses are omitted.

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
