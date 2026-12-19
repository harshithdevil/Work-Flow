# Team Name:- TEAM BYTE FORCE

# TeamFlow: Team Task Tracker

A simple, real-time task manager for student teams. Built for **HACK DAY 2026, Challenge 04**.

🔗 **Live demo:** 
https://teamflow-taskhandler.ai.studio/

## Try it in 60 seconds (no sign-up)
1. Open the live link and click **Try the demo**.
2. Open **Sample: Website Launch** and change a task's status. The progress ring updates instantly.
3. Create a task with yesterday's date. It appears as **Overdue**.
4. Open the **Assistant** (bottom right) and ask "What's overdue?"
---

## The Problem 

Student teams struggle to manage responsibilities, track deadlines and see how far a project has really come. Tasks get lost in chats, and nobody knows who is doing what.

## The Solution

TeamFlow gives a team one clear place to organize tasks, assign owners, set deadlines and watch live progress, with a home screen anyone can understand in five seconds.

## How It Works (the 6-step flow)

1. **Create a project**
2. **Add team members** by email (they need to sign up first)
3. **Create and assign tasks**
4. **Set deadlines**
5. **Update task status** (To do, Doing, Done)
6. **View overall and per-project progress**, live

## Features

- Sign in with Google, email and password
- Real-time sync: changes made by one teammate appear for everyone instantly
- Overdue detection calculated from deadlines, never stored
- Progress ring and bars calculated from live task data
- Simple home screen: greeting, progress ring, To do / Doing / Done counts, a "Needs attention" list, my tasks and my projects
- Per-user access: you only see projects you are a member of
- Responsive layout for desktop and mobile
- Ai chatbot

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React + Vite |
| Authentication | Firebase Authentication |
| Database | Cloud Firestore (real-time listeners) |
| Security | Firestore Security Rules (`firestore.rules`) |
| Built with | Google AI Studio |

## Data Model

```
users/{uid}                       displayName, email, photoURL, createdAt
projects/{projectId}              name, description, ownerId, memberIds[], createdAt
projects/{projectId}/tasks/{id}   title, description, assigneeId, deadline,
                                  status (Pending | In Progress | Completed),
                                  createdBy, createdAt
```

Overdue state and all progress percentages are derived on the client from this data.

## Run Locally

```bash
git clone https://github.com/harshithdevil/<your-repo-name>.git
cd <your-repo-name>
npm install
cp .env.example .env     # fill in your Firebase web config
npm run dev
```

## Firebase Setup

1. Create a Firebase project and register a web app.
2. **Authentication → Sign-in method:** enable Email/Password and Google.
3. **Authentication → Settings → Authorized domains:** add your deployed domain.
4. **Firestore Database:** create the database, then paste the contents of `firestore.rules` into the Rules tab and publish.
5. Put your Firebase config values in `.env`.

## Security

Firestore rules deny everything by default. Only members of a project can read or write that project's tasks, only the owner can delete a project, and task status values are validated. See [`firestore.rules`](firestore.rules).

## Team byte force 

- R. Harshith Krishna
- P. Durga Prasad
- M. Monish
- M. Sanjay

## License

MIT. See [LICENSE](LICENSE).
