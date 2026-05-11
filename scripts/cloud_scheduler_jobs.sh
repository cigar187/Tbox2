#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════════════
# TBox2 — Google Cloud Scheduler jobs (copied from live TiltBox / Axiom setup)
#
# Sources:
#   • MLB morning + scoring pipeline @ 9:00 AM Eastern — adapted from
#     ~/Documents/axiom/cloud_scheduler_setup.sh  (job: axiom-daily-pipeline,
#     cron "0 9 * * *", POST …/v1/tasks/run-daily)
#   • NHL daily pipeline @ 10:00 AM Eastern — adapted from the same file
#     (job: axiom-nhl-daily-trigger, POST …/v1/tasks/nhl/run-daily)
#   • TiltBox Brain Engine-B pre-warm (all sports incl. MLB + NHL cache) — from
#     ~/TiltBox/backend/main.py  — POST …/v1/internal/prewarm  (protected by
#     X-Internal-Token / INTERNAL_PREWARM_TOKEN)
#
# App default brain URL (read-only reference): tiltbox-brain-6xhrc7fvna-uc.a.run.app
#
# Usage:
#   cd /path/to/TBox2
#   cp .env.example .env   # then fill tokens / project IDs
#   bash scripts/cloud_scheduler_jobs.sh
#
# Env (or put in .env next to this repo):
#   AXIOM_INTERNAL_TOKEN     — required for Axiom Cloud Run jobs
#   INTERNAL_PREWARM_TOKEN   — required for Brain prewarm job (same name as TiltBox backend)
#   GCP_PROJECT              optional, default axiom-gtmvelo
#   GCP_REGION               optional, default us-central1
#   AXIOM_CLOUD_RUN_SERVICE  optional, default axiom-api
#   BRAIN_GCP_PROJECT        optional; if unset, uses GCP_PROJECT
#   BRAIN_CLOUD_RUN_SERVICE  optional, default tiltbox-brain
# ═══════════════════════════════════════════════════════════════════════════
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if [ -f "${ROOT}/.env" ]; then
  # shellcheck disable=SC2046
  export $(grep -v '^\s*#' "${ROOT}/.env" | grep -v '^\s*$' | xargs)
fi

PROJECT="${GCP_PROJECT:-axiom-gtmvelo}"
REGION="${GCP_REGION:-us-central1}"
AXIOM_SERVICE="${AXIOM_CLOUD_RUN_SERVICE:-axiom-api}"
BRAIN_PROJECT="${BRAIN_GCP_PROJECT:-$PROJECT}"
BRAIN_SERVICE="${BRAIN_CLOUD_RUN_SERVICE:-tiltbox-brain}"

: "${AXIOM_INTERNAL_TOKEN:?Set AXIOM_INTERNAL_TOKEN in .env (Axiom jobs)}"
: "${INTERNAL_PREWARM_TOKEN:?Set INTERNAL_PREWARM_TOKEN in .env (Brain prewarm — matches TiltBox backend)}"

echo ""
echo "==> Cloud Scheduler setup (TBox2)"
echo "    Axiom project/service : ${PROJECT} / ${AXIOM_SERVICE}"
echo "    Brain project/service : ${BRAIN_PROJECT} / ${BRAIN_SERVICE}"
echo "    Region                  : ${REGION}"
echo ""

echo "==> Enabling Cloud Scheduler API..."
gcloud services enable cloudscheduler.googleapis.com --project="${PROJECT}"
if [ "${BRAIN_PROJECT}" != "${PROJECT}" ]; then
  gcloud services enable cloudscheduler.googleapis.com --project="${BRAIN_PROJECT}"
fi

# ── Shared scheduler identity (per project) ───────────────────────────────────
setup_scheduler_sa_axiom() {
  local pn
  pn=$(gcloud projects describe "${PROJECT}" --format="value(projectNumber)")
  echo "${pn}-compute@developer.gserviceaccount.com"
}

setup_scheduler_sa_brain() {
  local pn
  pn=$(gcloud projects describe "${BRAIN_PROJECT}" --format="value(projectNumber)")
  echo "${pn}-compute@developer.gserviceaccount.com"
}

# ── Fetch Cloud Run base URL ────────────────────────────────────────────────
axiom_url="$(gcloud run services describe "${AXIOM_SERVICE}" \
  --project="${PROJECT}" --region="${REGION}" --format='value(status.url)')"
if [ -z "${axiom_url}" ]; then
  echo "ERROR: Cloud Run service '${AXIOM_SERVICE}' not found in ${PROJECT}/${REGION}."
  exit 1
fi

brain_url="$(gcloud run services describe "${BRAIN_SERVICE}" \
  --project="${BRAIN_PROJECT}" --region="${REGION}" --format='value(status.url)')"
if [ -z "${brain_url}" ]; then
  echo "ERROR: Cloud Run service '${BRAIN_SERVICE}' not found in ${BRAIN_PROJECT}/${REGION}."
  exit 1
fi

SCHEDULER_SA_AXIOM="$(setup_scheduler_sa_axiom)"
SCHEDULER_SA_BRAIN="$(setup_scheduler_sa_brain)"

ensure_run_invoker() {
  local svc="$1" proj="$2" sa="$3"
  gcloud run services add-iam-policy-binding "${svc}" \
    --member="serviceAccount:${sa}" \
    --role="roles/run.invoker" \
    --project="${proj}" \
    --region="${REGION}" \
    --quiet
}

