# Transmission UI

A web interface for viewing and controlling the torrents held by a Transmission daemon.

## Language

**Daemon**:
A running `transmission-daemon` that owns the torrents, their files and all settings. This project only displays and commands it.
_Avoid_: Server, backend, session

**Torrent**:
One item the Daemon manages, identified by its info hash for as long as it exists.
_Avoid_: Download, transfer, job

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
