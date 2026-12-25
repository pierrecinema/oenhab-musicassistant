// Zeitbalken des Widgets ma_nowplaying (Item MA_Seek_Pct, 0-100 %).
// Anzeige: folgt Position/Dauer des gewählten Players. Befehl: springt an die Stelle.
(function () {
  var selected = String(items.getItem('MA_Selected_Player').state);
  if (selected.indexOf('MA_') !== 0) selected = 'MA_Wohnzimmer';
  function seconds(name) { var i = items.getItem(name, true); return i ? (parseFloat(i.state) || 0) : 0; }
  var duration = seconds(selected + '_Duration');
  var name = String(event.itemName);
  var command = event.receivedCommand;

  if (name === 'MA_Seek_Pct' && command !== undefined && command !== null) {
    var pct = parseFloat(String(command));
    if (isNaN(pct) || duration <= 0) return;
    var reg = osgi.getService('org.openhab.core.thing.link.ItemChannelLinkRegistry');
    var it = reg.getBoundChannels(selected + '_Power').iterator();
    if (!it.hasNext()) return;
    var thing = things.getThing(it.next().getThingUID().toString());
    if (!thing) return;
    var position = Math.min(Math.round(pct / 100 * duration), Math.max(0, Math.round(duration) - 2));
    console.info('MA Seek: ' + selected + ' -> ' + position + ' s');
    items.getItem('MA_API_Request').sendCommand(JSON.stringify({
      message_id: 'ohplay-' + Date.now(),
      command: 'player_queues/seek',
      args: { queue_id: String(thing.rawThing.getConfiguration().get('playerId')), position: position }
    }));
    return;
  }

  if (name !== 'MA_Selected_Player' && name !== selected + '_Elapsed' && name !== selected + '_Duration') return;
  var value = duration > 0 ? Math.min(100, Math.round(seconds(selected + '_Elapsed') / duration * 100)) : 0;
  if (String(items.getItem('MA_Seek_Pct').state) !== String(value)) items.getItem('MA_Seek_Pct').postUpdate(String(value));
})();
