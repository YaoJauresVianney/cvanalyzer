# CV Analyzer

Application web qui analyse un CV avec un agent IA : compétences, faiblesses et améliorations prêtes à copier. Le cahier des charges est dans [cdc.md](cdc.md).

## Démarrer

```bash
npm install
cp .env.example .env.local   # puis remplir les valeurs
npm run dev                  # http://localhost:3000
```

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm test` | Tests automatiques, sans appel à Gemini |
| `npm run typecheck` | Contrôle des types |
| `npm run lint` | Contrôle du code |
| `npm run build` | Version de production |
| `npm run cv` | Recrée les PDF et les DOCX des CV fictifs (`tests/cv`) à partir des textes |
| `npm run analyser -- tests/cv/03-missions-vagues.txt` | Analyse un CV fictif avec la vraie API Gemini (clé dans `.env.local`) |
