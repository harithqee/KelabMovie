# Kelab Movie

Swipe on movies with friends and family. When everyone in the group likes the same movie, it's a match. After you watch it, review it together.

**Live:** https://kelabmovie.web.app

## About

Hello Malaysian movie community! 🎬

I'm a solo participant in the IlmuCode Hackathon, building Kelab Movie.

It started as a simple idea for my family movie night, for those times when none of us could decide what to watch. Then it grew into something bigger. As a film lover myself, I really enjoy showcasing my favourite films, and I wanted a place where everyone can do the same.

And then Spotify Wrapped dropped 🎧 Seeing everyone share their Wrapped and find their twin got me thinking: why not do that for movies? That's where the **find your movie twin** idea came from 🤝

Here's how it works: you swipe through movies, right on the ones you love and left on the ones you don't.

- 👪 **Watch together:** if everyone in your group swipes right on the same movie, it's a match, so you all get to watch the movie everyone wants.
- 🤝 **Movie twin:** the app finds the people whose taste is closest to yours, an idea inspired by Spotify Wrapped.
- 🎞️ **Showcase:** put your favourite movies on your profile.

I'd really appreciate your input: what are your all-time favourite movies, and how would you want to showcase them (top 5 list, posters, short reviews, something else)?

Try it here: https://kelabmovie.web.app

Built using IlmuCode, with a lil help from other AI tools (pinky promise hihi 🤞). Thank you so much! 🙏

## Welcome to the club! 🎉

![New Kelab Movie members and their top 4 films](docs/images/new-members.png)

Hamood, Tarvin, Aidil, Abid, Amirul, Arif, Zulhaziq and Rukainie just joined Kelab Movie. Thank you for joining us! Say hi and check out their top 4 🍿

## They're on Kelab Movie. You should be too 👀

![Kelab Movie members and their favourite films](docs/images/community.png)

Real people, real favourites. Pin your top 4, share your card, find your movie twin.

## Real users. Real reactions. 💬

![What people said after trying Kelab Movie](docs/images/user-reactions.png)

What people said after trying Kelab Movie:

- **Iqbal Ismail:** "Waitt cm tinder tpi tuj movies kee" / "Nice doo idea"
- **Firas:** "bapak gempak your ui bro" / "the peeling thing and tilting profile very lawa"
- **Adlan:** "this is so cool man"
- **Zulhaziq:** "Damnnnn" / "Semart dooo"

## Demo video

[![Watch the Kelab Movie demo video](docs/images/thumbnail.png)](KelabDemo.mp4)

Click the image to watch the 42-second demo ([KelabDemo.mp4](KelabDemo.mp4)). The video is made with Remotion; its source is in [`demo-video/`](demo-video/).

## Features

### Swipe together

![Swipe with family](docs/images/swipe.png)

Everyone in the group likes or skips. When you all like the same film, it's a match.

### Your profile

![Your Kelab profile](docs/images/profile.png)

Pin your top 4 films and follow people. **Movie twin** finds the people on Kelab Movie whose taste is closest to yours, an idea inspired by Spotify Wrapped.

### Find your movie twin

