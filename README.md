# HÉRITAGE

Application web mobile de suivi d'entraînement, publiée avec GitHub Pages.

## Architecture actuelle

HÉRITAGE reste volontairement une application statique : aucun bundler ni dépendance npm n'est requis pour la publier.

- `index.html` : structure des écrans, données du programme et logique applicative.
- `heritage-refresh.css` : styles de base de la refonte.
- `heritage-ui-v3.css` : interface principale et composants visuels.
- `heritage-calendar.css` : calendrier mensuel et sélecteur de séance.
- `heritage-layout.css` : règles de mise en page mobile et navigation fixe.
- `manifest.json`, `icon.svg`, `sw.js` : installation PWA et cache hors ligne.
- `.github/workflows/pages.yml` : publication GitHub Pages.
- `.github/workflows/validate.yml` et `scripts/validate.py` : contrôles automatiques avant intégration.

L'ordre des feuilles CSS dans `index.html` est intentionnel : les styles de base et l'interface sont chargés avant les règles spécifiques du calendrier et les corrections de mise en page mobile.

## Données et sauvegardes

Les séances, brouillons et affectations du calendrier sont actuellement conservés dans le stockage local du navigateur (`localStorage`). Ils restent donc liés au navigateur et à l'appareil utilisés. Ce mécanisme ne constitue pas une synchronisation cloud ni une sauvegarde distante.

Ne pas modifier les clés de stockage existantes sans prévoir une migration : elles contiennent les données déjà enregistrées par les utilisateurs.

## Règles de développement

1. Partir de la branche `main` à jour.
2. Créer une branche dédiée à une seule évolution.
3. Modifier le minimum de fichiers nécessaire et conserver les clés de stockage existantes.
4. Vérifier les liens locaux, le manifeste, le précache PWA et la syntaxe JavaScript avec `python scripts/validate.py`.
5. Ouvrir une pull request et attendre les contrôles automatiques avant toute intégration.
6. Après intégration, vérifier le déploiement GitHub Pages et tester le parcours sur iPhone : accueil, calendrier, saisie, sauvegarde, navigation et reprise de séance.

## Publication

Le workflow `pages.yml` publie le contenu de la racine sur GitHub Pages à chaque push sur `main`. Les branches de travail ne publient pas directement la version de production.
