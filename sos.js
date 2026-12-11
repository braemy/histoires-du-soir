/* SOS crise — un coach de poche pour les parents d'un enfant de 3 ans en pleine "crise".
 * 4 onglets : SOS (pendant), Journal (repérer les déclencheurs), Prévenir, Comprendre.
 * Tout reste sur l'appareil (localStorage). Aucune donnée envoyée.
 */
(function () {
  'use strict';

  var KEY = 'cocon.sos.v1';
  var root = document.getElementById('sos');

  /* ---------- Données ---------- */
  var DEFAULT_PLAN = {
    regle: 'On ne tape pas, on ne griffe pas : on ne fait pas mal.',
    phrase: 'Je suis là. Tu es en sécurité.',
    coin: '',
    alt: 'Taper dans un coussin, taper des pieds, serrer très fort les poings',
    relais: 'Si l\'un de nous est à bout, il dit « relais » et l\'autre prend la suite, sans reproche.'
  };
  var D = load();
  function load() {
    var d = {};
    try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    d.name = d.name || '';
    d.plan = Object.assign({}, DEFAULT_PLAN, d.plan || {});
    d.entries = d.entries || [];
    d.check = d.check || { d: '', done: [] };
    d.stars = d.stars || 0;
    return d;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function nm() { return D.name.trim() ? esc(D.name.trim()) : ''; }

  /* ---------- Contenu : scénarios de crise ---------- */
  var SCEN = {
    storm: { emoji: '😭', title: 'Elle hurle, se jette par terre', steps: [
      { t: 'Mets-la en sécurité', d: 'Éloigne ce qui peut blesser. Accroupis-toi à sa hauteur, à un ou deux pas.' },
      { t: 'Peu de mots, voix basse et lente', say: 'Je suis là. Tu es très fâchée.' },
      { t: 'Ne raisonne pas, ne négocie pas', d: 'Pendant la tempête, elle ne peut pas entendre les explications. Elles viendront après, quand elle sera calme.' },
      { t: 'Propose le contact, sans l\'imposer', say: 'Tu veux un câlin, ou je reste à côté ?' },
      { t: 'Si la crise vient d\'un « non », le « non » reste', d: 'Dis-le doucement une seule fois, puis tais-toi. Céder maintenant lui apprendrait que crier fonctionne.' }
    ] },
    hit: { emoji: '👊', title: 'Elle frappe, griffe ou mord', steps: [
      { t: 'Arrête le geste, calmement et fermement', d: 'Attrape doucement sa main ou son poignet, sans serrer.', say: 'Stop. Je ne te laisse pas me faire mal.' },
      { t: 'Protège-toi', d: 'Recule d\'un pas, protège ton visage. Si tu la portes, pose-la au sol en sécurité. Ne tape pas en retour et ne mords pas « pour lui faire comprendre » : elle apprend ce qu\'elle voit.' },
      { t: 'Nomme ce qu\'elle ressent', say: 'Tu es tellement en colère que tes mains veulent taper.' },
      { t: 'Donne une autre façon de sortir la colère', say: 'Tu peux taper le coussin, taper des pieds, serrer très fort tes poings.', plan: 'alt' },
      { t: 'Après le calme : un mot simple, sans leçon', say: 'Tu m\'as fait mal. On ne tape pas. Quand tu es fâchée, tu peux…' }
    ] },
    no: { emoji: '🙅', title: 'Elle refuse, elle dit non à tout', steps: [
      { t: 'Reste calme, change la forme de la demande', d: 'Un ordre déclenche le « non ». Un choix limité lui rend un peu de contrôle.', say: 'Tu mets le pull rouge ou le pull bleu ?' },
      { t: 'Préviens avant de changer d\'activité', say: 'Encore deux minutes, puis on y va.' },
      { t: 'Reconnais ce qu\'elle ressent', say: 'Tu n\'as pas envie. C\'est difficile. Et c\'est quand même l\'heure.' },
      { t: 'Si elle ne bouge pas : aide-la, sans débat', say: 'Je vais t\'aider.', d: 'Fais le geste avec elle, calmement, sans discuter.' }
    ] },
    public: { emoji: '🏪', title: 'Crise en public', steps: [
      { t: 'Sors vers un endroit plus calme', d: 'Voiture, coin tranquille, allée vide. Laisse tomber les courses si besoin : rien n\'est plus important.' },
      { t: 'Ignore les regards', d: 'Ils jugent moins que tu ne le crains, et beaucoup de parents sont passés par là. Ce que tu fais pour elle compte plus.' },
      { t: 'Même consigne qu\'à la maison', say: 'Je suis là. Tu es très fâchée. On respire ensemble.' },
      { t: 'Si tu dois la porter, fais-le calmement', d: 'Voix basse, geste ferme et doux. Pas de menace, pas de marchandage.' }
    ] },
    transition: { emoji: '🚪', title: 'Changement d\'activité (partir, s\'habiller…)', steps: [
      { t: 'Annonce-le à l\'avance, avec un repère visible', d: 'Utilise le minuteur de transition (onglet Prévenir).', say: 'Dans 5 minutes, on range.' },
      { t: 'Reconnais la tristesse d\'arrêter', say: 'C\'est triste d\'arrêter de jouer. Tu étais bien.' },
      { t: 'Rends-la actrice', say: 'Tu veux porter le sac ou fermer la porte ?' },
      { t: 'Un petit rituel de passage', d: 'Une chanson, un « au revoir » aux jouets, un défi : « Cap de courir jusqu\'à la voiture ? »' }
    ] }
  };
  var SCEN_ORDER = ['storm', 'hit', 'no', 'public', 'transition'];

  var STAY_PHRASES = [
    'Je suis là.', 'Tu es en sécurité.', 'Tu as le droit d\'être fâchée.',
    'Je ne te laisse pas faire mal.', 'Ça va passer.', 'Quand tu seras prête, je serai là pour un câlin.'
  ];
  var PARENT_MANTRAS = [
    'Elle ne me défie pas : elle a un orage qu\'elle ne sait pas encore gérer.',
    'Mon calme est ce qui l\'aide le plus.',
    'Je n\'ai rien à régler maintenant. J\'ai juste à rester.',
    'Ça va passer. Les crises ont un pic, puis elles redescendent.'
  ];

  var TRIGGERS = [
    ['faim', '🍽️', 'Faim'], ['fatigue', '😴', 'Fatigue'], ['transition', '🚪', 'Changement d\'activité'],
    ['limite', '🛑', 'Limite / « non »'], ['frustration', '🧩', 'Frustration (n\'y arrive pas)'],
    ['jalousie', '👯', 'Frère / sœur'], ['foule', '🔊', 'Bruit / foule'], ['changement', '🔄', 'Changement (école, nouveauté)'],
    ['attention', '🤗', 'Besoin d\'attention'], ['inconnu', '❓', 'Je ne sais pas']
  ];
  var TIPS = {
    faim: 'Prévoyez une collation avant les moments à risque (sorties, courses, fin d\'après-midi).',
    fatigue: 'Regardez la sieste et l\'heure du coucher : à 3 ans, environ 10 à 13 h de sommeil par 24 h.',
    transition: 'Annoncez les changements 5 puis 2 minutes à l\'avance, avec un minuteur visuel.',
    limite: 'Proposez un choix limité plutôt qu\'un ordre, et tenez la limite avec douceur.',
    frustration: 'Mettez des mots (« c\'est difficile ») et proposez votre aide avant que ça explose.',
    jalousie: 'Prévoyez 10 minutes chaque jour seule avec chaque parent.',
    foule: 'Sorties plus courtes, moins de stimulation, un point de repli calme.',
    changement: 'Gardez les routines stables pendant les périodes de changement.',
    attention: 'Un « moment spécial » de 10 minutes, sans écran, où c\'est elle qui choisit le jeu.'
  };
  var HELPED = ['Câlin', 'Rester à côté sans parler', 'Coin calme', 'Un choix', 'Une chanson', 'Eau / collation', 'Distraction', 'Prendre l\'air', 'Rien n\'a marché'];
  var DURS = ['<2', '2-5', '5-10', '10-20', '20+'];
  var DUR_MIN = { '<2': 1, '2-5': 3.5, '5-10': 7.5, '10-20': 15, '20+': 25 };
  var DUR_LABEL = { '<2': 'moins de 2 min', '2-5': '2 à 5 min', '5-10': '5 à 10 min', '10-20': '10 à 20 min', '20+': 'plus de 20 min' };

  var CHOICES = {
    'S\'habiller': ['Tu mets le pull rouge ou le pull bleu ?', 'Tu veux t\'habiller dans ta chambre ou dans le salon ?', 'On commence par les chaussettes ou le pantalon ?'],
    'Manger': ['Tu veux la cuillère bleue ou la verte ?', 'Tu veux des carottes ou du concombre ?', 'Tu veux t\'asseoir sur ta chaise ou sur le tabouret ?'],
    'Le bain': ['Tu veux le bain avant ou après ton histoire ?', 'Tu choisis le canard ou le bateau pour le bain ?', 'Tu te laves les cheveux toi-même ou je t\'aide ?'],
    'Le dodo': ['Tu veux mettre le pyjama étoiles ou le pyjama lune ?', 'Quel doudou dort avec toi ce soir ?', 'Tu veux une histoire ou deux chansons ?'],
    'Sortir': ['Tu veux porter ton sac ou le mien ?', 'Tu veux marcher ou aller dans la poussette ?', 'Tu choisis le jouet que tu emportes ?'],
    'Ranger': ['Tu veux ranger les voitures ou les poupées d\'abord ?', 'On range en chantant ou en faisant la course ?', 'Tu veux le grand panier ou le petit ?']
  };
  var DAILY = [
    ['sommeil', '😴 Elle a bien dormi / fait sa sieste'],
    ['faim', '🍎 Elle a mangé, une collation est prévue'],
    ['special', '🤗 10 min de « moment spécial » (elle choisit le jeu)'],
    ['bouger', '🌳 Elle a bougé, pris l\'air'],
    ['annonce', '🔔 Les changements de la journée ont été annoncés']
  ];

  /* ---------- État de l'interface ---------- */
  var V = { tab: 'sos', flow: null, form: null, tm: null, trans: null, openIdx: -1 };

  function clearTimers() {
    if (V.tm) { clearInterval(V.tm); V.tm = null; }
    if (V.trans && V.trans.iv) { clearInterval(V.trans.iv); }
  }

  /* ---------- Rendu : coque et onglets ---------- */
  var TABS = [['sos', '🆘', 'SOS'], ['journal', '📝', 'Journal'], ['prevenir', '🛡️', 'Prévenir'], ['comprendre', '📖', 'Comprendre']];

  function shell(body) {
    var h = '<a class="home-link" href="#">← Menu</a>' + body;
    h += '<nav class="tabs">';
    TABS.forEach(function (t) {
      h += '<button class="tab ' + (V.tab === t[0] ? 'on' : '') + '" data-act="tab" data-v="' + t[0] + '"><span>' + t[1] + '</span><small>' + t[2] + '</small></button>';
    });
    return h + '</nav>';
  }

  function render() {
    clearTimers();
    var html;
    if (V.flow) html = renderFlow();
    else if (V.tab === 'sos') html = shell(viewSos());
    else if (V.tab === 'journal') html = shell(V.form ? viewForm() : viewJournal());
    else if (V.tab === 'prevenir') html = shell(viewPrevent());
    else html = shell(viewUnderstand());
    root.innerHTML = html;
    window.scrollTo(0, 0);
    afterRender();
  }
  function keep() { var y = window.scrollY; var clearT = V.flow && V.flow.view === 'stay'; render(); window.scrollTo(0, y); }

  /* ---------- Onglet SOS ---------- */
  function viewSos() {
    var n = nm();
    var h = '<h1>SOS crise</h1><p class="sub">' + (n ? 'Pour t\'aider avec ' + n + '.' : 'Quand la tempête arrive.') + '</p>' +
      '<button class="sos-btn" data-act="startflow"><span>🆘</span><b>Crise en cours</b><small>Je suis là, étape par étape</small></button>' +
      '<div class="row center"><button class="btn ghost" data-act="after">Elle vient de se calmer</button>' +
      '<button class="btn ghost danger" data-act="bout">Je suis à bout</button></div>' +
      '<button class="btn ghost full" style="margin:-4px 0 14px" data-act="child" data-v="coin">🧸 Son coin calme (pour elle)</button>';
    h += '<section class="card"><h3>Ce qu\'il faut garder en tête</h3><ul class="clean">' +
      '<li>Une crise à 3 ans est <b>normale</b> : son cerveau ne sait pas encore calmer ses émotions.</li>' +
      '<li>Pendant la tempête, <b>on ne raisonne pas</b>. On protège, on reste, on attend.</li>' +
      '<li>La limite reste ferme, <b>le ton reste doux</b>.</li></ul></section>';
    h += '<section class="card"><h3>Mon petit réglage</h3>' +
      '<label class="lbl" for="kidname">Prénom de ta fille (facultatif)</label>' +
      '<input class="field" id="kidname" data-f="name" value="' + esc(D.name) + '" maxlength="20" placeholder="Prénom" autocomplete="off"></section>';
    return h;
  }

  /* ---------- Parcours de crise ---------- */
  function startFlow() { V.flow = { view: 'breathe', t0: null, scen: null }; render(); }

  function renderFlow() {
    var f = V.flow, h = '<div class="flow">';
    h += '<button class="close-x" data-act="exit" aria-label="Fermer">✕</button>';
    if (f.view === 'breathe') {
      h += '<h2>D\'abord toi</h2><p class="sub">Tu n\'as pas à la calmer tout de suite. Ton calme est ce qui l\'aidera.</p>' + breath('Inspire', 'Souffle longuement') +
        '<p class="hint">Inspire 4 secondes… souffle 6 secondes. Deux ou trois fois.</p>' +
        '<div class="bar-inline"><button class="btn main" data-act="fnext">Je suis prêt(e) →</button></div>';
    } else if (f.view === 'pick') {
      h += '<h2>Qu\'est-ce qui se passe ?</h2><div class="stack">';
      SCEN_ORDER.forEach(function (k) {
        h += '<button class="choice" data-act="scen" data-v="' + k + '"><span class="e">' + SCEN[k].emoji + '</span><span>' + SCEN[k].title + '</span></button>';
      });
      h += '</div>';
    } else if (f.view === 'steps') {
      var sc = SCEN[f.scen];
      h += '<h2>' + sc.emoji + ' ' + sc.title + '</h2>';
      sc.steps.forEach(function (s, i) {
        h += '<div class="step"><div class="num">' + (i + 1) + '</div><div><b>' + s.t + '</b>';
        if (s.d) h += '<p>' + s.d + '</p>';
        if (s.say) h += '<p class="say">« ' + sayFor(s.say) + ' »</p>';
        if (s.plan && D.plan[s.plan]) h += '<p class="plan-note">Notre plan : ' + esc(D.plan[s.plan]) + '</p>';
        h += '</div></div>';
      });
      h += '<div class="bar-inline"><button class="btn main" data-act="stay">Je reste avec elle →</button></div>';
    } else if (f.view === 'stay') {
      h += '<h2>Je reste là</h2>' + breath('Inspire', 'Souffle') +
        '<p class="phrase" id="phrase">« ' + STAY_PHRASES[0] + ' »</p>' +
        '<p class="elapsed" id="elapsed">0:00</p><p class="hint" id="stayhint">' + PARENT_MANTRAS[0] + '</p>' +
        '<div class="bar-inline"><button class="btn main" data-act="calm">Elle se calme</button>' +
        '<button class="btn ghost danger" data-act="bout">Je suis à bout</button></div>';
    } else if (f.view === 'bout') {
      h += '<h2>Tu as le droit de craquer</h2><p class="sub">Ça arrive à tous les parents. Tu n\'es pas un mauvais parent.</p>' +
        '<div class="step"><div class="num">1</div><div><b>Mets-la en sécurité</b><p>Au sol, loin de tout danger, dans une pièce où tu peux la surveiller. Elle ne risque rien à pleurer quelques minutes.</p></div></div>' +
        '<div class="step"><div class="num">2</div><div><b>Prends 1 à 2 minutes pour toi</b><p>Sors de la pièce, lave-toi les mains à l\'eau froide, souffle très lentement 5 fois.</p></div></div>' +
        '<div class="step"><div class="num">3</div><div><b>Appelle du renfort</b><p class="say">« Relais. »</p><p>Dis-le à l\'autre parent, ou appelle un proche.</p></div></div>' +
        '<div class="step"><div class="num">4</div><div><b>Si tu as peur de perdre le contrôle ou de lui faire mal</b><p>Éloigne-toi d\'elle et appelle le <b>119</b> (Allô Enfance en danger) : gratuit, 24 h/24, et il aide aussi les parents en difficulté.</p><a class="btn danger-fill" href="tel:119">📞 Appeler le 119</a></div></div>' +
        '<div class="bar-inline"><button class="btn main" data-act="' + (f.back || 'exit') + '">← Revenir</button></div>';
    } else if (f.view === 'after') {
      var mins = f.t0 ? Math.round((Date.now() - f.t0) / 60000) : null;
      h += '<h2>Elle se calme 💛</h2><p class="sub">Tu as tenu dans la tempête. C\'est exactement ce qui l\'aide à apprendre.</p>' +
        '<div class="step"><div class="num">1</div><div><b>Reconnecte d\'abord</b><p>Un câlin, un contact doux. Pas de punition, pas de leçon maintenant.</p></div></div>' +
        '<div class="step"><div class="num">2</div><div><b>Mets des mots, en une phrase</b><p class="say">« Tu étais très fâchée parce que… C\'est difficile. On ne tape pas, quand tu es fâchée tu peux ' + esc(D.plan.alt.split(',')[0].toLowerCase().replace(/^./, function (c) { return c; })) + '. »</p></div></div>' +
        '<div class="step"><div class="num">3</div><div><b>Répare, puis reprends la vie</b><p>Si elle a fait mal : proposer un bisou, un dessin, un câlin (jamais forcé). Ensuite, on passe à autre chose, sans rancune.</p></div></div>' +
        '<div class="step"><div class="num">4</div><div><b>Et toi</b><p>Respire. Dis-toi : « J\'ai fait de mon mieux. » Si tu t\'es énervé(e), tu peux réparer : « Je me suis fâché, pardon. »</p></div></div>' +
        '<div class="bar-inline"><button class="btn main" data-act="tolog">📝 Noter dans le journal</button><button class="btn ghost" data-act="exit">Fermer</button></div>';
    }
    return h + '</div>';
  }

  function sayFor(t) { var n = nm(); return t; }

  function breath(a, b) {
    return '<div class="breath-wrap"><div class="breath"><span class="bin">' + a + '</span><span class="bout">' + b + '</span></div></div>';
  }

  function afterRender() {
    var f = V.flow;
    if (f && f.view === 'stay') {
      if (!f.t0) f.t0 = Date.now();
      var el = document.getElementById('elapsed'), ph = document.getElementById('phrase'), hint = document.getElementById('stayhint');
      var pi = 0, mi = 0;
      V.tm = setInterval(function () {
        var s = Math.floor((Date.now() - f.t0) / 1000);
        if (el) el.textContent = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
        if (s > 0 && s % 12 === 0 && ph) { pi = (pi + 1) % STAY_PHRASES.length; ph.textContent = '« ' + STAY_PHRASES[pi] + ' »'; }
        if (s > 0 && s % 30 === 0 && hint) { mi = (mi + 1) % PARENT_MANTRAS.length; hint.textContent = PARENT_MANTRAS[mi]; }
        if (hint && s === 300) hint.textContent = 'Cela fait 5 minutes : c\'est long, mais ça arrive. Tu fais ce qu\'il faut. Vérifie faim, fatigue ou douleur.';
        if (hint && s === 900) hint.textContent = 'Si elle reste hors de contrôle très longtemps, ne te force pas : fais appel à l\'autre parent. Et parles-en à ton médecin.';
      }, 1000);
    }
    if (V.trans && V.tab === 'prevenir' && V.trans.run) tickTransition(true);
  }

  /* ---------- Onglet Journal ---------- */
  function nowLocal() {
    var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  }
  function newForm(dur) {
    return { when: nowLocal(), dur: dur || '', intensity: 2, triggers: [], helped: [], hit: false, note: '' };
  }
  function fmtDate(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }
  function bucket(h) { return h >= 6 && h < 11 ? 'matin' : h < 14 && h >= 11 ? 'midi' : h < 17 && h >= 14 ? 'après-midi' : h >= 17 && h < 20 ? 'fin d\'après-midi (17 h – 20 h)' : 'soirée / nuit'; }
  function triggerLabel(k) { var t = TRIGGERS.filter(function (x) { return x[0] === k; })[0]; return t ? t[2] : k; }

  function insights() {
    var E = D.entries; if (E.length < 3) return null;
    var count = {}, tr = {}, he = {}, hits = 0, sum = 0, nd = 0;
    E.forEach(function (e) {
      var b = bucket(new Date(e.when).getHours()); count[b] = (count[b] || 0) + 1;
      (e.triggers || []).forEach(function (t) { tr[t] = (tr[t] || 0) + 1; });
      (e.helped || []).forEach(function (t) { if (t !== 'Rien n\'a marché') he[t] = (he[t] || 0) + 1; });
      if (e.hit) hits++;
      if (DUR_MIN[e.dur]) { sum += DUR_MIN[e.dur]; nd++; }
    });
    function top(o) { var k = Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }); return k.length ? [k[0], o[k[0]]] : null; }
    return { total: E.length, time: top(count), trig: top(tr), help: top(he), hits: hits, avg: nd ? Math.round(sum / nd) : null };
  }

  function viewJournal() {
    var h = '<h1>Journal des crises</h1><p class="sub">Noter chaque crise prend 30 secondes. Après quelques jours, les déclencheurs apparaissent.</p>' +
      '<button class="btn main full" data-act="newentry">+ Noter une crise</button>';
    var ins = insights();
    if (ins) {
      h += '<section class="card insight"><h3>💡 Ce que montre le journal</h3><ul class="clean">' +
        '<li><b>' + ins.total + ' crises</b> notées' + (ins.avg ? ', durée moyenne d\'environ <b>' + ins.avg + ' min</b>' : '') + '.</li>';
      if (ins.time) h += '<li>Le plus souvent : <b>' + ins.time[0] + '</b> (' + ins.time[1] + ' sur ' + ins.total + ').</li>';
      if (ins.trig) { h += '<li>Déclencheur n° 1 : <b>' + esc(triggerLabel(ins.trig[0])) + '</b> (' + ins.trig[1] + ' fois).</li>'; if (TIPS[ins.trig[0]]) h += '<li class="tip">👉 ' + TIPS[ins.trig[0]] + '</li>'; }
      if (ins.help) h += '<li>Ce qui a le plus aidé : <b>' + esc(ins.help[0].toLowerCase()) + '</b> (' + ins.help[1] + ' fois).</li>';
      if (ins.hits) h += '<li>Coups ou griffures dans <b>' + ins.hits + '</b> crises sur ' + ins.total + '.</li>';
      h += '</ul><button class="btn ghost" data-act="share">📤 Partager un résumé (médecin, conjoint)</button></section>';
    } else if (D.entries.length) {
      h += '<p class="hint">Encore ' + (3 - D.entries.length) + ' crise(s) notée(s) et le journal commencera à repérer des tendances.</p>';
    }
    if (!D.entries.length) h += '<p class="hint">Aucune crise notée pour l\'instant. Tant mieux, ou pas encore : c\'est ici que tu les retrouveras.</p>';
    D.entries.slice().sort(function (a, b) { return a.when < b.when ? 1 : -1; }).forEach(function (e) {
      var idx = D.entries.indexOf(e);
      h += '<div class="card entry"><div class="entry-top"><b>' + fmtDate(e.when) + '</b><button class="mini" data-act="del" data-i="' + idx + '" aria-label="Supprimer">🗑️</button></div>' +
        '<div class="tags">' + (e.dur ? '<span class="tag">⏱ ' + DUR_LABEL[e.dur] + '</span>' : '') + '<span class="tag">' + ['', '🙂 légère', '😠 moyenne', '🌩️ forte'][e.intensity] + '</span>' +
        (e.hit ? '<span class="tag warn">👊 coups / griffures</span>' : '') +
        (e.triggers || []).map(function (t) { return '<span class="tag">' + esc(triggerLabel(t)) + '</span>'; }).join('') + '</div>' +
        ((e.helped && e.helped.length) ? '<p class="small">A aidé : ' + e.helped.map(esc).join(', ').toLowerCase() + '</p>' : '') +
        (e.note ? '<p class="small">' + esc(e.note) + '</p>' : '') + '</div>';
    });
    return h;
  }

  function viewForm() {
    var f = V.form;
    var h = '<button class="link" data-act="cancelform">← Annuler</button><h1>Noter une crise</h1>' +
      '<label class="lbl">Quand ?</label><input class="field" type="datetime-local" data-f="when" value="' + esc(f.when) + '">' +
      '<label class="lbl">Combien de temps ?</label><div class="row">' + DURS.map(function (d) { return chip('dur', d, DUR_LABEL[d], f.dur === d); }).join('') + '</div>' +
      '<label class="lbl">Intensité</label><div class="row">' + chip('int', 1, '🙂 Légère', f.intensity === 1) + chip('int', 2, '😠 Moyenne', f.intensity === 2) + chip('int', 3, '🌩️ Forte', f.intensity === 3) + '</div>' +
      '<label class="lbl">Qu\'est-ce qui l\'a déclenchée ? (plusieurs choix possibles)</label><div class="row">' +
      TRIGGERS.map(function (t) { return chip('trig', t[0], t[1] + ' ' + t[2], f.triggers.indexOf(t[0]) >= 0); }).join('') + '</div>' +
      '<label class="lbl">Coups, griffures, morsures ?</label><div class="row">' + chip('hit', 'no', 'Non', !f.hit) + chip('hit', 'yes', '👊 Oui', f.hit) + '</div>' +
      '<label class="lbl">Qu\'est-ce qui a aidé ?</label><div class="row">' + HELPED.map(function (t) { return chip('help', t, t, f.helped.indexOf(t) >= 0); }).join('') + '</div>' +
      '<label class="lbl">Note (facultatif)</label><textarea class="field" rows="3" data-f="note" placeholder="Ce qui s\'est passé juste avant, etc.">' + esc(f.note) + '</textarea>' +
      '<button class="btn main full" data-act="saveentry">Enregistrer</button>';
    return h;
  }
  function chip(act, v, label, on) {
    return '<button class="chip ' + (on ? 'on' : '') + '" data-act="' + act + '" data-v="' + esc(v) + '">' + label + '</button>';
  }

  function summaryText() {
    var E = D.entries.slice().sort(function (a, b) { return a.when > b.when ? 1 : -1; });
    var ins = insights(), L = [];
    L.push('Journal de crises' + (D.name ? ' – ' + D.name : '') + ' (' + E.length + ' crises)');
    if (ins) {
      if (ins.avg) L.push('Durée moyenne : environ ' + ins.avg + ' min');
      if (ins.time) L.push('Moment le plus fréquent : ' + ins.time[0]);
      if (ins.trig) L.push('Déclencheur principal : ' + triggerLabel(ins.trig[0]));
      L.push('Coups / griffures : ' + ins.hits + ' crise(s) sur ' + ins.total);
    }
    L.push('');
    E.forEach(function (e) {
      L.push('• ' + fmtDate(e.when) + ' – ' + (DUR_LABEL[e.dur] || 'durée ?') + ', intensité ' + ['', 'légère', 'moyenne', 'forte'][e.intensity] + (e.hit ? ', coups/griffures' : '') +
        ((e.triggers && e.triggers.length) ? ' – déclencheurs : ' + e.triggers.map(triggerLabel).join(', ') : '') +
        ((e.helped && e.helped.length) ? ' – a aidé : ' + e.helped.join(', ') : '') + (e.note ? ' – ' + e.note : ''));
    });
    return L.join('\n');
  }
  function shareText(text, title) {
    if (navigator.share) { navigator.share({ title: title, text: text }).catch(function () {}); return; }
    if (navigator.clipboard) { navigator.clipboard.writeText(text).then(function () { toast('Copié ✓'); }, function () { window.prompt('Copie ce texte :', text); }); return; }
    window.prompt('Copie ce texte :', text);
  }
  function toast(msg) {
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 1800);
  }

  /* ---------- Onglet Prévenir ---------- */
  function viewPrevent() {
    if (D.check.d !== today()) { D.check = { d: today(), done: [] }; save(); }
    var h = '<h1>Prévenir</h1><p class="sub">Les crises se préviennent en grande partie, entre deux orages.</p>';

    h += '<section class="card"><h3>✅ Les bases du jour</h3><p class="small">Quand un de ces besoins manque, les crises sont plus probables.</p>';
    DAILY.forEach(function (d) {
      var on = D.check.done.indexOf(d[0]) >= 0;
      h += '<button class="check ' + (on ? 'on' : '') + '" data-act="check" data-v="' + d[0] + '"><span class="box">' + (on ? '✓' : '') + '</span>' + d[1] + '</button>';
    });
    h += '</section>';

    h += '<section class="card"><h3>🔔 Minuteur de transition</h3><p class="small">Annoncer la fin d\'une activité évite bien des crises. Montre-lui le cercle qui se vide.</p>';
    var T = V.trans;
    if (T && T.run) {
      h += '<div class="timer"><div class="ring" id="ring"><b id="tleft"></b></div></div><button class="btn ghost full" data-act="tstop">Arrêter</button>';
    } else if (T && T.done) {
      h += '<p class="say center">C\'est l\'heure ! 🎉</p><p class="small center">Reconnais ce qui est difficile, puis propose un choix : « Tu veux porter le sac ? »</p><button class="btn ghost full" data-act="tstop">OK</button>';
    } else {
      h += '<div class="row">' + [2, 5, 10].map(function (m) { return '<button class="chip" data-act="tstart" data-v="' + m + '">' + m + ' min</button>'; }).join('') + '</div>';
    }
    h += '</section>';

    h += '<section class="card"><h3>🎯 Un choix plutôt qu\'un ordre</h3><p class="small">Un choix limité donne un peu de contrôle à ton enfant, et diminue les « non ».</p><div class="row">';
    Object.keys(CHOICES).forEach(function (k) { h += '<button class="chip" data-act="choice" data-v="' + esc(k) + '">' + k + '</button>'; });
    h += '</div><p class="say" id="choice-out" style="min-height:2.4em"></p></section>';

    h += '<section class="card"><h3>🤝 Notre plan à deux</h3><p class="small">Les mêmes règles et les mêmes mots, c\'est ce qui rassure le plus un enfant. Écrivez-les ensemble.</p>';
    [['regle', 'Notre règle'], ['phrase', 'Notre phrase calme'], ['coin', 'Notre coin calme (où ?)'], ['alt', 'À la place de taper, elle peut…'], ['relais', 'Si on est à bout']].forEach(function (p) {
      h += '<label class="lbl">' + p[1] + '</label><textarea class="field" rows="2" data-plan="' + p[0] + '">' + esc(D.plan[p[0]]) + '</textarea>';
    });
    h += '<button class="btn ghost full" data-act="shareplan">📤 Envoyer le plan à mon/ma conjoint(e)</button></section>';

    h += '<section class="card coin-card"><h3>🧸 Mon coin calme (pour elle)</h3><p class="small">Elle choisit comment elle se sent, écoute une phrase douce et choisit quoi faire. À lui montrer <b>quand elle est calme</b> : elle apprendra à s\'en servir seule.</p>' +
      '<button class="btn main full" data-act="child" data-v="coin">Ouvrir son coin calme</button>' +
      '<p class="small" style="margin-top:12px">Ou juste une respiration :</p>' +
      '<div class="row"><button class="chip" data-act="child" data-v="dragon">🐉 Le dragon</button><button class="chip" data-act="child" data-v="ballon">🎈 Le ballon</button><button class="chip" data-act="child" data-v="bougie">🕯️ La bougie</button><button class="chip" data-act="child" data-v="poings">🍋 Serrer / relâcher</button></div>' +
      (D.stars ? '<p class="small">⭐ Étoiles de douceur gagnées : <b>' + D.stars + '</b></p>' : '') + '</section>';
    return h;
  }

  function tickTransition(initial) {
    var T = V.trans; if (!T || !T.run) return;
    var left = Math.max(0, T.end - Date.now()), frac = left / T.total;
    var ring = document.getElementById('ring'), lbl = document.getElementById('tleft');
    if (ring) ring.style.background = 'conic-gradient(#ffb38a ' + (frac * 360) + 'deg, rgba(255,255,255,.12) 0)';
    if (lbl) { var s = Math.ceil(left / 1000); lbl.textContent = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
    if (initial && !T.iv) T.iv = setInterval(function () {
      if (V.tab !== 'prevenir' || V.flow) return;
      if (Date.now() >= T.end) { clearInterval(T.iv); V.trans = { done: true }; render(); } else tickTransition(false);
    }, 500);
  }

  var BREATH_CFG = {
      dragon: { e: '🐉', a: 'Respire le feu doux par le nez…', b: 'Souffle… chhhh… doucement' },
      ballon: { e: '🎈', a: 'Gonfle le ballon dans ton ventre…', b: 'Dégonfle… pfffff…' },
      bougie: { e: '🕯️', a: 'Sens la bonne odeur…', b: 'Souffle sur la bougie… doucement' },
      poings: { e: '🍋', a: 'Serre très fort ton citron !', b: 'Relâche… tout mou…' }
  };
  function breathInner(kind) {
    var cfg = BREATH_CFG[kind];
    return '<div class="child-in">' +
      '<div class="child-e ' + (kind === 'poings' ? 'squeeze' : '') + '">' + cfg.e + '</div>' +
      '<div class="child-t"><span class="bin">' + cfg.a + '</span><span class="bout">' + cfg.b + '</span></div></div>';
  }
  function childScreen(kind) {
    var cfg = BREATH_CFG[kind];
    return '<div class="child"><button class="close-x" data-act="exit" aria-label="Fermer">✕</button><div class="child-in">' +
      '<div class="child-e ' + (kind === 'poings' ? 'squeeze' : '') + '">' + cfg.e + '</div>' +
      '<div class="child-t"><span class="bin">' + cfg.a + '</span><span class="bout">' + cfg.b + '</span></div></div></div>';
  }

  /* ---------- Onglet Comprendre ---------- */
  var LEARN = [
    ['Ce que cette app peut (et ne peut pas) faire', '<p>Elle ne fait pas disparaître les crises. Elle t\'aide à <b>garder tes moyens</b> pendant (guide court), à <b>repérer les déclencheurs</b> entre les crises (journal), à <b>prévenir</b> et à <b>rester cohérents à deux</b>.</p><p>Ce qui change vraiment les choses, c\'est ta constance et ton calme, pas l\'écran. Elle ne remplace pas un médecin ou un psychologue.</p>'],
    ['Pourquoi elle tape, griffe, mord', '<p>À 3 ans, elle ressent des émotions énormes, mais la partie du cerveau qui sert à se calmer est encore très immature. Elle a peu de mots pour dire « je suis furieuse » : son corps parle à sa place.</p><p>Ce n\'est pas de la méchanceté ni un défi. C\'est un besoin d\'apprendre. Et en même temps, <b>la limite doit être claire</b> : on ne laisse pas faire mal.</p>'],
    ['Pourquoi on n\'arrive pas à la raisonner', '<p>Pendant la crise, la partie « réfléchie » de son cerveau est coupée. Expliquer, menacer ou négocier ne passe pas : ça ajoute du bruit et de la tension.</p><p>Ce qui marche : <b>peu de mots, voix basse, présence</b>. Les explications viennent <b>après</b>, quand elle est calme, en une phrase.</p>'],
    ['Ce qui aide / ce qui n\'aide pas', '<p><b>Aide :</b> rester calme, nommer l\'émotion, tenir la limite avec douceur, annoncer les changements, donner des choix limités, répéter les mêmes mots, un câlin après.</p><p><b>N\'aide pas :</b> crier, menacer, marchander en pleine crise, se moquer, humilier, les punitions dures. Les violences éducatives, même « ordinaires » (fessée, gifle), sont interdites en France depuis 2019 et elles apprennent justement à taper.</p>'],
    ['Coin calme ou « time-out » ?', '<p>Un coin calme n\'est pas une punition : c\'est un endroit doux (coussins, doudou) où elle peut se poser. Tu peux rester à côté, surtout à 3 ans. Il sert à retrouver son calme, pas à la faire « réfléchir ».</p><p>Présente-le <b>quand elle est calme</b> et utilise-le comme un refuge, jamais comme une menace.</p>'],
    ['Et toi, parent ?', '<p>Être débordé(e) est normal : les crises répétées épuisent. Se sentir coupable n\'aide pas. Ce qui aide : se relayer, dormir quand c\'est possible, en parler, accepter d\'être « assez bon ».</p><p>Si tu as dit ou fait quelque chose que tu regrettes, tu peux <b>réparer</b> : « Je me suis fâché, pardon. Je t\'aime. » C\'est un bel exemple pour elle.</p>'],
    ['Quand en parler à un professionnel', '<p>C\'est fréquent à cet âge, mais il vaut mieux consulter (pédiatre, médecin traitant, PMI de ton secteur) si :</p><ul class="clean"><li>les crises durent souvent plus de 20-25 minutes ou sont très nombreuses chaque jour ;</li><li>elle se fait mal (se cogne la tête, se mord) ou blesse régulièrement les autres ;</li><li>elle n\'arrive presque jamais à se calmer, même avec toi ;</li><li>les crises s\'aggravent, ou il y a aussi des problèmes de sommeil, de langage ou de contact avec les autres ;</li><li>tu es épuisé(e), tu as peur de perdre patience ou de lui faire mal.</li></ul><p>Ce n\'est pas un diagnostic : c\'est une aide pour vous trouver un chemin. Tu peux imprimer ou partager le résumé du <b>Journal</b>. En cas d\'urgence ou de peur de passer à l\'acte : <a href="tel:119">119</a> (Allô Enfance en danger, gratuit, 24 h/24).</p>']
  ];
  function viewUnderstand() {
    var h = '<h1>Comprendre</h1><p class="sub">Quelques repères, sans jargon.</p>';
    LEARN.forEach(function (l, i) { h += '<details class="card acc"' + (i === 0 ? ' open' : '') + '><summary>' + l[0] + '</summary><div class="acc-b">' + l[1] + '</div></details>'; });
    return h + '<p class="hint">Ces repères sont généraux et ne remplacent pas l\'avis d\'un professionnel de santé.</p>';
  }

  /* ---------- Événements ---------- */
  root.addEventListener('input', function (e) {
    var t = e.target;
    if (t.dataset.f === 'name') { D.name = t.value; save(); }
    else if (t.dataset.f && V.form) { V.form[t.dataset.f] = t.value; }
    else if (t.dataset.plan) { D.plan[t.dataset.plan] = t.value; save(); }
  });

  root.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]'); if (!el) return;
    var a = el.dataset.act, v = el.dataset.v, f = V.flow;
    switch (a) {
      case 'tab': V.tab = v; V.form = null; render(); return;
      case 'startflow': startFlow(); return;
      case 'after': V.flow = { view: 'after', t0: null }; render(); return;
      case 'bout': V.flow = { view: 'bout', back: f && f.view === 'stay' ? 'stayback' : 'exit', t0: f && f.t0, scen: f && f.scen }; render(); return;
      case 'stayback': V.flow = { view: 'stay', t0: f.t0, scen: f.scen }; render(); return;
      case 'exit': V.flow = null; render(); return;
      case 'fnext': f.view = 'pick'; render(); return;
      case 'scen': f.scen = v; f.view = 'steps'; render(); return;
      case 'stay': f.view = 'stay'; render(); return;
      case 'calm': f.view = 'after'; render(); return;
      case 'tolog':
        var mins = f.t0 ? (Date.now() - f.t0) / 60000 : 0;
        var d = !f.t0 ? '' : mins < 2 ? '<2' : mins < 5 ? '2-5' : mins < 10 ? '5-10' : mins < 20 ? '10-20' : '20+';
        V.flow = null; V.tab = 'journal'; V.form = newForm(d); render(); return;
      /* journal */
      case 'newentry': V.form = newForm(); render(); return;
      case 'cancelform': V.form = null; render(); return;
      case 'dur': V.form.dur = V.form.dur === v ? '' : v; keep(); return;
      case 'int': V.form.intensity = +v; keep(); return;
      case 'trig': toggle(V.form.triggers, v); keep(); return;
      case 'help': toggle(V.form.helped, v); keep(); return;
      case 'hit': V.form.hit = v === 'yes'; keep(); return;
      case 'saveentry':
        var w = new Date(V.form.when); if (isNaN(w)) w = new Date();
        D.entries.push({ when: V.form.when || w.toISOString(), dur: V.form.dur, intensity: V.form.intensity, triggers: V.form.triggers, helped: V.form.helped, hit: V.form.hit, note: V.form.note.trim() });
        save(); V.form = null; render(); toast('Noté ✓'); return;
      case 'del': if (window.confirm('Supprimer cette entrée ?')) { D.entries.splice(+el.dataset.i, 1); save(); render(); } return;
      case 'share': shareText(summaryText(), 'Journal de crises'); return;
      /* prévenir */
      case 'check': toggle(D.check.done, v); save(); keep(); return;
      case 'tstart': var ms = (+v) * 60000; V.trans = { run: true, total: ms, end: Date.now() + ms }; render(); return;
      case 'tstop': if (V.trans && V.trans.iv) clearInterval(V.trans.iv); V.trans = null; render(); return;
      case 'choice':
        var arr = CHOICES[v], out = document.getElementById('choice-out');
        var last = out.dataset.last, c; do { c = arr[Math.floor(Math.random() * arr.length)]; } while (c === last && arr.length > 1);
        out.dataset.last = c; out.textContent = '« ' + c + ' »'; return;
      case 'shareplan':
        var p = D.plan;
        shareText('Notre plan pour les crises' + (D.name ? ' de ' + D.name : '') + '\n\n• Règle : ' + p.regle + '\n• Phrase calme : ' + p.phrase + (p.coin ? '\n• Coin calme : ' + p.coin : '') + '\n• À la place de taper : ' + p.alt + '\n• Si on est à bout : ' + p.relais, 'Notre plan'); return;
      case 'child':
        if (v === 'coin') { C = { view: 'faces' }; coinShow(); coinSpeakCurrent(); return; }
        document.body.insertAdjacentHTML('beforeend', '<div id="child-overlay">' + childScreen(v) + '</div>'); return;
    }
  });
  function toggle(arr, v) { var i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); }

  document.addEventListener('click', function (e) {
    var x = e.target.closest('#child-overlay [data-act="exit"]');
    if (x) { var o = document.getElementById('child-overlay'); if (o) o.remove(); }
  });


  /* ---------- Coin calme (pour elle) ---------- */
  var EMO = {
    colere:  { e: '😠', l: 'En colère', say: 'Tu es en colère. C\'est d\'accord. La colère, c\'est comme un volcan dans le ventre. On peut la faire sortir doucement.', acts: ['dragon', 'poings', 'coussin', 'pieds'] },
    triste:  { e: '😢', l: 'Triste', say: 'Tu es triste. C\'est d\'accord de pleurer. Tu peux demander un gros câlin.', acts: ['calin', 'doudou', 'ballon', 'eau'] },
    peur:    { e: '😨', l: 'J\'ai peur', say: 'Tu as peur. Tu es en sécurité. Tu peux respirer doucement et demander un câlin.', acts: ['calin', 'ballon', 'doudou', 'aide'] },
    fatigue: { e: '😴', l: 'Fatiguée', say: 'Tu es fatiguée. Ton corps a besoin de se reposer.', acts: ['ballon', 'doudou', 'eau', 'calin'] },
    frustre: { e: '😖', l: 'Ça m\'énerve', say: 'Ça ne marche pas, et ça t\'énerve. Tu peux demander de l\'aide, ou respirer un grand coup.', acts: ['aide', 'dragon', 'poings', 'coussin'] },
    bien:    { e: '😊', l: 'Ça va bien', say: 'Tu te sens bien. Quelle belle journée !', acts: [] }
  };
  var ACTS = {
    dragon: { e: '🐉', l: 'Souffler le dragon', breath: 'dragon' },
    ballon: { e: '🎈', l: 'Gonfler le ballon', breath: 'ballon' },
    poings: { e: '🍋', l: 'Serrer le citron', breath: 'poings' },
    coussin: { e: '🛏️', l: 'Taper le coussin', say: 'Prends ton coussin et tape fort, fort, fort ! Un, deux, trois !', anim: 'shake' },
    pieds: { e: '🥾', l: 'Taper des pieds', say: 'Tape des pieds comme un gros éléphant ! Boum, boum, boum !', anim: 'stomp' },
    calin: { e: '🤗', l: 'Un gros câlin', say: 'Va chercher un gros câlin. Serre fort, fort, fort.', anim: 'wobble' },
    doudou: { e: '🧸', l: 'Mon doudou', say: 'Prends ton doudou et serre-le très fort contre toi.', anim: 'wobble' },
    eau: { e: '💧', l: 'Boire de l\'eau', say: 'Bois une petite gorgée d\'eau, tout doucement.', anim: 'wobble' },
    aide: { e: '🙋', l: 'Demander de l\'aide', say: 'Tu peux dire : papa, maman, aide-moi s\'il te plaît.', anim: 'wobble' }
  };
  var C = { view: 'faces', emo: null, act: null };

  function speak(t) {
    try {
      if (!('speechSynthesis' in window) || !t) return;
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; u.rate = 0.85; u.pitch = 1.05;
      var v = window.speechSynthesis.getVoices().filter(function (x) { return /^fr/i.test(x.lang); })[0]; if (v) u.voice = v;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function stopSpeak() { try { window.speechSynthesis.cancel(); } catch (e) {} }
  function starRow() {
    var n = D.stars || 0, s = ''; for (var i = 0; i < Math.min(n, 12); i++) s += '⭐';
    return s + (n > 12 ? ' +' + (n - 12) : '');
  }
  function speakBtn(t) { return '<button class="speak" data-coin="speak" data-t="' + esc(t) + '" aria-label="Écouter">🔊</button>'; }

  function coinRender() {
    var h = '<div class="coin"><button class="close-x" data-coin="exit" aria-label="Fermer">✕</button>', t, i;
    if (C.view === 'faces') {
      t = 'Comment tu te sens ?';
      h += '<div class="coin-stars">' + starRow() + '</div><h2 class="coin-h">' + t + '</h2>' + speakBtn(t) + '<div class="faces">';
      Object.keys(EMO).forEach(function (k) { h += '<button class="face" data-coin="emo" data-v="' + k + '"><span>' + EMO[k].e + '</span><small>' + EMO[k].l + '</small></button>'; });
      h += '</div>';
    } else if (C.view === 'emo') {
      var m = EMO[C.emo];
      h += '<div class="coin-big wobble">' + m.e + '</div><p class="coin-say">' + esc(m.say) + '</p>' + speakBtn(m.say) +
        (m.acts.length ? '<button class="btn main coin-next" data-coin="acts">Que veux-tu faire ? →</button>' : '<button class="btn main coin-next" data-coin="done">⭐ Prendre une étoile</button>') +
        '<button class="coin-back" data-coin="faces">← Autre sentiment</button>';
    } else if (C.view === 'acts') {
      h += '<h2 class="coin-h">Que veux-tu faire ?</h2>' + speakBtn('Que veux-tu faire ?') + '<div class="faces">';
      EMO[C.emo].acts.forEach(function (k) { h += '<button class="face" data-coin="act" data-v="' + k + '"><span>' + ACTS[k].e + '</span><small>' + ACTS[k].l + '</small></button>'; });
      h += '</div><button class="coin-back" data-coin="emo" data-v="' + C.emo + '">← Retour</button>';
    } else if (C.view === 'act') {
      var a = ACTS[C.act];
      if (a.breath) h += breathInner(a.breath);
      else h += '<div class="child-in"><div class="coin-big ' + a.anim + '">' + a.e + '</div><p class="coin-say">' + esc(a.say) + '</p>' + speakBtn(a.say) + '</div>';
      h += '<button class="btn main coin-next" data-coin="done">J\'ai fini ✓</button>';
    } else if (C.view === 'reward') {
      t = 'Bravo ! Tu as pris soin de toi.';
      h += '<div class="coin-big pop">⭐</div><h2 class="coin-h">Bravo !</h2><p class="coin-say">Tu as pris soin de toi.</p><div class="coin-stars">' + starRow() + '</div>' + speakBtn(t) +
        '<button class="btn main coin-next" data-coin="faces">Recommencer</button><button class="coin-back" data-coin="exit">Fermer</button>';
    }
    return h + '</div>';
  }
  function coinShow() {
    var o = document.getElementById('child-overlay');
    if (!o) { document.body.insertAdjacentHTML('beforeend', '<div id="child-overlay"></div>'); o = document.getElementById('child-overlay'); }
    o.innerHTML = coinRender();
  }
  function coinSpeakCurrent() {
    if (C.view === 'emo') speak(EMO[C.emo].say);
    else if (C.view === 'act' && ACTS[C.act].say) speak(ACTS[C.act].say);
    else if (C.view === 'act') speak(ACTS[C.act].l);
    else if (C.view === 'acts') speak('Que veux-tu faire ?');
    else if (C.view === 'faces') speak('Comment tu te sens ?');
    else if (C.view === 'reward') speak('Bravo ! Tu as pris soin de toi.');
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest('#child-overlay [data-coin]'); if (!el) return;
    var a = el.dataset.coin, v = el.dataset.v;
    if (a === 'exit') { stopSpeak(); var o = document.getElementById('child-overlay'); if (o) o.remove(); return; }
    if (a === 'speak') { speak(el.dataset.t); return; }
    if (a === 'faces') C = { view: 'faces' };
    else if (a === 'emo') C = { view: 'emo', emo: v || C.emo };
    else if (a === 'acts') C.view = 'acts';
    else if (a === 'act') { C.view = 'act'; C.act = v; }
    else if (a === 'done') { D.stars = (D.stars || 0) + 1; save(); C.view = 'reward'; }
    coinShow(); coinSpeakCurrent();
  });

  window.SosApp = {
    show: function () { V.flow = null; V.form = null; render(); },
    hide: function () { clearTimers(); V.trans = null; stopSpeak(); var o = document.getElementById('child-overlay'); if (o) o.remove(); }
  };
})();
