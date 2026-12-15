FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
# Your site files, matching your repo layout
COPY index.html styles.css script.js /srv/
COPY assets/ /srv/assets/
