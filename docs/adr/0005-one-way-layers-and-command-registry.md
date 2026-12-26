# One-way layers and a single command registry

Code is split into `domain` → `rpc` → `state` → `commands` → `ui`, and each layer may import only from those before it; lint enforces this so a violation fails the build. Every user action is defined once as a Command, and buttons, menus, shortcuts and the command palette all read from that registry instead of implementing actions themselves. The exception is a control tied to one item, such as the checkbox of a file: Commands act on the Target and take no arguments, so these call `state` directly.
