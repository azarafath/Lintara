# Lintara v0.2.1-alpha — Interaction & Event Binding Audit

## Automated Audit (`tools/audit_mvp_interactions.py`) — **PASS**
- **Registered pages**: `5` (`index`, `routes`, `sync`, `nav`, `settings`)
- **Interactive `onclick` components**: `26`
- **Resolved JS handlers**: `26/26` (`0` missing)
- **Unsupported Lite router calls (`push`/`back`)**: `0`
- **Valid navigation edges**: `9` (`0` invalid)

## HML Expression Hardening
- Replaced inline ternary / equality expressions in `show="{{ ... }}"` and `{{ ... }}` across `routes.hml` and `nav.hml` with plain boolean/string reactive properties (`showList`, `showDetail`, `showConfirm`, `showEmpty`, `showMap`, `showCtrl`, `showSummary`, `showGpsChip`, `ctrlTitle`, `pauseLabel`).
- Confirmed zero transparent full-screen overlays intercepting Home screen touch targets.
- Added immediate tap feedback (`tapHint` / `hasHint`) on Home (`Membuka navigasi...`, `Membuka rute...`, `Membuka sinkronisasi...`, `Membuka pengaturan...`, or `Halaman gagal dibuka` on exception).

