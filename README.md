# Sélecteur matériel CVC — ACF Chappert

Outil interne de sélection de matériel de climatisation et de pompes à chaleur, puis de préparation du chiffrage.

- Calcul des besoins au ratio W/m² par pièce, en résidentiel ou en tertiaire / collectivités (DRV).
- Proposition du modèle adapté pour chaque marque : Mitsubishi Electric, Toshiba, Daikin et Atlantic Fujitsu.
- Relevé de chantier par unité : liaisons frigorifiques, liaisons électriques, goulotte, condensats, tableau électrique, alimentation.
- Photos annotées : flèches, texte, repères numérotés.
- Fiche de chiffrage PDF avec bordereau et heures de main d'œuvre, pour taper le devis dans Interfast.

## Utilisation

Ouvrir `index.html` dans un navigateur récent : Chrome, Edge, Firefox ou Safari.

Il faut passer par un petit serveur web. Le plus simple est GitHub Pages ; sinon, sur le PC, lancer dans le dossier :

```
python -m http.server 8000
```

puis ouvrir http://localhost:8000. En double-cliquant directement sur `index.html`, le catalogue (`catalogue.json`) ne se charge pas.

## Données

Tout est enregistré **dans le navigateur de l'appareil utilisé** (IndexedDB) :

- les affaires ;
- les gammes ajoutées ;
- les favoris ;
- les temps de main d'œuvre ;
- les photos ;
- le travail en cours.

Il n'y a ni serveur ni compte, et rien n'est envoyé ailleurs. En conséquence :

- un autre PC ou un autre navigateur ne voit pas les mêmes affaires ;
- vider les données du navigateur efface les affaires ;
- la navigation privée ne garde rien.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | l'application |
| `releve.js` | relevé de chantier, photos annotées, fiche PDF |
| `local.js` | stockage local dans le navigateur (IndexedDB) |
| `catalogue.json` | gammes et modèles tirés des catalogues fabricants |
| `logo-acf.png` | logo ACF Chappert |

La fiche PDF utilise jsPDF et jspdf-autotable, chargés depuis cdnjs au premier export. Il faut donc une connexion internet pour exporter le PDF.

Les prix sont les prix publics fabricant, indicatifs. Toute sélection est à valider sur la documentation du fabricant.
