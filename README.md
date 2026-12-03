# Kelab Movie

Swipe on movies with friends and family. When everyone in the group likes the same movie, it's a match. After you watch it, review it together.

React + Vite + TypeScript, Tailwind (design tokens in `src/theme/tokens.ts`), Framer Motion, Zustand (saved to localStorage), React Router. There's no backend.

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

## QA checklist

**States**
- [ ] With a TMDB key, rows, the hero and the swipe card show shimmer skeletons while TMDB loads. Use DevTools network throttling to see them longer.
- [ ] A wrong key shows the "Couldn't load movies from TMDB" banner with "Try again", and sample movies load instead.
- [ ] *The Long Exposure* shows a fallback card with its title.
- [ ] The long title is cut to 1 line on posters and 2 lines in the hero and details.
- [ ] "Your group's matches" shows "No matches yet — start swiping!" in a group with no matches (create a new group to see it). Other empty rows are hidden.
- [ ] Buttons have visible hover, active, focus and disabled states. "Save review", "Create group" and "Join group" show a spinner while they work.
- [ ] Errors: saving a review with no stars, creating a group with no name, and joining with a bad or unknown code all show a message.
- [ ] "Add to swipe deck" is disabled with a clear label once a movie is queued or swiped.

**Keyboard**
- [ ] The first Tab shows "Skip to content". After that, Tab moves through the nav, the hero buttons, then each poster and its quick buttons.
- [ ] Every focused element has a 2px purple ring with an offset.
- [ ] The poster hover panel also opens on keyboard focus.
- [ ] Modals move focus inside, keep Tab inside, close on Esc, and return focus to the button that opened them.
- [ ] On Swipe, ← skips and → likes. The Skip and Like buttons work too.
- [ ] Stars: Tab to the rating, change it with the arrow keys, and a screen reader reads "N stars".

**Responsive & motion**
- [ ] At 375px: the hero is shorter, rows show about 3 posters and scroll by touch, arrows are hidden, and the nav links move to a second line.
- [ ] On desktop: about 6 posters per row, and the arrow buttons scroll the row and hide at each end.
- [ ] The navbar is transparent at the top and turns solid black once you scroll.
- [ ] With "reduce motion" turned on in the OS, posters don't scale, the shimmer doesn't move, and modals and cards don't slide.
