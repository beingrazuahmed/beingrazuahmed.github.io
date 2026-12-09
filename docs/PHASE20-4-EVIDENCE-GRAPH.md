# Phase 20.4: Evidence-backed research graph

[Research Evidence Graph](../research-evidence-graph.html) turns the four
existing public case summaries into a navigable reference with
[evidence on each connection](../documents/research-evidence-graph-v1.json).
It works without JavaScript and is linked from Research Relationships.

The graph has 16 nodes: four projects, four methods, five articles, one
dataset, one code deposit and the portfolio owner. Its 16 directed links
describe methods, documented outputs, explicit dataset/code companions,
and the owner's position on six public bylines. The independently reconciled AI employment article is included as byline evidence only; no additional method or project relationship is inferred. Each link carries one or
more source URLs and explains what that source supports. The labels are
curated from public portfolio records, not inferred from overlapping names.

The article, cafeteria dataset v2 and forecast code v1.0.0 remain separate
DOI objects. The software deposit is not assigned the related article's
byline. Public bylines show credit, not who performed which task. No private
records, collaboration inference, access changes or hosted graph service
are included. The approved Data Hub and Ask Razu policy did not change.

The generator checks for valid endpoints, exact canonical work records
and versions, duplicated or unsupported links and presence of the local
source anchors. Browser tests verify entry from Research Relationships,
keyboard navigation, labelled evidence, narrow displays and the exact
download. Crawler and sitemap coverage beyond this one new route remains
part of 20.5.
