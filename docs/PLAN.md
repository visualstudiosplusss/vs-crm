# Shoot planner: pages and layouts

Mobile first. Floating glass bar on phones (Home, Calendar, New project, Projects, Menu), left sidebar from 768px.

| Route | What it holds | Who |
|---|---|---|
| `/login` | Email and password from an admin | Everyone |
| `/` | The dashboard: numbers on top, then tasks, shoots and activity. Admins and managers get all projects and everyone's work. Everybody else gets only their own tasks, shoots and projects | Everyone |
| `/calendar?date=&view=` | Month, then one day as Shoots (timeline), People, Kit | Everyone; People for admin + manager |
| `/shoots?q=&status=` | Search and filter all shoots, past included | Everyone |
| `/shoots/[id]` | Details, start/end times, crew, proposal, kit | Everyone views; see rules |
| `/projects` | All projects by space, with search and archive | Everyone |
| `/projects/new`, `/projects/[id]/edit` | Name, client, space, creative, a template to start from, its steps and board columns, and what to deliver | Admin + manager |
| `/projects/[id]` | Where it is, brief, proposal, what the client said, shoots, what to deliver | Everyone views; see rules |
| `/shoots/new?project=`, `/shoots/[id]/edit` | Project, code, date, times, location, crew | Admin + manager |
| `/shoots/[id]/reschedule` | First and last day and times, with crew and kit clashes | Admin + manager, any shoot. Days already shot keep their times and only the rest moves; a wrapped shoot gets an extra day |
| Archive and delete (on `/shoots/[id]`) | Archive hides a shoot and frees its crew and kit. Archived shoots can be restored or deleted for good | Admin + manager, once no day is running |
| `/shoots/[id]/kit` | Kit checklist for that day | Assigned camera person, admin |
| `/projects/[id]/board?view=&task=` | The whole job as a board: proposal, client approval and shooting, then the stages of the edit. Also a list and a timeline of the cards | Everyone views; see rules |
| `/overview?project=` | The project timeline: timeline, progress, totals and activity, for all projects or one. Home shows the activity too: admins and managers see all of it, others only that of projects they work on | Admin + manager |
| `/team` | Everyone's open tasks, one column per person | Admin + manager |
| `/me` | Profile, my shoots, notifications, sign out | Everyone |
| `/todos` | To-dos that belong to no project. Everyone adds and ticks off their own. Managers and admins see everyone's and give them to anyone, also to names without an account | Everyone |
| Spaces | A space is a department. An admin says who is in it, from the menu or on `/people`, and anyone can be in more than one. People see only projects in their spaces and those they have work on, and managers manage only their own spaces. Managers still see who is taken elsewhere, without what for. Leave and to-dos are shared by all spaces | Everyone |
| `/report` | What each person did on a day, the shoots and tasks they had, and who was on leave. Made from the history the app already keeps | Admin |
| `/leave` | Leave in whole days, and short leave for a few hours of one day. Everyone asks for their own, and it is pending until a project manager or admin approves or declines it. What those two add themselves is approved at once. Managers and admins see everyone's and add it for anyone. The calendar shows it, and so does every place where people are picked. Someone on leave can still be booked | Everyone |
| `/spaces/[id]` | One space: how far its projects and tasks are, its tasks, projects and coming shoots. Its project managers add tasks, projects and shoots here | Everyone in the space, who see only their own tasks unless they manage |
| `/people` | Add accounts with a password to give them, assign titles, change an email, give a new password, delete accounts, make roles, add kinds of work, which each get a place on shoots | Admin |
| `/kit` | Inventory: add and remove kit. Removed kit comes off unfinished shoots, finished ones keep it | Admin + camera |

## Rules

