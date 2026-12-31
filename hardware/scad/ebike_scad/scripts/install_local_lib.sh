#!/usr/bin/env bash
set -euo pipefail

# Idempotent installer linking ebike_scad into the local OpenSCAD library path.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LIB_SRC="$(cd "${SCRIPT_DIR}/.." && pwd)"
TARGET_DIR="${HOME}/Documents/OpenSCAD/libraries"
LINK_PATH="${TARGET_DIR}/ebike_scad"

mkdir -p "${TARGET_DIR}"

if [[ -L "${LINK_PATH}" ]]; then
    CUR="$(readlink "${LINK_PATH}")"
    if [[ "${CUR}" == "${LIB_SRC}" ]]; then
        echo "Already linked: ${LINK_PATH} -> ${LIB_SRC}"
        exit 0
    fi
    rm "${LINK_PATH}"
elif [[ -e "${LINK_PATH}" ]]; then
    echo "Refusing to overwrite non-symlink path: ${LINK_PATH}" >&2
    exit 1
fi

ln -s "${LIB_SRC}" "${LINK_PATH}"
echo "Linked: ${LINK_PATH} -> ${LIB_SRC}"
