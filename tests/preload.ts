// Scaffolding a Project looks up the latest version of each dev dependency on
// the npm registry, falling back to known versions when the lookup fails. Point
// the registry at a closed local port so every lookup in the suite, and in the
// CLI processes it spawns, fails at once instead of waiting on the network.
process.env.npm_config_registry = "http://127.0.0.1:9";
