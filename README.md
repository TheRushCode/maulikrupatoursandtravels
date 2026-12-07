# MauliToursAndTravels

A React and TypeScript travel site with an Express API on Node.js and MongoDB persistence through Mongoose. Customers can estimate fares and submit trip inquiries. The owner console manages inquiries, fleet rates and calendar blocks. New inquiries hold the vehicle for 30 minutes. Confirming a hold reserves the selected inclusive travel dates.

## Run locally on Windows

Use Node.js 24 and npm. Run the following in PowerShell from the project root.

1. Install dependencies for both parts of the project.

   ```powershell
   npm.cmd ci
   npm.cmd --prefix server ci
   ```

2. Configure the backend. This project reads `server/.env` regardless of the launch directory. For a new checkout, copy the template only if that file is missing.

   ```powershell
   if (!(Test-Path server/.env)) { Copy-Item server/.env.example server/.env }
   ```

   Set `MONGO_URI`, `ADMIN_PASSWORD` and `JWT_SECRET` in that file. Use a unique owner password. Generate a signing secret locally and copy the result into `JWT_SECRET`.

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

   **Local MongoDB.** Use a MongoDB replica set for transactional booking writes. For a local single-member replica set, start mongod with --replSet rs0 and initialize it once with rs.initiate() in mongosh. Connect using `mongodb://127.0.0.1:27017/sahyadri_travels`. If MongoDB is installed as a Windows service, check it with `Get-Service MongoDB` and start it with `Start-Service MongoDB` in an administrator terminal if stopped. Run `npm run seed:demo` explicitly to populate an empty development fleet.

   **MongoDB Atlas.** Create a cluster and a database user with read/write access to the application database. Add the API host's public IP to the project IP access list. Choose **Connect → Drivers → Node.js**, copy the connection string into `MONGO_URI`, replace the credentials, and put `sahyadri_travels` in the database path before the query string. Percent-encode reserved characters in credentials. [Atlas connection guide](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/)

3. Start the API in the first terminal.

   ```powershell
   npm.cmd --prefix server run dev
   ```

4. Start the React development server in a second terminal from the same project root.

   ```powershell
   npm.cmd run dev
   ```

   Open [the website](http://localhost:3000). The development server forwards `/api` requests to port 5000. Open [API readiness](http://localhost:5000/api/health) to check for `{"status":"ready"}`. Open the owner console from the site footer and sign in using `ADMIN_PASSWORD`.

## Verify changes

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd --prefix server test
npm.cmd run test:e2e
```

The lint command runs TypeScript checking. The integration test requires `mongod` on PATH. It starts a temporary local database and API on unused ports and removes its test data afterward. It covers fare validation, booking submission, admin authentication, status updates, calendar privacy and maintenance availability.

## Production

Build the frontend with `npm.cmd run build` and start Express with `npm.cmd --prefix server start`. Deploy the generated `dist` directory beside `server`. Express serves the website and API on the same origin using `PORT` (default 5000). Set the backend secrets through the hosting provider and enable HTTPS. Review the business contact details in `src/config/businessConfig.ts` before taking real inquiries.

For separate frontend and API hosts, set `VITE_API_URL=https://your-api.example/api` **before building** the frontend and set `CLIENT_ORIGIN=https://your-site.example` on the API. Keep database credentials and the JWT secret exclusively on the server.

## Connection troubleshooting

- If the API exits before listening, check the three required server settings, start the local MongoDB service or verify the Atlas database user and network access.
- If the frontend shows sample estimates or cannot reach the service, open the API readiness endpoint directly. Check the development proxy port or the production API origin.
- If Atlas returns an authentication error, verify the database username and password in the connection string. Reset the database user's password in Atlas if needed, update the backend setting and restart the API.
- If the owner session expires, sign in again. Changing `JWT_SECRET` invalidates existing sessions.

The browser test builds the frontend and exercises guest booking, owner confirmation and guest tracking using isolated MongoDB and two independent browser sessions. Install the server development dependencies and have mongod on PATH. It uses installed Microsoft Edge by default. Set BROWSER_CHANNEL=chrome to use installed Google Chrome.
