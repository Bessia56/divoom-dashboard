# Deployment notes

## Public URL for uploaded backgrounds

Uploaded files are served from `/uploads/` and stored in `public/uploads/`.
Layout creation and background updates store the submitted URL in the database
unchanged. When returning or sending a background URL whose path starts with
`/uploads/`, the backend replaces its origin with the current public origin;
URLs to external image hosts are left unchanged. Existing database URLs do not
need to be edited for this runtime substitution.

Set `PUBLIC_BASE_URL` to the origin that the Divoom device can reach. Include
the scheme and port when needed, and do not add a path:

```env
PUBLIC_BASE_URL=http://192.168.1.20:3000
```

For HTTPS, use the HTTPS origin instead:

```env
PUBLIC_BASE_URL=https://display.example.com
```

If `PUBLIC_BASE_URL` is not set, the app picks a non-loopback IPv4 address from
the server's network interfaces (preferring private LAN addresses) and uses
`PORT`, or `3000` by default. `PUBLIC_PROTOCOL=https` changes the automatically
generated scheme to HTTPS. Automatic detection cannot discover a public NAT
address or configure DNS/firewall/reverse proxy rules; set `PUBLIC_BASE_URL`
explicitly in those deployments. The chosen URL must be reachable by the
Divoom device, not only by the browser or the server itself.

These values are read from the repository's `.env` file at startup. Variables
already provided by the process manager or hosting platform take precedence
over values in `.env`.
