#!/bin/bash
# pdfs.sh OUT files... : conversion parallèle vers PDF (profils LibreOffice séparés)
out=$1; shift
for f in "$@"; do ( d=$(mktemp -d); soffice -env:UserInstallation=file://$d --headless --convert-to pdf --outdir "$out" "$f" >/dev/null 2>&1; rm -rf "$d" ) & [ $(jobs -r | wc -l) -ge 3 ] && wait -n; done; wait
