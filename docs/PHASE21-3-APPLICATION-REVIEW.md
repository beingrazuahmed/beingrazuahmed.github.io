# Phase 21.3: Evidence-linked CV and application review

The [Academic Application Centre](../cv.html#academic-application-centre)
now links a **3 December 2026** Academic CV and professional résumé, both
in PDF and editable DOCX. The current [online résumé](../ats-resume.html)
uses the same application data. The 30 November package and 18 November
premium files remain historical editions, not current downloads.

The documents distinguish four published journal articles, one versioned
dataset, one accepted or forthcoming article, and 58 completed invited
reviews. They link to the five published records, the public research
specializations, the publications page and ORCID. Named contributions
and statuses follow the existing public source data.

The application centre includes a review checklist for tailoring the
documents, checking evidence and attachments, and verifying the intended
recipient. It does not submit an application or keep recipient information.

Build the dated documents with `python3 scripts/phase21-3-build-application.py`
and update the online résumé with `node scripts/phase21-3-ats-page.cjs --write`.
The checks verify each deployed file against its manifest, extract the
dated claims from both formats, and confirm the live evidence links exist
as actual hyperlinks in the files. The browser suite checks the four
downloads, with and without JavaScript, and the manual review steps.
No automatic submissions, paid service, or private data were added.
