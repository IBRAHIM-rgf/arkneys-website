// Jeu de dossiers FICTIFS d'un gérant de fortune inventé (« Gestion Exemple SA »).
// Toutes les personnes, sociétés et adresses sont générées au hasard : aucune n'est réelle.
// Chaque document est produit sous la forme de ses lignes de texte, comme après lecture d'un PDF.
(function (root) {
  function alea(g) { return function () { g |= 0; g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const PRENOMS = ['Hélène', 'Arnaud', 'Ingrid', 'Karim', 'Yuki', 'Livia', 'Tomás', 'Odile', 'Bastien', 'Mathilde', 'Rémi', 'Léonie', 'Dorian', 'Salomé', 'Edgar', 'Noémie', 'Anselme', 'Clémence', 'Octave', 'Romane', 'Théodore', 'Apolline', 'Gaspard', 'Élise', 'Lucien', 'Margaux', 'Firmin', 'Solène', 'Aurélien', 'Bérénice'];
  const NOMS = ['Marchetti', 'Delacroze', 'Sørbakken', 'Benhalima', 'Tanabe', 'Montefiori', 'Echenique', 'Kerhuel', 'Valmorin', 'Aubrecht', 'Castagnet', 'Farnoux', 'Rochat-Vuille', 'Perrinjaquet', 'Lodevic', 'Brannois', 'Haldimann', 'Corthésy', 'Vandelle', 'Ostermund', 'Queyrel', 'Dombresson', 'Ansermet', 'Triboulet', 'Zellweg', 'Morandini', 'Achermatt', 'Bellefontaine', 'Guillermoz', 'Savioz'];
  const RUES = ['Chemin des Aulnes', 'Rue de la Fontaine', 'Avenue des Cèdres', 'Rue des Érables', 'Route du Village', 'Rue des Peupliers', 'Chemin du Verger', 'Rue du Moulin', 'Avenue des Tilleuls', 'Chemin de la Combe', 'Rue du Clos', 'Route des Vignes'];
  const VILLES = ['1204 Genève', '1205 Genève', '1206 Genève', '1207 Genève', '1224 Chêne-Bougeries', '1227 Carouge', '1255 Veyrier', '1260 Nyon', '1223 Cologny', '1245 Collonge-Bellerive'];
  const ETRANGER = [['Espagnole', 'Espagne', 'Calle Inventada', '28001 Madrid'], ['Italienne', 'Italie', 'Via Inventata', '20121 Milano'], ['Norvégienne', 'Norvège', 'Oppdiktet gate', '0150 Oslo'], ['Française', 'France', 'Rue Imaginée', '75008 Paris'], ['Belge', 'Belgique', 'Avenue Fictive', '1050 Bruxelles'], ['Allemande', 'Allemagne', 'Erfundene Strasse', '80331 München']];
  const METIERS = ['Médecin indépendante', "Cadre dans l'horlogerie", 'Architecte associée', 'Ingénieur', 'Consultante', 'Avocate', 'Entrepreneur retraité', 'Notaire retraité', 'Pharmacienne', 'Dirigeant de PME', 'Chirurgien-dentiste', 'Galeriste'];
  const ORIGINES = ['Revenus professionnels et épargne', 'Salaire et bonus', "Vente d'une entreprise familiale", 'Héritage', 'Épargne et prévoyance', 'Revenus professionnels'];
  const SOCIETES = [['Valmora', 'Négoce de matériel médical'], ['Corvane', 'Détention de participations'], ['Lysandre', 'Conseil en ingénierie'], ['Ormeval', 'Immobilier commercial'], ['Belcastel', 'Négoce de vins'], ['Tessaline', 'Édition de logiciels'], ['Aurigny', 'Horlogerie de sous-traitance'], ['Montségur', 'Détention de participations'], ['Clairval', 'Logistique'], ['Nordane', 'Conseil en gestion'], ['Sylvère', 'Détention de participations'], ['Brumaire', 'Négoce de matières premières']];
  const ENTETE = ['SPÉCIMEN FICTIF', 'Gestion Exemple SA (société fictive) · Rue Imaginaire 1 · 1200 Genève', 'Document fictif créé pour une démonstration. Aucune personne ni société réelle.'];
  const d2 = n => String(n).padStart(2, '0');

  function generer(n, graine) {
    const r = alea(graine), pick = a => a[Math.floor(r() * a.length)], ent = (a, b) => a + Math.floor(r() * (b - a + 1));
    const date = (a1, a2) => { const an = ent(a1, a2); return d2(ent(1, 28)) + '.' + d2(ent(1, an === 2026 ? 11 : 12)) + '.' + an; };
    const docs = [], noms = new Set();
    let compteur = 11;
    function fichier(c, genre) {
      const cle = (c.nom || c.titulaire).split(' ')[0].toLowerCase();
      const formes = ['scan_' + String(compteur).padStart(4, '0') + '.pdf', genre + ' ' + cle + '.pdf', 'DOC-' + c.ouverture.slice(6) + '-' + d2(compteur % 97) + '.pdf', 'IMG_' + (4000 + compteur) + '.pdf', c.ref + '_' + genre + '.pdf', cle + ' ' + genre + ' ' + c.ref + '.pdf'];
      compteur++;
      let f = pick(formes);
      while (noms.has(f)) f = f.replace('.pdf', ' (' + ent(2, 99) + ').pdf');
      noms.add(f); return f;
    }
    const sig = (qui, dt, signe) => ['Lieu et date', 'Signature'].concat(signe === false ? [] : [dt, '~ ' + qui + ' ~']);
    const ajoute = (c, genre, lignes) => docs.push({ fichier: fichier(c, genre), lignes: ENTETE.concat(lignes) });

    function fiche(c) {
      const l = ['Fiche client – profil KYC', "Relation d'affaires n° " + c.ref, 'Cocontractant', c.titulaire, 'Nature', c.nature];
      if (c.naissance) l.push('Date de naissance', c.naissance);
      l.push('Domicile / siège', c.adresse, 'Pays de résidence fiscale', c.pays, "Date d'ouverture", c.ouverture, 'Activité', c.activite, 'Catégorie de risque', c.risque, 'Origine des fonds');
      if (c.origine) l.push(c.origine);
      l.push('Dernière revue périodique');
      if (c.revue) l.push(c.revue);
      ajoute(c, 'fiche', l.concat(sig('Conseiller', 'Genève, le ' + c.ouverture)));
    }
    const piece = (c, exp) => ajoute(c, c.pieceType === 'Passeport' ? 'passeport' : 'CI', ["Copie de pièce d'identité", "Copie certifiée conforme à l'original présenté", 'photo', 'Type', c.pieceType, 'Numéro', 'X' + ent(1000000, 9999999), 'Nom', c.nom, 'Prénom', c.prenom, 'Date de naissance', c.naissance, 'Nationalité', c.nationalite, "Date d'expiration", exp, "Copie établie par le conseiller lors de l'ouverture de la relation d'affaires."].concat(sig('Conseiller', 'Genève, le ' + c.ouverture)));
    const domicile = (c, adr, dt) => ajoute(c, 'justificatif', ['Justificatif de domicile', "Facture d'électricité (fournisseur fictif Énergie Exemple)", 'Titulaire', c.titulaire, 'Adresse de livraison', adr, 'Date de la facture', dt, 'Période', 'Trimestre précédent', "Ce document atteste de l'adresse du titulaire à la date indiquée."]);
    const formA = (c, signe) => ajoute(c, 'formulaire A', ['Formulaire A', "Identification de l'ayant droit économique des valeurs patrimoniales", "Relation d'affaires n°", c.ref, 'Cocontractant', c.titulaire, 'Le cocontractant déclare que la ou les personnes suivantes sont les ayants droit économiques des valeurs patrimoniales déposées :', 'Nom et prénom', c.ade, 'Le cocontractant s\'engage à communiquer spontanément toute modification.'].concat(sig(c.titulaire, 'Genève, le ' + c.ouverture, signe)));
    const formK = c => ajoute(c, 'formulaire K', ['Formulaire K', 'Identification du détenteur du contrôle (personne morale opérationnelle)', "Relation d'affaires n°", c.ref, 'Cocontractant', c.titulaire, 'Le cocontractant déclare que la personne suivante détient au moins 25 % du capital ou des voix :', 'Nom et prénom', c.ade].concat(sig(c.titulaire, 'Genève, le ' + c.ouverture)));
    const origine = c => ajoute(c, 'origine', ["Note sur l'origine des fonds", "Relation d'affaires n° " + c.ref + ' · ' + c.titulaire, 'Les avoirs proviennent de : ' + c.origineNote.toLowerCase() + '. Justificatifs consultés et versés au dossier.'].concat(sig('Conseiller', 'Genève, le ' + c.ouverture)));
    const registre = (c, dt) => ajoute(c, 'RC', ['Extrait du registre du commerce', 'Extrait fictif, sans valeur officielle', 'Raison sociale', c.titulaire, 'Siège', c.adresse, 'But', c.activite, "Date de l'extrait", dt, 'Personnes inscrites : ' + c.ade + ', organe dirigeant.']);
    const revue = (c, dt, texte) => ajoute(c, 'revue', ['Procès-verbal de revue périodique', "Relation d'affaires n° " + c.ref + ' · ' + c.titulaire, 'Date de la revue', dt, 'Catégorie de risque', c.risque, texte].concat(sig('Responsable compliance', 'Genève, le ' + dt)));

    const CAS = [['ok', 40], ['echeance', 4], ['expire', 9], ['sansDomicile', 6], ['adresse', 5], ['sansOrigine', 5], ['jamaisRevu', 7], ['revueTard', 10], ['formNonSigne', 4], ['justifAncien', 6], ['sansK', 4]];
    const total = CAS.reduce((t, c) => t + c[1], 0);
    const tirerCas = () => { let x = r() * total; for (const [k, p] of CAS) { if ((x -= p) < 0) return k; } return 'ok'; };
    const personnes = [], pris = new Set();
    const unique = f => { let v, i = 0; do { v = f(); } while (pris.has(v.join(' ')) && ++i < 200); pris.add(v.join(' ')); return v; };
    for (let i = 0; i < n; i++) {
      const ref = String(1001 + i), accru = r() < 0.15, risque = accru ? 'Accru' : 'Standard';
      let cas = tirerCas();
      const t = r(), morale = t > 0.85, fondation = t > 0.97;
      const c = { ref, risque };
      const revueOk = accru ? date(2026, 2026) : date(2024, 2026), revueVieille = accru ? date(2023, 2024) : date(2019, 2022);
      if (morale) {
        const [base, but, forme] = unique(() => { const x = pick(SOCIETES); return [x[0], x[1], fondation ? 'Fondation' : pick(['Holding SA', 'Trading Sàrl', 'Partners SA', 'Invest SA'])]; });
        const domiciliee = !fondation && /participations/.test(but);
        Object.assign(c, { titulaire: fondation ? 'Fondation ' + base : base + ' ' + forme, nature: fondation ? 'Fondation' : (domiciliee ? 'Société de domicile' : 'Personne morale opérationnelle'), adresse: pick(RUES) + ' ' + ent(1, 60) + ', ' + pick(VILLES), pays: 'Suisse', activite: fondation ? 'Soutien à la formation et à la culture' : but, ade: pick(PRENOMS) + ' ' + pick(NOMS) });
        if (c.nature !== 'Personne morale opérationnelle' && cas === 'sansK') cas = 'ok';
        if (['echeance', 'expire', 'sansDomicile', 'adresse', 'justifAncien'].includes(cas)) cas = 'revueTard';
        c.ouverture = cas === 'sansK' ? date(2011, 2015) : date(2014, 2024);
        c.origine = cas === 'sansOrigine' ? '' : (fondation ? 'Dotation du fondateur' : "Bénéfices de l'activité");
        c.origineNote = c.origine;
        c.revue = cas === 'jamaisRevu' ? '' : (cas === 'revueTard' || cas === 'sansK' ? revueVieille : revueOk);
        if (cas === 'jamaisRevu') c.ouverture = date(2015, 2021);
        fiche(c); registre(c, cas === 'ok' || cas === 'formNonSigne' ? date(2025, 2026) : date(2024, 2026));
        if (c.nature === 'Personne morale opérationnelle') { if (cas !== 'sansK') formK(c); } else formA(c, cas !== 'formNonSigne');
        if (c.origine) origine(c);
        if (c.revue) revue(c, c.revue, cas === 'ok' ? 'Statuts, organes et ayant droit économique contrôlés. Aucun changement.' : 'Dossier contrôlé à cette date.');
        continue;
      }
      const etr = r() < 0.18 ? pick(ETRANGER) : null;
      const [prenom, nom] = unique(() => [pick(PRENOMS), pick(NOMS)]);
      Object.assign(c, { prenom, nom, nature: 'Personne physique', naissance: date(1945, 1994), nationalite: etr ? etr[0] : 'Suisse', pays: etr ? etr[1] : 'Suisse', adresse: etr ? etr[2] + ' ' + ent(1, 90) + ', ' + etr[3] : pick(RUES) + ' ' + ent(1, 60) + ', ' + pick(VILLES), activite: pick(METIERS), pieceType: r() < 0.6 ? 'Passeport' : "Carte d'identité" });
      c.titulaire = c.prenom + ' ' + c.nom; c.ade = c.titulaire;
      c.ouverture = cas === 'jamaisRevu' ? date(2014, 2021) : date(2012, 2024);
      c.origine = cas === 'sansOrigine' ? '' : pick(ORIGINES); c.origineNote = c.origine;
      c.revue = cas === 'jamaisRevu' ? '' : (cas === 'revueTard' ? revueVieille : revueOk);
      fiche(c);
      piece(c, cas === 'expire' ? date(2021, 2025) : cas === 'echeance' ? d2(ent(1, 28)) + '.' + d2(ent(1, 2)) + '.2027' : date(2028, 2034));
      if (cas !== 'sansDomicile') domicile(c, cas === 'adresse' ? pick(RUES) + ' ' + ent(61, 99) + ', 1260 Nyon' : c.adresse, cas === 'justifAncien' ? date(2018, 2022) : date(2024, 2026));
      formA(c, cas !== 'formNonSigne');
      if (c.origine) origine(c);
      if (c.revue) revue(c, c.revue, cas === 'ok' ? 'Identité, adresse, ayant droit économique et profil de risque contrôlés. Aucun changement.' : cas === 'sansDomicile' ? 'Justificatif de domicile demandé au client, non reçu à ce jour.' : 'Dossier contrôlé à cette date.');
      personnes.push(c);
    }
    // deux doublons : même personne reprise d'un ancien système, sans accents, avec une vieille fiche
    for (let k = 0; k < 2 && personnes.length; k++) {
      const o = personnes[Math.floor(r() * personnes.length)];
      const c = Object.assign({}, o, { ref: String(1001 + n + k), prenom: o.prenom.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), ouverture: date(2009, 2011), revue: '', origine: '', adresse: pick(RUES) + ' ' + ent(1, 60) + ', ' + pick(VILLES) });
      c.titulaire = c.prenom + ' ' + c.nom;
      fiche(c); piece(c, date(2019, 2022));
    }
    // mélange : les fichiers arrivent en vrac
    for (let i = docs.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [docs[i], docs[j]] = [docs[j], docs[i]]; }
    return docs;
  }
  root.ArkneysJeu = { generer };
  if (typeof module !== 'undefined') module.exports = root.ArkneysJeu;
})(typeof self !== 'undefined' ? self : globalThis);
