# Shoot planner: pages and layouts

Mobile first. Floating glass bar on phones (Home, Calendar, New, Shoots, Me), left sidebar from 1024px.

| Route | What it holds | Who |
|---|---|---|
| `/login` | Email and password from an admin | Everyone |
| `/` | Today, your live or next shoot, next up, who is free, shoots missing something | Everyone; free crew and gaps for admin + manager |
| `/calendar?date=&view=` | Month, then one day as Shoots (timeline), People, Kit | Everyone; People for admin + manager |
| `/shoots?q=&status=` | Search and filter all shoots, past included | Everyone |
| `/shoots/[id]` | Details, start/end times, crew, proposal, kit | Everyone views; see rules |
| `/shoots/new`, `/shoots/[id]/edit` | Code, date, times, location, crew | Admin + manager |
| `/shoots/[id]/reschedule` | New day and times, with crew and kit clashes | Admin + manager, any shoot. Days already shot keep their times and only the rest moves; a wrapped shoot gets an extra day |
| Archive and delete (on `/shoots/[id]`) | Archive hides a shoot and frees its crew and kit. Archived shoots can be restored or deleted for good | Admin + manager, once no day is running |
| `/shoots/[id]/kit` | Kit checklist for that day | Assigned camera person, admin |
| `/me` | Profile, my shoots, sign out | Everyone |
| `/people` | Add accounts with a password to give them, assign titles, give a new password | Admin |
| `/kit` | Inventory: add and remove kit. Removed kit comes off unfinished shoots, finished ones keep it | Admin + camera |

## Rules

- A person or a kit item can be on one shoot per day. A shoot over several days books them for all of it.
- The assigned creative, managers and admins write the proposal and attach PDFs. Everyone can open them. The assigned camera person picks the kit.
- Anyone assigned to the shoot can record its start and end, once per day. Ending the last day wraps the shoot.

Data, sign-in, history and limits: see [BACKEND.md](BACKEND.md).
