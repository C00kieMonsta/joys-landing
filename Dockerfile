FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
# Your site files, matching your repo layout
COPY index.html nl.html en.html confidentialite.html privacy-nl.html privacy-en.html notre-histoire.html ons-verhaal.html our-story.html styles.css script.js nav.js /srv/
COPY assets/ /srv/assets/