echo "==> Granting Cloud Run invoker to scheduler service accounts..."
ensure_run_invoker "${AXIOM_SERVICE}" "${PROJECT}" "${SCHEDULER_SA_AXIOM}"
ensure_run_invoker "${BRAIN_SERVICE}" "${BRAIN_PROJECT}" "${SCHEDULER_SA_BRAIN}"

# ═══════════════════════════════════════════════════════════════════════════
# Job 1 — Axiom daily (MLB / full morning pipeline) @ 9:00 AM Eastern
# (Duplicated from axiom cloud_scheduler_setup.sh — cron 0 9 * * *)
# ═══════════════════════════════════════════════════════════════════════════
JOB_DAILY="tbox2-axiom-daily-9et"
ENDPOINT_DAILY="${axiom_url}/v1/tasks/run-daily"

if gcloud scheduler jobs describe "${JOB_DAILY}" --project="${PROJECT}" --location="${REGION}" &>/dev/null; then
  echo "    Replacing existing job ${JOB_DAILY}..."
  gcloud scheduler jobs delete "${JOB_DAILY}" --project="${PROJECT}" --location="${REGION}" --quiet
fi

gcloud scheduler jobs create http "${JOB_DAILY}" \
  --project="${PROJECT}" \
  --location="${REGION}" \
  --schedule="0 9 * * *" \
  --time-zone="America/New_York" \
  --uri="${ENDPOINT_DAILY}" \
  --http-method=POST \
  --message-body='{"target_date": null, "dry_run": false}' \
  --headers="Content-Type=application/json,AXIOM-INTERNAL-TOKEN=${AXIOM_INTERNAL_TOKEN}" \
  --oidc-service-account-email="${SCHEDULER_SA_AXIOM}" \
  --oidc-token-audience="${axiom_url}" \
  --attempt-deadline=300s \
  --max-retry-attempts=3 \
  --description="TBox2: Axiom daily pipeline — 9:00 AM Eastern (MLB / slate)"

echo "  ✓ ${JOB_DAILY} → ${ENDPOINT_DAILY}"

# ═══════════════════════════════════════════════════════════════════════════
# Job 2 — Axiom NHL daily @ 10:00 AM Eastern
# (Duplicated from axiom cloud_scheduler_setup.sh — cron 0 10 * * *)
# ═══════════════════════════════════════════════════════════════════════════
JOB_NHL="tbox2-axiom-nhl-daily-10et"
ENDPOINT_NHL="${axiom_url}/v1/tasks/nhl/run-daily"

if gcloud scheduler jobs describe "${JOB_NHL}" --project="${PROJECT}" --location="${REGION}" &>/dev/null; then
  gcloud scheduler jobs delete "${JOB_NHL}" --project="${PROJECT}" --location="${REGION}" --quiet
fi

gcloud scheduler jobs create http "${JOB_NHL}" \
  --project="${PROJECT}" \
  --location="${REGION}" \
  --schedule="0 10 * * *" \
  --time-zone="America/New_York" \
  --uri="${ENDPOINT_NHL}" \
  --http-method=POST \
  --message-body='{"dry_run": false, "game_date": null}' \
  --headers="Content-Type=application/json,AXIOM-INTERNAL-TOKEN=${AXIOM_INTERNAL_TOKEN}" \
  --oidc-service-account-email="${SCHEDULER_SA_AXIOM}" \
  --oidc-token-audience="${axiom_url}" \
  --attempt-deadline=600s \
  --max-retry-attempts=3 \
  --description="TBox2: NHL player pipeline — 10:00 AM Eastern"

echo "  ✓ ${JOB_NHL} → ${ENDPOINT_NHL}"

# ═══════════════════════════════════════════════════════════════════════════
# Job 3 — TiltBox Brain internal pre-warm @ 9:00 AM Eastern
# (same clock as MLB job; hits Engine B cache path from TiltBox backend)
# ═══════════════════════════════════════════════════════════════════════════
JOB_BRAIN="tbox2-brain-prewarm-9et"
ENDPOINT_BRAIN="${brain_url}/v1/internal/prewarm"

if gcloud scheduler jobs describe "${JOB_BRAIN}" --project="${BRAIN_PROJECT}" --location="${REGION}" &>/dev/null; then
  gcloud scheduler jobs delete "${JOB_BRAIN}" --project="${BRAIN_PROJECT}" --location="${REGION}" --quiet
fi

gcloud scheduler jobs create http "${JOB_BRAIN}" \
  --project="${BRAIN_PROJECT}" \
  --location="${REGION}" \
  --schedule="0 9 * * *" \
  --time-zone="America/New_York" \
  --uri="${ENDPOINT_BRAIN}" \
  --http-method=POST \
  --message-body='{}' \
  --headers="Content-Type=application/json,X-Internal-Token=${INTERNAL_PREWARM_TOKEN}" \
  --oidc-service-account-email="${SCHEDULER_SA_BRAIN}" \
  --oidc-token-audience="${brain_url}" \
  --attempt-deadline=600s \
  --max-retry-attempts=2 \
  --description="TBox2: TiltBox Brain /v1/internal/prewarm — 9:00 AM Eastern"

echo "  ✓ ${JOB_BRAIN} → ${ENDPOINT_BRAIN}"

echo ""
echo "════════════════════════════════════════════════════════════════"
echo "  Done. Jobs:"
echo "    • ${JOB_DAILY}     (Axiom MLB/daily @ 9 ET)"
echo "    • ${JOB_NHL}       (Axiom NHL @ 10 ET)"
echo "    • ${JOB_BRAIN}     (Brain prewarm @ 9 ET)"
echo "  Console:"
echo "    https://console.cloud.google.com/cloudscheduler?project=${PROJECT}"
echo "════════════════════════════════════════════════════════════════"
