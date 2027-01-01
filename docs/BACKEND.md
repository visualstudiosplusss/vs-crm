# Backend

Postgres on Neon, Prisma 7, and Next.js server functions. The screens and the rules in `lib/schedule.ts` stay as they are. Only where the data comes from and goes to changes.

## How it fits together

```
Browser (client components)      forms, calendar, live timer, search, instant updates
   | server actions (one per change)
Next.js server functions         who is signed in, may they do this, is the input valid
   | one transaction per change
Postgres on Neon (pooled)        tables, constraints, history
```

- **Serverless:** every page load and every change runs as its own server function. They hold no state, so more can run at once. They reach the database through Neon's connection pooler.
- **Server rendered:** the first load of each page, with its data.
- **Client rendered:** what reacts while you use it: the timer, calendar, search, filters, forms and the carousel.
- **Rules run on the server too.** The browser check is for a fast answer, the server check is the one that counts. Both use the same functions.

## Tables

| Table | Holds | Key rules |
|---|---|---|
| `users` | Name, email, title | Email is unique, ignoring capitals |
| `passwords` | A scrypt hash per account, and a version | Kept apart, so reading people can never include it |
| `clients`, `locations` | Name | Unique, ignoring capitals. Shoots point to them, so each is stored once |
| `shoots` | Code, name, first and last day, call and wrap times, link to the photos, archived time | Belongs to one project. Code is unique. Last day is not before the first |
| `spaces` | Name, setup for new projects | Holds projects. Only an empty one can go. Without a setup it is video production |
| `templates` | Name, setup: steps and their names, columns, what can be delivered | Name is unique, ignoring capitals. Projects and spaces get a copy |
| `projects` | Name, client, space, steps with their names and the current one, brief, creative, proposal text, column order, archived time | Its shoots, cards and PDFs go when it goes |
| `reviews` | What the client said about a proposal | Go with the project |
| `shoot_crew` | Which person has which job on a shoot | One person per job per shoot |
| `works` | Kinds of work an admin added, like Sound. Removed ones keep their row, because finished shoots name them | Name is unique while it is offered, ignoring capitals |
| `titles` | Titles an admin added, and the standard title each one works like | Name is unique, ignoring capitals |
| `stages` | The columns of a project's board, in order | One per project is marked done. The client answers in those marked review. Name is unique in its project |
| `tasks` | Title, stage, person, start, deadline, priority, link, description, place on the board | Only in a stage of its own project. Deadline is not before the start |
| `todos` | The to-do list on a card | Go when the card goes |
| `task_comments` | Who said what about a task, and when. With a verdict it is the client's answer | Go when the task goes |
| `kit_items` | Name, type, removed time | Name is unique, ignoring capitals |
| `shoot_kit` | Which kit is on which shoot | Each item once per shoot |
| `day_logs` | Start and end time of each day worked | One per shoot per day. End is not before start |
| `proposal_files` | PDF name, size, where it is stored | Belongs to one project. The PDF itself is in the private `pdf` bucket, not in the database |
| `push_devices` | The browsers that get someone's notifications | Go on sign-out and with a new password |
| `rate_limits` | How many requests a person or IP address made in the current window | One row per key, old rows are cleared |
| `history` | Who did what, to what, when, and the values before and after | Only ever added to |

Nothing is stored twice: status, day count, "who is free" and "what kit is available" are worked out from these tables.

Dates and times are the shoot's local time, as typed. `created_at`, `updated_at` and history times are exact moments.

## Sign-in

An admin adds an account with a password and gives it to the person. Signing in sets a signed JWT in a cookie that page scripts cannot read. It lasts 30 days. Every request checks it against the database, so a new password signs out all devices, and a new title counts at once.

## PDFs

The browser shrinks large photos inside a PDF, then sends it straight to S3-compatible storage with a link that works for 5 minutes and only for that size. The server checks that a real PDF arrived before it can join a shoot. Everyone signed in can open and download them through `/files/[id]`. Up to 25 MB after compression.

## Notifications

After a change is saved, `lib/server/notices.ts` works out who should hear about it and `lib/server/push.ts` sends it to their browsers through the browser's own push service, encrypted. `public/sw.js` shows it, also when no tab is open. It needs `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (set before the build) and `VAPID_PRIVATE_KEY`. New keys mean everyone has to turn notifications on again. An iPhone only gets them after adding the app to the home screen.

## History

Every change writes its history row in the same transaction, so there is never a change without a record or a record without a change. It covers shoots, crew, kit, times, proposals, files, accounts and the inventory. A deleted shoot's history stays, with its code and name.

## Two people changing things at once

- **Double booking:** a change that books people or kit takes a short lock, checks for clashes and then saves. Two managers can't book the same camera for the same day.
- **Overwriting:** each change sends only what changed, not the whole shoot, so picking kit does not undo someone else's proposal edit.

## Scaling

- Indexes on what is searched: shoot dates, crew by person, kit by item, history by shoot and time.
- Finished and archived shoots can be loaded in pages when there are thousands. Not needed at the start.
- Tests never touch Neon.
- `next dev` uses the Neon branch in `.env.development.local` when that file exists, a copy that is safe to change. Without it, it uses the live database in `.env.local`.

## Limits, so serverless can't run away

Serverless scales by itself, so a loop, a bot or an attack can scale the bill too. Each layer stops what the one before it lets through.

| Layer | Limit |
|---|---|
| Host firewall, before a function starts | Requests per IP address. A blocked request runs no function |
| Sign-in | In 15 minutes: 5 tries per email from one IP address, 20 per IP address, 50 per email from anywhere |
| Changes | 60 a minute per person |
| PDF uploads | 20 an hour per person, 25 MB each |
| Function | Stops after 10 seconds. Input size is capped |
| Database | Queries stop after 5 seconds, a wait for a lock after 3. Few connections per function, through the pooler. Fixed ceiling on Neon's compute size |
| Spending | Spend alert and cap at the host and at Neon, where the plan has them |

The app counts in one small Postgres table, `rate_limits`, in a single atomic step, so every function sees the same count. That needs no extra service. If traffic grows enough for the counting itself to load the database, move it to Redis.

Over the limit, the person sees "Too many changes, try again in a minute", and nothing is saved. The app never retries a change by itself in a loop, and the pages do not poll the server on a timer.

## Tests, written first

`npm test` starts a real, empty Postgres 18 on this computer, applies the real migrations and removes it afterwards.

1. Constraints: duplicate email, kit name, code, job; last day before first; end before start.
2. Permissions: every action, tried as each of the five titles and signed out.
3. Booking: a person or item can't be on two shoots on one day, also when two requests arrive together, and archived shoots hold nothing.
4. Times: start, end, next day, no second start on one day.
5. Reschedule, archive, restore and delete.
6. Inventory: removing takes the item off unfinished shoots only; adding it back restores the same item.
7. History: each change leaves one record, and a failed change leaves none.
8. Rate limits: the request over the limit is refused and saves nothing, many at once can't slip past, one person's limit does not block another, and it opens again after the window.
9. Bad input from outside the app is refused.

## Going online with Vercel

1. Add the variables from `.env.example` (not `DATABASE_URL_UNPOOLED` or `SAMPLE_PASSWORD`) to the project, for Production only.
2. Set a firewall rate limit under Firewall, Rules: for example 100 requests a minute per IP address. The app cannot do this part.
3. Set a spend limit under Billing.
4. Functions run in Singapore (`vercel.json`), next to the database.
5. After a change to the tables, run `npm run db:migrate` before the new version goes live.
6. Remove the sample accounts, or give them new passwords.
7. Every push to `master` goes live, so run the tests first.
