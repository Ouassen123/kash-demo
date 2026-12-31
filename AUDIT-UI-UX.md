# Audit UI/UX de KASH

Audit du dossier `frontend/`, selon les 18 points de la charte fournie. Les couleurs et les polices viennent de la spécification déjà présente dans le dépôt (`_bmad-output/planning-artifacts/ux-design-specification.md`), que l'interface n'appliquait pas.

## Le plus grave : des résultats qui n'étaient pas ceux du candidat

1. **Données inventées.** Sans résultats, l'accueil et les pages de détail affichaient des valeurs codées en dur (score de 70, « Python 45 % », « Data Scientist ») sans prévenir. Elles sont supprimées : l'écran dit qu'il n'y a pas encore de résultat et propose le bilan.
2. **Mauvais profil.** Les pages de détail étaient rendues sur le serveur, alors que le jeton est dans le `localStorage` du navigateur. L'API recevait une requête anonyme et, en mode debug, renvoyait le profil « Dev Student » à tout le monde. Ces pages chargent maintenant leurs données depuis le navigateur.

## Les 18 points

| # | Point | Constat | Changement |
|---|---|---|---|
| 1 | Modèles génériques | Même carte vitrée répétée, cartes dans des cartes | Accueil, bilan et résultats redessinés, listes séparées par des filets |
| 2 | Dégradés | Titres, boutons, barres, fonds | Tous supprimés, aplats de couleur |
| 3 | Glassmorphism | Environ 130 panneaux flous | Supprimé, surfaces opaques |
| 4 | Typographie | Space Grotesk, textes de 9 à 11 px | Inter et Poppins, 12 px minimum, 16 px pour le texte courant |
| 5 | Hiérarchie visuelle | Tout au même niveau, titres précédés de surtitres en capitales | Un score dominant et une action principale par écran |
| 6 | Design system | Couleurs écrites en dur dans 63 fichiers | Jetons dans `tailwind.config.ts`, classes dans `globals.css`, composants dans `components/ui` |
| 7 | Palette | Néons sur bleu nuit | Bleu `#1E3A8A`, orange réservé à l'action principale, une couleur par dimension |
| 8 | Espaces | Marges irrégulières | Rythme de 8 px, largeur de lecture limitée |
| 9 | Icônes | Icônes génériques et emoji | Logo et cinq icônes dessinés pour KASH |
| 10 | Visuels de marque | Aucun | Figure KASH : quatre quarts dont la surface suit les scores |
| 11 | Micro-interactions | Peu de retours | États survol, appui, sélection, envoi, succès et erreur |
| 12 | Animations | Apparitions et lueurs partout | Supprimées, `prefers-reduced-motion` respecté |
| 13 | Responsive | Pas de menu mobile, barre latérale admin fixe | Menu mobile, admin adaptable |
| 14 | Accessibilité | Réponses du questionnaire inutilisables au clavier, champs sans libellé, page déclarée en anglais | Clavier, libellés, focus visible, cibles de 44 px, contraste AA |
| 15 | Vitesse | recharts chargé pour deux courbes | Remplacé par un SVG |
| 16 | Parcours | Quatre épreuves ouvertes d'un coup, fenêtre d'aide imposée à la première visite | Étapes qui s'ouvrent l'une après l'autre, aide à la demande, textes candidat en français |
| 17 | Conversion | Trois boutons concurrents vers le bilan sur l'accueil | Une promesse, un bouton, la liste de ce qu'il faut préparer |
| 18 | Audit | | Ce document |

## À traiter ensuite

- **Connexion sans mot de passe.** `/auth/dev-token` donne un jeton, y compris administrateur, à qui connaît l'adresse e-mail, tant que `debug` est actif. L'ancien champ « mot de passe » n'était jamais envoyé : il est retiré pour ne pas tromper. Une vraie authentification est nécessaire avant tout usage réel.
- **Next.js 14.1.0** est signalé par npm comme ayant une faille de sécurité connue. Une mise à jour est à prévoir.
- **Objectif figé.** Le calcul final envoie toujours « technologie » et « développeur », quelle que soit la filière détectée.
- **Textes de l'API.** Les conseils générés par le backend restent dans sa langue.
- **Outils d'administration.** Les pages de test et d'entraînement des modèles ont le nouveau style, mais gardent leur structure et une partie de leurs textes en anglais.
- **Taux de conversion.** Aucune mesure n'existe aujourd'hui : l'effet de la refonte ne pourra être chiffré qu'en suivant les bilans commencés et terminés.
