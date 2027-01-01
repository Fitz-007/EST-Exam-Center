# Cap Révisions

Application Next.js pour réviser les examens de l’EST de Safi. L’interface est en français et fonctionne avec les données du dossier `data`.

## Démarrage

Depuis ce dossier, avec Node.js 22 ou une version ultérieure compatible avec Next.js installé.

```sh
npm ci
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000). Aucun fichier d’environnement n’est nécessaire pour la version actuelle.

## Fonctionnalités

- Centre d’examens par semestre et module, avec recherche, filtres URL, parcours et grille
- 27 modules répartis entre S1 et S4, y compris les modules sans examen
- Profil académique local et promotion selon la cohorte le 1er juillet
- Instructions, entraînement avec correction immédiate et mode examen
- Choix simples et multiples, vrai/faux, saisies, associations, tableaux et exercices à champs multiples
- Reprise des tentatives, questions signalées, historique et corrections
- Profil local, statistiques, récompenses, XP et jours de révision
- Thèmes clair et sombre, interface adaptative et prise en compte des mouvements réduits

Les données sont enregistrées dans le navigateur. Elles ne sont pas synchronisées entre appareils et peuvent disparaître si le stockage du navigateur est effacé. Les réponses du catalogue sont présentes dans l’application livrée au navigateur. Le mode examen masque les corrections dans l’interface seulement.

## Contenu et import

Le catalogue comporte 12 collections et 1 524 questions ou exercices. Les exercices à plusieurs champs restent regroupés. Les fichiers originaux restent dans les dossiers de première et deuxième année.

```sh
npm run import
npm run seed
npm run dbtypes
```

L’import relit les sources situées dans les dossiers parents et utilise la commande `tar` pour comparer les archives. Les données générées sont dans `data/exams.json` et `data/import-report.json`. Le rapport répertorie les répétitions textuelles dans un même contexte, les recoupements entre collections, les explications manquantes et la comparaison des fichiers archivés. La version UML archivée est conservée séparément. Une comparaison textuelle ne détecte pas toutes les contradictions de fond.

## Base de données

Les rattachements et la différence de nom pour Analyse sont décrits dans `data/academic-report.json`. La configuration du catalogue se trouve dans `lib/academics.ts`.

La migration dans `supabase/migrations` décrit les profils, matières, examens, questions, options, tentatives, réponses, activités et récompenses. `supabase/seed.sql` est généré à partir du catalogue. Les types locaux sont générés depuis cette migration dans `lib/database.types.ts`.

Ces fichiers constituent une base de travail. La deuxième migration rattache les examens existants aux modules en conservant leurs identifiants. Elle s’arrête si un examen n’a pas de rattachement connu. L’application actuelle ne se connecte pas à Supabase. L’authentification, les comptes partagés, les autorisations, l’administration, Resend et la correction côté serveur restent à intégrer. La migration et le seed n’ont pas été exécutés sur une instance Supabase. Le filtrage par année est local et ne constitue pas une isolation des données.

La promotion est vérifiée au chargement du profil local et pendant l’utilisation de l’application. Aucun job serveur planifié n’est installé. Pour les anciens profils sans cohorte, la cohorte courante est retenue afin d’éviter une promotion immédiate.

## Vérifications

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

Les tests couvrent la correction locale, les champs groupés, la sérialisation des réponses, les jours de révision et la structure du catalogue. Les réponses ouvertes sont proposées pour comparaison manuelle. En l’absence de barème dans la source, chaque question corrigée vaut un point.

## Déploiement de la version locale sur Vercel

Importer le projet dans Vercel et choisir `exam-center` comme répertoire racine. Utiliser le préréglage Next.js et la commande de build `npm run build`. Les données du catalogue généré sont incluses dans le projet. Cette version ne nécessite aucune variable d’environnement.

Le déploiement conserve le fonctionnement local décrit plus haut. Il ne fournit pas de connexion Google ou de synchronisation entre appareils.
