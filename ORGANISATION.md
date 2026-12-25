# Organisation du site

## Parcours et URLs

La marque renvoie à l’accueil. Le menu commun comporte cinq entrées : Œuvres, Artistes, Expositions, Créations sur mesure et La galerie.

- `index.html` : la grande photo en plein écran avec un bouton vers les œuvres, puis la présentation du lieu.
- `oeuvres.html` : séries, informations des œuvres et demande d’acquisition depuis l’agrandissement. Le texte commun d’une série est rangé dans « À propos de cette série ».
- `artistes.html` : avec un seul artiste, sa présentation ; à partir de deux, des vignettes. Chaque artiste du CMS a sa page (`nalla-thioye.html`, etc.), créée au build. `nalla.html` : ancienne adresse, redirection.
- `exposition.html` : une seule liste, par année décroissante. Un titre et une année suffisent ; les dates, le lieu et les autres détails s’affichent s’ils sont connus. « À venir » ou « En cours » est calculé avec la date courante au Sénégal, au build et à chaque visite.
- `customisation.html` : créations sur mesure, avec vêtements et Téngado clairement séparés. Une seule action de demande ; le pantalon appartient aux vêtements.
- `galerie.html` : présentation du lieu, atelier (`#atelier`) et modalités de visite (`#visiter`). Les horaires et l’adresse propres à une exposition restent sur sa fiche.
- `atelier.html` : ancienne adresse conservée, redirection vers `galerie.html#atelier`.
- `nalla.html` : ancienne adresse de la fiche artiste conservée.

## Règles de navigation

Le menu suffit pour passer d’une page à l’autre : un bouton sert uniquement à une action réelle (WhatsApp, téléphone, carte). Seule exception : « Voir les œuvres » sur l’accueil. Chaque page s’ouvre sur le même en-tête compact, titre et introduction seulement.

## Édition et publication

Les fichiers JSON restent les sources éditoriales. Le CMS suit l’ordre du menu, une entrée par page, et tout texte visible y est modifiable : les mots courts (boutons, étiquettes) sont dans « Petits mots de la page », les noms du menu dans « Menu et coordonnées ». Pour une exposition, seuls le titre et l’année sont obligatoires.

`render-content.js` fournit le même rendu aux aperçus dynamiques et au build statique. Modifier ce rendu partagé plutôt que créer une seconde implémentation dans les scripts de page. `node scripts/build-site.js` génère `dist/` puis vérifie les liens, ancres, menus, images et contenus essentiels via `scripts/check-site.js`. Le workflow GitHub Pages existant exécute ces contrôles avant déploiement.

Ne pas inventer d’unité pour les dimensions ni d’adresse permanente à partir de l’adresse d’un événement. Les dates et participations publiées restent celles des contenus fournis à la galerie ; les mises à jour factuelles se font dans le CMS.
