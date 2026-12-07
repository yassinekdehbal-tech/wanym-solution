# WANYM SOLUTION — site web

Site vitrine + landing de conversion pour WANYM SOLUTION, commissionnaire de transport (groupe WANYM, Île-de-France).
Domaine : wanymsolution.com, enregistré chez OVH (juillet 2026), DNS gérés chez OVH. **Version canonique = `https://www.wanymsolution.com`** (Vercel redirige l'apex en 308 ; `NEXT_PUBLIC_SITE_URL` sur Vercel et le défaut de `env.ts` pointent sur www : sitemap, JSON-LD, retours Stripe, liens e-mail). Mails sur Google Workspace : MX/SPF Google à ne jamais modifier. wanym-solution.com (avec tiret) n'est PAS enregistré — ne pas l'utiliser dans les textes.

## Contexte existant
Un premier site statique (HTML/CSS) existe dans le dépôt `yassinekdehbal-tech/wanym-solution` (juillet 2026). Son contenu — positionnement « dernier kilomètre sans engagement », 3 offres (externalisation pro, express à la demande, transport dédié), FAQ, page tarifs, à-propos (FISSA LIV → WANYM SOLUTION, Drancy, depuis 2016) — est repris dans `supabase/seed.sql`. Réutiliser ces textes et le JSON-LD (LocalBusiness, FAQPage) plutôt que réécrire. Coordonnées : exploitation 07 67 16 60 15 ; **plus aucune adresse à Drancy** (site fermé, retiré du site le 08/11/2026) — l'adresse publique est le siège. **Société exploitante (08/11/2026, annuaire-entreprises)** : WANYM SOLUTION, SARL, SIREN 944 244 771, SIRET 944 244 771 00019, TVA FR63 944 244 771, NAF 49.41B, siège 121 B avenue de la Division Leclerc 95880 Enghien-les-Bains — c'est elle qui figure dans les mentions légales et les CGV (`legal.*`, dont `legal.siret`, `legal.naf`, `legal.address`) ; FISSA LIV (SIREN 823 909 304) est l'équipe d'origine, pas l'exploitant du site. **Vérifier l'email de contact** : l'ancien site utilise contact@wanym-solution.com (avec tiret), le domaine actuel est wanymsolution.com (sans tiret).

## Objectifs
1. Présenter l'entreprise et ses services (crédibilité B2B).
2. Convertir : trafic Google Ads → hero « départ > arrivée » → `/commander` (4 étapes, mêmes champs que le formulaire vendeur NAMY) → prix calculé par **le moteur NAMY** sur la grille du compte « WANYM SOLUTION — Site web » + paiement Stripe, ou devis sous 24h hors barème → course créée dans NAMY, dispatchable immédiatement.
3. Contenu, services et tarifs modifiables après lancement **par API, sans redéploiement** (`docs/API.md`).
4. API de suivi des commandes, SAV (journal d'événements, messages client) et facturation, consommée par NAMY.
5. Dépôt indépendant de NAMY et FISSA STOCK ; seul le projet Supabase « Agent Secretaire » est partagé.

## Stack
- Next.js 16 (lire `AGENTS.md` et `node_modules/next/dist/docs/` : API différentes de Next 14/15), App Router, TypeScript, `src/` dir, Tailwind.
- Supabase (Postgres) : contenu éditable + commandes. Client serveur uniquement (`@supabase/supabase-js`), jamais la clé service côté client.
- Resend pour les mails transactionnels (notification interne + accusé client + mises à jour SAV). **Domaine `wanymsolution.com` vérifié sur Resend le 19/11/2026** (DKIM `resend._domainkey`, MX + SPF sur le sous-domaine `send`, CNAME `rsend`, DMARC `p=none` posés chez OVH ; les MX Google de la racine sont intacts). Avant cette date, Resend refusait tout envoi du site (« domain not verified ») : aucun e-mail d'exploitation ni accusé de devis n'est parti entre le 01/11 et le 19/11.
- Stripe Checkout pour le paiement des courses à prix immédiat ; webhook `/api/webhooks/stripe`.
- NAMY (dépôt `yassinekdehbal-tech/NAM-Y`, Supabase `gwbvfohizdxwhmcoqvgh`) : **aucun barème côté site**. `src/lib/namy.ts` appelle `POST {NAMY_WEBHOOK_URL}` (Edge `creer-commande-publique`, en-tête `x-wanym-site-key`) avec `action` = `contexte` (modes, options, jours), `creneaux` (date), `devis` (prix du moteur NAMY sur la grille « SITE WANYM » du compte client « WANYM SOLUTION — Site web ») et `commande` (crée la **course** `expeditions` statut `accepte`, canal `site`, idempotent sur `WS-…`) dès que la commande est payée ou confirmée par l'exploitation (`syncOrderToNamy`). NAMY renvoie chaque statut sur `POST /api/webhooks/namy`. Les saisies NAMY (mode, options, étage, colis max…) sont stockées dans `orders.options` (jsonb). Contrat : `docs/API.md`.
- Stripe : **débit immédiat** à la commande (la course est dispatchable dès sa création). Remboursement depuis Stripe si annulation.
- **Répartition des e-mails client** : NAMY envoie confirmation, suivi et message de fin pour toute commande qu'il reçoit ; le site n'envoie au client que l'accusé de réception d'une demande de devis, et les messages/factures déclenchés par l'API (`notify_customer: true`). L'exploitation reçoit un e-mail du site à chaque commande ou devis.
- Cache Components (`cacheComponents: true`) : toutes les lectures Supabase passent par `"use cache"` + `cacheTag` dans `src/lib/supabase/content.ts` ; les routes d'écriture appellent `revalidateTag(tag, "max")`. Ne pas lire `headers()`/`cookies()` dans une fonction cachée.
- Déploiement Vercel, branche `main` = production. Preview sur chaque PR.
- **Mesure d'audience Vercel (28/11/2026)** : `<Analytics />` (`@vercel/analytics`) dans `layout.tsx`, sans cookie donc hors bandeau de consentement ; `track()` y envoie aussi chaque événement du tunnel. À activer dans le tableau de bord Vercel (Analytics → Enable) ; les événements personnalisés dépendent de l'offre Vercel.
- Google Tag (gtag.js) chargé via `next/script` en **Consent Mode v2** (tout `denied` par défaut), événement `conversion` déclenché sur la page de remerciement d'une commande payée. **Consentement (16/11/2026)** : bandeau `CookieConsent.tsx` (CNIL : accepter / refuser au même niveau, choix mémorisé 6 mois dans `wanym:consent`, rouvrable par « Gérer les cookies » en pied de page, module pur `src/lib/consent.ts` testé) ; `AdTags.tsx` envoie la mise à jour de consentement à gtag et ne charge le **pixel Meta** (`NEXT_PUBLIC_META_PIXEL_ID`) et le **LinkedIn Insight Tag** (`NEXT_PUBLIC_LINKEDIN_PARTNER_ID`, conversion `NEXT_PUBLIC_LINKEDIN_CONVERSION_ID`) qu'après accord ; `track()` reflète `prix_confirme` → ViewContent, `paiement_debut` → InitiateCheckout, `devis_envoye` → Lead, et `Conversion.tsx` envoie Purchase. Sans aucun identifiant configuré, pas de bandeau.

## Pages
- `/` — refonte DA « Tech Logistics Premium » (01/11/2026, `docs/refonte-da.md`) : hero avec widget d'adresses (`RouteSearch`), bandeau `reassurance.items`, 4 cartes de camions au prix d'appel NAMY (`getVehiculesVitrine`, `"use cache"` minutes, masquées sans NAMY ; clic → `/commander?vehicule=`), `how.steps`, services, `pro.*`, **« Le groupe WANYM »** (`group.*`, trois métiers : livraison à la demande au prix de zone, livraison externalisée, plateforme NAMY → nam-y.com), à-propos + `references.items`, FAQ, CTA final. Composants dans `src/components/home/`. Tokens dans `globals.css` (vert `primary` = le vert du logo #7ebf37, actions ; orange `accent` = avertissements seulement), polices Inter/Manrope via `next/font`. **Logo officiel** (08/11/2026) dans `public/images/logo/` (`wanym-logo-on-light.png` en-tête, `wanym-logo-on-dark.png` pied de page, `wanym-logo-email.png` e-mails), servi par `Logo.tsx` ; icônes `src/app/icon.png` / `apple-icon.png` dérivées du W. Visuels (02/11/2026) dans `public/images/` : hero (`hero/`), 4 utilitaires et 4 charges (`camions/`, `charges/`, servis par `VehicleImage.tsx` indexé sur `surface_m2`, repli `TruckIcon`), 19 pictos d'objets (`objets/<id>.webp`, `SizeAdvisor`), `og-image.jpg` et icônes `src/app/icon.png` ; brief de génération dans `docs/brief-visuels.md`.
- `/services` et `/services/[slug]` — contenu depuis la base.
- **Pages SEO (15/11/2026)** `/livraison`, `/transport`, `/entreprises` (hubs) et `/{section}/[slug]` — table `pages` (migration `20261115000000_seo_pages.sql`), composant `SeoPage.tsx` (hero avec widget « Voir le prix » pré-rempli par `order_prefill`, markdown, FAQ + JSON-LD FAQPage et BreadcrumbList, « À lire aussi », CTA), API `GET|POST /api/pages`, `GET|PUT|DELETE /api/pages/[section]/[slug]`, sitemap automatique (rendu à la requête, `connection()`), liens dans le pied de page, entrées de menu « Livraison / Transport / Entreprises » et section d'accueil « Ce que nous livrons » (`PagesShowcase`, 12 premières pages hors entreprises). Contenu versionné dans `supabase/pages.json` (34 pages : objets, occasions, zones, cas B2B ; 2e vague du 19/11/2026 : colis volumineux, palette, objets fragiles, achat à un particulier, 94 / 91 / 77, dimanche et soirée, sous-traitance, événementiel, retours), poussé par `node scripts/push-pages.mjs`, vérifié par `tests/pages-seo.test.ts`. Règle : une page = une intention de recherche, un contenu propre (pas de page ville dupliquée), le widget de commande dedans ; les chiffres viennent des CGV (20 km, 30 min, jour même avant 12h, annulation) — jamais de prix en dur dans le corps. **Audit technique SEO (19/11/2026, PR #37)** : canonical sur toutes les pages indexables (`alternates.canonical`), `<title>` d'accueil = `site.seo_title` (≤ 45 car.) + « · WANYM SOLUTION », meta description d'accueil = `site.meta_description` (≤ 160 car.) — la tagline et `site.description` restent pour le pied de page et le JSON-LD ; titres des pages SEO ≤ 53 caractères (test `pages-seo`) ; alt descriptif sur `VehicleImage`. Lighthouse mobile : SEO 100, perf 84-88.
- `/commander` — page unique à révélation progressive dans `src/components/OrderForm.tsx` : trajet → taille du véhicule (cartes m² avec camion, `TruckIcon`) → remise porte/trottoir à chaque bout (+ étage/ascenseur), équipier → date/créneau (date bloquée avancée automatiquement au prochain jour ouvré) → coordonnées → prix NAMY itémisé + paiement. Pré-rempli par `?from=&to=&service=`. Assistant de choix de taille (`src/components/SizeAdvisor.tsx` + moteur pur `src/lib/vehicle-advisor.ts`, catalogue `src/lib/catalogue-objets.ts`, clés `order.exemples_cartes` / `order.catalogue_objets` / `order.vehicules_capacites`, cadrage `docs/assistant-taille.md`) : il présélectionne `vehicule_id`, le prix reste NAMY ; l'inventaire est stocké dans `orders.options.inventaire` et résumé dans les notes NAMY. Sans véhicule servi par NAMY (grille poids), les champs colis/poids/longueur s'affichent à la place. Validation zod (`src/lib/schemas/order.ts`). `POST /api/quote` pour l'estimation, `POST /api/orders` pour la soumission ; si `checkout_url` est renvoyée → redirection Stripe, sinon → `/commander/merci?ref=`.
- `/commander/merci` — deux variantes (commande confirmée / demande de devis reçue, `order.quote_received_*`), frise `Timeline`, conversion Google Ads (`Conversion.tsx`) uniquement pour une commande payée. Barre de prix mobile `PriceBar` (6 états) et détail `PriceDetail` ; le bouton payer reste verrouillé tant que le devis NAMY n'est pas « frais » pour les saisies courantes (`pricingKey`). Événements `src/lib/analytics.ts` (`track()`, sans donnée personnelle). **Modèle de facturation (02/11/2026, `docs/modele-facturation.md`)** : 30 min sur place incluses + packs NAMY `temps_30/60/120` (groupe exclusif dans le bloc 3), équipier **recommandé** au-delà de 30 kg / 1,50 m (`aide_client` sinon, transmis dans les notes NAMY), majorations dimanche / soirée exposées par le contexte NAMY (`majorations`) et affichées sur la date et les créneaux, conditions d'annulation (24 h gratuite, 50 %, 100 %) et d'empreinte bancaire affichées avant le paiement ; carte conservée (`setup_future_usage: off_session`) et suppléments débités par `POST /api/orders/[id]/charge` ou l'événement NAMY `expedition.supplement` (`src/lib/supplements.ts`, repli facture Stripe).
- **`/faites-vous-livrer` (07/12/2026)** — page d'arrivée de campagne pour les visiteurs venus de la page de suivi NAMY (encart « Un achat trop grand pour votre coffre ? », lien `?utm_source=suivi_namy&utm_medium=page_suivi&utm_campaign=suivi`, réglage `promo_suivi_url` côté NAMY). `SuiviLanding.tsx` (chemin dans `src/lib/landing-paths.ts`) : promesse, 3 exemples liés aux pages `/livraison/achat-*`, prix d'appel NAMY (`getVehiculesVitrine`, jamais en dur), 3 étapes, un seul bouton `LandingCta` (évènement `landing_cta_click` + report des `utm_*` vers `/commander` avec `utm_content=<page>_<position>`, donc `orders.source` = `suivi_namy`). `robots: index false`, absente du sitemap et des menus ; aucune enseigne citée, rien de pré-rempli ; textes `landing_suivi.*`. La barre mobile `StickyCta` y est remplacée par le bouton fixe de la page. **Mesure** : l'offre Vercel Hobby n'expose ni les évènements personnalisés ni les dimensions UTM (API 402), d'où le **compteur maison** `site_metrics` (migration `20261207000000_site_metrics.sql`, appliquée le 07/12/2026 ; `POST /api/metrics` public rate-limité, `GET /api/metrics` protégé, `hit()` dans `analytics.ts`) : `landing_vue` à chaque chargement, `landing_cta_click` par bouton ; commandes = `orders` où `source = 'suivi_namy'` (`utm->>'utm_content'` donne le bouton). Lecture : Supabase → Table Editor → `site_metrics`.
- `/suivi` — suivi client par référence + e-mail (`POST /api/track`), frise Reçue → Confirmée → En cours → Livrée (+ Annulée / Incident) dans `Timeline.tsx`.
- `/contact`, `/mentions-legales`, `/cgv` — obligatoires (Google Ads exige mentions légales et CGV visibles). CGV en markdown dans `site_content.cgv.body`.

## Base de données (Supabase)
Projet Supabase : **« Agent Secretaire »** (ref `ksdzzcqcrtluamdkddzf`, eu-central-1, org FISSA LIV), réutilisé pour ce site. Il contient d'autres tables (organizations, entities, invoices…) d'un projet en pause : **ne pas y toucher**. Le schéma ci-dessous est déjà appliqué (migration `wanym_site_init`) et le seed est chargé. Fichiers de référence : `supabase/migrations/`, `supabase/seed.sql`.
```sql
create table services (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  summary text,
  body text,            -- markdown
  icon text,
  sort_order int default 0,
  published boolean default true,
  updated_at timestamptz default now()
);

create table site_content (       -- textes éditables clé/valeur
  key text primary key,            -- ex: hero.title, hero.subtitle, footer.phone
  value text not null,
  updated_at timestamptz default now()
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  status text default 'new',       -- new | quoted | confirmed | cancelled
  pickup_address text not null,
  delivery_address text not null,
  goods_type text,
  quantity text,
  dimensions text,
  weight_kg numeric,
  wanted_date date,
  company text,
  contact_name text not null,
  email text not null,
  phone text not null,
  notes text,
  source text,                     -- utm_source / gclid pour attribuer les pubs
  gclid text
);
```
Migrations `20261101000000_orders_pipeline.sql` (additive, appliquée) et `20261101000001_status_lifecycle.sql` (contraintes `status` / `payment_status`, à passer dans le SQL editor) : `orders` étendue (`reference` WS-AAAA-NNNNN, `service_slug`, `options`, `distance_km`, `pricing_mode`, `price_cents` HT / `total_cents` TTC, `payment_status` (`not_required|pending|authorized|paid|failed|refunded`), `stripe_*`, `namy_ref`, `invoice_*`, `utm`), statuts `new|quoted|confirmed|in_progress|delivered|cancelled|sav`, table `order_events` (journal : payment, status, note, sav, invoice, namy, email ; `public` = visible client) et table `pricing_rules` (**obsolète** : le prix vient de NAMY ; à supprimer via `20261101000001_status_lifecycle.sql`). Les prestations vendues en ligne sont listées dans la clé de contenu `order.namy_services`. **Grille au m²** (01/11/2026) : la grille « SITE WANYM » de NAMY est de type zone × véhicule (1/2/4/8 m² = 40/55/80/120 € HT ≤ 20 km depuis le 02/12/2026, puis 1,5/2/2,5/3 € HT/km selon la taille, options porte départ/arrivée +15, équipier +30, étage sans ascenseur +10/étage dès le 4e, échec de retrait 50 %, échec de livraison 100 %, fériés fermés tant que NAMY n'applique pas +50 % au canal site, dépassement 15 € TTC le quart d'heure ; décisions du 02/12/2026 dans `docs/offre-etat-2026-11.md` § 8) ; `orders.options` porte `vehicule_id`, `porte_depart`, `porte_arrivee`.
RLS activé sur toutes les tables. Lecture publique de `services` (published = true), `site_content` et `pricing_rules` (active). Écriture uniquement via les routes API avec la clé service. Types TypeScript dans `src/lib/types.ts`.

## API
Référence complète : `docs/API.md`. Toutes les routes d'écriture exigent `Authorization: Bearer ${CONTENT_API_KEY}` (`src/lib/api.ts`).
- Contenu : `GET /api/content`, `PUT /api/content` (bulk), `GET|PUT|DELETE /api/content/[key]`.
- Services : `GET|POST /api/services`, `GET|PUT|DELETE /api/services/[slug]`.
- Tarifs NAMY : `GET /api/namy/contexte`, `GET /api/namy/creneaux?date=`, `POST /api/quote` (public, prix calculé par NAMY).
- Pages SEO : `GET|POST /api/pages`, `GET|PUT|DELETE /api/pages/[section]/[slug]`.
- Commandes : `POST /api/orders` (public, rate-limité, honeypot), `GET /api/orders` (filtres status, payment_status, since, q, unsynced, uninvoiced), `GET|PATCH /api/orders/[id]` (id ou référence), `GET|POST /api/orders/[id]/events`, `POST /api/orders/[id]/sync` (renvoi à NAMY), `POST /api/track` (public), `POST /api/webhooks/stripe`, `POST /api/webhooks/namy` (NAMY → site).
Après chaque écriture : `revalidateTag(TAGS.x, "max")`, pas de rebuild.

## Variables d'environnement
```
NEXT_PUBLIC_SUPABASE_URL=https://ksdzzcqcrtluamdkddzf.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_bIJp6VW5CStygDa29M7Tjw_zoXjT_2g
SUPABASE_SERVICE_ROLE_KEY=    # Supabase dashboard → Settings → API Keys (secret), jamais côté client
RESEND_API_KEY=
EMAIL_FROM=                   # "WANYM SOLUTION <commandes@wanymsolution.com>"
ORDERS_NOTIFY_EMAIL=          # adresse @wanymsolution.com qui reçoit les commandes
CONTENT_API_KEY=              # clé longue aléatoire pour l'API de contenu
STRIPE_SECRET_KEY=            # sans clé : mode devis uniquement
STRIPE_WEBHOOK_SECRET=
NAMY_WEBHOOK_URL=             # sans URL : pas de transmission, GET /api/orders?unsynced=1 pour rattraper
NAMY_API_KEY=
GOOGLE_MAPS_API_KEY=          # optionnel : distance exacte, sinon estimation par zones IDF
NEXT_PUBLIC_GTAG_ID=          # AW-XXXXXXXXX
NEXT_PUBLIC_GTAG_CONVERSION_LABEL=   # « Commande payée »
NEXT_PUBLIC_GTAG_LEAD_LABEL=         # « Prix affiché » (conversion secondaire sur prix_confirme)
NEXT_PUBLIC_META_PIXEL_ID=      # pixel Meta, chargé après consentement
NEXT_PUBLIC_LINKEDIN_PARTNER_ID=   # LinkedIn Insight Tag, chargé après consentement
NEXT_PUBLIC_LINKEDIN_CONVERSION_ID= # optionnel
```
Modèle complet dans `.env.example`.

## Ligne éditoriale (08/11/2026)
Base de tous les textes : **tout visiteur doit devenir client et pouvoir commander une livraison en quelques clics**. Vocabulaire : « commander une livraison » (pas « transport » ni « demande » pour une commande payée), « prix affiché avant paiement », « sans créer de compte », « chauffeur dédié ». Le particulier est le lecteur par défaut, le professionnel a sa section (`pro.*`, services 2 et 3) et sa question de FAQ. WANYM se présente avec **trois métiers** (`group.items`, `about.body`) : la livraison à la demande (moteur de prix par zone, commande en ligne), la livraison externalisée au service des entreprises, et NAMY, la plateforme de gestion de transport développée par le groupe (nam-y.com). Les promesses chiffrées viennent de NAMY ou des CGV (20 km, 30 min, jour même avant 12h, annulation 24 h / 50 % / 100 %) : ne pas en inventer d'autres dans un texte. Source unique des textes : `site_content` + `services` (seed `supabase/seed.sql` = miroir du live, à régénérer après une modification par l'API).

## Conventions
- Langue du site : français. Code et commits en anglais.
- Composants dans `src/components`, accès données dans `src/lib/supabase`, schémas zod dans `src/lib/schemas`.
- Pas de contenu en dur dans les pages : tout texte éditable passe par `site_content`, tout service par `services`. Seed initial dans `supabase/seed.sql`.
- Mobile first, Lighthouse ≥ 90 sur mobile (le trafic Ads est majoritairement mobile).
- Ne jamais committer de clé. `.env.local` est ignoré.

## État et reste à faire
Fait (en production le 01/11/2026) : layout, accueil, services, tunnel `/commander` aligné sur le formulaire NAMY (prix, créneaux, options servis par NAMY), Stripe Checkout + Invoicing + Tax optionnelle (`docs/stripe.md`), mails, création de la course dans NAMY + retour des statuts (testé de bout en bout : WS-2026-00002 → course NAMY 11588 → planifié → annulé), API contenu/services/commandes/SAV, suivi client, pages légales, sitemap, JSON-LD. Secrets NAMY posés (clé partagée générée dans le vault NAMY, `NAMY_API_KEY` sur Vercel), `CONTENT_API_KEY` régénérée le 01/11, `pricing_rules` supprimée.
**Stripe en live depuis le 06/11/2026** : compte production « WANYM SOLUTION » (`acct_1UX2K8KBiQW2X4fI`, connecteur Stripe autorisé sur la session Claude le 19/11). **Compte entièrement actif depuis le 19/11/2026** (vérification d'identité du représentant passée par preuve de vie ; `charges_enabled` et `payouts_enabled` vrais, cartes, Link, Apple Pay, Google Pay actifs). Libellé de relevé « WANYM SOLUTION » ; virements hebdomadaires le lundi vers le compte Qonto ; **reçus Stripe au client activés le 19/11/2026** (Dashboard → Paramètres → E-mails : « Paiements réussis » et « Remboursements » ; le site ne passe pas `receipt_email`, la case fait foi ; expéditeur stripe.com, pas de domaine personnalisé) — c'est un reçu de paiement, le suivi de livraison reste envoyé par NAMY ; **webhook live recréé le 19/11/2026** (`we_1UdRJxKBiQW2X4fIz328UAHq`, l'ancien `we_1UYpKUK…` est désactivé, à supprimer du Dashboard : son secret ne validait plus la signature, le premier `checkout.session.completed` réel a été rejeté en 400 muet) ; clé restreinte « wanymsolution.com (Vercel) » (écriture Checkout Sessions, Customers, Invoices, Payment Intents, Charges and Refunds ; lecture Disputes : couvre tous les appels de `src/lib/stripe.ts`) dans `STRIPE_SECRET_KEY` ; endpoint webhook live `https://www.wanymsolution.com/api/webhooks/stripe` (8 événements) dans `STRIPE_WEBHOOK_SECRET` ; les deux en Production uniquement, Sensitive, déployées. Les environnements Preview n'ont pas de clé : mode devis. Stripe Tax non activé (le site encaisse le TTC de NAMY).
**Test de bout en bout du 08/11/2026 (WS-2026-00006)** : deux défauts trouvés — (1) la commande payée partait vers NAMY sans `vehicule_id` ni portes (`champs_invalides`) : corrigé, conversion dans le module pur `src/lib/namy-input.ts` (testé) ; (2) Stripe live a refusé la session Checkout (« No valid payment method types ») : les cartes sont bloquées par la vérification d'identité du compte (cf. audit du 16/11), rien à changer dans le code (le SDK 23 n'a plus `payment_method_types`, seulement un filtre `allowed_payment_method_types`).
**Premier paiement réel de bout en bout le 19/11/2026 (WS-2026-00008)** : Checkout live 48 € TTC payé par carte → facture Stripe V0U284NK-0001 → (webhook rejeté par l'ancien secret : commande confirmée par `PATCH`, puis endpoint recréé et redéployé) → course NAMY 12026 → remboursement `re_3UdRG6KBiQW2X4fI1W8TJ2KW` via le connecteur → `charge.refunded` accepté par le nouveau webhook en 4 s → `annuler_expedition_staff` dans NAMY → statut « annulée » redescendu sur le site en 2 s. Le tunnel de paiement est validé en production.
Reste : Google Ads : compte 591-815-9149, balise `AW-18558503421`, conversions « Commande payée » (principale, valeur) et « Prix affiché » (secondaire) posées sur Vercel le 16/11/2026, conversions améliorées (`gtag('set','user_data',{email})` sur la page merci, soumis au consentement) ; Search Console : propriété Domaine `wanymsolution.com` **validée le 16/11/2026** (TXT posé chez OVH), sitemap `https://www.wanymsolution.com/sitemap.xml` soumis le même jour (vérifier l'état « récupéré » sous 48 h), campagnes Facebook (vidéo « frigo Leboncoin ») et LinkedIn (démo retail + NAMY) planifiées dans `docs/campagnes.md` (bandeau de consentement + pixel Meta + Insight Tag LinkedIn implémentés le 16/11/2026 : il reste à poser les identifiants sur Vercel), vérifier `legal.rcs` (greffe) et `legal.director` (gérant de la SARL) via l'API, ajuster la grille « SITE WANYM » dans l'écran Grilles de NAMY (**état chiffré et décisions à prendre : `docs/offre-etat-2026-11.md`**, le devis NAMY mettait 10 à 13 s et échouait 1 fois sur 3 le 19/11 ; **corrigé le jour même** côté NAMY (PR NAM-Y#599 : contexte en cache 5 min + lectures parallèles + géocodage retenté) : 1,0 s médian, 0 échec mesuré après déploiement ; un prix changé dans l'écran Grilles se voit sur le site sous 5 min), Stripe Tax si souhaité (ajouter alors la permission Tax calculations à la clé), clé sandbox + webhook sandbox pour l'environnement Preview si besoin de tester le paiement sur les PR.
