#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="${EDUFLOW_ROOT:-$(cd "${SCRIPT_DIR}/.." && pwd)}"
ROOT_PARENT_DIR="$(cd "${ROOT_DIR}/.." && pwd)"
LOG_DIR="${DEPLOY_LOG_DIR:-${ROOT_PARENT_DIR}/logs/deploy}"
LOG_FILE="${LOG_DIR}/deploy-$(date +%Y%m%d-%H%M%S).log"
LOCK_FILE="${DEPLOY_LOCK_FILE:-/tmp/eduflow-deploy.lock}"
BRANCH="${DEPLOY_BRANCH:-main}"
STARTED_AT="$(date +%s)"
FRONTEND_STATUS="Skip"
BACKEND_STATUS="Skip"
MIGRATION_STATUS="No"
SEED_STATUS="No"
DEPLOY_STATUS="FAILED"
HEAD_SHA=""
LOCAL_STASH_REF=""

restore_local_changes() {
  local stash_selector

  [ -n "$LOCAL_STASH_REF" ] || return 0
  if git stash apply "$LOCAL_STASH_REF"; then
    stash_selector="$(git stash list --format='%H %gd' | awk -v ref="$LOCAL_STASH_REF" '$1 == ref { print $2; exit }')"
    if [ -n "$stash_selector" ]; then
      git stash drop "$stash_selector" >/dev/null || true
    fi
    log_info "Perubahan lokal yang ditunda sebelum deploy telah dipulihkan."
    LOCAL_STASH_REF=""
  else
    log_error "Perubahan lokal tidak dapat diterapkan otomatis setelah deploy. Patch tetap aman di git stash: ${LOCAL_STASH_REF}"
  fi
}

mkdir -p "$LOG_DIR"
exec > >(tee -a "$LOG_FILE") 2>&1

source "${SCRIPT_DIR}/lib/log.sh"
source "${SCRIPT_DIR}/lib/common.sh"
source "${SCRIPT_DIR}/lib/docker.sh"

print_summary() {
  local finished_at duration commit

  finished_at="$(date +%s)"
  duration="$((finished_at - STARTED_AT))"
  commit="${HEAD_SHA:-unknown}"

  if [ "$commit" != "unknown" ]; then
    commit="$(printf '%s' "$commit" | cut -c1-7)"
  fi

  cat <<SUMMARY

====================================
EduFlow Deployment

Branch      : ${BRANCH}
Commit      : ${commit}
Frontend    : ${FRONTEND_STATUS}
Backend     : ${BACKEND_STATUS}
Migration   : ${MIGRATION_STATUS}
Seed        : ${SEED_STATUS}
Duration    : ${duration}s

Status      : ${DEPLOY_STATUS}
====================================
SUMMARY
}

on_error() {
  local exit_code="$1"
  local line_no="$2"
  local failed_command="$3"

  set +e
  log_error "Deployment gagal di line ${line_no}."
  log_error "Command: ${failed_command}"
  log_error "Exit code: ${exit_code}"
  print_summary
  exit "$exit_code"
}

trap 'on_error "$?" "$LINENO" "$BASH_COMMAND"' ERR
trap restore_local_changes EXIT

require_command git
require_command docker
require_command flock
require_file "${ROOT_DIR}/docker-compose.yml"

cd "$ROOT_DIR"
acquire_lock "$LOCK_FILE"

# Docker Compose interpolation does not read service env_file values. Derive the
# Postgres init password from the existing backend DATABASE_URL so deployments
# can keep app-scoped env files without introducing a root .env.
if [ -f "${ROOT_DIR}/apps/backend/.env" ]; then
  POSTGRES_PASSWORD="$(python3 - "${ROOT_DIR}/apps/backend/.env" <<'PY'
import sys
from urllib.parse import urlparse, unquote
path = sys.argv[1]
values = {}
with open(path, encoding="utf-8") as f:
    for raw in f:
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip().strip('"').strip("'")
url = urlparse(values.get("DATABASE_URL", ""))
if not url.password:
    raise SystemExit("ERROR: DATABASE_URL in apps/backend/.env has no password.")
print(unquote(url.password))
PY
)"
  export POSTGRES_PASSWORD
fi

