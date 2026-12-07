# skincare-app

Diagnostic de peau, routines vérifiées actif par actif, analyseur INCI et journal de suivi.
Next.js 16 (App Router, Server Components), Tailwind CSS v4, Phosphor Icons, Prisma 7 et MySQL.

## Démarrage

```bash
cp .env.example .env        # renseigner DATABASE_URL (conteneur MySQL existant)
npm install                 # génère aussi le client Prisma
npx prisma db push          # crée les tables
npx prisma db seed          # 30 actifs INCI, 20 conflits, 12 produits
npm run dev                 # http://localhost:3000
```

## Scripts

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm test` | Tests du parser INCI, des alertes de routine et des séries |
| `npm run lint` | Vérification TypeScript |

## Organisation

- `prisma/schema.prisma` : modèles User, SkinProfile, Ingredient, IngredientConflict, Product, ProductIngredient, Routine, RoutineStep, RoutineLog, SkinJournal.
- `src/lib/ingredients-data.ts` : référentiel des actifs et des conflits (source unique pour le seed et le parser).
- `src/lib/inci-parser.ts` : découpage INCI, top 5, repère des 1 %, conflits, score de compatibilité.
- `src/lib/routine-check.ts` : conflits entre produits, actifs du soir le matin, SPF manquant.
- `src/app/actions/` : Server Actions (diagnostic, routines, journal, produits).

Les analyses sont indicatives et ne remplacent pas l'avis d'un dermatologue.
