# Décisions projet — MedicalGest

> Registre officiel des décisions. Chaque décision est datée et fait foi jusqu'à
> modification écrite par le client.

## D1 — Langage : TypeScript ✅ (2026-12-20)

Le cahier indique « Nuxt.js avec JavaScript ». **Décision : garder TypeScript**
(sur-ensemble strict de JavaScript, exécution identique, moins d'erreurs — renforce
l'exigence 4.3 du cahier « validation et contrôles de cohérence »). Fait valider au
client lors de la recette du périmètre.

## D2 — Interface : composants maison (pas de PrimeVue) ✅ (2026-12-20)

Le cahier liste « Vue.js, Tailwind CSS et PrimeVue ». **Décision : garder les
composants maison** (design system Carrelfolio : fenêtres signature, spotlight,
thème sombre/clair) + TipTap 3.30.1 (texte riche sanitisé) + vue-draggable-plus +
lucide-vue-next. PrimeVue ne sera introduit que si un besoin non couvert apparaît
(à réévaluer pour les gros tableaux de rapports, module 10).

## D3 — Site public de réservation : CONSERVÉ ✅ (2026-12-20)

Le site public (accueil cabinet, prise de rendez-vous en ligne) est **maintenu** en
complément de l'application interne, comme vitrine du cabinet. Précautions :
- Les patients qui réservent en ligne obtiennent un compte portail, mais le **registre
  du cabinet reste la référence** (les fiches patients internes existent avec ou sans
  compte — un patient « comptoir » créé par la secrétaire n'a pas de compte).
- L'application interne reste l'outil principal ; le site public est un canal d'entrée.
- FedaPay/Brevo/Jitsi (déjà intégrés) restent branchés sur ce canal public uniquement.

## D4 — Stockage privé des documents : R2 recommandé, abstraction immédiate ⏳ (2026-12-20)

Le cahier (§5.1) exige un « stockage privé et sécurisé séparé de la base » avec accès
privé contrôlé (§4.3) et validation APDP avant données réelles (§6).

### Propositions (à faire valider par le client)

| Option | Atouts | Limites | Coût indicatif |
|---|---|---|---|
| **Cloudflare R2** ★ recommandée | S3-compatible, URLs signées courtes, chiffrement au repos, **trafic sortant gratuit** (consultation des PDF/images sans surcoût), DPA contractuelle disponible | Compte Cloudflare supplémentaire ; validation APDP des sous-traitants requise (§6) | ~0,015 $/Go/mois, egress 0 $ |
| Vercel Blob | Intégration native au déploiement, API simple, blobs privés + URLs signées | Politiques de rétention moins fines, coût supérieur | à partir de ~0,03 $/Go/mois |
| Backblaze B2 | Le moins cher du marché, S3-compatible | Console rustique, sous-traitant moins connu des régulateurs | ~6 $/To/mois |
| Supabase Storage | Privé + RLS, simple | Fournisseur de plus, egress facturé | plan gratuit puis payant |
| Base PostgreSQL (bytea chiffré AES-256-GCM) | Un seul fournisseur (Neon), chiffrement applicatif déjà implémenté dans le projet | Contredit le §5.1 (« séparé de la base »), alourdit les sauvegardes BD, inadapté aux gros PDF | inclus Neon |

### Décision d'implémentation (indépendante du choix final)

Le code des documents passe **dès maintenant par une abstraction unique**
`server/utils/storage.ts` avec deux drivers :
- `local` (développement/démo) : dossier `.data/documents` hors dépôt git, accessible
  uniquement par l'API serveur ;
- `s3` (production) : Cloudflare R2 ou tout S3-compatible via variables d'environnement
  (`S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` — déjà prévues
  dans `docs/API_KEYS.md`).

La table `documents` ne stocke que des **métadonnées + référence** (§5.2 du cahier) ;
tout téléchargement passe par une URL signée à durée courte ou un stream serveur avec
vérification des permissions. Le choix R2 est recommandé mais la bascule ne coûte
qu'une configuration — le client peut décider plus tard sans refonte.
