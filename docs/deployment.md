# Deployment

Dokumen terkait:

- Infrastruktur production: `docs/infrastructure.md`
- Backup dan restore: `docs/backup-recovery.md`
- Changelog operasional: `docs/changelog.md`

## Pengembangan Lokal

```bash
cp .env.example .env
# Untuk lokal saja, edit root .env agar password DATABASE_URL sama dengan POSTGRES_PASSWORD.
# Contoh lokal: DATABASE_URL=postgresql://eduflow:eduflow@postgres:5432/eduflow?schema=public dan POSTGRES_PASSWORD=eduflow.
# Isi juga JWT_SECRET, DEFAULT_USER_PASSWORD, ROOT_EMAIL, ROOT_PASSWORD, FRONTEND_URL, FRONTEND_ALLOWED_ORIGINS.
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env.local
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d postgres redis
npm install
XDG_CACHE_HOME=/tmp/eduflow-cache npm run prisma:generate --workspace backend
npm run dev:backend
npm run dev:frontend
```

Setelah reset volume atau deploy database baru, tunggu PostgreSQL siap sebelum menjalankan migration. Status `Started` pada Docker belum berarti database sudah menerima koneksi.

```bash
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d postgres redis
until docker compose exec -T postgres pg_isready -U eduflow -d eduflow; do sleep 2; done
docker compose run --rm backend npx prisma migrate deploy --schema apps/backend/prisma/schema.prisma
```

Jika service `backend` dijalankan melalui Compose, pastikan backend baru dimulai setelah migration selesai atau setelah PostgreSQL berstatus healthy.

## Service

- Frontend: aplikasi Next.js.
- Backend: API NestJS dan host worker.
- PostgreSQL: penyimpanan data permanen.
- Redis: BullMQ, cache, dan state sementara.

Konfigurasi service lokal berada di `infra/`.

Deployment production wajib menyediakan environment variable secara aman dan menjalankan migration Prisma sebelum backend dimulai.

## Asset Web Dan PWA

- Logo sekolah utama berada di `apps/frontend/public/logo_sekolah.webp`.
- Icon web dan icon aplikasi/PWA memakai turunan PNG `apps/frontend/public/logo_sekolah.png`.
- Metadata Next.js (`apps/frontend/app/layout.tsx`) dan manifest PWA (`apps/frontend/app/manifest.ts`) wajib menunjuk ke logo sekolah agar favicon, apple icon, dan installable app icon konsisten.
- Jika logo sekolah diganti, buat ulang `logo_sekolah.png` dari sumber logo terbaru dan pastikan ukurannya tetap persegi.

## Kebijakan Timezone

- PostgreSQL memakai session timezone Asia/Jakarta melalui konfigurasi service Compose.
- Semua kolom DateTime Prisma yang menyimpan instant memakai @db.Timestamptz(3). Nilai disimpan sebagai instant; jangan menambahkan offset WIB pada timestamp sebelum menyimpannya.
- Migration `20261117110000_standardize_timestamps_to_timestamptz` mengonversi nilai timestamp lama dengan interpretasi UTC agar instant historis tetap sama, sekaligus menormalkan batas awal/akhir tahun ajaran dan semester ke WIB. Migration berjalan transaksional dan tabel snapshot guru lama hanya diproses jika tabel tersebut tersedia.
- `SCHOOL_TIMEZONE_OFFSET_MINUTES` dipakai backend untuk menghitung batas hari sekolah; default `420` (WIB/UTC+7). Nilainya berupa offset bilangan bulat dalam menit pada rentang UTC−12 sampai UTC+14. Nilai kosong atau tidak valid kembali menggunakan default WIB, sedangkan `0` tetap sah untuk UTC. Parsing dilakukan melalui helper bersama agar agenda, presensi, jurnal, audit, laporan, portal, reminder worker, dan seed UAT memakai aturan yang sama. API tetap mengirim timestamp ISO-8601, sedangkan frontend memformat tanggal/waktu secara eksplisit menggunakan Asia/Jakarta.
- Kolom @db.Date tetap dipakai untuk tanggal kalender murni; jangan mengubahnya menjadi timestamp.
- Jangan mengubah file .env production sebagai bagian dari perubahan kode. Pengaturan timezone database berada di docker-compose.yml.

## Environment Variable

### Docker Compose staging/production