![Who's your movie twin?](docs/images/movie-twin.png)

Who's your movie twin? 🤝 Kelab Movie compares your favourite films, swipes, reviews and wishlist, then reveals who matches your taste. Peel the sticker off from any corner to see who it is! The idea came right after Spotify Wrapped came out, when everyone was finding their twin 🎧

### Share your card

![Share your card](docs/images/share-card.png)

Post your profile card anywhere. Friends scan the QR code to see your favourite films.

### 100K+ movies

![100K+ movies to review](docs/images/reviews.png)

Search all of TMDB, mark films watched with your group, and write reviews.

## Tech

React + Vite + TypeScript, Tailwind (design tokens in `src/theme/tokens.ts`), Framer Motion, Zustand (saved to localStorage), React Router. Firebase (Auth + Firestore) is the backend; without Firebase keys the app runs in a local demo mode saved to localStorage.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build
```

## Real movies from TMDB

1. Get a free key at https://www.themoviedb.org/settings/api.
2. Copy `.env.example` to `.env.local` and set `VITE_TMDB_READ_TOKEN` (or `VITE_TMDB_API_KEY`).
3. Restart `npm run dev`.

With a key, Kelab Movie loads trending, top rated and genre lists (6 requests, cached for 6 hours) and searches all of TMDB. Runtimes are fetched one movie at a time when you open the details or reach that movie in the swipe deck. If TMDB fails, the app shows a banner and uses the sample movies. Without a key, it always uses the sample movies.

Note: `VITE_` variables are bundled into the browser code, so anyone using a deployed copy can read the key. That's fine locally. Before deploying, put the TMDB calls behind a small server or proxy.

## Firebase backend

With Firebase keys set, people sign in with Google and everything (profiles, groups, votes, swipe decks, watched lists, group and public reviews, likes, follows, wishlists, favourites) is stored in Firestore and syncs live between devices. Without them, the app runs in local demo mode as before.

### Set up a project

1. Create a project at https://console.firebase.google.com (the free Spark plan is enough).
2. **Build > Authentication > Sign-in method**: enable **Google**. Under **Settings > Authorized domains**, `localhost` is there by default; add your hosting domain when you deploy.
3. **Build > Firestore Database**: create a database (production mode).
4. **Project settings > Your apps**: add a **Web app** and copy its config into `.env.local` (see `.env.example` for the `VITE_FIREBASE_*` names).
5. Deploy the security rules, then restart `npm run dev`:

```bash
npx firebase login
npx firebase use --add          # pick your project
npx firebase deploy --only firestore
```

### Deploy the site

```bash
npm run deploy                  # build, then deploy Hosting and Firestore rules
```

### Local emulators (no real project)

Needs Java 21+.

```bash
npm run emulators               # Auth on :9099, Firestore on :8080, UI on :4000
npm run dev:emulators           # app using .env.emulators
npm run test:rules              # allow/deny checks of firestore.rules with two test users
```

In emulator mode, `window.__kelabTestSignIn('alex', 'Alex')` in the browser console signs in a fake Google user, for browsers where the sign-in popup can't open.

Sign-in uses a popup and falls back to a full-page redirect if the popup is blocked. Chrome and Safari block the redirect flow when the app and `authDomain` are on different sites, so once deployed to Firebase Hosting, set `VITE_FIREBASE_AUTH_DOMAIN` to the site's own domain (e.g. `your-project.web.app`).

### Data model

| Path | Contents | Who can read / write |
| --- | --- | --- |
| `users/{uid}` | name, avatar, bio, favourites, following, wishlist | everyone signed in / owner |
| `groups/{gid}` | name, code, memberIds, adminId, description, photo, watched | members / admin edits details, members add watched, anyone with the code joins |
| `groups/{gid}/votes/{uid}` | `votes: { movieId: like \| skip }` | members / owner |
| `groups/{gid}/decks/{uid}` | `queue` of movies added to the swipe deck | owner only |
| `groups/{gid}/reviews/{movieId__uid}` | stars, text, date | members / author |
| `groupCodes/{code}` | groupId | look up one code / the group's admin creates it |
| `communityReviews/{id}` | movieId, userId, stars, text, spoilers, withUserIds, createdAt, likes | everyone signed in / author; others only add or remove their own like |

Rules are in `firestore.rules`. Code: `src/lib/firebase.ts` (setup), `src/lib/remote.ts` (writes), `src/lib/sync.ts` (sign-in and live listeners that fill the Zustand store). Components still read `useStore` as before.

Photos are 256px JPEGs stored as data URLs inside the documents, so Cloud Storage (which needs the paid plan) isn't required.

## Demo data (sample mode)

- Users: Alex, Sam, Jordan, Riley. Use the dropdown in the navbar to switch between them.
- Groups: **Family** (`FAM42X`: Alex, Sam, Jordan) and **Movie Club** (`CLUB77`: Alex, Riley).
- Sam and Jordan have already liked *Grandma Goes Rogue* and *Mixtape Summer*. Like either one as Alex to get a match.
- *The Long Exposure* has a deliberately broken image URL so you can see the fallback card.
- To reset everything, clear the `flickpick-store` key in localStorage.

## Structure

```
src/
  theme/tokens.ts         design tokens (also used by tailwind.config.ts)
  data/movies.json        30 sample movies
  types.ts
  lib/movies.ts           match, match %, and average-rating helpers
  store/useStore.ts       persisted app state and actions
  store/useUI.ts          details modal and toast (not persisted)
  hooks/useCurrent.ts     current user/group, deck status, simulated catalog loading
  components/             Navbar, Hero, Row, PosterCard, MovieImage, Modal, Button,
                          SwipeCard, MatchModal, MovieDetailsModal, Reviews, Stars,
                          Toast, Avatar, Page, Icons
  pages/                  Home, Swipe, Watchlist, Groups, Profile, Search
```
