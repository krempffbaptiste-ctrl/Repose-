# SUDORA Business Services

## Audit du projet au départ

| Constat | Décision |
|---|---|
| Le club (adhésions, événements, partenaires) est complet et indépendant | Conservé tel quel, avec ses adresses |
| Le CRM existant suit des lieux partenaires, pas des ventes | Inadapté aux devis et aux marges : CRM distinct pour l’agence |
| Les données du club sont fictives et expirent après 14 jours | L’agence a son propre stockage, vide au départ, sans expiration |
| Identité, composants, droits d’accès et tests sont réutilisables | Repris pour les trois nouvelles interfaces |
| Comptes réels de l’agence | Écrits et testés en local ; à ouvrir avec un projet Supabase |

## Plan technique

1. **Fait.** Règles métier testées (`src/club/agency/engine.ts`), trois interfaces, tables et droits (`0003_agency.sql`), formulaires publics, recherche au registre officiel.
2. **Fait, à ouvrir.** Comptes réels, écrans branchés sur la base, documents privés des demandes. Reste à créer les services (voir MISE_EN_SERVICE).
3. **Ensuite.** Signature et facturation électroniques, e-mails transactionnels, rappels automatiques à l’équipe.

## Plan commercial (propositions à valider)

1. Commencer par deux ou trois pôles où un prestataire fiable est déjà connu. Le site présente les douze, le réseau se construit pôle par pôle.
2. Contrôler deux prestataires par pôle avant de prospecter.
3. Démarrer en apport d’affaires quand le risque d’exécution est difficile à évaluer ; passer en sous-traitance quand le périmètre est maîtrisé.
4. Fixer chaque prix à partir d’un coût accepté par écrit. Marge visée provisoire : 30 %, modifiable dans les réglages.
5. Suivre chaque semaine les demandes qualifiées, les devis sans réponse et la marge par pôle.

## Les trois cadres

| | Sous-traitance | Apport d’affaires | Mandat |
|---|---|---|---|
| Le client signe avec | SUDORA | Le prestataire | Le prestataire, plus un mandat à SUDORA |
| Le client paie | SUDORA | Le prestataire | Le prestataire et les honoraires |
| SUDORA gagne | L’écart entre prix et coût | Une commission du prestataire | Des honoraires du client |
| Le client voit | Un prix global | Le prix et l’existence d’une commission | Le prix et les honoraires |

Un mandat payé par le client exclut toute rémunération du prestataire. Ces cadres doivent être validés par un avocat.

## Règles tenues par le code

- Un devis part seulement si chaque prestataire a accepté le prix et le cadre.
- Une affaire se gagne uniquement par un devis accepté.
- Une mission démarre seulement si les quatre contrôles de chaque prestataire sont à jour.
- Une commission, des honoraires ou un solde se facturent après le fait prévu au contrat, une seule fois.
- Le client ne voit ni coût ni marge. Le prestataire ne voit ni prix de vente ni nom du client.
- Une opposition bloque la préparation de messages. Aucun envoi en nombre n’existe.
- Un contrat accepté empêche l’effacement de la fiche.

## Limites actuelles

- Tant que les comptes ne sont pas ouverts, les données restent dans un seul navigateur : le client, le prestataire et l’équipe ne travaillent pas encore chacun sur leur appareil.
- La vérification des prestataires est humaine. Aucun service externe n’est interrogé automatiquement pour les attestations.
