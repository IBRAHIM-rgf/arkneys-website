// Fonction serveur : relaie la lecture d'un document au modèle hébergé chez Infomaniak (AI Services).
// La clé reste côté serveur (variable d'environnement), jamais dans la page.
// Variables attendues dans les réglages du projet Vercel :
//   INFOMANIAK_TOKEN    clé d'accès (Token API)             – secrète
//   CODE_ACCES          code à saisir dans la page          – secret
//   INFOMANIAK_PRODUIT  Product ID AI Services              – non secret
//   INFOMANIAK_MODELE   modèle par défaut (facultatif)
// À utiliser uniquement avec des documents fictifs : le texte transite par ce serveur.
const crypto = require('crypto');

const CONSIGNE = `Tu lis un document issu du dossier d'un client d'un gérant de fortune suisse.
Réponds uniquement par un objet JSON, sans texte autour, avec exactement ces clés :
- "type" : une valeur parmi "fiche" (fiche client ou profil KYC), "identite" (copie de pièce d'identité), "domicile" (justificatif de domicile), "form_a" (formulaire A, ayant droit économique), "form_k" (formulaire K, détenteur du contrôle), "registre" (extrait du registre du commerce), "origine" (note sur l'origine des fonds), "revue" (procès-verbal de revue périodique), "autre".
- "reference" : le numéro de la relation d'affaires s'il figure dans le document, sinon null.
- "titulaire" : le nom complet du client ou la raison sociale concernés par le document, sinon null.
- "prenom", "nom" : pour une pièce d'identité uniquement, sinon null.
- "nature" : pour une fiche client, la nature du client recopiée telle qu'elle est écrite, sinon null.
- "date_naissance", "adresse", "pays_residence_fiscale", "date_ouverture" : s'ils figurent, sinon null. Pour un justificatif de domicile, "adresse" est l'adresse attestée par le document.
- "categorie_risque" : "Standard" ou "Accru" si indiqué, sinon null.
- "origine_fonds" : le texte du champ origine des fonds d'une fiche client ; null si le champ est vide.
- "derniere_revue" : la date de la dernière revue périodique indiquée sur une fiche client ; null si vide.
- "date_document" : la date du document (facture, extrait, revue, lieu et date), sinon null.
- "date_expiration" : pour une pièce d'identité, sinon null.
- "signe" : true si le document porte une signature, false s'il prévoit une signature mais qu'elle manque, null sinon.
- "date_signature" : la date à côté de la signature, sinon null.
Toutes les dates au format JJ.MM.AAAA. N'invente rien : si une information n'est pas dans le document, mets null.`;

const base = () => (process.env.INFOMANIAK_API_BASE || 'https://api.infomaniak.com/1/ai/') + encodeURIComponent(process.env.INFOMANIAK_PRODUIT || '') + '/openai';

function repondre(res, statut, objet) {
  res.statusCode = statut;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(objet));
}
function corps(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  if (typeof req.body === 'string') { try { return Promise.resolve(JSON.parse(req.body)); } catch (e) { return Promise.resolve({}); } }
  return new Promise(ok => {
    let t = '';
    req.on('data', c => { t += c; if (t.length > 200000) req.destroy(); });
    req.on('end', () => { try { ok(JSON.parse(t || '{}')); } catch (e) { ok({}); } });
    req.on('error', () => ok({}));
  });
}
function codeValide(code) {
  const attendu = process.env.CODE_ACCES || '';
  if (!attendu || typeof code !== 'string') return false;
  const a = crypto.createHash('sha256').update(code).digest(), b = crypto.createHash('sha256').update(attendu).digest();
  return crypto.timingSafeEqual(a, b);
}
async function infomaniak(chemin, charge) {
  const r = await fetch(base() + chemin, {
    method: charge ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + process.env.INFOMANIAK_TOKEN, 'Content-Type': 'application/json' },
    body: charge ? JSON.stringify(charge) : undefined,
  });
  const texte = await r.text();
  let json = null; try { json = JSON.parse(texte); } catch (e) { /* réponse non JSON */ }
  return { ok: r.ok, statut: r.status, json, texte };
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return repondre(res, 405, { erreur: 'Méthode non autorisée.' });
  const manque = ['INFOMANIAK_TOKEN', 'CODE_ACCES', 'INFOMANIAK_PRODUIT'].filter(k => !process.env[k]);
  if (manque.length) return repondre(res, 503, { erreur: 'Service non configuré.', manque });
  const d = await corps(req);
  if (!codeValide(d.code)) return repondre(res, 401, { erreur: "Code d'accès incorrect." });
  try {
    if (d.action === 'modeles') {
      const r = await infomaniak('/models');
      if (!r.ok) return repondre(res, 502, { erreur: 'Infomaniak a répondu ' + r.statut + '.', detail: r.texte.slice(0, 300) });
      const liste = (r.json && (r.json.data || r.json)) || [];
      const ids = (Array.isArray(liste) ? liste : []).map(m => m && m.id).filter(Boolean);
      return repondre(res, 200, { modeles: ids, defaut: process.env.INFOMANIAK_MODELE || null });
    }
    if (d.action === 'lire') {
      const texte = typeof d.texte === 'string' ? d.texte.slice(0, 12000) : '';
      const modele = (typeof d.modele === 'string' && d.modele.length < 120 && d.modele) || process.env.INFOMANIAK_MODELE;
      if (!texte.trim()) return repondre(res, 400, { erreur: 'Document sans texte lisible.' });
      if (!modele) return repondre(res, 400, { erreur: 'Aucun modèle choisi.' });
      const r = await infomaniak('/chat/completions', { model: modele, temperature: 0, max_tokens: 700,
        messages: [{ role: 'system', content: CONSIGNE }, { role: 'user', content: texte }] });
      if (!r.ok) return repondre(res, 502, { erreur: 'Infomaniak a répondu ' + r.statut + '.', detail: r.texte.slice(0, 300) });
      const contenu = (((r.json || {}).choices || [{}])[0].message || {}).content || '';
      const m = /\{[\s\S]*\}/.exec(contenu);
      let lecture = null; try { lecture = m ? JSON.parse(m[0]) : null; } catch (e) { lecture = null; }
      const u = (r.json || {}).usage || {};
      return repondre(res, 200, { lecture, jetons: { lus: u.prompt_tokens || 0, produits: u.completion_tokens || 0 } });
    }
    return repondre(res, 400, { erreur: 'Action inconnue.' });
  } catch (e) {
    return repondre(res, 502, { erreur: 'Le service Infomaniak est injoignable.' });
  }
};
