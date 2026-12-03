# Phase 21.1: Portfolio presentation and visitor-task baseline

The public-site sweep covers the 49 static sitemap routes at phone,
tablet, notebook, and desktop widths. The reading URLs are covered
separately by the existing Phase 20 acceptance tests. A visual review
of the homepage, Network, Projects, Contact and Finder complemented
the automated sweep. The goal was to make academic evidence and contact
paths easy to find without weakening the existing research identity.

| Scripted visitor task | Interactions from its starting page |
|---|---:|
| Home → read the academic CV | 1 |
| Home → Contact → scholarly identity | 2 |
| Publications → find the versioned cafeteria dataset DOI | 1 |
| Network → find the primary mentor's profile link | 1 |
| Resources → Data Hub → Finder → select the cafeteria dataset | 3 |

No external link, enquiry or email is submitted by these tests. The counts
describe scripted actions in Chromium, not measured user task times or an
independent usability study. The baseline uses a local copy of the release,
blocks third-party assets for consistency, and does not claim WCAG certification.

## Changes and follow-up

- Home uses a real word separator between the two name spans. Visible styling
  and the existing first-paint renderer remain intact.
- Network chapter numbers remain on one line while labels may wrap at narrow
  sizes. No profile details or chapter relationships changed.
- Resources now exposes the existing Research Data Hub destination in its
  near-top navigation. The older link and static fallback remain available.
- Existing open issues: the legacy desktop menu can start Tab in the menu
  on five landing pages; the enhanced Ask Razu view has no visible level-one
  heading; and the 16 detailed Network profiles use a generic and a named
  level-one heading. These require separate shared-renderer or Ask UI review.

The baseline includes no account changes, visitor tracking, paid services,
private data, or new scheduled checks.
