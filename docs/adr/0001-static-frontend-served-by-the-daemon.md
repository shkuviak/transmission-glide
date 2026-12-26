# Static frontend that always talks to its own origin

The app is a static web build with no backend of our own, and it only ever calls the daemon at the address it was loaded from. The daemon can serve it through `TRANSMISSION_WEB_HOME`, or a local web server can serve it and forward `/transmission/rpc` to a daemon elsewhere on the network.

Browsers cannot open Unix sockets, so socket connections are out of scope for v1; all daemon communication goes through a transport interface so a desktop shell could add them later.

## Considered Options

- **Calling a remote daemon directly from the browser**: works on 4.0.5, but Transmission stopped sending the required cross-origin headers in 4.1.3, so a daemon upgrade would break it. It would also need our own login screen and stored passwords.

## Consequences

Features the daemon's API lacks (RSS, creating torrents, browsing server folders) are out of scope, because they would need a backend.
