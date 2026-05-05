# Food Rescue Network

A local MERN project for coordinating food donations between donors, recipients, and admins.

## Features

- User registration and login with JWT auth
- User donation CRUD
- User food request CRUD
- Claim available donations
- Admin dashboard with CRUD for users, donations, and requests
- Local MongoDB connection for MongoDB Compass workflows
- Vite React frontend and Express/Mongoose backend

## Requirements

- Node.js and npm
- MongoDB running locally on `mongodb://127.0.0.1:27017`

MongoDB Compass is the GUI. Make sure the MongoDB server itself is running before starting this app.

## Setup

```bash
npm install
npm run seed
npm run dev
```

If MongoDB is not already running locally, start it from another terminal first:

```bash
mkdir -p mongodb-data
/opt/homebrew/bin/mongod --dbpath mongodb-data --bind_ip 127.0.0.1 --port 27017
```

Open the app at:

```text
http://127.0.0.1:5173
```

The API runs at:

```text
http://127.0.0.1:5050/api
```

In MongoDB Compass, connect to:

```text
mongodb://127.0.0.1:27017/food-rescue-network
```

## Default Local Accounts

The server automatically creates this admin if it does not exist:

```text
Email: admin@foodrescue.local
Password: admin12345
```

The seed command also creates:

```text
Email: donor@foodrescue.local
Password: user12345

Email: recipient@foodrescue.local
Password: user12345
```

## Environment

The app runs with sensible local defaults. To override them, copy `.env.example` to `.env`.
