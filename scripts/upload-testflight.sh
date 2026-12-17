#!/usr/bin/env bash
set -euo pipefail
umask 077

: "${ASC_KEY_ID:?Missing App Store Connect key ID}"
: "${ASC_ISSUER_ID:?Missing App Store Connect issuer}"
: "${ASC_KEY_P8_BASE64:?Missing App Store Connect private key}"
: "${DISTRIBUTION_P12_BASE64:?Missing Apple Distribution identity}"
: "${DISTRIBUTION_P12_PASSWORD:?Missing P12 password}"
: "${APPSTORE_PROFILE_BASE64:?Missing App Store distribution profile}"
: "${RUNNER_TEMP:?Run this script on the macOS release runner}"

work=$(mktemp -d "$RUNNER_TEMP/testflight.XXXXXXXX")
keychain="$work/signing.keychain-db"
profile_path=""
cleanup() {
  security delete-keychain "$keychain" 2>/dev/null || true
  if [[ -n "$profile_path" ]]; then rm -f "$profile_path"; fi
  rm -rf "$work"
}
trap cleanup EXIT
printf '%s' "$DISTRIBUTION_P12_BASE64" | base64 -D > "$work/distribution.p12"
printf '%s' "$APPSTORE_PROFILE_BASE64" | base64 -D > "$work/profile.mobileprovision"
printf '%s' "$ASC_KEY_P8_BASE64" | base64 -D > "$work/key.p8"

security cms -D -i "$work/profile.mobileprovision" > "$work/profile.plist"
team=$(plutil -extract TeamIdentifier.0 raw "$work/profile.plist")
uuid=$(plutil -extract UUID raw "$work/profile.plist")
name=$(/usr/libexec/PlistBuddy -c 'Print :Name' "$work/profile.plist")
bundle_id=$(node -p "require('./capacitor.config.json').appId")
application_id=$(/usr/libexec/PlistBuddy -c 'Print :Entitlements:application-identifier' "$work/profile.plist")
if [[ "${application_id#*.}" != "$bundle_id" ]]; then
  echo "The provisioning profile must match $bundle_id." >&2
  exit 1
fi

password=$(openssl rand -hex 32)
security create-keychain -p "$password" "$keychain"
security set-keychain-settings -lut 3600 "$keychain"
security unlock-keychain -p "$password" "$keychain"
security import "$work/distribution.p12" -k "$keychain" -P "$DISTRIBUTION_P12_PASSWORD" -T /usr/bin/codesign -T /usr/bin/security
security set-key-partition-list -S apple-tool:,apple: -s -k "$password" "$keychain" >/dev/null
security list-keychains -d user -s "$keychain" "$HOME/Library/Keychains/login.keychain-db"
profiles="$HOME/Library/Developer/Xcode/UserData/Provisioning Profiles"
mkdir -p "$profiles"
profile_path="$profiles/$uuid.mobileprovision"
cp "$work/profile.mobileprovision" "$profile_path"

xcodebuild archive -project ios/App/App.xcodeproj -scheme App \
  -configuration Release -destination 'generic/platform=iOS' \
  -archivePath "$work/App.xcarchive" CURRENT_PROJECT_VERSION="$GITHUB_RUN_NUMBER" \
  DEVELOPMENT_TEAM="$team" CODE_SIGN_STYLE=Manual CODE_SIGN_IDENTITY="Apple Distribution" \
  PROVISIONING_PROFILE_SPECIFIER="$name"

python3 - "$work/export.plist" "$team" "$bundle_id" "$uuid" <<'PY'
import plistlib
import sys
path, team, bundle, profile = sys.argv[1:]
with open(path, 'wb') as file:
    plistlib.dump(dict(method='app-store-connect', destination='upload', teamID=team,
                       signingStyle='manual', signingCertificate='Apple Distribution',
                       manageAppVersionAndBuildNumber=False, uploadSymbols=True,
                       provisioningProfiles={bundle: profile}), file)
PY
xcodebuild -exportArchive -archivePath "$work/App.xcarchive" \
  -exportPath "$work/export" -exportOptionsPlist "$work/export.plist" \
  -authenticationKeyPath "$work/key.p8" -authenticationKeyID "$ASC_KEY_ID" \
  -authenticationKeyIssuerID "$ASC_ISSUER_ID"