PREVIOUS_HEAD="$(git rev-parse HEAD)"
BASE_SHA="${DEPLOY_BASE_SHA:-$PREVIOUS_HEAD}"

log_section "Mulai deployment EduFlow"
log_info "Root: ${ROOT_DIR}"
log_info "Docker build context: ${ROOT_DIR}"
log_info "Branch target: ${BRANCH}"
log_info "Log file: ${LOG_FILE}"

log_section "Update source code"

if [ -n "$(git status --porcelain)" ]; then
  log_warn "Working tree memiliki perubahan lokal. Menyimpan sementara agar tidak menghalangi deploy."
  git status --short
  git stash push --include-untracked -m "eduflow-deploy-autostash-$(date +%Y%m%d-%H%M%S)"
  LOCAL_STASH_REF="$(git rev-parse -q --verify refs/stash 2>/dev/null || true)"
  if [ -z "$LOCAL_STASH_REF" ]; then
    log_error "Gagal mengamankan perubahan lokal. Deployment dibatalkan."
    exit 1
  fi
fi

git fetch origin "$BRANCH"

REMOTE_REF="origin/${BRANCH}"
git reset --hard "$REMOTE_REF"

HEAD_SHA="${DEPLOY_HEAD_SHA:-$(git rev-parse HEAD)}"

if is_zero_sha "$BASE_SHA" || ! git cat-file -e "${BASE_SHA}^{commit}" >/dev/null 2>&1; then
  log_warn "Base SHA tidak tersedia. Semua service akan dibuild."
  CHANGED_FILES="__BUILD_ALL__"
else
  CHANGED_FILES="$(git diff --name-only "$BASE_SHA" "$HEAD_SHA" || true)"
fi

if [ "${DEPLOY_BUILD_ALL:-0}" = "1" ]; then
  log_warn "DEPLOY_BUILD_ALL=1 aktif. Semua service aplikasi akan dibuild meskipun tidak ada diff."
  CHANGED_FILES="__BUILD_ALL__"
elif [ -z "$CHANGED_FILES" ] && { [ "${DEPLOY_RUN_MIGRATION:-0}" = "1" ] || [ "${DEPLOY_RUN_SEED:-0}" = "1" ]; }; then
  log_warn "Tidak ada diff, tetapi ada aksi paksa migration/seed."
  CHANGED_FILES="__FORCED_ACTION__"
fi

if [ -z "$CHANGED_FILES" ]; then
  log_info "Tidak ada perubahan terdeteksi. Deployment dilewati."
  DEPLOY_STATUS="SUCCESS"
  print_summary
  exit 0
fi

log_section "Deteksi perubahan"
printf '%s\n' "$CHANGED_FILES"

BUILD_FRONTEND=0
BUILD_BACKEND=0
RUN_MIGRATION=0
RUN_DEPLOY=0
START_INFRA=0

