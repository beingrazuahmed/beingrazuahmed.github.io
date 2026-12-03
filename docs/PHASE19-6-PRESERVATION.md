# Phase 19.6: Provenance and verification of public downloads

The [verification section](../open-reproducibility.html#verify-downloads)
publishes a versioned JSON manifest and a SHA-256 checksum list. It covers
the six local public files from the Data Hub: the approved JSON
catalogue, CSV, BibTeX, CSL-JSON, reproducibility index, and synthetic
computing report. The manifest records each file's byte count, SHA-256
and source paths, and fingerprints those canonical inputs. Five approved
external references retain their identifiers, version where applicable,
source link, permitted metadata use, and rights notes. Catalogue
stewardship is not a claim of copyright ownership.

## Preservation and limits

Keep authoritative portfolio source files and approved metadata in Git
history. Regenerate derivatives from those reviewed inputs. For other
repositories, publishers or datasets, retain the stable references and
recorded rights terms, not unauthorised mirrors. A withdrawal requires
rebuilding public derivatives after review; a checksum file cannot
erase copies already downloaded. The file list contains no private
originals and grants no broader reuse rights.

The checksums verify bytes against the reviewed list, not signatures of
the publisher, records outside the scope, or a certified independent
backup. The restoration check pulls the exact six public files from a
local Git revision into a disposable directory, verifies them, confirms
that an equal-size change and a deletion are detected, and restores the
test file. It writes nothing into the live site or private folders. A
separately stored backup or remote preservation agreement is not in
scope for this release.

For manually downloaded files, place the six files and the checksum
list together, then run:

```sh
sha256sum -c research-downloads-sha256.txt
```

For a reviewed portfolio change, regenerate the affected exports first.
Then `node scripts/phase19-6-preservation.cjs --write` produces a new
manifest and checksum file. Review the diff and use `--check`. Once the
candidate files are committed, use `--rehearse` to test restoration from
that checkout's HEAD. Neither command contacts external source sites.
