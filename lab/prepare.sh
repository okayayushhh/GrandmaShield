#!/bin/bash
# Only for the optional Apple silicon lab. Never run with sudo.
set -euo pipefail
cd "$(dirname "$0")/.."
[[ "$(uname -ms)" == 'Darwin arm64' && $EUID -ne 0 ]] || { echo 'Use an Apple silicon Mac with a regular account.'; exit 1; }
cache="$HOME/Library/Caches/GrandmaShield"
mkdir -p "$cache"
fetch() {
  local file="$cache/$1"
  if [[ ! -f "$file" ]]; then
    echo "Downloading $1 for the Linux lab…"
    curl --fail --location --proto '=https' --retry 2 "$2" -o "$file.part"
    echo "$3  $file.part" | shasum -a 256 -c -
    mv "$file.part" "$file"
  fi
  echo "$3  $file" | shasum -a 256 -c -
}
fetch runner https://github.com/crc-org/vfkit/releases/download/v0.6.4/vfkit 0ed83fc8ca7aa708598835480dba1362406aa7cd1dab3b27464eb76327d9652d
fetch kernel https://dl-cdn.alpinelinux.org/alpine/v3.22/releases/aarch64/netboot/vmlinuz-virt ebf299aa6829b15166008db24b076ac0a8b3e778c72ed66be488742aaf05d741
fetch base.tar.gz https://cdimage.ubuntu.com/ubuntu-base/releases/24.04/release/ubuntu-base-24.04.4-base-arm64.tar.gz 04207713ece899c3740823d33690441ad3a7f0ded1101aca744e2b0f37ac7ff2
fetch node.tar.xz https://nodejs.org/dist/v24.12.0/node-v24.12.0-linux-arm64.tar.xz a06d42807fb500f7459e5f3fa6cb431447352826ee6f07e14adfeec58a1b3210
chmod 755 "$cache/runner"
codesign -v "$cache/runner"
echo 'Preparing a temporary Ubuntu environment…'
work=$(mktemp -d "$cache/build.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
export COPYFILE_DISABLE=1
tar -xf "$cache/base.tar.gz" -C "$work"
chmod 755 "$work"
tar -xOf "$cache/node.tar.xz" node-v24.12.0-linux-arm64/bin/node > "$work/usr/bin/node"
cp lab/init "$work/init"
chmod 755 "$work/init" "$work/usr/bin/node"
mkdir -p "$work/project/ui"
cp -R engine lab/guest.js "$work/project/"
cp ui/rules.js "$work/project/ui/"
(cd "$work"; find . | cpio -o --format newc -R 0:0 > "$cache/initrd")
