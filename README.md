<p align="center">
  <img src="docs/assets/logo.svg" alt="CloudKeep logo" width="88" height="88">
</p>

<h1 align="center">CloudKeep</h1>

<p align="center">Bring your own storage. Keep your files in one workspace.</p>

<p align="center">
  <a href="backend/requirements.txt"><img src="https://img.shields.io/badge/Django-6.0-092E20?logo=django&amp;logoColor=white" alt="Django 6.0"></a>
  <a href="frontend/package.json"><img src="https://img.shields.io/badge/React-19-149ECA?logo=react&amp;logoColor=white" alt="React 19"></a>
</p>


CloudKeep connects **Cloudflare R2 and MinIO** buckets to one file workspace. Django stores metadata in PostgreSQL; presigned URLs transfer file contents directly between the client and storage.

## What works

| Web app | API |
| --- | --- |
| Registration and login | JWT authentication |
| Storage connections and connection tests | Encrypted credentials, user-scoped access |
| Folder navigation and breadcrumbs | Nested folder management |
| File search, sorting, and pagination | Upload, download, rename, move, and delete |

**Next:** drag-and-drop uploads and file actions in the web app. The browser currently shows files recorded through CloudKeep; existing bucket objects are not imported automatically.

## Run locally

Requires **Python 3.12+**, **Node 22.13+ (22.x) or 24**, PostgreSQL, and an existing R2 or MinIO bucket.

```bash
git clone https://github.com/csr4422/CloudKeep.git
cd CloudKeep
```

### Backend

Create a PostgreSQL role and database. On Linux with a `postgres` system user:

```bash
sudo -u postgres createuser --pwprompt cloudkeep
sudo -u postgres createdb --owner=cloudkeep cloudkeep
```

Install dependencies and generate the two keys:

```bash
cd backend
python3 -m venv keeper
source keeper/bin/activate
python -m pip install -r requirements.txt
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

Create `backend/.env`, replacing the placeholders:

```dotenv
SECRET_KEY=your-generated-django-secret
FIELD_ENCRYPTION_KEY=your-generated-fernet-key
DEBUG=True
DB_NAME=cloudkeep
DB_USER=cloudkeep
DB_PASSWORD=your-database-password
DB_HOST=localhost
DB_PORT=5432
```

Keep `.env` private and back up the encryption key; saved storage credentials depend on it.

From `backend/`:

```bash
python manage.py migrate
python manage.py runserver
```

### Frontend

In another terminal, from the repository root:

```bash
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173**, register, and connect a bucket under **Storage accounts**. R2 needs an account ID; MinIO needs an endpoint URL. Select **Browse files** from the workspace.

<details>
<summary>Configuration and local helpers</summary>

- The API defaults to `http://localhost:8000`. Override it with `VITE_API_URL` in `frontend/.env.local`, without an `/api` suffix.
- Backend `ALLOWED_HOSTS` defaults to `localhost,127.0.0.1`; `CORS_ALLOWED_ORIGINS` allows both on port `5173`.
- Browser transfers require storage CORS allowing your frontend origin, `PUT`, `GET`, and `Content-Type`. The storage endpoint must be reachable by the backend and browser.
- `bash start.sh` starts host PostgreSQL, an existing Docker container named `minio` on port `9000`, and Django using `backend/keeper`. Start the frontend separately.
- `bash stop.sh` stops MinIO **and host PostgreSQL**. These helpers require Linux, `systemctl`, `sudo`, Docker, `pg_isready`, and `curl`.

These commands run development servers.

</details>

<details>
<summary>API essentials</summary>

Use `Authorization: Bearer <access-token>`. Run `source token.sh` in Bash to sign in and export `TOKEN`.

| Route | Purpose |
| --- | --- |
| `/api/auth/` | `register/`, `login/`, `refresh/` |
| `/api/storage-accounts/` | Connections and `<id>/test_connection/` |
| `/api/files/folders/` | Folder management |
| `/api/files/files/` | File listing and `<id>/` actions |
| `/api/files/upload-url/` | Presigned upload URL |
| `/api/files/complete/` | Verify and record an upload |
| `/api/files/<id>/download-url/` | Presigned download URL |

Upload in three steps: request a URL with `storage_account`, `name`, `content_type`, and optional `folder`; PUT the bytes using the **exact returned content type**; then submit the same metadata plus `object_key` to `complete/`. URLs expire after one hour.

File lists support `storage_account`, `folder`, `search`, `ordering`, and `page`. Use `folder=root` for top-level files. File PATCH accepts only `name` and `folder`.

</details>

## Development

React 19 · Vite 8 · Tailwind CSS 4 · shadcn/ui · Django 6 · Django REST Framework · PostgreSQL · boto3

```bash
# From backend/, with the virtual environment active
python manage.py test

# From frontend/
npm run lint
npm run build
```

Backend tests mock storage providers and require PostgreSQL with permission to create a test database. See [AGENTS.md](AGENTS.md) for conventions. Report bugs or propose changes in [Issues](https://github.com/csr4422/CloudKeep/issues).

No license has been declared.
