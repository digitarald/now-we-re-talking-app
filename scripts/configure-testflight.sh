#!/usr/bin/env bash
# Run on the Mac holding the Apple signing files. All secrets go to GitHub via stdin.
set +x
set -euo pipefail

repo=digitarald/now-we-re-talking-app
env_name=testflight

if ! command -v gh >/dev/null || ! gh auth status --hostname github.com >/dev/null 2>&1; then
  echo "Install GitHub CLI and sign in with gh auth login, then run this again." >&2
  exit 1
fi

echo "Configuring GitHub environment $repo/$env_name for com.digitarald.nowweretalking."
read -r -p 'Apple Distribution identity (.p12), absolute path: ' identity
read -r -p 'App Store Connect provisioning profile (.mobileprovision), absolute path: ' profile
read -r -p 'App Store Connect team API key (.p8), absolute path: ' api_key
for path in "$identity" "$profile" "$api_key"; do
  if [[ ! -f "$path" || ! -r "$path" || ! -s "$path" ]]; then
    echo "File missing, empty, or unreadable: $path" >&2
    exit 1
  fi
done
read -r -p 'App Store Connect key ID: ' key_id
read -r -p 'App Store Connect issuer ID: ' issuer
read -r -s -p 'Password for the exported .p12: ' p12_password
printf '\n'
if [[ -z "$p12_password" || -z "$issuer" || -z "$key_id" ]]; then
  echo "All three signing values are required." >&2
  exit 1
fi

put_secret() {
  gh secret set "$1" --env "$env_name" --repo "$repo"
}
printf '%s' "$p12_password" | put_secret DISTRIBUTION_P12_PASSWORD
unset p12_password
base64 < "$identity" | tr -d '\r\n' | put_secret DISTRIBUTION_P12_BASE64
base64 < "$profile" | tr -d '\r\n' | put_secret APPSTORE_PROFILE_BASE64
base64 < "$api_key" | tr -d '\r\n' | put_secret ASC_KEY_P8_BASE64
printf '%s' "$key_id" | put_secret ASC_KEY_ID
printf '%s' "$issuer" | put_secret ASC_ISSUER_ID

gh workflow run ios.yml --repo "$repo" --ref main -f upload=true
echo "Started the signed TestFlight release. Follow it at https://github.com/$repo/actions/workflows/ios.yml"
