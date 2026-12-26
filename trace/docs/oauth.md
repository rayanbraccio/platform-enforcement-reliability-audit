# Connecting Notion and Airtable to Trace

The hosted app supports two optional OAuth clients. Each provider becomes available after registration and configuration. Until then, users can import files or authorize a read with their own restricted token. A personal ChatGPT connector does not configure an OAuth client for Trace visitors.

## Provider registration

Register the providers independently. The following redirect URIs belong to the production site. A separate deployment must set its own trusted origin in `api/oauth.mjs` and register its corresponding callback URLs.

| Provider | Exact redirect URI | Access requested |
| --- | --- | --- |
| [Notion developer portal](https://app.notion.com/developers/connections) | `https://trace.nurturingravioli64.chatgpt.site/api/oauth/notion/callback` | Read content on the pages and databases selected by the visitor |
| [Airtable integration management](https://airtable.com/create/oauth) | `https://trace.nurturingravioli64.chatgpt.site/api/oauth/airtable/callback` | Only `data.records:read` on visitor-authorized bases |

For Notion, choose an OAuth integration whose installation scope includes the intended visitors. Enable only the read-content capability. Notion controls capabilities in the integration settings. For Airtable, create a confidential client with a client secret. Configure the required support contact, privacy policy and terms before distributing the integration outside development.

See the official [Notion authorization guide](https://developers.notion.com/guides/authorization/overview), [Notion revocation endpoint](https://developers.notion.com/reference/revoke-token), [Airtable setup guide](https://airtable.com/developers/web/guides/oauth-integrations) and [Airtable OAuth reference](https://airtable.com/developers/web/api/oauth-reference).

## Server configuration

Keep the existing private R2 binding `BUCKET`. Mount the [OAuth handler](../api/oauth.mjs) only behind a trusted Sites proxy which removes client-supplied identity headers and sets the visitor's authenticated ID and email. Reject direct public access to the origin worker. Keep the consent callback on the same origin as the visitor session.

Set these values in the Site's server-side secret settings. Keep all values out of the repository, chat, source archives, URLs and logs.

| Secret name | Value |
| --- | --- |
| `OAUTH_ENCRYPTION_KEY` | A dedicated 32-byte cryptographically random key encoded as 64 hexadecimal characters |
| `NOTION_CLIENT_ID` | Notion client ID |
| `NOTION_CLIENT_SECRET` | Notion client secret |
| `AIRTABLE_CLIENT_ID` | Airtable client ID |
| `AIRTABLE_CLIENT_SECRET` | Airtable client secret |

Generate the encryption key in a trusted secret manager and preserve it across deployments. Changing the key or a client ID requires a migration of the corresponding encrypted records, or removal of those records followed by authorization again. Disable logging of callback query strings, authorization headers and provider request bodies.

## User flow

1. Sign in to Trace and open **Connections**. Select the configured provider and approve only the intended resources.
2. Enter a source link. Review the selected data before importing. A filtered view may import records hidden by its filters.
3. Disconnect to remove the credential from Trace for that provider and visitor. Trace also requests revocation from Notion. If that request fails, revoke it through Notion. For Airtable, revoke access in the provider's integration settings as well. Existing local files, reports and snapshots remain on the device.

A new authorization replaces the previous grant for that visitor and provider. Use the provider's settings to remove older authorizations when changing workspaces. OAuth authorizes data access. It does not authorize AI submission or sharing of projects.

## Request and storage model

- `GET /api/oauth/status` returns the sign-in state, an opaque account marker, and the independent configuration and connection states. It makes no provider request.
- Same-origin JSON POST requests require `X-Trace-Account` matching the signed-in visitor. The account marker prevents a tab from operating on a different visitor after an account switch.
- `POST /api/oauth/{provider}/start` returns a provider approval URL. The callback consumes a single-use state bound to the visitor and provider, valid for ten minutes. Airtable also uses S256 PKCE. The callback redirects to Connections without retaining an authorization code in the destination URL.
- `POST /api/oauth/{provider}/read` uses the existing fixed-host read gateway and rejects cross-provider requests. Access tokens and refresh tokens stay server-side. Refresh exchanges use conditional writes and a short lease to serialize rotation.
- `POST /api/oauth/{provider}/disconnect` invalidates the stored grant and pending authorization revision. Concurrent stale refreshes cannot write it back. The response distinguishes removal from provider revocation.

R2 records under `trace/oauth/v1/` are encrypted with AES-GCM and authenticated against their account, provider, client and purpose. Expired authorization attempts become unusable after ten minutes. Pending records are replaced by the next attempt or cleared on callback. Grant records are replaced on rotation or reauthorization and cleared on disconnect or rejected refresh. Server-side encryption here allows the worker to access the selected provider. This storage is separate from the user's passphrase-encrypted backups.

## Verification

Run `node --test tests/oauth.test.mjs tests/connect.test.mjs` from the Trace directory. These tests use mock providers and in-memory storage. After registration, use a dedicated test workspace for a live consent, import, refresh and revocation test. Check that the selected page or table can be read, that a resource outside the grant cannot be read, and that a second Trace account cannot reuse the first visitor's grant.
