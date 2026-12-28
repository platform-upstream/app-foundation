#!/usr/bin/env bash
# The device matrix of the design lab (every test of e2e/ on every device, `pnpm test:matrix`) on a
# machine that others use too. It runs in shards: each waits for free memory and is capped, one the
# kernel killed runs again, and a second call goes on where the first one stopped. What failed runs
# once more on its own with two workers: only what fails there too fails the matrix; the rest is
# listed as unsteady.
#
#   ci/matrix.sh [playwright arguments]        e.g. ci/matrix.sh --project=iphone-402 -g Sheet
#
#   MATRIX_SHARDS   parts of the run                                    20
#   MATRIX_FREE_GB  free memory a shard waits for                        5
#   MATRIX_MAX_GB   memory a shard may take (needs a systemd user session)  8
#   MATRIX_WAIT_MIN minutes to wait for that memory before giving up    120
#   MATRIX_FRESH=1  forget the shards that are done
#   LAB_WORKERS, LAB_PORT as in playwright.config.ts
#
# Exit 0: all passed. 1: real failures. 2: could not run (memory, port, build, sources changed).
set -euo pipefail
cd "$(dirname "$0")/../examples/design-lab"
shards=${MATRIX_SHARDS:-20} free_gb=${MATRIX_FREE_GB:-5} max_gb=${MATRIX_MAX_GB:-8} wait_min=${MATRIX_WAIT_MIN:-120}
export CI=1 LAB_PORT=${LAB_PORT:-4740} LAB_WORKERS=${LAB_WORKERS:-4}
dir=$PWD/.matrix; mkdir -p "$dir"
say() { echo "matrix $(date +%H:%M): $*"; }

# One matrix per checkout: a second one would build over the pages the first one serves
if command -v flock >/dev/null; then exec 9>"$dir/lock"; flock -n 9 || { say "already running in this checkout"; exit 2; }; fi

# What the results are true for: the sources as they stand (also uncommitted) and the arguments
state() {
  { git rev-parse 'HEAD^{tree}'; git diff HEAD -- ../..; git ls-files -o --exclude-standard -z -- ../.. | xargs -0 -r sha256sum
    printf '%s\n' "$shards" "$@"; } | sha256sum | cut -c1-16
}
now=$(state "$@")
if [ "${MATRIX_FRESH:-}" = 1 ] || [ "$(cat "$dir/state" 2>/dev/null)" != "$now" ]; then
  find "$dir" -mindepth 1 -maxdepth 1 ! -name lock -exec rm -rf {} +
  echo "$now" > "$dir/state"
fi

wait_memory() {
  [ -r /proc/meminfo ] || return 0
  local told='' end=$((SECONDS + wait_min * 60))
  until [ "$(awk '/^MemAvailable/{print int($2 / 1048576)}' /proc/meminfo)" -ge "$free_gb" ]; do
    [ -n "$told" ] || { say "waiting for $free_gb GB of free memory"; told=1; }
    [ "$SECONDS" -lt "$end" ] || { say "no $free_gb GB free within $wait_min minutes; call again to go on"; exit 2; }
    sleep 10
  done
}

# Capped and first in line for the kernel's out-of-memory killer, so that no other job pays for it
capped=(nice -n 10)
if command -v systemd-run >/dev/null && systemd-run --user --scope --quiet --collect -p OOMPolicy=kill true 2>/dev/null; then
  # OOMPolicy: the whole shard ends, not one browser of it (that would look like failed tests)
  capped=(systemd-run --user --scope --quiet --collect -p OOMPolicy=kill -p "MemoryMax=${max_gb}G" -p MemorySwapMax=1G nice -n 10)
fi
command -v choom >/dev/null && capped+=(choom -n 900 --)

# run <name> <workers> <arguments>: 0 passed, 1 tests failed. Killed (no line with a result): again
run() {
  local name=$1 workers=$2 code; shift 2
  for _ in 1 2 3 4 5; do
    wait_memory
    [ "$(state "${args[@]}")" = "$now" ] || { say "the sources changed; call again for a new run"; exit 2; }
    code=0
    LAB_WORKERS=$workers "${capped[@]}" pnpm exec playwright test --trace off --output "$dir/$name" "$@" > "$dir/$name.log" 2>&1 9>&- || code=$?
    if grep -qE '^ +[0-9]+ (passed|failed|skipped|flaky)' "$dir/$name.log" && [ "$code" -le 1 ]; then return "$code"; fi
    if [ "$code" -lt 128 ] && ! grep -q Killed "$dir/$name.log"; then tail -15 "$dir/$name.log"; say "shard $name did not run (exit $code)"; exit 2; fi
    say "shard $name was killed (exit $code), again"
  done
  say "shard $name was killed five times"; exit 2
}
result() { grep -E '^ +[0-9]+ (passed|failed|flaky|skipped|did not run)' "$1" | tr -s ' \n' ' '; }

args=("$@")
for i in $(seq "$shards"); do
  [ -e "$dir/$i.done" ] && { say "shard $i/$shards:$(result "$dir/$i.log")(from before)"; continue; }
  run "$i" "$LAB_WORKERS" --pass-with-no-tests --shard="$i/$shards" "$@" || true
  touch "$dir/$i.done"
  say "shard $i/$shards:$(result "$dir/$i.log")"
done

real=0
for i in $(seq "$shards"); do
  grep -qE '^ +[0-9]+ failed' "$dir/$i.log" || continue
  # Its own folder: Playwright reads the failed tests there and clears it for the new run
  rm -rf "$dir/$i-again"; mkdir "$dir/$i-again"; cp "$dir/$i/.last-run.json" "$dir/$i-again/"
  if run "$i-again" 2 --last-failed; then
    say "unsteady, passed on its own (shard $i):"
  else
    real=1; say "FAILED twice (shard $i, $dir/$i-again.log):"
    grep -E '^    \[' "$dir/$i-again.log" | sort -u; say "all that failed at first in shard $i:"
  fi
  grep -E '^    \[' "$dir/$i.log" | sort -u
done
if [ "$real" = 0 ]; then say "passed"; else say "failed"; fi
exit "$real"
