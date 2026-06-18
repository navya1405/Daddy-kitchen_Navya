#!/usr/bin/env bash
#
# Lightweight CPU watchdog for the web container.
#
# Mitigation for a latent issue where the Next.js web process can wedge its
# event loop at ~100% CPU (one full core) and stop responding to all requests,
# including its healthcheck. This watchdog restarts the container only after CPU
# stays at/above a threshold for a sustained window, then waits out a cooldown
# so it can never enter a restart storm.
#
# All knobs are env-overridable so the same script serves both markets:
#   WATCH_CONTAINER  container name to watch            (default: compose-web-1)
#   CPU_THRESHOLD    percent that counts as "pinned"    (default: 90)
#   SUSTAIN_SECONDS  must stay >= threshold this long   (default: 60)
#   SAMPLE_INTERVAL  seconds between samples            (default: 10)
#   COOLDOWN_SECONDS pause after a restart             (default: 300)
#   WATCHDOG_LOG     log file                           (default: /var/log/dk-web-watchdog.log)
#
# Note: on a 2-vCPU host, docker reports up to ~200%; one wedged single-threaded
# event loop reads ~100%, so a 90% threshold catches the wedge without tripping
# on normal short SSR bursts.

set -euo pipefail

CONTAINER="${WATCH_CONTAINER:-compose-web-1}"
THRESHOLD="${CPU_THRESHOLD:-90}"
SUSTAIN_SECONDS="${SUSTAIN_SECONDS:-60}"
SAMPLE_INTERVAL="${SAMPLE_INTERVAL:-10}"
COOLDOWN_SECONDS="${COOLDOWN_SECONDS:-300}"
LOG="${WATCHDOG_LOG:-/var/log/dk-web-watchdog.log}"

need=$(( SUSTAIN_SECONDS / SAMPLE_INTERVAL ))
if [ "$need" -lt 1 ]; then need=1; fi
count=0

log() { echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) $*" >> "$LOG"; }

log "watchdog started: container=$CONTAINER threshold=${THRESHOLD}% sustain=${SUSTAIN_SECONDS}s interval=${SAMPLE_INTERVAL}s cooldown=${COOLDOWN_SECONDS}s (need ${need} consecutive samples)"

while true; do
  # docker stats --no-stream blocks ~1-2s; CPUPerc looks like "97.42%".
  cpu_raw="$(docker stats --no-stream --format '{{.CPUPerc}}' "$CONTAINER" 2>/dev/null | tr -d '%')" || cpu_raw=""

  if [ -z "$cpu_raw" ]; then
    [ "$count" -ne 0 ] && log "WARN: no stats for $CONTAINER (restarting/absent?), resetting counter"
    count=0
    sleep "$SAMPLE_INTERVAL"
    continue
  fi

  cpu_int="${cpu_raw%.*}"   # integer part only
  case "$cpu_int" in (''|*[!0-9]*) cpu_int=0 ;; esac

  if [ "$cpu_int" -ge "$THRESHOLD" ]; then
    count=$(( count + 1 ))
    log "high CPU ${cpu_raw}% (${count}/${need})"
    if [ "$count" -ge "$need" ]; then
      log "ALERT: $CONTAINER pinned >=${THRESHOLD}% for ~${SUSTAIN_SECONDS}s -> restarting"
      if docker restart "$CONTAINER" >> "$LOG" 2>&1; then
        log "restart issued; cooling down ${COOLDOWN_SECONDS}s"
      else
        log "ERROR: docker restart failed"
      fi
      count=0
      sleep "$COOLDOWN_SECONDS"
    fi
  else
    [ "$count" -ne 0 ] && log "CPU back to ${cpu_raw}%, resetting counter"
    count=0
  fi

  sleep "$SAMPLE_INTERVAL"
done
