---
layout: ../../layouts/Page.astro
title: "What is Mondo?"
eyebrow: Learn More
toc: true
intro: The Mondo Disease Ontology (Mondo) aims to harmonize disease definitions, with a particular focus on rare diseases.
---

## An Introduction to Mondo

<div class="video">
  <iframe src="https://www.youtube-nocookie.com/embed/FqeGdELNOLE" title="Mondo Disease Ontology: Introduction for Clinicians and Newcomers (video)" loading="lazy" allow="encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

[Watch "Mondo Disease Ontology: Introduction for Clinicians and Newcomers" on YouTube](https://youtu.be/FqeGdELNOLE)

[See the slides on Zenodo](https://doi.org/10.5281/zenodo.23900328)

## Why Mondo Exists

The same disease is often described in many places. Clinical coding systems such as [SNOMED CT](https://www.snomed.org/) and the [International Classification of Diseases](https://icd.who.int/en/) (ICD), genetic resources such as [Online Mendelian Inheritance in Man](https://omim.org/) (OMIM), and rare disease resources such as [Orphanet](https://www.orpha.net/) and the [Genetic and Rare Diseases Information Center](https://rarediseases.info.nih.gov/) (GARD) each describe diseases in their own way. They partly overlap and sometimes disagree, so it's hard to tell when two entries describe the same condition.

People work around this by building links between these resources, one entry at a time. That work is costly to keep up, and the links are often incomplete or inconsistent from one resource to the next. The gaps are largest for rare diseases, where understanding of a condition, and of how it should be grouped or split, keeps changing as new evidence comes in.

For clinicians and rare disease experts, this means the same patient's condition can look different depending on where you look it up, and information about it is harder to bring together.

## How Mondo Helps

Mondo brings these resources together into one disease terminology. Mondo's curators match each disease to its entries in other resources, and record a match only when both describe exactly the same condition. These are curated, validated mappings, not loose cross-references.

Because the matches are exact, information about a disease in one resource can be safely carried over to the same disease in another. This works across [OMIM](https://omim.org/), [Orphanet](https://www.orpha.net/), the [Disease Ontology](https://disease-ontology.org/), the [Experimental Factor Ontology](https://www.ebi.ac.uk/efo/) (EFO) and the cancer and tumor terms in the [National Cancer Institute Thesaurus](https://ncithesaurus.nci.nih.gov/) (NCIt).

Mondo also records which authorities consider each disease rare (see [Rare Diseases](/pages/rare-disease/)), and clinicians and domain experts help shape how diseases are classified through [Mondo workshops](/pages/workshop/).

See all the [resources Mondo integrates and aligns with](/pages/sources/).

<style>
  .video { position: relative; aspect-ratio: 16 / 9; margin: 8px 0 12px; border-radius: 8px; overflow: hidden; background: var(--teal-wash); }
  .video iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
</style>
