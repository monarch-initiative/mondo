## Mappings in MONDO

### How mappings are created in MONDO

All mappings in Mondo are created the same way:

1. Cross-references are imported from existing sources (other ontologies, external sources, see metadata on the cross references).
2. We add candidate cross-references with a basic lexical matching tool.
3. We run a Bayesian tool for alignment (https://github.com/INCATools/boomer) to determine the most likely correct mapping precision: is the cross-reference most likely to be exact, broad, narrow, or related. This tool ensures that we do not have mapping "hairballs", i.e. groups of mutually exact mappings.
4. This set becomes our set of "candidate mappings", and are merged into Mondo.
5. We rely on the community to inform us of bad mappings (i.e. we do _not_ review every single mapping manually).

Mappings are scoped as:  
- exact  
- close (somewhat similar, but not the same)  
- broad (external term is broader in scope)  
- narrow (external term is narrower in scope)  
- related (external term is in a different branch, i.e. a disease in Mondo to a phenotype in HPO)  

## Value set codes (`mondo:value_set_code`)

Some codes are used to record patients with a disease although the code does not mean that disease. This is common for ICD-10-CM: when there is no specific code for a disease, coders use the closest available one, often an "other specified" category. Such a code is not an exact mapping, and the other mapping scopes do not describe it well either, because they say how the _meanings_ of two terms relate, not how a code is _used_.

The annotation property `value_set_code` (`http://purl.obolibrary.org/obo/mondo#value_set_code`) records this second kind of link: a code from an external terminology or classification that is frequently used to record patients with the Mondo disease in electronic health records (EHRs), claims data and similar clinical data sources.

Example: ICD-10-CM has no code for Farber lipogranulomatosis ([MONDO:0009218](http://purl.obolibrary.org/obo/MONDO_0009218)). Its index sends "Farber's disease or syndrome" to E75.29 "Other sphingolipidosis", which is also used for other sphingolipidoses. E75.29 is therefore not an exact mapping of the Mondo term, but it is the code to look for when searching clinical data for patients with Farber lipogranulomatosis:

```
property_value: value_set_code "ICD10CM:E75.29" xsd:string {source="https://icd10cmtool.cdc.gov/?fy=FY2026&query=E75.29", source="https://orcid.org/0000-0002-7356-1779"}
```

### How value set codes differ from mappings

| | Mapping | Value set code |
|---|---|---|
| Recorded as | `xref` with a source of `MONDO:equivalentTo`, `MONDO:mondoIsNarrowerThanSource`, `MONDO:mondoIsBroaderThanSource` or `MONDO:relatedTo` | `property_value: value_set_code` |
| States | how the meaning of the Mondo term relates to the meaning of the external term | that the code is used to record patients with the disease, whatever the code itself means |
| Use for | data integration, merging knowledge about the same disease from several sources | building cohorts and phenotype definitions from EHR or claims data |
| Cardinality | exact mappings are meant to be one-to-one | one disease can have several codes, and many diseases can share one code |

- A code can be both an exact mapping and a value set code of the same term. The two are recorded independently.
- Never infer equivalence or subclass relations between Mondo and the external terminology from a `value_set_code` annotation.
- All `value_set_code` annotations of a term together form the value set of the disease.

### Why this is needed

- Without it, the only place to record a commonly used code is an xref, and consumers then read it as a statement about meaning. An "other specified" code recorded as an exact mapping makes every disease coded with it look equivalent to each other.
- Users who look for patients with a rare disease in clinical data need the codes that are used in practice, and for most rare diseases these are not specific codes.
- Keeping the two apart lets us review the ICD-10-CM exact mappings strictly (exact means same meaning) without losing the codes that fail that test (see [#11014](https://github.com/monarch-initiative/mondo/issues/11014)).

### How to add a value set code

1. Add `property_value: value_set_code "PREFIX:CODE" xsd:string` to the term. The value is the CURIE of the code as a string, with the same prefix as in Mondo xrefs (for example `ICD10CM:E75.29`).
2. Add the evidence as `source`: the index or tabular list of the classification, a published phenotype definition or value set, or a publication that reports the coding practice. Add your ORCID as a second `source`. Value set codes imported in bulk from a project list have the project tag as `source` instead (for example `MONDO:RAPID`).
3. Do not remove or change an existing mapping because of the new annotation. If an existing exact mapping to the same code is wrong, fix it as a separate change.

## Disclaimer

Since all terminologies are used in different contexts, mappings can never be 100% precise in all contexts. These mappings are intended for use in computational analysis and data integration and aggregation, but they are not intended to be used directly by clinicians, for example, as part of clinical rules. 
