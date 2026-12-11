# Petit Cocon 🪺

PWA (installable sur iPhone) avec deux outils, choisis depuis un menu :

## 🌙 Histoires du soir
Génère en français des histoires hypnotiques douces (≈ 3-4 min de lecture) avec les personnages
de l'enfant (1 ou 2), sa journée et sa soirée, pour l'apaiser et l'aider à dormir. Option de
réassurance après les colères.

## 🌩️ SOS crise (pour les parents)
- **SOS** : parcours pas à pas pendant une crise (respiration du parent, scénarios : elle hurle,
  elle frappe/griffe, elle refuse, crise en public, transition), phrases exactes à dire,
  mode « je reste là » avec minuteur, écran « je suis à bout » (dont le 119), et après-crise.
- **Journal** : noter chaque crise en 30 s ; l'app repère les déclencheurs, les moments à risque,
  ce qui aide ; résumé partageable (médecin, conjoint).
- **Prévenir** : bases du jour, minuteur de transition, choix limités, plan à deux, **« Mon coin calme »** pour elle (choisir son émotion, phrase dite à voix haute, 4 actions apaisantes, étoiles de douceur), « bouton
  calme » (respiration) pour l'enfant.
- **Comprendre** : repères simples et quand consulter un professionnel.

100 % hors-ligne, aucune donnée envoyée : tout reste dans le navigateur de chaque téléphone.
L'app ne remplace pas l'avis d'un médecin ou d'un psychologue.

## Fichiers
`index.html` (menu) · `main.js` (routage `#histoires` / `#sos`) · `app.js`, `story.js`, `avatar.js`
(histoires) · `sos.js` (SOS crise) · `sw.js` (hors-ligne) · `manifest.webmanifest`

## Tester en local
    python3 -m http.server 8000   # puis http://localhost:8000
