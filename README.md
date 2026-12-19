# ngTodo

Requires Node.js 20.19.0 or newer and a MongoDB server compatible with Mongoose 9.

Run `npm ci` to install the locked dependencies. Install the frontend dependencies
with `npx bower install` if they are not already available.

Set `MONGODB_URI` to your MongoDB connection string, including credentials when
authentication is required. Without it, the app connects to
`mongodb://127.0.0.1:27017/material-todo`. Do not commit credentials.

Run `npm start` and open `http://localhost:3000`.

Run `npm test` for the todo API regression tests. These use real Mongoose queries
with database I/O stubbed, so no running MongoDB server is required.
