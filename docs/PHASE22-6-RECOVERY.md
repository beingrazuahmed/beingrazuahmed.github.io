# Phase 22.6: Portable backup and isolated recovery drill

The [recorded drill](../quality-artifacts/phase22-6-recovery.json) covers the
30 allowlisted files in the portfolio's public research core: canonical
text, the Data Hub and Finder exports, citations, approved reference policy,
selected views, and the evidence and tools needed to check those outputs.
The downloadable ZIP is handed to the owner outside GitHub, not published
to the portfolio. It contains the exact bytes of the recorded pre-change
release. Save a copy to an owner-controlled device to keep it accessible
without either account. This is one point-in-time copy, not a new recurring
backup service.

Excluded: Git history and account settings, third-party deposits and
publisher originals, images, CV PDFs, certificates, private work and
credentials, and the remaining website assets. The archive cannot rebuild
the entire GitHub Pages site by itself. References are preserved only as
metadata; inclusion doesn't give a new reuse license.

## Restore to a new directory

1. Retrieve the bundle and confirm its SHA-256 against the separately
   recorded fingerprint. Do not trust a fingerprint only from inside the
   same ZIP. For an older copy, review withdrawals and newer changes first.
2. Keep the original ZIP untouched. Use a clean destination that does not
   already exist. Run the repository's recovery tool from a trusted copy:

   ```bash
   python3 -I scripts/phase22-6-recovery.py restore BACKUP.zip EXPECTED_SHA256 NEW_DIRECTORY
   ```

   The command validates the exact member list and hashes before writing
   and never executes code from the archive. Treat a failed or interrupted
   restore as incomplete. Do not resume into that directory. The completion
   manifest is written last; confirm the command succeeded.
3. Only for a snapshot whose provenance you have independently verified,
   use the tool's `rehearse BACKUP.zip EXPECTED_SHA256` to reproduce the Data
   Hub, citation, and Finder/index checks. The rehearsal builds two
   disposable copies with no Git checkout and tests restoration without
   contacting GitHub or changing production.
4. A recovery candidate is not ready to publish. Compare it to the approved
   baseline and reconcile newer academic edits, withdrawals and rights
   changes. Re-run the release checks on the complete website, review the
   exact diff, then use the separately authorized guarded release procedure.
   Never replace a newer working copy or use a force push as a shortcut.

## Refresh after an approved change

Run `python3 -I scripts/phase22-6-recovery.py build REPOSITORY EXACT_COMMIT_SHA NEW_BACKUP.zip`
on a verified checkout. Verify and rehearse the resulting ZIP, record its
fingerprint independently, and hand it to the owner in the approved
destination. Review the allowlist anytime its inputs change. There is no
background sync, retention promise, storage purchase or production restore.
This drill does not establish full-site disaster recovery or a recovery
time/data-loss guarantee.
