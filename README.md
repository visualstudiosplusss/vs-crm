# Harmon

Plan photo and video shoots: crew, kit, proposals and times. Next.js, Tailwind, Prisma and Postgres on Neon.

```bash
npm install
# fill .env.local, see .env.example
npm run db:migrate   # create the tables
npm run db:seed      # sample data, only into an empty database
npm run dev
npm test
```

Pages and rules: [docs/PLAN.md](docs/PLAN.md). Data, sign-in, limits and going online: [docs/BACKEND.md](docs/BACKEND.md).
On your own server with Podman: [docs/VPS.md](docs/VPS.md).
