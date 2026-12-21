# Lintara — Local Git Workflow & Checkpoint Recovery

> Local-only repository (no remote configured, nothing pushed externally).

## Branch Structure
- `main`: Clean verified baseline commits (`v0.1.0-alpha` tagged here).
- `develop`: Integration branch for approved phases.
- `feature/platform-storage-test`: Isolated Phase 1.5A storage feasibility diagnostic work.

## Excluded Sensitive / Generated Files (`.gitignore`)
- Signing material: `*.p12`, `*.pfx`, `*.cer`, `*.p7b`, `*.jks`, `*.keystore`, `*.key`, `*.pem`
- Local sensitive build config: `build-profile.json5` (use `build-profile.example.json5` as sanitized template)
- Build outputs & caches: `build/`, `entry/build/`, `.hvigor/`, `oh_modules/`, `exports/`, `*.hap`, `*.bin`
- IDE & temp files: `.idea/`, `*.log`, `*.tmp`, `*.gpx`, `*.tcx`, `*.fit`

## Checkpoint & Recovery Commands
```powershell
# Check status and branches
git status
git branch -a
git tag -n

# Inspect baseline commit
git show --stat v0.1.0-alpha

# Restore a file from the Phase 1 baseline tag
git checkout v0.1.0-alpha -- entry/src/main/js/MainAbility/pages/index/index.js

# Switch between baseline and Phase 1.5A storage test branch
git checkout main
git checkout feature/platform-storage-test
```

## External Pre-Lintara JakMaps Backup
Original JakMaps source (excluding signing credentials and build artifacts) remains preserved outside Git at:
`C:\Users\ahmad.fathoni\HERD\MAINAJA\HUAWEII_LITE_BACKUP_JAKMAPS_BASELINE`

