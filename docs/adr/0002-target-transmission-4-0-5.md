# Target Transmission 4.0.5 through an isolated protocol adapter

The daemon in use is 4.0.5, which predates the JSON-RPC 2.0 API added in 4.1.0, so we speak the older protocol even though later releases deprecate it. Its wire names and quirks stay inside one adapter that maps to our own domain types, so moving to JSON-RPC 2.0 means replacing that adapter and nothing else.

## Update: 4.1 is supported too

Transmission 4.1.5 still accepts the older protocol, and answers every request we make in the same way as 4.0.5. So one adapter serves both, and the end-to-end tests run against both. 4.1.5 is the version we recommend, because 4.0.5 has security holes that were only fixed in later versions.

Transmission plans to remove the older protocol. The version that does so needs a JSON-RPC 2.0 adapter, which 4.0 cannot use.
