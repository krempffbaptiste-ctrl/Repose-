# Estimation des coûts d’exploitation

**Ce sont des hypothèses de travail, hors taxes, à confirmer par devis.** Tarifs publics relevés en décembre 2026 : ils changent souvent.

## Tarifs utilisés

| Service | Tarif | Source |
|---|---|---|
| Vercel Pro | 20 $ par mois avec 1 siège et 20 $ d’usage, puis 20 $ par siège | [vercel.com](https://vercel.com/docs/plans/pro-plan) |
| Neon (PostgreSQL) | Launch 0,106 $ et Scale 0,222 $ par unité-heure, 0,35 $ par Go et par mois | [neon.com](https://neon.com/pricing) |
| Resend (e-mail) | environ 20 $ pour 50 000 e-mails, 35 $ pour 100 000. Chiffres de sources tierces, non confirmés sur le site officiel. | [resend.com](https://resend.com/pricing) |

## Infrastructure par mois

| Poste | Pilote, 100 pers. | 1 000 pers. | 10 000 pers. | 50 000 pers. |
|---|---:|---:|---:|---:|
| Base : calcul | 39 $ | 77 $ | 648 $ | 1 945 $ |
| Base : stockage | 2 $ | 18 $ | 175 $ | 875 $ |
| Application | 20 $ | 20 à 60 $ | 160 à 360 $ | 500 à 1 500 $ |
| E-mails | 0 à 20 $ | 20 $ | 35 $ | 300 à 650 $ |
| Surveillance, sauvegarde externe, pare-feu | 0 $ | 30 $ | 150 à 300 $ | 500 à 1 000 $ |
| **Total** | **61 à 81 $** | **165 à 205 $** | **1 168 à 1 518 $** | **4 120 à 5 970 $** |

Hypothèses de calcul :
- calcul moyen : 0,5 unité (pilote), 1 (1 000), en offre Launch ; 4 (10 000) et 12 (50 000), en offre Scale ; 730 h par mois ;
- stockage : 5 Go, 50 Go, 500 Go et 2,5 To, soit environ 50 Mo par personne ;
- les lignes « application », « e-mails » à 50 000 personnes et « surveillance » sont des ordres de grandeur, pas des tarifs relevés.

À partir de 10 000 personnes, un contrat négocié ou un hébergement européen dédié peut changer nettement ces montants.

## Dépenses hors infrastructure

Ces lignes pèsent bien plus que les serveurs. Les fourchettes sont **nos hypothèses**, à remplacer par des devis.

| Poste | Ordre de grandeur | Quand |
|---|---|---|
| Audit de sécurité et tests d’intrusion | 8 000 à 25 000 € | avant la production, puis chaque année |
| Avocat en droit social et DPO | 5 000 à 20 000 € | avant la production |
| Audit d’accessibilité | 3 000 à 8 000 € | avant un déploiement large |
| Maintenance et support | 0,5 à 2 personnes | en continu |
| Logiciel de paie connecté | sur devis, souvent par bulletin | phase 3 |
| Signature électronique | abonnement et coût par signature, sur devis | phase 3 |
| Comptes Apple et Google | 99 $ par an et 25 $ une fois | si applications natives |
| IA | à l’usage, à plafonner | phase 3 |
