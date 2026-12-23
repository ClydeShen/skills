# Showing Relationships

Prefer **position & nesting → connectors → shape**; ensure greyscale readability under SC 1.4.1 ([notation.md](./notation.md#connectors)). Boundaries are deployment/network (solid/vendor outline) or logical (light fill).

## Structural & edge encodings

| Relationship                 | Draw                                            | Label only            |
| ---------------------------- | ----------------------------------------------- | --------------------- |
| Contains, deployed in        | Real `scopes[]` nesting; no edge                | —                     |
| Tier / peers / trust         | Lanes, alignment, or named boundary             | Boundary name         |
| Fan-out, fan-in / async      | Topic/queue/bus (`in` → hub → `out`)            | Hub name              |
| Parallel branches / decision | Branch edges / `rhombus` exits                  | Exit condition        |
| Two-way / failure path       | One edge per direction / reverse track          | Protocol / e.g. `403` |
| Supporting flow              | Dashed `support` edge away from spine           | 1 word                |
| Standby, replica             | Same icon in own boundary (never lonely DB box) | `Standby`             |
| Call / transform / retry     | Directed edge / step / self-loop                | Verb / transform / N  |

## Cloud relationships

| Concern    | Relationship                   | Draw                                                                       |
| ---------- | ------------------------------ | -------------------------------------------------------------------------- |
| Network    | Peering, VPN, firewall, NAT    | Hop through each firewall/VPN/gateway icon on path (split edge into hops)  |
| Network    | Private endpoint               | Icon on boundary; caller connects to it                                    |
| Traffic    | Load balancing / CDN           | Line into LB → target group; Viewers → CDN → origin                        |
| Traffic    | DNS & supporting hops          | `support`: client → DNS → endpoint                                         |
| Data       | Cache in front of DB           | App connects to each; omit cache→DB line unless stated                     |
| Data       | Replication, standby, backup   | Dashed edge between same icons in own boundaries; dashed to backup store   |
| Events     | Queue, topic, stream, schedule | Producer → intermediary → consumer                                         |
| Identity   | Auth, tokens, key vault        | Ordered edges naming token once                                            |
| Security   | Many-to-many firewall rules    | `notesTable` of allowances when topology would be unreadable               |
| Operations | Monitoring, logging, CI/CD     | Shared band/boundary (no per-resource spam); separate view or control lane |
| Resilience | Failover, disaster recovery    | Standby boundary and failover paths                                        |

Keep main interactions connected to each specific service. When all members of a runtime group or set of backend runtimes share the same supporting relationship (such as `secrets`, `telemetry`, `monitoring` or `deploy`), wrap them in a shared logical scope (for example, `Backends`) and attach **one** supporting relationship to that shared scope boundary instead of repeating separate lines from each inner member.

## Uncertain relationships

Omit unconfirmed/doubtful edges from canvas (note in `agent-report.md`). Attach an unspecified caller to the smallest boundary containing all possible callers.
