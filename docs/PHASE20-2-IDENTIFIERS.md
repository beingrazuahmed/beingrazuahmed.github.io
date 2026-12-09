# Phase 20.2: DOI and ORCID reconciliation

Audit date: 3 December 2026. Scope: DOI and ORCID links in root public HTML and
active portfolio data and script files. The dated receipt retains only public
identifier facts needed to repeat the audit offline. It is not a live feed,
an identity authentication, or a copy of raw registry responses.

- [Crossref](https://api.crossref.org/works) and
  [DataCite](https://api.datacite.org/dois) resolved seven DOI records:
  four articles, the portfolio's versioned Mendeley dataset, the Zenodo software
  deposit, and the third-party UCI dataset cited by a project. The UCI reference
  is not a portfolio publication or a Data Hub record.
- [ORCID's public registry](https://orcid.org/) supplied public names for all
  19 linked IDs, including [Md. Razu Ahmed](https://orcid.org/0009-0001-8646-1881).
  Local bylines and Network links were checked for name concordance. Across
  five output bylines, seven author ORCID associations also appear directly
  in the deposited DOI metadata. A missing deposited ORCID is not evidence
  that the portfolio's independently linked ORCID is wrong.
- The [Data in Brief article](https://doi.org/10.1016/j.dib.2026.113262)
  and the [Mendeley dataset, version 2](https://doi.org/10.17632/fn6yhzjz83.2)
  have similar titles but are different citation objects. The deposited
  dataset DOI is not replaced by the concept DOI.
- The existing public [Zenodo code record](https://doi.org/10.5281/zenodo.23928401)
  identifies software version 1.0.0. The portfolio already had that exact DOI
  and release version in its canonical publication data, citation exports and
  reproducibility guide, but the Data Hub lost the version. Both its JSON and
  catalogue card now carry it. The preservation documents were regenerated;
  the DOI, rights, creators policy and five-record approval scope did not change.
- The Contact page exposes the same owner ORCID and research links without
  JavaScript. The enhanced contact view is unchanged.

The regression test rejects identifier drift, wrong people and invalid
check digits. It checks the current release separately from the historical
Phase 19 snapshot. Public registries were read, not edited. No schedules,
paid services, credentials, or private sources were added.

## 9 December 2026 — publication addition

The portfolio records the fifth journal article, [Perceptions of Artificial Intelligence and Its Implications for Employment in Bangladesh](https://doi.org/10.3329/ijss.v26i2.95596), with an online publication date of 6 December 2026. Its author-supplied metadata is included separately under `pendingDois` until an independent Crossref response agrees with the title, DOI, article type and ordered byline. The original 3 December receipt and all previous registry observations are retained. The strict identifier gate reports pending evidence as a failure, not a pass. No new ORCID associations are claimed to have been deposited by Crossref.
