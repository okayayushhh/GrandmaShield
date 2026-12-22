# Sourced by start.sh and the optional macOS lab launcher.
# Prefer Node on PATH or in common Mac installer locations.
usable_node() {
  [ -x "$1" ] && "$1" -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)' >/dev/null 2>&1
}
for runtime in "$(command -v node || true)" /opt/homebrew/bin/node /usr/local/bin/node /usr/bin/node; do
  if usable_node "$runtime"; then return 0; fi
done

# The SHA-256 pins come from https://nodejs.org/dist/v24.24.0/SHASUMS256.txt
# Install only the binary and license into a private, versioned cache.
runtime_error() {
  echo "$1" >&2
  echo "Install Node.js LTS from https://nodejs.org/en/download and try again." >&2
  exit 1
}
os=$(uname -s)
arch=$(uname -m)
case "$os-$arch" in
  Darwin-arm64) target=darwin-arm64; digest=a729e07b7a04780eaf657544ab0a6d6c25a64a06f835cbc4caf50d9fe4126e14 ;;
  Darwin-x86_64) target=darwin-x64; digest=584e8ea7a28ae61bd74d550c23883026b6febf7c0def35588a0ff62128875272 ;;
  Linux-aarch64|Linux-arm64) target=linux-arm64; digest=b6f6681e3560e4d61ffbcd6686e25640624276f4b6b28015647bbeee0fb9a5a8 ;;
  Linux-x86_64) target=linux-x64; digest=dde10a3a9dc4b3a942ecd0aef322dd9ed3ad869eebe7988cfba8101efd6ea937 ;;
  *) runtime_error "No bundled runtime is available for this processor." ;;
esac
version=v24.24.0
name=node-$version-$target
case "$os" in
  Darwin) cache="$HOME/Library/Caches/GrandmaShield" ;;
  Linux) cache="${XDG_CACHE_HOME:-$HOME/.cache}/GrandmaShield" ;;
esac
runtime="$cache/$name/bin/node"
if usable_node "$runtime"; then return 0; fi
if [ "${GRANDMASHIELD_OFFLINE:-0}" = 1 ]; then runtime_error "Offline mode is on and Node.js 22+ is missing."; fi

(
  umask 077
  mkdir -p "$cache"
  work=$(mktemp -d "$cache/runtime.XXXXXXXX")
  trap 'rm -rf "$work"' EXIT
  archive="$work/node.tar.gz"
  url="https://nodejs.org/dist/$version/$name.tar.gz"
  echo "First launch: downloading Node.js $version from nodejs.org for this account…" >&2
  if command -v curl >/dev/null; then
    curl -q --fail --location --proto '=https' --proto-redir '=https' --connect-timeout 15 --retry 2 --progress-bar "$url" -o "$archive" || runtime_error "Download failed."
  elif command -v wget >/dev/null; then
    wget --https-only -O "$archive" "$url" || runtime_error "Download failed."
  else
    runtime_error "This computer has neither curl nor wget."
  fi
  if command -v sha256sum >/dev/null; then
    actual=$(sha256sum < "$archive")
  elif command -v shasum >/dev/null; then
    actual=$(shasum -a 256 < "$archive")
  else
    runtime_error "No SHA-256 tool was found."
  fi
  [ "${actual%% *}" = "$digest" ] || runtime_error "Download verification failed. The downloaded runtime was not run."
  tar -xzf "$archive" -C "$work" "$name/bin/node" "$name/LICENSE" || runtime_error "Could not unpack Node.js."
  usable_node "$work/$name/bin/node" || runtime_error "The runtime does not support this OS version."
  mkdir -p "$cache/$name/bin"
  mv "$work/$name/LICENSE" "$cache/$name/LICENSE"
  mv "$work/$name/bin/node" "$runtime"
)
