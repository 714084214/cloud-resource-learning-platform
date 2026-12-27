# Cloud Resource Learning Platform

An interactive React + TypeScript + Vite learning platform for understanding how cloud resources connect and how requests flow through them.

## Included in the first version

- Dark three-column learning layout
- JSON-driven resource model and relationships
- Resource search, category filtering, selection highlighting, zoom/reset
- Expandable internals for VPC, ELB, ECS, and RDS
- Request-flow simulation from user to DNS, EIP, ELB, ECS, Nginx, application, Redis, and RDS
- Fault simulations for ECS, Redis, RDS, security groups, DNS, EIP, NAT, and routes
- Bandwidth direction legend and resource detail panel
- Overview, detailed, and request-trace modes

## Run locally

```bash
npm install
npm run dev
```

Build with:

```bash
npm run build
```