Buat `apps/backend/.env` dan `apps/frontend/.env.local` dari template masing-masing, lalu isi semua placeholder dengan nilai unik dan kuat. Repository tidak memerlukan file root `.env`. Saat deployment, `scripts/deploy.sh` membaca password dari `DATABASE_URL` di `apps/backend/.env`, mengekspornya sebagai `POSTGRES_PASSWORD`, lalu meneruskannya secara eksplisit ke container PostgreSQL. Jangan commit file environment.

Compose utama hanya bind frontend `127.0.0.1:3000` dan backend `127.0.0.1:3001` ke loopback host untuk Cloudflare Tunnel/health check. PostgreSQL dan Redis tidak mem-publish port host. Jangan mengubah bind menjadi `0.0.0.0` tanpa kebutuhan yang ditinjau khusus.

Sebelum deployment yang mengubah aplikasi/container, `scripts/deploy.sh` menjalankan `scripts/validate-production-env.sh`. Preflight menolak placeholder/default secret, secret yang terlalu pendek, URL frontend non-HTTPS/wildcard, serta password `DATABASE_URL` yang tidak sama dengan `POSTGRES_PASSWORD`. Jalankan validasi secara manual setelah mengisi `.env`:

```bash
bash scripts/validate-production-env.sh
```

Pada server yang sudah punya volume PostgreSQL, isi `POSTGRES_PASSWORD` dengan password role yang benar-benar aktif sampai rotasi terencana dilakukan; mengubah variabel Compose saja tidak mengubah password di dalam database.

- Backend NestJS memakai `apps/backend/.env` untuk konfigurasi/secret tambahan seperti R2 dan Telegram.
- Frontend Next.js memakai `apps/frontend/.env.local`.
- Docker Compose membaca `apps/backend/.env` hanya sebagai `env_file` untuk backend. PostgreSQL tidak menerima seluruh environment backend; hanya `POSTGRES_DB`, `POSTGRES_USER`, dan `POSTGRES_PASSWORD` yang diteruskan. Nilai koneksi container seperti `DATABASE_URL`, `REDIS_HOST`, `REDIS_PORT`, `FRONTEND_URL`, dan `FRONTEND_ALLOWED_ORIGINS` dioverride oleh blok `environment` compose agar container memakai hostname Docker seperti `postgres` dan `redis`, bukan `localhost` dari konfigurasi lokal.
- Frontend wajib mengisi `NEXT_PUBLIC_API_URL`; runtime frontend tidak menyediakan fallback ke `localhost:3001` agar production tidak salah target backend.
- Jika frontend memakai proxy `/api/backend`, `BACKEND_INTERNAL_API_URL` juga wajib diisi dan tidak memiliki fallback localhost.
- Pola Docker/VPS satu stack: `NEXT_PUBLIC_API_URL=/api/backend` dan `BACKEND_INTERNAL_API_URL=http://backend:3001/api`.
- Pola frontend dan backend terpisah: `NEXT_PUBLIC_API_URL=https://domain-backend/api`; `BACKEND_INTERNAL_API_URL` tidak diperlukan selama proxy `/api/backend` tidak dipakai.

## Docker Compose Pola 1

Pola satu stack Docker/VPS menggunakan service `frontend` sebagai pintu masuk browser dan route proxy Next.js `/api/backend` untuk meneruskan request ke service `backend` di network Docker.

Compose utama tidak mengekspos port PostgreSQL dan Redis ke host agar aman untuk VPS dan tidak bentrok dengan service host. Untuk development lokal yang menjalankan backend di luar container, gunakan `docker-compose.local.yml`.

Environment minimal:

```env
NEXT_PUBLIC_API_URL=/api/backend
BACKEND_INTERNAL_API_URL=http://backend:3001/api
DATABASE_URL=postgresql://eduflow:eduflow@postgres:5432/eduflow?schema=public
REDIS_HOST=redis
REDIS_PORT=6379
JWT_SECRET=ganti-dengan-secret-production
FRONTEND_URL=https://domain-frontend-atau-ip-server
FRONTEND_ALLOWED_ORIGINS=https://domain-frontend-atau-ip-server
SCHOOL_TIMEZONE_OFFSET_MINUTES=420
TELEGRAM_BOT_USERNAME=nama_bot
TELEGRAM_BOT_TOKEN=token_dari_botfather
TELEGRAM_WEBHOOK_SECRET=secret-random
TELEGRAM_WEBHOOK_URL=https://domain-backend-atau-frontend/api/auth/telegram/webhook
```

