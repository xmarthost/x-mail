#!/bin/bash
# Fresh test bench with seeded mail
cd "$(dirname "$0")" && docker compose down -t 1 >/dev/null 2>&1; docker compose up -d >/dev/null 2>&1; sleep 3; docker compose exec -T php php tests/seed.php
