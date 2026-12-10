# Hotel Daily Business Ledger

A simple daily business ledger for Nakshatra Hotel. Record the items sold each day, see the total automatically, and review business trends by week or month.

## Features

- Create one business record per date.
- Add as many item and amount rows as needed.
- Calculate each day's total automatically.
- Reopen and edit a saved date.
- View weekly and monthly business totals and a daily trend chart.
- Store daily records in MongoDB Atlas through a Node.js API.

## Technology

- Frontend: HTML, CSS, JavaScript, and Vite.
- Backend: Node.js, Express, and Mongoose.
- Database: MongoDB Atlas.

## Project structure

```text
nakshatra-hotel/
├── index.html
├── src/
│   └── main.js
└── server/
    ├── server.js
    ├── package.json
    └── .env       # local database connection; do not commit
```

## Requirements

- Node.js and npm.
- A MongoDB Atlas cluster, a database user, and your current development IP on the Atlas IP access list.

## Run locally on Windows

Keep the frontend and backend running in two separate VS Code terminals.

### 1. Start the frontend

From the project root:

```powershell
npm.cmd install
npm.cmd run dev
```

Open the local Vite address shown in the terminal, usually `http://localhost:5173`.

### 2. Configure and start the backend

Create `server/.env` with your own Atlas connection string:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<database-user>:<password>@<cluster-host>/nakshatra?authSource=admin
```

Replace the placeholders with your Atlas database user's credentials and the cluster host. Keep this file private; never commit it or paste it into chat.

In a second terminal:

```powershell
Set-Location .\server
npm.cmd install
node server.js
```

When the backend starts successfully, it prints `MongoDB connected` and `Nakshatra API listening on http://localhost:5000`.

### 3. Check the connection

Open `http://localhost:5000/api/health`. A connected service returns:

```json
{
  "server": "running",
  "database": "connected"
}
```

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Show API and database connection status. |
| `GET` | `/api/entries` | Return saved daily records. |
| `PUT` | `/api/entries/:date` | Create or update a record for a date. |

A daily record stores a date and an array of item names and amounts:

```json
{
  "items": [
    { "name": "Phone pay", "amount": 12250 },
    { "name": "Egg", "amount": 5000 }
  ]
}
```

The dashboard calculates totals and chart data from the saved items.

## GitHub and deployment notes

- `.env` files are excluded by `.gitignore`. Keep your Atlas connection string out of GitHub.
- If a database password has already been committed or shared, rotate it in Atlas.
- This is a learning project. Before exposing it publicly, add sign-in and restrict API access; the current API is intended for local development.
- MongoDB Atlas access must allow the backend's network address. For local development, this is your current public IP; after deployment, configure access for the hosted backend.

## Project status

The local frontend, API, and MongoDB connection are implemented. Public hosting and phone installation are not configured yet.
