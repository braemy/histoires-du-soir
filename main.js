/* Routeur minimal : #  -> menu, #histoires -> app 1, #sos -> app 2 */
(function () {
  'use strict';
  var hub = document.getElementById('hub'), stories = document.getElementById('app'), sos = document.getElementById('sos');
  var current = null;

  function route() {
    var h = location.hash.replace('#', '');
    var next = h === 'histoires' ? 'stories' : h === 'sos' ? 'sos' : 'hub';
    if (current === 'stories' && next !== 'stories') window.StoriesApp.hide();
    if (current === 'sos' && next !== 'sos') window.SosApp.hide();
    current = next;
    document.body.classList.remove('hub', 'sos', 'reading');
    document.body.classList.add(next === 'sos' ? 'sos' : next === 'hub' ? 'hub' : 'stories');
    hub.hidden = next !== 'hub';
    stories.hidden = next !== 'stories';
    sos.hidden = next !== 'sos';
    if (next === 'stories') window.StoriesApp.show();
    if (next === 'sos') window.SosApp.show();
    if (next === 'hub') window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', route);
  route();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
