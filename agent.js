// Agent de démonstration Arkneys – règles de contrôle (même logique que agent_demo.py).
// Entrée : une liste de documents { fichier, lignes } ; sortie : dossiers clients et constats.
// Les seuils ci-dessous sont des exemples, à remplacer par les critères du client.
(function (root) {
  const REVUE_MOIS = { Standard: 36, Accru: 12 };
  const JUSTIFICATIF_MAX_MOIS = 36, EXTRAIT_RC_MAX_MOIS = 36, ECHEANCE_PROCHE_JOURS = 90;
  const TYPES = [
    ['fiche', 'Fiche client', 'Fiche client'],
    ['identite', "Copie de pièce d'identité", "Pièce d'identité"],
    ['domicile', 'Justificatif de domicile', 'Justificatif de domicile'],
    ['form_a', 'Formulaire A', 'Formulaire A'],
    ['form_k', 'Formulaire K', 'Formulaire K'],
    ['registre', 'Extrait du registre du commerce', 'Extrait du registre'],
    ['origine', "Note sur l'origine des fonds", 'Origine des fonds'],
    ['revue', 'Procès-verbal de revue périodique', 'Revue périodique'],
  ];
  const LIBELLES = new Set(['Cocontractant', 'Nature', 'Date de naissance', 'Domicile / siège', 'Pays de résidence fiscale',
    "Date d'ouverture", 'Activité', 'Catégorie de risque', 'Origine des fonds', 'Dernière revue périodique', 'Type', 'Numéro',
    'Nom', 'Prénom', 'Nationalité', "Date d'expiration", 'Titulaire', 'Adresse de livraison', 'Date de la facture', 'Période',
    'Numéro de client', "Relation d'affaires n°", 'Nom et prénom', 'Adresse', 'Raison sociale', 'Siège', 'But',
    "Date de l'extrait", 'Date de la revue', 'Lieu et date', 'Signature']);

  const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const jour = s => { const m = /(\d{2})\.(\d{2})\.(\d{4})/.exec(s || ''); return m ? new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])) : null; };
  const fr = d => d ? String(d.getUTCDate()).padStart(2, '0') + '.' + String(d.getUTCMonth() + 1).padStart(2, '0') + '.' + d.getUTCFullYear() : '';
  const moisEntre = (a, b) => (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth()) - (b.getUTCDate() < a.getUTCDate() ? 1 : 0);
  const jours = (a, b) => Math.round((b - a) / 86400000);

  function lire(lignesBrutes) {
    const lignes = lignesBrutes.map(l => l.trim()).filter(Boolean);
    const t = TYPES.find(([, titre]) => lignes.slice(0, 6).some(l => l.startsWith(titre)));
    const champs = {};
    lignes.forEach((l, i) => {
      if (LIBELLES.has(l) && !(l in champs)) {
        const s = lignes[i + 1] || '';
        champs[l] = (LIBELLES.has(s) || s.startsWith('Note du conseiller')) ? '' : s;
      }
    });
    const m = /Relation d'affaires n°\s*(\d{4})/.exec(lignes.join('\n'));
    if (m) champs.ref = m[1];
    else if (/^\d{4}$/.test(champs["Relation d'affaires n°"] || '')) champs.ref = champs["Relation d'affaires n°"];
    return { type: t ? t[0] : null, champs, lignes };
  }

  function analyser(fichiers, refDate) {
    const docs = [], inconnus = [];
    for (const f of fichiers) {
      // un document déjà lu (par le modèle) arrive avec son type et ses champs ; sinon lecture par règles
      const d = f.champs ? { type: f.type || null, champs: f.champs, lignes: f.lignes || [] } : lire(f.lignes);
      if (!d.type) inconnus.push(f.fichier); else docs.push(Object.assign({ fichier: f.fichier }, d));
    }
    docs.sort((a, b) => a.fichier < b.fichier ? -1 : 1);
    const clients = {};
    for (const d of docs) {
      const c = d.champs;
      if (d.type === 'fiche' && c.ref) {
        clients[c.ref] = { ref: c.ref, nom: c.Cocontractant || '', nature: c.Nature || '', naissance: c['Date de naissance'] || '',
          adresse: c['Domicile / siège'] || '', pays: c['Pays de résidence fiscale'] || '', ouverture: jour(c["Date d'ouverture"]),
          risque: c['Catégorie de risque'] || 'Standard', origine: c['Origine des fonds'] || '',
          revue: jour(c['Dernière revue périodique']), docs: {}, constats: [] };
      }
    }
    const tous = () => Object.values(clients);
    function parNom(nom, indiceDate, adresse) {
      let cand = tous().filter(c => norm(c.nom) === norm(nom));
      if (cand.length > 1 && adresse) { const m = cand.filter(c => norm(c.adresse) === norm(adresse)); if (m.length) cand = m; }
      if (cand.length > 1 && indiceDate) { const m = cand.filter(c => c.ouverture && +c.ouverture === +indiceDate); if (m.length) cand = m; }
      if (cand.length > 1) cand = cand.sort((a, b) => (a.ouverture || 0) - (b.ouverture || 0)).slice(-1);
      return cand[0] || null;
    }
    const orphelins = [];
    for (const d of docs) {
      const ch = d.champs; let c = null;
      if (ch.ref && clients[ch.ref]) c = clients[ch.ref];
      else if (d.type === 'identite') c = parNom((ch['Prénom'] || '') + ' ' + (ch.Nom || ''), jour(d.lignes.slice(-3).join(' ')));
      else if (d.type === 'domicile') c = parNom(ch.Titulaire || '', null, ch['Adresse de livraison']);
      else if (d.type === 'registre') c = parNom(ch['Raison sociale'] || '');
      if (!c) orphelins.push(d.fichier); else (c.docs[d.type] = c.docs[d.type] || []).push(d);
    }
    // doublons
    let doublons = 0; const vus = {};
    const ordre = tous().sort((a, b) => ((b.revue || b.ouverture || 0) - (a.revue || a.ouverture || 0)));
    for (const c of ordre) {
      if (c.nature !== 'Personne physique') continue;
      const cle = norm(c.nom) + '|' + c.naissance;
      if (vus[cle]) { c.doublonDe = vus[cle].ref; vus[cle].constats.push(['info', 'Doublon probable avec la fiche ' + c.ref + ' (à fusionner).']); doublons++; }
      else vus[cle] = c;
    }
    for (const c of tous()) {
      const K = c.constats, D = c.docs;
      const physique = c.nature === 'Personne physique', operationnelle = c.nature.includes('opérationnelle');
      c.categorie = physique ? (norm(c.pays) === 'suisse' ? 'Résident CH' : 'Non-résident') : (c.nature === 'Fondation' ? 'Fondation' : 'Société');
      if (c.doublonDe) K.push(['doublon', 'Même personne que la fiche ' + c.doublonDe + ' (même nom, même date de naissance) : à fusionner.']);
      if (physique) {
        if (!D.identite) K.push(['manquante', "Pièce d'identité absente."]);
        if (!D.domicile) K.push(['manquante', 'Justificatif de domicile absent.']);
      } else if (!D.registre) K.push(['manquante', 'Extrait du registre du commerce absent.']);
      if (operationnelle) {
        if (!D.form_k) K.push(['manquante', 'Détenteur du contrôle non identifié : formulaire K absent' +
          (c.ouverture && c.ouverture.getUTCFullYear() < 2016 ? ' (relation ouverte avant 2016)' : '') + '.']);
      } else if (!D.form_a) K.push(['manquante', 'Formulaire A (ayant droit économique) absent.']);
      if (!c.origine && !D.origine) K.push(['manquante', 'Origine des fonds non documentée.']);
      for (const d of D.identite || []) {
        const exp = jour(d.champs["Date d'expiration"]);
        if (exp && exp < refDate) K.push(['perimee', "Pièce d'identité expirée le " + fr(exp) + '.']);
        else if (exp && jours(refDate, exp) <= ECHEANCE_PROCHE_JOURS) K.push(['echeance', "Pièce d'identité valable jusqu'au " + fr(exp) + ' : à renouveler prochainement.']);
      }
      for (const d of D.domicile || []) {
        const adr = d.champs['Adresse de livraison'] || '', dt = jour(d.champs['Date de la facture']);
        if (norm(adr) !== norm(c.adresse)) K.push(['verifier', 'Adresse du justificatif (' + adr + ', ' + fr(dt) + ') différente de celle de la fiche (' + c.adresse + ').']);
        if (dt && moisEntre(dt, refDate) > JUSTIFICATIF_MAX_MOIS) K.push(['ancien', 'Justificatif de domicile daté du ' + fr(dt) + ' (plus de ' + JUSTIFICATIF_MAX_MOIS + ' mois).']);
      }
      for (const d of D.registre || []) {
        const dt = jour(d.champs["Date de l'extrait"]);
        if (dt && moisEntre(dt, refDate) > EXTRAIT_RC_MAX_MOIS) K.push(['ancien', 'Extrait du registre daté du ' + fr(dt) + ' (plus de ' + EXTRAIT_RC_MAX_MOIS + ' mois).']);
      }
      for (const [cle, nom] of [['form_a', 'Formulaire A'], ['form_k', 'Formulaire K']]) {
        for (const d of D[cle] || []) {
          const i = d.lignes.indexOf('Signature'), fin = i >= 0 ? d.lignes.slice(i + 1) : [];
          if (!fin.some(l => jour(l)) || !fin.some(l => l.startsWith('~'))) K.push(['incomplete', nom + ' sans date ni signature.']);
        }
      }
      const dates = [c.revue].concat((D.revue || []).map(d => jour(d.champs['Date de la revue']))).filter(Boolean);
      c.derniereRevue = dates.length ? new Date(Math.max.apply(null, dates)) : null;
      const delai = REVUE_MOIS[c.risque] || 36;
      if (!c.derniereRevue) {
        if (c.ouverture && moisEntre(c.ouverture, refDate) > delai) K.push(['revue', "Aucune revue depuis l'ouverture le " + fr(c.ouverture) + '.']);
      } else if (moisEntre(c.derniereRevue, refDate) > delai) {
        K.push(['revue', 'Dernière revue le ' + fr(c.derniereRevue) + ' : revue due (rythme de ' + delai + ' mois, risque ' + c.risque.toLowerCase() + ').']);
      }
      const genres = K.map(k => k[0]);
      const ordreStatut = [['doublon', 'Doublon'], ['manquante', 'Pièce manquante'], ['perimee', 'Pièce périmée'], ['incomplete', 'Pièce incomplète'],
        ['verifier', 'À vérifier'], ['revue', 'À revoir'], ['ancien', 'À revoir']];
      const s = ordreStatut.find(([g]) => genres.includes(g));
      c.statut = s ? s[1] : (genres.includes('echeance') ? 'Complet, échéance proche' : 'Complet');
      c.pieces = [];
      for (const [k, , nom] of TYPES) for (const d of D[k] || []) c.pieces.push({ nom, fichier: d.fichier });
    }
    const liste = tous().sort((a, b) => a.ref < b.ref ? -1 : 1);
    const n = g => liste.reduce((t, c) => t + c.constats.filter(k => k[0] === g).length, 0);
    const complets = liste.filter(c => c.statut.startsWith('Complet')).length;
    return { clients: liste, docs, inconnus, orphelins, doublons, complets,
      chiffres: { lus: docs.length + inconnus.length, dossiers: liste.length, doublons, manquantes: n('manquante'),
        perimees: n('perimee') + n('incomplete'), revues: n('revue') } };
  }
  root.ArkneysAgent = { analyser, jour, fr, LIBELLES };
  if (typeof module !== 'undefined') module.exports = root.ArkneysAgent;
})(typeof self !== 'undefined' ? self : globalThis);
