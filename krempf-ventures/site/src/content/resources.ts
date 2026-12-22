export type Block = { h: string } | { p: string } | { ul: string[] } | { note: string };
export type Resource = { slug: string; title: string; summary: string; stage: string; minutes: number; body: Block[] };

export const resources: Resource[] = [
  { slug: "quinze-entretiens-clients", title: "Valider un problème avec quinze entretiens", stage: "Discover et Build", minutes: 4,
    summary: "Comment interroger des clients potentiels sans leur souffler la réponse.",
    body: [
      { p: "Un avis poli sur votre idée ne vaut rien. Ce qui compte, c'est ce que les gens font déjà aujourd'hui pour régler le problème, et ce que cela leur coûte." },
      { h: "Qui interroger" }, { ul: ["Quinze personnes d'un même segment, pas quinze profils différents.", "Pas d'amis proches ni de famille.", "Au moins cinq personnes qui dépensent déjà de l'argent ou du temps pour ce problème."] },
      { h: "Les questions qui apprennent quelque chose" }, { ul: ["Racontez-moi la dernière fois que c'est arrivé.", "Qu'avez-vous fait ? Combien de temps ou d'argent y avez-vous mis ?", "Qu'avez-vous essayé avant ? Pourquoi avoir arrêté ?", "Qui d'autre est concerné par la décision ?"] },
      { h: "Celles à éviter" }, { ul: ["Est-ce que vous achèteriez ce produit ?", "Que pensez-vous de mon idée ?", "Combien seriez-vous prêt à payer ?"] },
      { h: "Décider" }, { p: "Relisez vos notes et comptez. Si moins de cinq personnes sur quinze décrivent spontanément le même problème, changez de segment ou de problème avant de construire quoi que ce soit." },
      { note: "Le seuil de cinq sur quinze est un repère de travail, pas une règle statistique. Il sert à vous obliger à décider." },
    ] },
  { slug: "fixer-son-prix", title: "Fixer son prix sans le deviner", stage: "Build", minutes: 5,
    summary: "Coût de revient, valeur perçue et test : trois bornes pour décider.",
    body: [
      { p: "Le prix se situe entre deux limites : votre coût de revient en bas, la valeur que le client y trouve en haut. Le travail consiste à connaître les deux." },
      { h: "La limite basse : le coût complet" }, { p: "Comptez le temps réel, y compris les devis non signés, les déplacements et l'administratif. Exemple fictif : pour une mission de 10 heures suivie de 4 heures non facturées, avec un objectif de 45 € par heure travaillée et 60 € d'achats, le plancher est de 14 × 45 + 60 = 690 €." },
      { h: "La limite haute : l'alternative du client" }, { p: "Que paierait-il sinon ? Un concurrent, un salarié, son propre temps, ou le coût de ne rien faire. C'est cette alternative qui fixe le plafond, pas vos efforts." },
      { h: "Tester" }, { ul: ["Annoncez un prix ferme à cinq prospects réels.", "Si tous acceptent sans discuter, augmentez de 15 à 20 % pour les cinq suivants.", "Si tous refusent, demandez ce qu'ils ont choisi à la place avant de baisser."] },
      { note: "Vérifiez votre régime de TVA avant d'afficher un prix : un particulier regarde le prix toutes taxes comprises." },
    ] },
  { slug: "dix-premiers-clients", title: "Trouver ses dix premiers clients", stage: "Build et Grow", minutes: 4,
    summary: "Une méthode artisanale, sans budget publicitaire.",
    body: [
      { p: "Les dix premiers clients viennent rarement d'une publicité. Ils viennent d'une liste, de messages personnels et de relances." },
      { h: "Semaine 1 : la liste" }, { p: "Écrivez cinquante noms de personnes ou d'entreprises précises qui ont le problème. Si vous n'arrivez pas à cinquante, votre segment est mal défini." },
      { h: "Semaine 2 : les messages" }, { ul: ["Une phrase sur ce que vous avez remarqué chez eux.", "Une phrase sur le problème que vous réglez.", "Une question simple, à laquelle on répond en dix secondes."] },
      { h: "Semaines 3 et 4 : les relances" }, { p: "Relancez deux fois, à quatre puis à dix jours, en apportant à chaque fois une information utile. Ensuite, arrêtez." },
      { h: "Tenir le compte" }, { p: "Notez contacts, réponses, rendez-vous et ventes. Ces quatre nombres vous disent où cela bloque : la liste, le message, l'entretien ou l'offre." },
      { note: "La prospection par e-mail est encadrée. Pour des particuliers, il faut en principe leur accord préalable. Pour des professionnels, le message doit concerner leur activité et permettre de s'opposer." },
    ] },
  { slug: "mesurer-avant-d-agir", title: "Mesurer avant d'agir : établir sa référence", stage: "Grow et Scale", minutes: 4,
    summary: "Sans point de départ, impossible de savoir ce qui a marché.",
    body: [
      { p: "Une référence est une photographie chiffrée de votre activité avant de changer quoi que ce soit. Elle protège tout le monde : vous savez ce qui a progressé, et votre conseil ne peut pas s'attribuer ce qui existait déjà." },
      { h: "Les quatre nombres à relever" }, { ul: ["Chiffre d'affaires hors taxes encaissé, mois par mois, sur douze mois.", "Coûts directs : achats, sous-traitance, commissions.", "Marge brute : la différence entre les deux.", "Nombre de clients actifs et panier moyen."] },
      { h: "Les pièges" }, { ul: ["Un contrat exceptionnel gonfle la référence : isolez-le et expliquez-le.", "La saisonnalité : comparez un trimestre au même trimestre de l'année précédente.", "Une hausse de prix ou un nouveau client déjà signé avant la mission n'est pas dû à la mission."] },
      { p: "Datez le document, joignez les pièces comptables et faites-le valider par votre expert-comptable." },
    ] },
  { slug: "choisir-un-statut", title: "Choisir un statut : les questions à se poser", stage: "Build", minutes: 5,
    summary: "Préparer le rendez-vous avec votre expert-comptable ou votre avocat.",
    body: [
      { p: "Il n'existe pas de meilleur statut, seulement un statut adapté à une situation. Cette fiche vous aide à préparer la discussion. Elle ne remplace pas un conseil personnalisé." },
      { h: "Six questions à trancher d'abord" }, { ul: ["Serez-vous seul ou plusieurs ?", "Quel chiffre d'affaires et quels achats prévoyez-vous la première année ?", "Avez-vous besoin d'un revenu immédiat, ou percevez-vous des allocations ?", "Quel niveau de protection sociale voulez-vous ?", "L'activité présente-t-elle un risque de responsabilité important ?", "Voulez-vous faire entrer des associés ou des investisseurs ?"] },
      { h: "Repères" }, { ul: ["Micro-entreprise : démarrage simple, charges calculées sur le chiffre d'affaires, frais réels non déductibles.", "EURL : société à associé unique, gérant associé relevant des indépendants.", "SASU : société à associé unique, président assimilé salarié, statuts souples pour accueillir des associés."] },
      { note: "Les seuils, taux et exonérations changent. Vérifiez-les sur entreprendre.service-public.gouv.fr le jour où vous décidez." },
    ] },
];
