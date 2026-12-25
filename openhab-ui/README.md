# Player widget with search, playlists and queue

A Main UI widget and two rules on top of this binding. No change to the binding itself is needed. The labels in the widget are German.

## Features

- Now playing with cover, progress bar (with seek), transport buttons and volume
- Player selection as a drop-down
- Search: tap a result to play it, or use the two icons for "play next" and "add to end"
- Drop-down with the playlists of your Music Assistant server (create and edit them there)
- Queue: show the next 25 entries, tap to play, remove

## Requirements

- openHAB 5.3 with the jar from the release, and the JavaScript Scripting add-on
- One equipment group per player, with a name starting with `MA_` (e.g. `MA_Wohnzimmer`), member of `MA_Players`
- Member items named `<group>_<Suffix>`, linked to the player channels:

| Suffix | Channel | Suffix | Channel |
|---|---|---|---|
| `_Power` | power | `_CurrentTitle` | currentTitle |
| `_State` | state | `_CurrentArtist` | currentArtist |
| `_Control` | control | `_CurrentAlbum` | currentAlbum |
| `_Volume` | volume | `_AlbumArt` | albumArt |
| `_Mute` | mute | `_Elapsed` | elapsed |
| `_Shuffle` | shuffle | `_Duration` | duration |
| `_Repeat` | repeat | | |

The player list in the widget shows the members of `MA_Players` that are equipment groups.

## Setup

1. Create the items from `musicassistant.items` (file or Main UI) and set your server thing UID.
2. Create a widget in Developer Tools > Widgets and paste the content of `widget_ma_nowplaying.json` into the code editor.
3. Create rule 1 with the script `rule_ma_search_play.js` (ECMAScript) and these triggers:
   - command received: `MA_Search_Query`, `MA_Search_Play`, `MA_Queue_Cmd`
   - state changed: `MA_API_Response`, `MA_Selected_Player`, and `<group>_CurrentTitle` of every player
   - cron `15 0/5 * * * ?` (refreshes the playlists)
4. Create rule 2 with the script `rule_ma_seek.js` and these triggers:
   - command received: `MA_Seek_Pct`
   - event trigger: topic `openhab/items/MA_*/statechanged`, type `ItemStateChangedEvent`
5. In both scripts and in the widget settings, replace the fallback player `MA_Wohnzimmer` with one of yours.

## Notes

- Queue, search and playlist items hold long JSON strings, and `_Elapsed` changes every second. Consider excluding them from persistence.
- Some automatically generated playlists are listed but rejected by the server when you start them.