- A person or a kit item can be on one shoot per day. A shoot over several days books them for all of it.
- The assigned creative, managers and admins write the proposal and attach PDFs. Everyone can open them. The assigned camera person picks the kit.
- Anyone assigned to the shoot can record its start and end, once per day. Ending the last day wraps the shoot.
- Everything is a project, and its setup says how it goes: steps, board columns and what can be delivered. It starts from a template, like Video production or Web development, and everything can be changed. Managers and admins add, name, order and remove steps, and save a setup as a template. A space can have its own setup for new projects. Changing a template or a space never changes projects that are there.
- The app helps with four steps: the proposal, the client's answer, shoots, and the work, which is done when all tasks are. Any others are finished by hand. The end is always last.
- Who only works in spaces without shoots sees no shoots, crew or kit.
- Shooting dates are booked after the client approves. Tasks start in the first stage. Whoever has a task, project managers and admins can move it at any time, except in and out of stages set to "Only project managers move tasks here", and a note says when shooting is not finished yet. Starting the edit gives every card nobody has to the chosen editor.
- In a stage where the client reviews, a manager writes down the answer. Approved moves the card on. Changes send it back a stage, and each line becomes a to-do.
- Managers and admins add to-dos to a card. Whoever has the card ticks them.
- The card's person adds its Drive link. The camera person or a manager adds the link of a shoot.
- Managers and admins can remove any stage but the finished one. Its tasks move to the stage before it. Proposal, Client approval and Shooting can go too, and come back when added again under Edit project. Shooting stays while there are shoots.
- Managers and admins can put the board's columns in any order. The finished stage stays last. The order of the steps is set under Edit project.
- Notifications go to the people a change concerns, and to managers and admins when they have to act, never to the one who made it.
- Managers and admins plan the tasks: who, when, priority, and the project's own stages. The last stage always means finished.
- Only the person a task is assigned to, managers and admins can move it. Everyone on the project can comment.
- Someone can have other roles besides their main one, like an editor who also films. They are then offered for that work, and get its rights. Admin and project manager can only be a main role.
- Admins can delete any account but their own. The person is signed out at once and comes off open tasks and shoots that are not finished. Finished work, comments and the history keep their name.
- Admins can make roles like Photographer or Studio lead and tick what each may do. The rules are listed in `RULES` in `lib/schedule.ts`. The standard roles keep fixed rules, and only admins handle accounts and roles.

Data, sign-in, history and limits: see [BACKEND.md](BACKEND.md).

## Design rules

- **Clear pastels with one meaning each.** Blue is under way, violet editing, amber soon or with the client, green live, free or finished, red late or urgent. Black is for actions and the current choice. Colour never stands alone: there is always a word with it.
- **White page, no grey areas.** Cards are white with a thin edge. The desktop menu is flat. Glass is for buttons, switches, the phone bar and what lies behind a window. It is clear and has no colour of its own; what is chosen is a raised piece of it. Buttons give when pressed (`press`).
- **One screen on desktop.** Home and the dashboard fit the window; a long list scrolls inside its own card.
- **Headings never look like items.** A group title is extra bold and coloured with its count in brackets, and its items are set in below it.
- **Size makes the hierarchy.** One round, heavy typeface (Nunito), everything flush left on an 8 point grid. One big title per page.
- **A card shows few facts:** name, priority, person, date, counts. To-dos and the link form open when tapped, the rest is in the card's window.
- **One page per project** with four tabs: Overview, List, Board, Timeline. What has to happen next stands above the tasks.
- **Same words everywhere:** project, shoot, task, stage, due date, kit.
- **Timelines:** project managers and admins see everybody's, and can open one person's. Everybody else sees only their own shoots and tasks.
- **High priority first**, then by due date, in every list of tasks. The board and List keep the order people put them in.
- **Say it once.** A message for a whole column stands on the column, not on every card.
- **Easy to hit and read.** Text has at least 4.5:1 contrast. Controls are at least 40px high on phones and 32px on desktop cards. Whatever can be dragged can also be moved with a button.
- **Phones keep the floating bar** with Dashboard, Calendar, New project, Projects and Menu. Menu slides a sheet up behind the bar with everything else.
- **Important words in a sentence are marked** as with a highlighter.
- **No decoration that says nothing:** no colour blobs, gradients, icons in coloured squares or filler text.
- **Charts come from packages:** `vis-timeline` for every timeline (`components/ui/time-chart.tsx`), `recharts` for the others.
