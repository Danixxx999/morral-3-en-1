#!/usr/bin/env bash
# ============================================================
#  Sube una landing al VPS y la deja en linea.
#
#  Uso (en Git Bash, parado en la carpeta mis-landings):
#      ./subir-al-vps.sh morral
#
#  "morral" es el nombre de la carpeta dentro de subir/
#  y tambien el nombre que va a tener en el VPS.
# ============================================================
set -euo pipefail

N="${1:-}"
if [ -z "$N" ]; then
  echo "Falta el nombre. Ejemplo:  ./subir-al-vps.sh morral"
  echo
  echo "Carpetas que tienes en subir/:"
  ls -1 subir 2>/dev/null | sed 's/^/  /' || echo "  (ninguna)"
  exit 1
fi

VPS=179.236.227.115
LLAVE="$HOME/.ssh/hostinger_n7"
SSH="ssh -i $LLAVE -o BatchMode=yes root@$VPS"

if [ ! -d "subir/$N" ]; then
  echo "No encuentro la carpeta subir/$N"
  exit 1
fi
if [ ! -f "subir/$N/index.html" ]; then
  echo "En subir/$N no hay index.html. Corre primero el build."
  exit 1
fi

echo "Subiendo '$N' al VPS..."
# El .htaccess no se sube: eso es de hosting Apache, y el VPS usa nginx
$SSH "mkdir -p /opt/landings/$N/sitio && rm -rf /opt/landings/$N/sitio/*"
tar -czf - -C "subir/$N" --exclude=.htaccess . | $SSH "tar -xzf - -C /opt/landings/$N/sitio"

# Si todavia no existe el contenedor, lo crea. Si ya existe, no hace falta:
# los archivos se sirven directo de la carpeta y el cambio es inmediato.
if ! $SSH "docker inspect landing-$N" >/dev/null 2>&1; then
  echo "Es la primera vez: creando el contenedor..."
  $SSH "/opt/landings/desplegar.sh $N"
else
  echo "Actualizada."
  echo "Quedo en:  https://$N.$VPS.sslip.io"
fi