while IFS= read -r changed_file; do
  case "$changed_file" in
    __BUILD_ALL__)
      BUILD_FRONTEND=1
      BUILD_BACKEND=1
      RUN_MIGRATION=1
      START_INFRA=1
      RUN_DEPLOY=1
      ;;
    docker-compose.yml|package.json|package-lock.json|.dockerignore)
      BUILD_FRONTEND=1
      BUILD_BACKEND=1
      START_INFRA=1
      RUN_DEPLOY=1
      ;;
    __FORCED_ACTION__)
      RUN_DEPLOY=1
      ;;
    apps/frontend/*)
      BUILD_FRONTEND=1
      RUN_DEPLOY=1
      ;;
    apps/backend/prisma/migrations/*)
      BUILD_BACKEND=1
      RUN_MIGRATION=1
      START_INFRA=1
      RUN_DEPLOY=1
      ;;
    apps/backend/prisma/schema.prisma)
      BUILD_BACKEND=1
      START_INFRA=1
      RUN_DEPLOY=1
      ;;
    apps/backend/*)
      BUILD_BACKEND=1
      START_INFRA=1
      RUN_DEPLOY=1
      ;;
    packages/shared/*)
      BUILD_FRONTEND=1
      BUILD_BACKEND=1
      START_INFRA=1
      RUN_DEPLOY=1
      ;;
    scripts/*|.github/workflows/deploy.yml)
      RUN_DEPLOY=1
      ;;
    docs/*|README.md|*.md)
      log_info "Perubahan dokumentasi tidak membutuhkan build container: ${changed_file}"
      ;;
  esac
done <<< "$CHANGED_FILES"

if [ "${DEPLOY_BUILD_ALL:-0}" = "1" ]; then
  BUILD_FRONTEND=1
  BUILD_BACKEND=1
  START_INFRA=1
  RUN_DEPLOY=1
fi

if [ "${DEPLOY_RUN_MIGRATION:-0}" = "1" ] || [ "${DEPLOY_RUN_SEED:-0}" = "1" ]; then
  START_INFRA=1
  RUN_DEPLOY=1
fi

if [ "$RUN_DEPLOY" = "0" ]; then
  log_info "Perubahan tidak membutuhkan deployment container."
  DEPLOY_STATUS="SUCCESS"
  print_summary
  exit 0
fi

log_section "Validasi environment production"
bash "${SCRIPT_DIR}/validate-production-env.sh"

if [ "$START_INFRA" = "1" ]; then
  log_section "Persiapan service dasar"
  compose up -d postgres redis
  wait_for_postgres
else
  log_info "Persiapan service dasar dilewati."
fi

if [ "$BUILD_BACKEND" = "1" ] && [ "$BUILD_FRONTEND" = "1" ]; then
  log_section "Build backend dan frontend image secara paralel"
  compose build --parallel backend frontend
  BACKEND_STATUS="Built"
  FRONTEND_STATUS="Built"
elif [ "$BUILD_BACKEND" = "1" ]; then
  log_section "Build backend image"
  compose build backend
  BACKEND_STATUS="Built"
else
  log_info "Backend build dilewati."
fi

if [ "$BUILD_FRONTEND" = "1" ] && [ "$BUILD_BACKEND" = "0" ]; then
  log_section "Build frontend image"
  compose build frontend
  FRONTEND_STATUS="Built"
elif [ "$BUILD_FRONTEND" = "0" ]; then
  log_info "Frontend build dilewati."
fi

if [ "$RUN_MIGRATION" = "1" ] || [ "${DEPLOY_RUN_MIGRATION:-0}" = "1" ]; then
  log_section "Prisma migrate deploy"
  compose run --rm backend npx prisma migrate deploy --schema apps/backend/prisma/schema.prisma
  MIGRATION_STATUS="Yes"
else
  log_info "Migration dilewati."
fi

if [ "${DEPLOY_RUN_SEED:-0}" = "1" ]; then
  log_section "Prisma seed"
  compose run --rm backend npm run prisma:seed --workspace backend
  SEED_STATUS="Yes"
fi

RESTART_SERVICES=()
HEALTHCHECK_SERVICES=()

if [ "$BUILD_BACKEND" = "1" ]; then
  RESTART_SERVICES+=("backend")
  HEALTHCHECK_SERVICES+=("backend")
fi

if [ "$BUILD_FRONTEND" = "1" ]; then
  RESTART_SERVICES+=("frontend")
  HEALTHCHECK_SERVICES+=("frontend")
fi

if [ "${#RESTART_SERVICES[@]}" -eq 0 ]; then
  log_info "Tidak ada service aplikasi yang perlu direstart."
else
  log_section "Restart aplikasi"
  compose up -d --no-deps --force-recreate "${RESTART_SERVICES[@]}"
fi

log_section "Health check"
if [ "${#HEALTHCHECK_SERVICES[@]}" -eq 0 ]; then
  log_info "Health check dilewati karena tidak ada service aplikasi yang berubah."
else
  HEALTHCHECK_SERVICES="${HEALTHCHECK_SERVICES[*]}" EDUFLOW_ROOT="$ROOT_DIR" bash "${SCRIPT_DIR}/healthcheck.sh"
fi

if [ "${DEPLOY_CLEANUP:-0}" = "1" ]; then
  log_section "Cleanup Docker"
  docker builder prune -af --filter "until=168h"
  docker image prune -f --filter "until=168h"
else
  log_info "Cleanup Docker dilewati agar cache build tetap tersedia."
fi

FINISHED_AT="$(date +%s)"
DURATION="$((FINISHED_AT - STARTED_AT))"
DEPLOY_STATUS="SUCCESS"

log_info "Deployment selesai dalam ${DURATION}s."
print_summary
