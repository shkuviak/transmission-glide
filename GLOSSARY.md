# Transmission Glide

A web interface for viewing and controlling the torrents held by a Transmission daemon.

## Language

**Daemon**:
A running `transmission-daemon` that owns the torrents, their files and all settings. This project only displays and commands it.
_Avoid_: Server, backend, session

**Torrent**:
One item the Daemon manages, identified by its info hash for as long as it exists.
_Avoid_: Download, transfer, job

**Wanted**:
A file chosen for download. A Torrent is complete when all its Wanted files are.
_Avoid_: Selected, enabled

**Torrent options**:
The limits and priority of one Torrent, which take precedence over the Daemon's settings.
_Avoid_: Torrent settings, properties

**Slow mode**:
A second pair of speed limits that replaces the normal ones while it is on, by hand or on a schedule. Transmission calls these alternative speed limits.
_Avoid_: Turtle mode, alt speed

**Bandwidth group**:
A named speed limit that its Torrents share.
_Avoid_: Category, label

### Torrent state

**Stopped**:
The Torrent is inactive because someone stopped it or it reached its limit.
_Avoid_: Paused, inactive

**Queued**:
The Torrent is waiting its turn to verify, download or seed.
_Avoid_: Pending, waiting

**Verifying**:
The Daemon is checking the Torrent's files on disk against its expected contents.
_Avoid_: Checking, hashing

**Downloading**:
The Torrent is started and still missing wanted data.
_Avoid_: Leeching, active

**Seeding**:
The Torrent has all its wanted data and is available for upload.
_Avoid_: Uploading, completed, finished

**Error**:
A problem flagged on a Torrent alongside its state; a Seeding Torrent can also have an Error.
_Avoid_: Failed (as a state)

**Stalled**:
A hint that a Downloading or Seeding Torrent currently has no traffic. It is not a state.
_Avoid_: Idle, stuck

### List

**Filter**:
The choices that narrow the list: one state, label, tracker and folder at most, plus a search.
_Avoid_: View, query

**Current Torrent**:
The one the keyboard is on.
_Avoid_: Active, focused

**Selection**:
The Torrents explicitly picked for a Command. Hidden Torrents are never part of it.
_Avoid_: Checked, marked

**Target**:
What a Command acts on: the Selection, or else the Current Torrent.

### Actions

**Command**:
A named user action that can be triggered from a button, menu, shortcut or the command palette.
_Avoid_: Action, operation

**Remove**:
Take a Torrent off the Daemon and keep its files.
_Avoid_: Delete, erase

**Delete with files**:
Take a Torrent off the Daemon and delete its downloaded files.
_Avoid_: Remove data, trash, purge
