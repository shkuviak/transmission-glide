# Target Transmission 4.0.5 through an isolated protocol adapter

The daemon in use is 4.0.5, which predates the JSON-RPC 2.0 API added in 4.1.0, so we speak the older protocol even though later releases deprecate it. Its wire names and quirks stay inside one adapter that maps to our own domain types, so moving to JSON-RPC 2.0 means replacing that adapter and nothing else.
