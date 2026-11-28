<div align="center">
  <img src="client/public/favicon.svg" alt="Cloud File Manager logo" width="64" height="64">
  <h1>Cloud File Manager</h1>
  <p>A full-stack file manager built with React, Node.js, PostgreSQL, and Microsoft Azure.</p>
  <p>
    <a href="https://drive.aryalswastik.com.np">Live application</a>
    ·
    <a href="https://swastik-cloud-file-api-asbndgf4btb4hjfb.eastasia-01.azurewebsites.net">Backend API</a>
  </p>
</div>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-24-339933?logo=nodedotjs&logoColor=white">
  <img alt="Azure" src="https://img.shields.io/badge/Microsoft_Azure-Cloud-0078D4?logo=microsoftazure&logoColor=white">
</p>

Cloud File Manager lets users upload and organize files, preview supported
formats, manage folders, and share files through temporary links. File contents
are stored in a private Azure Blob Storage container; PostgreSQL stores account
and file metadata.

## Screenshots

<details>
  <summary>Sign in</summary>
  <p align="center">
    <img src="docs/screenshots/login.png" alt="Cloud File Manager sign-in page" width="900">
  </p>
</details>

<details>
  <summary>File preview</summary>
  <p align="center">
    <img src="docs/screenshots/file-preview.png" alt="Read-only text file preview" width="900">
  </p>
</details>

<details>
  <summary>Folder contents</summary>
  <p align="center">
    <img src="docs/screenshots/folders.png" alt="Folder contents with preview, download, and delete actions" width="900">
  </p>
</details>

<details>
  <summary>Dashboard</summary>
  <p align="center">
    <img src="docs/screenshots/dashboard.png" alt="Cloud File Manager dashboard" width="900">
  </p>
</details>

<details>
  <summary>Administration</summary>
  <p align="center">
    <img src="docs/screenshots/admin-dashboard.png" alt="Administrator dashboard" width="900">
  </p>
</details>

## Features

- **Accounts:** registration, email verification, login, password reset, and
  password-change notifications.
- **File management:** upload, search, preview, download, rename, categorize,
  change visibility, and delete files.
- **Folders:** upload folders with nested paths, preview or download individual
  items, delete individual items, and download a folder as a ZIP archive.
- **Sharing:** create temporary sharing links using time-limited Azure Blob
  Storage shared access signatures (SAS).
- **Public files:** browse and preview files marked public while signed in.
  Public visibility does not grant permission to edit or delete another user's
  files.
- **Administration:** view system activity and manage users and files with
  administrator permissions.
- **Storage tracking:** view per-user usage against the application's 5 GB
  storage quota.

## Architecture

```mermaid
flowchart LR
    Browser[Browser: React + Vite] -->|HTTPS REST API + JWT| API[Node.js + Express]
    API --> DB[(Azure Database for PostgreSQL)]
    API --> Blob[(Azure Blob Storage<br/>private container)]
    API --> Mail[Resend]
    Browser --> Hosting[Azure Static Web Apps]
    API --> AppService[Azure App Service]
```

### Technology

| Area | Technology |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS |
| API | Node.js, Express |
| Database | PostgreSQL |
| File storage | Azure Blob Storage |
| Authentication | JWT and bcrypt |
| Transactional email | Resend |
| Hosting and deployment | Azure Static Web Apps, Azure App Service, GitHub Actions |

## Repository layout

```text
Drive/
├── client/
│   ├── src/
│   │   ├── assets/           # Frontend assets
│   │   ├── components/       # React UI components
│   │   ├── App.jsx
│   │   └── Login.jsx
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── config/
│   │   └── azure.js          # Azure Blob Storage client
│   ├── db.js                 # PostgreSQL connection pool
│   ├── db-helpers.js         # Database operations
│   ├── server.js             # Express API
│   └── package.json
├── .github/workflows/        # Azure deployment workflows
├── docs/screenshots/         # README screenshots
└── README.md
```

## Run locally

### Prerequisites

- Node.js 24.x and npm.
- A PostgreSQL database with the application's tables initialized.
- An Azure Storage account and private Blob container.
- Resend credentials and a verified sender domain to send real emails. For
  local testing, email delivery can instead be disabled as described below.

### 1. Configure and start the API

