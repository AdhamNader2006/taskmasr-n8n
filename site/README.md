# TaskMasr site (version 2)

A small site built around the n8n workflow "TaskMasr (PostgreSQL)", which is
the file TaskMasr-PostgreSQL.workflow.json in this repository. The workflow
does the real work (AI intake, quotes, orders, payments, verification,
support). This site only signs people in and calls the workflow for them.

    site/
      backend/app.py    FastAPI: session cookie, calls to the n8n webhooks, lists from PostgreSQL
      frontend/         React pages: first page, sign-up, sign-in, intake chat, jobs, help

What works in this version: client sign-up with an email code, sign-in with an
email code (clients and freelancers), the intake chat, the list of jobs with
their offers, and the help chat. Accepting an offer, paying, the freelancer
pages and the team pages are not built yet.

## Run it on the Mac where n8n runs

You need Python 3.11 or newer and Node.js 20 or newer.

1. Get the code.

        git clone https://github.com/AdhamNader2006/taskmasr-n8n.git
        cd taskmasr-n8n/site

2. Create the settings file and fill it in. Each line is explained inside it.

        cp .env.example .env
        open -e .env

3. Install and build. This is needed once, and again after each update.

        python3 -m venv .venv
        source .venv/bin/activate
        pip install -r backend/requirements.txt
        cd frontend && npm install && npm run build && cd ..

4. Start the site.

        source .venv/bin/activate
        cd backend && uvicorn app:app --host 0.0.0.0 --port 8000

Open http://localhost:8000 on the Mac. From another computer on Tailscale, use
the Mac's Tailscale address with port 8000.

The n8n workflow must be published, and its tables must exist. To create or
update the tables, call the setup webhook once (put your secret in place of
YOUR_SECRET):

    curl -X POST http://localhost:5678/webhook/taskmasr-setup -H "X-TaskMasr-Secret: YOUR_SECRET"

## Settings (.env)

- N8N_URL: where n8n runs.
- N8N_SECRET: the value saved in the n8n credential "TaskMasr Webhook Secret".
- SESSION_SECRET: any random text of 32 characters or more.
- DATABASE_URL: the same PostgreSQL database n8n uses.
- DEV_SHOW_CODES: true shows sign-up and sign-in codes on screen while emails are off. Set it to false before launch.
- COOKIE_SECURE: set it to true once the site runs on https.

## While changing the frontend

Run the backend as in step 4, then in a second Terminal window:

    cd frontend && npm run dev

Open http://localhost:5173. The page reloads as you edit, and calls to /api go to the backend.
