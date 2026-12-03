# Phase 20.6: Explainable public research discovery

[Public Research Finder](../research-discovery.html), linked from the
Research Data Hub, lets a visitor search the same five approved records.
It bridges selected English, Bangla and Banglish phrases with a small
reviewed vocabulary. A DOI lookup is exact. A topic query explains why
each result matched; unknown or incompatible terms produce a no-match
message rather than an invented result.

For example, **খাবারের ছবি** shows the article and the versioned dataset,
while **khabarer chobi dataset** locates just the dataset. The cafeteria
article/dataset and forecasting article/code are evidence-backed companion
pairs from the public evidence graph. The Finder does not infer that a
paper and dataset with similar titles are interchangeable.

The public, versioned [JSON export](../documents/research-discovery-v1.json)
contains the same reference records, controlled vocabulary and companion
evidence links. It is a static read-only file, not a hosted query API.
All five cards and download links are available without JavaScript.
With JavaScript, searching stays in the browser and makes no requests,
changes no URL parameters and writes no local or session storage.

This does not add a model, vector index, training data, external provider,
schedule, or new record to Ask Razu. Public full texts, data and code
are not mirrored. Automatic checks cover language examples, exact DOI
and abstention cases, matching companion evidence, keyboard access,
no-JavaScript fallback and the exact downloaded bytes.