```powershell
cd server
npm ci
```

Create `server/.env` with your own values:

```env
PORT=5000
JWT_SECRET=replace_with_a_long_random_secret

PGHOST=your_postgresql_host
PGPORT=5432
PGDATABASE=your_database_name
PGUSER=your_database_user
PGPASSWORD=your_database_password

AZURE_STORAGE_CONNECTION_STRING=your_azure_storage_connection_string
AZURE_STORAGE_CONTAINER_NAME=your_private_container_name

PUBLIC_API_URL=http://localhost:5000
EMAIL_DEV_MODE=true
RESEND_API_KEY=your_resend_api_key
EMAIL_FROM="Cloud File Manager <no-reply@mail.example.com>"
```

With `EMAIL_DEV_MODE=true`, verification codes are printed in the API terminal
instead of being emailed. To send real email, set it to `false` and configure a
valid Resend API key and a sender address on a domain verified with Resend.

Start the API:

```powershell
npm start
```

The API listens on `http://localhost:5000` by default. To check PostgreSQL
connectivity, run `node test-db.js` from the `server` directory.

### 2. Configure and start the frontend

In a second terminal:

```powershell
cd client
npm ci
```

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000
```

Start Vite:

```powershell
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

> Never put server secrets in a `VITE_` variable. Vite embeds those values in
> the browser bundle.

## Useful commands

Run these from the `client` directory:

```powershell
npm run lint
npm run build
```

Run the backend from the `server` directory with `npm start`.

## API overview

All API routes are served by the backend URL. Most application routes require a
valid JWT in the `Authorization: Bearer <token>` header.

| Purpose | Example routes |
| --- | --- |
| Account access | `POST /api/auth/register`, `/api/auth/login`, `/api/auth/verify-email` |
| Password recovery | `POST /api/auth/forgot-password`, `/api/auth/reset-password` |
| File listing | `GET /api/files`, `GET /api/files/public` |
| File operations | `POST /api/upload`, `GET /api/files/:id/preview`, `GET /api/files/:id/download` |
| Folder operations | `POST /api/upload-folder`, `GET /api/folders/:id` |
| Storage usage | `GET /api/storage/usage` |

## Deployment

The project has GitHub Actions workflows for its frontend and backend:

- The frontend workflow builds `client/` and deploys its `dist/` output to
  Azure Static Web Apps.
- The backend workflow installs production dependencies in `server/` and
  deploys the API to Azure App Service.
- Pushes to the `main` branch trigger deployment. Required credentials and
  production configuration are managed through GitHub secrets and Azure App
  Service settings.

| Service | Deployment |
| --- | --- |
| Web application | [drive.aryalswastik.com.np](https://drive.aryalswastik.com.np) |
| Backend API | [Azure App Service](https://swastik-cloud-file-api-asbndgf4btb4hjfb.eastasia-01.azurewebsites.net) |
| Frontend | Azure Static Web Apps |
| Database | Azure Database for PostgreSQL |
| File storage | Azure Blob Storage |

## Security notes

- Keep the Blob Storage container private. The API controls file access and
  creates scoped, expiring SAS links for sharing.
- Keep database, storage, JWT, and Resend credentials out of source control.
  Local `.env` files and database backups are excluded by `.gitignore`.
- The PostgreSQL connection uses TLS. Configure database networking/firewall
  rules to allow the API host and your development machine as needed.
- CORS allows the local Vite origin and the production frontend origin.
- Public files are available to signed-in users through the app; they do not
  become anonymously accessible directly from Blob Storage.
- `EMAIL_DEV_MODE=true` is for local development only. Do not enable it in
  production.

## Troubleshooting

- **PostgreSQL connection timeout:** verify the server is running, the hostname
  and port are correct, and the database firewall/network allows your client.
  A timeout happens before PostgreSQL can check the password.
- **Resend rejects the sender:** verify the sender domain in Resend and make
  sure `EMAIL_FROM` uses that domain. A placeholder domain will be rejected.
- **Browser CORS error:** use the configured frontend origin or update the
  backend's CORS allowlist for your deployment domain.

## License

No license file is currently included. Do not assume the project is licensed
for reuse unless a license is added.

## Author

**Swastik Aryal** · [GitHub](https://github.com/SwastikAryal)
