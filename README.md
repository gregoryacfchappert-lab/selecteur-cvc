# SÃ©lecteur matÃ©riel CVC â€” ACF Chappert

Outil interne de sÃ©lection de matÃ©riel de climatisation et de pompes Ã  chaleur, puis de prÃ©paration du chiffrage.

- Calcul des besoins au ratio W/mÂ² par piÃ¨ce, en rÃ©sidentiel ou en tertiaire / collectivitÃ©s (DRV).
- Proposition du modÃ¨le adaptÃ© pour chaque marque : Mitsubishi Electric, Toshiba, Daikin et Atlantic Fujitsu.
- RelevÃ© de chantier par unitÃ© : liaisons frigorifiques, liaisons Ã©lectriques, goulotte, condensats, tableau Ã©lectrique, alimentation.
- Photos annotÃ©es : flÃ¨ches, texte, repÃ¨res numÃ©rotÃ©s.
- Fiche de chiffrage PDF avec bordereau et heures de main d'Å“uvre, pour taper le devis dans Interfast.

## Utilisation

Ouvrir `index.html` dans un navigateur rÃ©cent : Chrome, Edge, Firefox ou Safari.

Il faut passer par un petit serveur web. Le plus simple est GitHub Pages ; sinon, sur le PC, lancer dans le dossier :

```
python -m http.server 8000
```

puis ouvrir http://localhost:8000. En double-cliquant directement sur `index.html`, le catalogue (`catalogue.json`) ne se charge pas.

## DonnÃ©es

Tout est enregistrÃ© **dans le navigateur de l'appareil utilisÃ©** (IndexedDB) :

- les affaires ;
- les gammes ajoutÃ©es ;
- les favoris ;
- les temps de main d'Å“uvre ;
- les photos ;
- le travail en cours.

Il n'y a ni serveur ni compte, et rien n'est envoyÃ© ailleurs. En consÃ©quence :

- un autre PC ou un autre navigateur ne voit pas les mÃªmes affaires ;
- vider les donnÃ©es du navigateur efface les affaires ;
- la navigation privÃ©e ne garde rien.

## Fichiers

| Fichier | RÃ´le |
|---|---|
| `index.html` | l'application |
| `releve.js` | relevÃ© de chantier, photos annotÃ©es, fiche PDF |
| `local.js` | stockage local dans le navigateur (IndexedDB) |
| `catalogue.json` | gammes et modÃ¨les tirÃ©s des catalogues fabricants |
| `logo-acf.png` | logo ACF Chappert (fiche PDF) |
| `logo-acf-blanc.png` | logo pour fond bleu (en-tête) |

La fiche PDF utilise jsPDF et jspdf-autotable, chargÃ©s depuis cdnjs au premier export. Il faut donc une connexion internet pour exporter le PDF.

Les prix sont les prix publics fabricant, indicatifs. Toute sÃ©lection est Ã  valider sur la documentation du fabricant.
