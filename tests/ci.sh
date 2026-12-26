#!/bin/bash
# الفحوص الأساسية على قاعدة تُبنى من الترحيلات والبيانات المنشورة في المستودع (بلا أي بيانات خاصة).
# يحتاج python3 build.py --deploy قبله.  bash tests/ci.sh [اسم اختبار…]
cd "$(dirname "$0")/.." || exit 1
T=("$@"); [ ${#T[@]} = 0 ] && T=(dupnames urgent launch2 launch3 updatelink dashfind council2 govlink wrongurl visitorcss)
W=$(mktemp -d); C=.ci-wrangler.toml; bad=0; P=8931
export NODE_PATH=${NODE_PATH:-$PWD/node_modules} WRANGLER_SEND_METRICS=false CI=1
clean() { [ -n "$A" ] && kill -- -$A 2>/dev/null; [ -n "$B" ] && kill -- -$B 2>/dev/null; A=; B=; }
trap 'clean; rm -rf "$W" $C' EXIT
python3 - > $C <<'P'
import re
t = open('wrangler.toml', encoding='utf8').read()
print(re.sub(r'\[build\]\ncommand = .*\n', '', t))
P
python3 tools/test_db.py $W/db.sqlite || exit 1
npx wrangler d1 execute asir-council --local --config $C --persist-to $W/base --command 'SELECT 1' > $W/log 2>&1 || { cat $W/log; exit 1; }
F=$(ls $W/base/v3/d1/miniflare-D1DatabaseObject/*.sqlite | grep -v metadata | head -1); rm -f "$F"*; cp $W/db.sqlite "$F"
serve() { cp -r $W/base $W/$1; exec setsid npx wrangler dev --config $C --port $2 --inspector-port $((P + $2 % 100 + 1000)) --persist-to $W/$1 --var ENVIRONMENT:dev --var EDITION:launch "${@:3}" > $W/$1.log 2>&1; }
for t in "${T[@]}"; do
  if grep -qE 'env\.(BASE|PUB|VIS)' tests/$t.test.cjs; then
    P=$((P + 2)); serve a$P $P --var DEV_AUTH_EMAIL:team@example.test & A=$!
    serve b$P $((P + 1)) --var SITE_MODE:public --var DEV_AUTH_EMAIL: & B=$!
    for i in $(seq 120); do curl -sf -o /dev/null 127.0.0.1:$P/ && curl -sf -o /dev/null 127.0.0.1:$((P + 1))/ && break; sleep .5; done
  fi
  BASE=http://127.0.0.1:$P PUB=http://127.0.0.1:$((P + 1)) VIS=http://127.0.0.1:$((P + 1)) timeout 560 node tests/$t.test.cjs > $W/$t.txt 2>&1; r=$?
  clean; if [ $r = 0 ]; then echo "نجح   $t"; else bad=1; echo "فشل   $t ($r)"; tail -40 $W/$t.txt; fi
done
exit $bad
