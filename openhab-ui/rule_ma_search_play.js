// Music Assistant: Suche & Abspielen fuer das Widget ma_nowplaying
// Trigger: MA_Search_Query (Befehl), MA_Search_Play (Befehl), MA_API_Response (Aenderung)
var REQ = 'MA_API_Request';
var RES = 'MA_API_Response';
var RESULTS = 'MA_Search_Results';
var TYPES = { playlist: 'Playlist', track: 'Titel', album: 'Album', artist: 'Künstler', radio: 'Radio' };

function eventValue() {
  var v = event.receivedCommand !== undefined ? event.receivedCommand : (event.itemCommand !== undefined ? event.itemCommand : event.itemState);
  return v === undefined || v === null ? '' : v.toString();
}

function playerId(prefix) {
  var reg = osgi.getService('org.openhab.core.thing.link.ItemChannelLinkRegistry');
  var it = reg.getBoundChannels(prefix + '_Power').iterator();
  if (!it.hasNext()) return null;
  var thing = things.getThing(it.next().getThingUID().toString());
  return thing ? String(thing.rawThing.getConfiguration().get('playerId')) : null;
}

function imageOf(x) {
  var imgs = (x.metadata && x.metadata.images) || [];
  for (var i = 0; i < imgs.length; i++) {
    if (imgs[i].remotely_accessible && /^https?:/.test(imgs[i].path)) return imgs[i].path;
  }
  return '';
}

// Warteschlange
function selPlayer() { var v = String(items.getItem('MA_Selected_Player').state); return v.indexOf('MA_') === 0 ? v : 'MA_Wohnzimmer'; }
function send(id, command, args) { items.getItem(REQ).sendCommand(JSON.stringify({ message_id: id, command: command, args: args })); }
function queueRefresh(player) { var q = playerId(player); if (q) send('ohqg~' + player + '~' + Date.now(), 'player_queues/get', { queue_id: q }); }

var name = (typeof event !== 'undefined' && event) ? event.itemName : undefined;

if (!name) {
  items.getItem(REQ).sendCommand(JSON.stringify({
    message_id: 'ohpl-' + Date.now(),
    command: 'music/playlists/library_items',
    args: { limit: 100, offset: 0 }
  }));
}

if (name === 'MA_Queue_Cmd') {
  // Befehl: "<Player>|refresh", "<Player>|play|<ID>", "<Player>|del|<ID>", "<Player>|next|<URI>", "<Player>|add|<URI>"
  var p = eventValue().split('|');
  var queue = playerId(p[0]);
  var arg = p.slice(2).join('|');
  var mid = 'ohqa~' + p[0] + '~' + Date.now();
  if (!queue) console.warn('MA_Queue_Cmd: unbekannter Player: ' + eventValue());
  else if (p[1] === 'refresh') queueRefresh(p[0]);
  else if (p[1] === 'play' && arg) send(mid, 'player_queues/play_index', { queue_id: queue, index: arg });
  else if (p[1] === 'del' && arg) send(mid, 'player_queues/delete_item', { queue_id: queue, item_id_or_index: arg });
  else if ((p[1] === 'next' || p[1] === 'add') && arg) send(mid, 'player_queues/play_media', { queue_id: queue, media: arg, option: p[1] });
} else if (name === 'MA_Selected_Player') {
  queueRefresh(selPlayer());
} else if (name && /_CurrentTitle$/.test(name)) {
  if (name === selPlayer() + '_CurrentTitle') queueRefresh(selPlayer());
} else if (name === 'MA_Search_Query') {
  var q = eventValue().trim();
  if (q.length < 2) {
    items.getItem(RESULTS).postUpdate('[]');
  } else {
    items.getItem(RESULTS).postUpdate('"suche"');
    items.getItem(REQ).sendCommand(JSON.stringify({
      message_id: 'ohsearch-' + Date.now(),
      command: 'music/search',
      args: { search_query: q, media_types: ['playlist', 'track', 'album', 'artist', 'radio'], limit: 6 }
    }));
  }
} else if (name === 'MA_Search_Play') {
  // Befehl: "<Player-Equipment>|<URI>"
  var parts = eventValue().split('|');
  var pid = playerId(parts[0]);
  if (!pid || !parts[1]) {
    console.warn('MA_Search_Play: unbekannter Player oder URI: ' + eventValue());
  } else {
    items.getItem(REQ).sendCommand(JSON.stringify({
      message_id: 'ohplay-' + Date.now(),
      command: 'player_queues/play_media',
      args: { queue_id: pid, media: parts.slice(1).join('|'), option: 'replace' }
    }));
  }
} else if (name === RES) {
  var raw = (event.newState !== undefined && event.newState !== null) ? String(event.newState) : items.getItem(RES).state;
  var msg = null;
  try { msg = JSON.parse(raw); } catch (e) { msg = null; }
  if (msg && String(msg.message_id || '').indexOf('ohsearch-') === 0) {
    var out = [];
    var r = msg.result || {};
    ['playlists', 'tracks', 'albums', 'artists', 'radio'].forEach(function (k) {
      (r[k] || []).forEach(function (x) {
        var who = (x.artists || []).map(function (a) { return a.name; }).join(', ') || x.owner || '';
        out.push({ n: x.name, s: (TYPES[x.media_type] || x.media_type) + (who ? ' · ' + who : ''), u: x.uri, i: imageOf(x) });
      });
    });
    items.getItem(RESULTS).postUpdate(JSON.stringify(out));
  } else if (msg && String(msg.message_id || '').indexOf('ohpl-') === 0) {
    var res = msg.result || [];
    var list = (res.items || res).map(function (x) { return { n: x.name, u: x.uri }; }).filter(function (x) { return x.n !== 'Create Smart Playlist'; });
    list.sort(function (a, b) { return a.n.localeCompare(b.n); });
    items.getItem('MA_Playlists').postUpdate(JSON.stringify(list));
  } else if (msg && String(msg.message_id || '').indexOf('ohqg~') === 0) {
    var player = msg.message_id.split('~')[1];
    var info = msg.result;
    if (!info || !info.items) items.getItem('MA_Queue').postUpdate(JSON.stringify({ p: player, l: [] }));
    else {
      var has = info.current_index !== null && info.current_index !== undefined;
      send('ohqi~' + player + '~' + (has ? 1 : 0) + '~' + Date.now(), 'player_queues/items', { queue_id: playerId(player), limit: 25, offset: has ? info.current_index : 0 });
    }
  } else if (msg && String(msg.message_id || '').indexOf('ohqi~') === 0) {
    var mp = msg.message_id.split('~');
    var list2 = (msg.result || []).map(function (x, i) { return { id: x.queue_item_id, n: x.name, c: mp[2] === '1' && i === 0 }; });
    items.getItem('MA_Queue').postUpdate(JSON.stringify({ p: mp[1], l: list2 }));
  } else if (msg && String(msg.message_id || '').indexOf('ohqa~') === 0) {
    if (msg.error_code) console.warn('MA Warteschlange Fehler: ' + (msg.details || msg.error_code));
    queueRefresh(msg.message_id.split('~')[1]);
  } else if (msg && String(msg.message_id || '').indexOf('ohplay-') === 0 && msg.error_code) {
    console.warn('MA play_media Fehler: ' + (msg.details || msg.error_code));
  }
}
