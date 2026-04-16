# Rapport d'ameliorations

## 1) Performance et optimisation

### Configuration Next.js

- Activation des formats image `AVIF` et `WebP`.
- Ajout du cache image (minimumCacheTTL).
- Optimisation des imports lucide-react, embarque uniquement les icônes utiles.
- Configuration remotePatterns pour image.tmdb.org. Les images de tmdb sont optimisées par Next.

### Couche TMDB

- Refonte complet de `tmdb.js`.
- Cache memoire des requetes TMDB.
- Suppression des données lourde sur les listes pour reduire fortement le nombre d'appels API.

### Rendu des cartes

- Migration des images critiques vers `next/image`.
- Chargement des enrichissements visuels seulement a l'interaction sur les cartes.

### Recherche

- Recherche globale simplifiee pour eviter les requetes detail par resultat.
- Limitation du nombre de pages TMDB chargees pour reduire latence et trafic.
- Optimisation des suggestions dans la barre de recherche.

### Landing page

- Chargement dynamique de l'effet visuel lourd.
- Desactivation automatique sur mobile et en `prefers-reduced-motion`.

## 2) SEO

### Metadonnees globales

- Enrichissement des metadonnees globales: title template, keywords, Open Graph, Twitter, canonical, robots.
- Ajout d'un titre/description plus explicites pour le positionnement.

### Metadonnees par route

- Ajout de layouts metadata pour:
    - `/home`
    - `/series`
    - `/search`
    - `/watchlist`
    - `/login`
    - `/register`
- Ajout de `generateMetadata` pour pages dynamiques:
    - `/movie/[id]`
    - `/serie/[id]`

### Indexation

- Ajout de `robots.txt` dynamique.
- Ajout de `sitemap.xml` dynamique.

## 3) Accessibilite

### Navigation clavier

- Ajout d'un lien "Aller au contenu principal".
- Ajout d'un repaire main unique avec `id="main-content"`.

### Header et navigation

- Ajout de labels de navigation (aria-label).
- Ajout de `aria-current="page"` sur les liens actifs.
- Ajout de aria-expanded et aria-controls sur le bouton menu mobile.

### Recherche

- Ajout d'un label explicite pour le champ de recherche.
- Ajout d'attributs ARIA de saisie assistee (aria-autocomplete, aria-expanded, aria-controls).
- Ajout de roles listbox / option sur les suggestions.
- Ajout de `type="button"` sur les boutons non-submit.

### Formulaires auth

- Messages d'erreur annonces aux lecteurs d'ecran via `role="alert"` et `aria-live="assertive"`.

### 404

- Ajout d'un `h1`.
- Ajout d'un bouton de retour vers l'accueil.

## 4) Validation

- Rebuild Docker `web` et `api` valide.
- Dossier SEO genere au build: routes `robots.txt` et `sitemap.xml` presentes.
- Application demarre correctement apres modifications.
