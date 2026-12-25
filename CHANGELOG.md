# Changelog

Unofficial test builds of this fork for openHAB 5.3.0.

## v5.3.0-test3 (2026-12-25)

### Fixed
- Album art: a slow download of the previous track could overwrite the cover of the current one.
- Album art: a failed download was never tried again. It is now tried up to three times.
- Album art: covers larger than 500 KB were not shown. The limit is now 2 MB.
- Album art: the cover was not sent again after the player thing was re-initialized.

### Added
- Two unit tests for the album art download (162 tests in total).

## v5.3.0-test2 (2026-12-25)

### Added
- Main UI player widget and two rules in `openhab-ui/`: search, playlists and queue.
- The binding jar is unchanged.

## v5.3.0-test (2026-12-23)

- First build for openHAB 5.3.0, from the upstream pull request by Dan Cunningham (commit `a8c5d84`).