PostgreSQL menggunakan session timezone `Asia/Jakarta`, sedangkan container backend dan frontend memakai `TZ=Asia/Jakarta`. Kolom waktu aplikasi disimpan sebagai `TIMESTAMPTZ(3)` (instant), dan tanggal kalender murni tetap `DATE`. Format serta batas hari aplikasi harus menggunakan zona `Asia/Jakarta`; jangan menambahkan offset manual pada timestamp yang sudah memiliki timezone.

`NEXT_PUBLIC_API_URL` masuk ke bundle frontend saat image dibuild. Jika nilainya berubah, rebuild image frontend:

```bash
docker compose build frontend
docker compose up -d
```

Urutan deploy database baru:

```bash
docker compose up -d postgres redis
until docker compose exec -T postgres pg_isready -U eduflow -d eduflow; do sleep 2; done
docker compose run --rm backend npx prisma migrate deploy --schema apps/backend/prisma/schema.prisma
docker compose run --rm backend npm run prisma:seed --workspace backend
docker compose up -d backend frontend
```

## CI/CD V1

Deployment production dijalankan oleh GitHub Actions self-hosted runner melalui:

```text
.github/workflows/deploy.yml
```

Workflow melakukan checkout untuk membaca workflow terbaru, lalu menjalankan deploy dari repository production:

```bash
cd "${EDUFLOW_DEPLOY_PATH:-/srv/eduflow/app}"
bash ./scripts/deploy.sh
```

Direktori production default adalah `/srv/eduflow/app`. Jika path server berbeda, ubah `EDUFLOW_DEPLOY_PATH` di `.github/workflows/deploy.yml`.

Docker wajib selalu build dari:

```text
/srv/eduflow/app
```

atau dari path yang diset melalui `EDUFLOW_DEPLOY_PATH`. Docker tidak boleh build dari `$GITHUB_WORKSPACE`, karena folder itu hanya checkout sementara milik runner.

Script deployment melakukan:

- lock deployment agar tidak ada dua proses bersamaan,
- `git fetch` dan sinkronisasi worktree production ke `origin/main`,
- gagal jika repository production memiliki perubahan lokal,
- deteksi perubahan berbasis Git diff,
- build image `frontend` dan/atau `backend` sesuai perubahan,
- restart hanya service aplikasi yang berubah dengan `docker compose up -d --no-deps`,
- melewati persiapan PostgreSQL/Redis untuk perubahan frontend-only,
- menjalankan `npx prisma migrate deploy --schema apps/backend/prisma/schema.prisma` ketika schema atau migration berubah,
- health check container dan HTTP ringan,
- cleanup image Docker tidak terpakai yang berumur lebih dari 72 jam,
- logging ke `/srv/eduflow/logs/deploy/`.
- menampilkan 200 baris terakhir log deployment di GitHub Actions jika deploy gagal.

Workflow `CI` berjalan pada pull request ke `main` dan push ke `main`, melakukan validasi Prisma serta build backend dan frontend. Alur ini belum menggantikan authenticated UAT di staging; jangan merge bila UAT browser belum selesai. Model deploy production sengaja dibuat sederhana agar self-hosted runner tidak terlalu lama menahan job.

Untuk memindahkan data demo dari lokal ke Debian tanpa akun root lokal, gunakan prosedur `Transfer Data Demo Tanpa Root` pada `docs/backup-recovery.md`. Proses ini dilakukan manual dan terpisah dari workflow deploy karena menimpa database target.

Variabel opsional:

```env
DEPLOY_BUILD_ALL=1
DEPLOY_RUN_MIGRATION=1
DEPLOY_RUN_SEED=1
DEPLOY_LOG_DIR=/srv/eduflow/logs/deploy
FRONTEND_HEALTH_URL=http://localhost:3000/api/health
BACKEND_HEALTH_URL=http://localhost:3001/health
HTTP_HEALTH_RETRIES=12
HTTP_HEALTH_SLEEP_SECONDS=5
```

Untuk server Debian dengan Cloudflare Tunnel, `FRONTEND_HEALTH_URL` dapat diarahkan ke domain public jika tunnel sudah stabil. Untuk validasi internal server, gunakan default localhost.

Frontend menyediakan endpoint health ringan:

```http
GET /api/health
```

Response:

```json
{ "status": "ok" }
```
