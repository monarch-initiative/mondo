# Temporary hotfix for https://github.com/monarch-initiative/mondo/issues/10992
# Removes three upstream axioms that make 47 classes unsatisfiable (with a DL reasoner, ELK does not report them).
# Delete each update once the upstream issue is fixed and released.

PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl: <http://www.w3.org/2002/07/owl#>
PREFIX obo: <http://purl.obolibrary.org/obo/>

# 1. https://github.com/obophenotype/uberon/issues/3839
# (part of some basement membrane) DisjointWith (part of some ependyma)
DELETE {
  ?x owl:disjointWith ?y .
  ?x ?xp ?xo .
  ?y ?yp ?yo .
}
WHERE {
  VALUES (?xf ?yf) {
    (obo:GO_0005604 obo:UBERON_0004670)
    (obo:UBERON_0004670 obo:GO_0005604)
  }
  ?x owl:disjointWith ?y ;
     owl:onProperty obo:BFO_0000050 ;
     owl:someValuesFrom ?xf ;
     ?xp ?xo .
  ?y owl:onProperty obo:BFO_0000050 ;
     owl:someValuesFrom ?yf ;
     ?yp ?yo .
  FILTER(isBlank(?x) && isBlank(?y))
} ;

# 2. https://github.com/oborel/obo-relations/issues/915
# 'has postsynaptic terminal in' InverseOf 'has presynaptic terminal in'
DELETE DATA {
  obo:RO_0002110 owl:inverseOf obo:RO_0002113 .
  obo:RO_0002113 owl:inverseOf obo:RO_0002110 .
} ;

# 3. https://github.com/obophenotype/uberon/issues/3836
# infra-orbital nerve SubClassOf innervates some nasal vestibule
DELETE {
  obo:UBERON_0018408 rdfs:subClassOf ?r .
  ?r ?p ?o .
}
WHERE {
  obo:UBERON_0018408 rdfs:subClassOf ?r .
  ?r owl:onProperty obo:RO_0002134 ;
     owl:someValuesFrom obo:UBERON_0000402 ;
     ?p ?o .
  FILTER(isBlank(?r))
}
