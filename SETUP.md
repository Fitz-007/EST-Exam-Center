# EST de Safi — Exam Center — Guide d'installation

## Prérequis

- Node.js 18+ et npm
- Un compte [Supabase](https://supabase.com)
- Un compte [Resend](https://resend.com) (pour les emails)
- Un projet Google Cloud (pour l'OAuth Google)

---

## 1. Variables d'environnement

Copiez `.env.example` vers `.env.local` :

```bash
cp .env.example .env.local
```

Remplissez chaque variable comme décrit ci-dessous.

---

## 2. Configuration Supabase

### Créer le projet

1. Allez sur [supabase.com/dashboard](https://supabase.com/dashboard)
2. Cliquez **New project**
3. Choisissez un nom et une région (ex. `eu-west-1` pour la France)
4. Notez le **mot de passe de la base de données**

### Récupérer les clés

Dans **Settings → API** :

| Variable `.env.local`             | Valeur Supabase                |
| --------------------------------- | ------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`        | Project URL                    |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`   | anon / public key              |
| `SUPABASE_SERVICE_ROLE_KEY`       | service_role key (⚠️ secrète)  |

### Exécuter les migrations

Dans le **SQL Editor** de Supabase, exécutez dans l'ordre :

1. `supabase/migrations/202701010001_exam_content.sql`
2. `supabase/migrations/202701010002_academic_catalog.sql`
3. `supabase/migrations/202701010003_auth_rls_policies.sql`

Puis le seed (optionnel, pour les données d'examen) :

4. `supabase/seed.sql`

### Configurer l'authentification

Dans **Authentication → Providers** :

- **Email** : activé, avec confirmation par email
- **Google** : voir section 3

Dans **Authentication → URL Configuration** :

| Champ                | Valeur                                      |
| -------------------- | ------------------------------------------- |
| Site URL             | `http://localhost:3000` (dev) ou votre URL   |
| Redirect URLs        | `http://localhost:3000/auth/callback`        |

### Configurer les emails SMTP (Resend)

Dans **Authentication → SMTP Settings** :

| Champ        | Valeur                           |
| ------------ | -------------------------------- |
| Host         | `smtp.resend.com`                |
| Port         | `465`                            |
| Username     | `resend`                         |
| Password     | Votre clé API Resend             |
| Sender email | `noreply@votredomaine.com`       |

---

## 3. Configuration Google OAuth

1. Allez sur [Google Cloud Console](https://console.cloud.google.com)
2. Créez un projet ou sélectionnez-en un
3. Allez dans **APIs & Services → Credentials**
4. **Create Credentials → OAuth 2.0 Client ID**
   - Type : Web application
   - Authorized redirect URIs : `https://<votre-ref-supabase>.supabase.co/auth/v1/callback`
5. Copiez le **Client ID** et **Client Secret**
6. Dans Supabase **Authentication → Providers → Google** :
   - Activez Google
   - Collez le Client ID et Client Secret

---

## 4. Configuration Resend

1. Créez un compte sur [resend.com](https://resend.com)
2. Ajoutez et vérifiez votre domaine dans **Domains**
3. Créez une clé API dans **API Keys**

| Variable `.env.local`  | Valeur                          |
| ---------------------- | ------------------------------- |
| `RESEND_API_KEY`       | Votre clé API (`re_...`)        |
| `RESEND_FROM_EMAIL`    | `Centre d'Examens <noreply@votredomaine.com>` |

---

## 5. Configuration administrateur

Dans `.env.local`, ajoutez les emails des administrateurs :

```
ADMIN_EMAILS=admin@example.com,autre-admin@example.com
```

Ces adresses (une fois vérifiées via l'authentification) auront accès au panneau d'administration à `/admin`.

---

## 6. Lancer le projet

```bash
npm install
npm run dev
```

Ouvrez [http://localhost:3000](http://localhost:3000).

Si Supabase n'est pas configuré, un écran d'installation s'affichera avec les variables manquantes.

---

## 7. Déploiement (Vercel)

1. Importez le repo sur [vercel.com](https://vercel.com)
2. Ajoutez toutes les variables de `.env.local` dans **Settings → Environment Variables**
3. Mettez à jour les URLs :
   - Supabase **Site URL** → votre URL Vercel
   - Supabase **Redirect URLs** → `https://votre-app.vercel.app/auth/callback`
   - Google OAuth **Redirect URIs** → la même callback Supabase
4. Déployez

---

## 8. Promotion automatique (optionnel)

Pour la promotion automatique des étudiants le 1er juillet :

### Option A : pg_cron (Supabase Pro)

Dans le SQL Editor :

```sql
select cron.schedule(
  'promote-students',
  '0 0 1 7 *',
  $$select promote_students()$$
);
```

### Option B : Cron externe

Configurez un cron (GitHub Actions, Vercel Cron, etc.) qui appelle :

```sql
select promote_students();
```

via l'API REST Supabase avec le `service_role` key.

---

## Architecture

```
app/
  (auth)/          → Pages d'authentification (login, signup, reset)
  admin/           → Panneau d'administration
  actions/         → Server actions (auth, exam, admin)
  setup/           → Écran de configuration initial
lib/
  supabase/        → Clients Supabase (browser, server, middleware, config)
  model.ts         → Types et logique de notation
  academics.ts     → Modules, semestres, années
  resend.ts        → Intégration email Resend
supabase/
  migrations/      → Schéma SQL et politiques RLS
  seed.sql         → Données d'examen initiales
```
