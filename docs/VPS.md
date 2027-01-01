# Harmon on your own server

Podman runs three containers, and systemd starts them when the server boots and again if they stop:

- **harmon-app**: the site. Only Traefik can reach it.
- **harmon-db**: Postgres 18. Only the app can reach it. Its data is in the volume `harmon-db`.
- **harmon-s3**: the proposal PDFs, in an S3 server (Versity S3 Gateway). They are in the volume `harmon-pdf`. Browsers reach it on the site's own address, under `/pdf/proposals/`, with links the app signs.

## What the server needs

- Podman 4.6 or newer and systemd. Ubuntu 24.04 and Debian 13 have both. About 4 GB of memory, because the site is built there.
- Traefik, run by the same Podman as root, with its Docker provider on and `/run/podman/podman.sock` mounted. Traefik gives up on uploads after 60 seconds. For big PDFs on slow phones, give its HTTPS entry point `transport.respondingTimeouts.readTimeout=600s`.

## First time

```bash
sudo apt install -y podman git rsync
git clone -b vps-deploy <this repository> harmon && cd harmon
sudo deploy/harmon up             # makes /etc/harmon/app.env and stops
sudo nano /etc/harmon/app.env     # domain, Traefik, and the keys from Vercel
sudo deploy/harmon up             # builds and starts everything
```

The passwords for the database and the storage are made for you. Keep a copy of `/etc/harmon` somewhere safe and private, never in git.

## Bringing the data over from Neon

```bash
sudo deploy/harmon import          # makes /etc/harmon/neon.env and stops
sudo nano /etc/harmon/neon.env     # the Neon values from Vercel
sudo deploy/harmon import          # the latest database, then every PDF
```

It only reads from Neon, and it checks that every PDF the database knows has arrived. What was in the server's database before is kept aside.

You can run it again. So try it first on a spare address, such as `new.` in front of your domain. Then do the real move when nobody is working: run it once more, point the domain at the server, change `DOMAIN` in `app.env`, and run `sudo deploy/harmon up`. Anything done on the old site after the last import does not come along, and a later import replaces what was done on the new one.

Keep Neon until the new site has proved itself. Then delete `/etc/harmon/neon.env`.

Use the same domain as before, and the same `AUTH_SECRET` and notification keys in `app.env`, and sign-ins and notifications carry on.

## Updating

```bash
git pull && sudo deploy/harmon up
```

It builds first, makes a backup, updates the tables and then swaps the site, which is away for a few seconds. If the build fails, the running site is left alone.

## Backups

Every night at 02:00 Sri Lanka time, into `/var/backups/harmon`, kept for 14 days. Each one is read back in full before it counts. PDFs are copied to `/var/backups/harmon/pdf`, where deleted ones stay, because an older backup may need them.

```bash
sudo deploy/harmon backup                  # one now
sudo ls -lh /var/backups/harmon
sudo deploy/harmon restore <file>          # the current data is kept aside, and missing PDFs come back
systemctl list-timers harmon-backup.timer  # when the next one is
```

They are on the same server, so they do not help if the whole server is lost. Copy the folder somewhere else as well.

Every restore and import keeps the database it replaced. To see and remove them:

```bash
sudo podman exec harmon-db psql -U harmon -lqt
sudo podman exec harmon-db dropdb -U harmon harmon_before_…
```

## Looking after it

```bash
systemctl status harmon-app harmon-db harmon-s3
journalctl -u harmon-app -n 50             # also -u harmon-db, -u harmon-backup
sudo systemctl restart harmon-app
```

Never run `podman volume prune` while Harmon is stopped: that would delete the database and the PDFs.
