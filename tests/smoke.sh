#!/usr/bin/env bash
set -eu
for port in 3000 3001; do
  for i in $(seq 1 60); do curl -fsS http://localhost:$port/health && break; sleep 2; done
  curl -fsS http://localhost:$port/health
 done
id="test-$(date +%s)"
curl -fsS -i -H 'Content-Type: application/json' -H "x-correlation-id: $id" -d "{\"id\":\"$id\",\"sku\":\"lamp\"}" http://localhost:3000/orders
for i in $(seq 1 30); do
 if curl -fsS http://localhost:3001/requests/$id > /tmp/inventory-result.json; then break; fi
 sleep 2
done
cat /tmp/inventory-result.json
python3 -c 'import json,sys; r=json.load(open("/tmp/inventory-result.json")); assert r["id"]==sys.argv[1] and r["correlation"]==sys.argv[1] and r["sku"]=="lamp"' "$id"
docker compose logs order inventory
